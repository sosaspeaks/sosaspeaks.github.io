import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

function createCacheInstance(sharedLocalStorage = null) {
  const store = sharedLocalStorage || new Map();
  const localStorageMock = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  const sandbox = {
    window: { localStorage: localStorageMock },
    localStorage: localStorageMock,
    Date,
    Promise,
    Map,
    Set,
    Proxy,
    Reflect
  };
  sandbox.globalThis = sandbox.window;
  vm.runInNewContext(read("assets/js/sosa-data-cache.js"), sandbox);
  return { cache: sandbox.window.SosaDataCache, store };
}

test("#107: SosaDataCache enforces lite/full projection tiering and never downgrades a fresh full entry", async () => {
  const { cache } = createCacheInstance();

  // 1. /stats populates spins at "lite"
  let fetches = 0;
  const liteRes = await cache.getOrFetch(
    "spins",
    async () => {
      fetches++;
      return [{ id: 1, artist: "Björk" }];
    },
    { minTier: "lite", tier: "lite" }
  );
  assert.equal(liteRes.fromCache, false);
  assert.equal(fetches, 1);

  // 2. /challenge asks for "lite" -> instant 0-byte hit
  const liteHit = await cache.getOrFetch(
    "spins",
    async () => {
      fetches++;
      return [];
    },
    { minTier: "lite", tier: "lite" }
  );
  assert.equal(liteHit.fromCache, true);
  assert.equal(fetches, 1);

  // 3. /sosaspins asks for "full" -> upgrades cache cleanly
  const fullMiss = await cache.getOrFetch(
    "spins",
    async () => {
      fetches++;
      return [{ id: 1, artist: "Björk", memo: "Masterpiece", track_ratings: [] }];
    },
    { minTier: "full", tier: "full" }
  );
  assert.equal(fullMiss.fromCache, false);
  assert.equal(fetches, 2);
  assert.equal(fullMiss.data[0].memo, "Masterpiece");

  // 4. Attempting to write a "lite" projection does NOT downgrade the fresh "full" entry
  await cache.setTable("spins", [{ id: 1, artist: "Björk" }], { tier: "lite" });
  const stillFull = await cache.getTable("spins", { minTier: "full" });
  assert.ok(stillFull && stillFull[0].memo === "Masterpiece", "fresh full entry must not be downgraded by lite write");

  // 5. /stats asking for "lite" gets an instant hit from the upgraded "full" entry
  const hitFromFull = await cache.getTable("spins", { minTier: "lite" });
  assert.ok(hitFromFull && hitFromFull[0].memo === "Masterpiece");
});

test("#107: cross-tab invalidation clock and top_albums -> top_albums_top10 cascade work synchronously", async () => {
  const sharedStorage = new Map();
  const portalA = createCacheInstance(sharedStorage);
  const portalB = createCacheInstance(sharedStorage);

  await portalA.cache.setTable("top_albums", [{ rank: 1, title: "The Dreaming" }], { tier: "full" });
  await portalB.cache.setTable("top_albums", [{ rank: 1, title: "The Dreaming" }], { tier: "full" });
  await portalB.cache.setTable("top_albums_top10", [{ rank: 1, title: "The Dreaming" }], { tier: "lite" });

  // Portal A invalidates top_albums (e.g. admin saves Top 100 order)
  portalA.cache.invalidate("top_albums");

  // Portal B immediately sees both top_albums and top_albums_top10 as stale via shared localStorage clock
  assert.equal(await portalB.cache.getTable("top_albums", { minTier: "lite" }), null);
  assert.equal(await portalB.cache.getTable("top_albums_top10", { minTier: "lite" }), null);

  // Re-caching right after invalidation (even within same ms) succeeds cleanly
  await portalB.cache.setTable("top_albums", [{ rank: 1, title: "Vespertine" }], { tier: "full" });
  const refreshed = await portalB.cache.getTable("top_albums", { minTier: "full" });
  assert.equal(refreshed[0].title, "Vespertine");
});

test("#107: attachClientInvalidator automatically invalidates cached tables on insert/update/upsert/delete", async () => {
  const { cache } = createCacheInstance();
  await cache.setTable("spins", [{ id: 1, title: "Old" }], { tier: "full" });
  await cache.setTable("challenge_backlog", [{ id: 2, title: "Queued" }], { tier: "lite" });

  // Minimal PostgREST-like mock builder supporting chained .eq().select() + await
  function makeBuilder(result) {
    const b = {
      eq() { return b; },
      select() { return b; },
      single() { return b; },
      then(resolve, reject) { return Promise.resolve(result).then(resolve, reject); }
    };
    return b;
  }

  const fakeClient = {
    from() {
      return {
        select: () => makeBuilder({ data: [], error: null }),
        update: () => makeBuilder({ data: [{ id: 1 }], error: null }),
        delete: () => makeBuilder({ data: null, error: { message: "RLS denied" } })
      };
    }
  };

  cache.attachClientInvalidator(fakeClient);

  // Failed write must NOT clear valid cache
  await fakeClient.from("challenge_backlog").delete().eq("id", 2);
  assert.ok(await cache.getTable("challenge_backlog", { minTier: "lite" }), "failed mutation must not invalidate cache");

  // Successful chained write MUST invalidate cache automatically
  await fakeClient.from("spins").update({ title: "New" }).eq("id", 1).select().single();
  assert.equal(await cache.getTable("spins", { minTier: "lite" }), null, "successful update must invalidate spins");
});

test("#107: all 6 portals load sosa-data-cache.js and wire SosaDataCache cleanly", () => {
  for (const page of [
    "sosaspins.html",
    "top100.html",
    "challenge.html",
    "stats.html",
    "sotd.html",
    "crates.html",
    "about.html"
  ]) {
    assert.match(read(page), /assets\/js\/sosa-data-cache\.js\?v=\d{8}[a-z]?/, `${page} must load sosa-data-cache.js`);
  }

  assert.match(read("assets/js/sosa-auth.js"), /attachClientInvalidator/);
  assert.match(read("assets/js/sosaspins.js"), /SosaDataCache/);
  assert.match(read("assets/js/challenge.js"), /SosaDataCache/);
  assert.match(read("assets/js/stats.js"), /SosaDataCache/);
  assert.match(read("assets/js/sotd.js"), /SosaDataCache/);
  assert.match(read("assets/js/about.js"), /SosaDataCache/);
});
