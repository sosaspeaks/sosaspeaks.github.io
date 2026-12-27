/**
 * SosaDataCache — Shared Cross-Portal IndexedDB Table Cache (#107)
 * Eliminates redundant full-table Supabase downloads when navigating across
 * /sosaspins, /top100, /challenge, /stats, /sotd, and /about.
 *
 * Features:
 * - IndexedDB persistence (with graceful in-memory fallback when IDB is blocked)
 * - Projection tiering ("full" satisfies both "full" & "lite" reads)
 * - 8-minute TTL + synchronous cross-tab invalidation clock in localStorage
 * - Automatic Supabase client write-hook invalidation on insert/update/upsert/delete
 */
(function initSosaDataCache(global) {
  "use strict";

  const DB_NAME = "sosa_portal_cache_v1";
  const STORE_NAME = "tables";
  const CACHE_SCHEMA_VERSION = 1;
  const DEFAULT_TTL_MS = 8 * 60 * 1000;
  const INVALIDATION_KEY = "sosa_data_cache_inv_v1";

  const TIER_RANK = {
    lite: 1,
    full: 2
  };

  const CACHED_TABLES = new Set([
    "spins",
    "challenge_backlog",
    "artist_profiles",
    "top_albums",
    "top_artists",
    "song_of_the_day",
    "crate_singles",
    "genre_parents",
    "sosa_core",
    "sosa_core_tags",
    "lyric_cards"
  ]);

  const memoryStore = new Map();
  const inFlightMap = new Map();
  let dbPromise = null;

  function readInvalidationMap() {
    try {
      const storage = global && global.localStorage;
      if (!storage) return {};
      const raw = storage.getItem(INVALIDATION_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function writeInvalidationMap(map) {
    try {
      const storage = global && global.localStorage;
      if (!storage) return;
      storage.setItem(INVALIDATION_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function getInvalidationTs(table) {
    const map = readInvalidationMap();
    const tAll = Number(map.__all__ || 0);
    const tTable = Number(map[table] || 0);
    return Math.max(tAll, tTable);
  }

  function openDb() {
    if (dbPromise) return dbPromise;
    if (!global || !global.indexedDB || typeof global.indexedDB.open !== "function") {
      return Promise.resolve(null);
    }
    dbPromise = new Promise((resolve) => {
      try {
        const req = global.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: "table" });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function idbGet(table) {
    const db = await openDb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).get(table);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function idbPut(record) {
    const db = await openDb();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function idbDelete(table) {
    const db = await openDb();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(table);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  function isEntryValid(entry, { minTier = "lite", ttlMs = DEFAULT_TTL_MS, now = Date.now() } = {}) {
    if (!entry || entry.v !== CACHE_SCHEMA_VERSION || !Array.isArray(entry.data)) {
      return false;
    }
    const requiredRank = TIER_RANK[minTier] || TIER_RANK.lite;
    const entryRank = TIER_RANK[entry.tier] || TIER_RANK.lite;
    if (entryRank < requiredRank) return false;

    const savedAt = Number(entry.savedAt || 0);
    if (!Number.isFinite(savedAt) || savedAt <= 0) return false;
    if (now - savedAt > ttlMs) return false;

    const invTs = getInvalidationTs(entry.table);
    if (invTs > 0 && savedAt <= invTs) return false;

    return true;
  }

  async function getTable(table, options = {}) {
    if (!table || options.force) return null;
    const memHit = memoryStore.get(table);
    if (isEntryValid(memHit, options)) {
      return memHit.data;
    }
    const idbHit = await idbGet(table);
    if (isEntryValid(idbHit, options)) {
      memoryStore.set(table, idbHit);
      return idbHit.data;
    }
    return null;
  }

  async function setTable(table, data, { tier = "full" } = {}) {
    if (!table || !Array.isArray(data)) return false;
    const normalizedTier = TIER_RANK[tier] ? tier : "full";
    const existing = memoryStore.get(table) || (await idbGet(table));
    // Never downgrade a fresh "full" entry with a "lite" projection
    if (
      existing &&
      isEntryValid(existing, { minTier: "full" }) &&
      TIER_RANK[normalizedTier] < TIER_RANK.full
    ) {
      return true;
    }

    const invTs = getInvalidationTs(table);
    const record = {
      table,
      v: CACHE_SCHEMA_VERSION,
      tier: normalizedTier,
      savedAt: Math.max(Date.now(), invTs + 1),
      data
    };
    memoryStore.set(table, record);
    await idbPut(record);
    return true;
  }

  function invalidate(...tables) {
    const rawList = tables.flat().filter(Boolean);
    if (!rawList.length) return;
    const expanded = new Set(rawList);
    if (expanded.has("top_albums")) expanded.add("top_albums_top10");
    const now = Date.now();
    const map = readInvalidationMap();
    for (const table of expanded) {
      map[table] = now;
      memoryStore.delete(table);
      idbDelete(table);
    }
    writeInvalidationMap(map);
  }

  function invalidateAll() {
    const now = Date.now();
    const map = readInvalidationMap();
    map.__all__ = now;
    for (const table of CACHED_TABLES) {
      map[table] = now;
      memoryStore.delete(table);
      idbDelete(table);
    }
    writeInvalidationMap(map);
  }

  async function getOrFetch(table, fetcher, options = {}) {
    const {
      minTier = "lite",
      tier = minTier,
      ttlMs = DEFAULT_TTL_MS,
      force = false,
      allowEmpty = false
    } = options;

    if (!force) {
      const cached = await getTable(table, { minTier, ttlMs });
      if (cached !== null) {
        return { data: cached, fromCache: true };
      }
    }

    const flightKey = `${table}::${tier}::${force ? "force" : "std"}`;
    if (inFlightMap.has(flightKey)) {
      return inFlightMap.get(flightKey);
    }

    const task = (async () => {
      const fresh = await fetcher();
      if (Array.isArray(fresh) && (fresh.length > 0 || allowEmpty)) {
        await setTable(table, fresh, { tier });
      }
      return { data: Array.isArray(fresh) ? fresh : [], fromCache: false };
    })();

    inFlightMap.set(flightKey, task);
    try {
      return await task;
    } finally {
      inFlightMap.delete(flightKey);
    }
  }

  function wrapWriteBuilder(builder, table) {
    if (!builder || (typeof builder !== "object" && typeof builder !== "function")) {
      return builder;
    }
    return new Proxy(builder, {
      get(target, prop, receiver) {
        if (prop === "then") {
          return function (onFulfilled, onRejected) {
            return target.then(
              (result) => {
                if (!result || !result.error) {
                  invalidate(table);
                }
                return onFulfilled ? onFulfilled(result) : result;
              },
              onRejected
            );
          };
        }
        const val = Reflect.get(target, prop, target);
        if (typeof val === "function") {
          return function (...args) {
            const next = val.apply(target, args);
            if (next && (typeof next === "object" || typeof next === "function") && typeof next.then === "function") {
              return wrapWriteBuilder(next, table);
            }
            return next;
          };
        }
        return val;
      }
    });
  }

  function attachClientInvalidator(client) {
    if (!client || typeof client.from !== "function" || client.__sosaCacheHooked) {
      return client;
    }
    const origFrom = client.from.bind(client);
    client.from = function wrappedFrom(table) {
      const q = origFrom(table);
      if (!CACHED_TABLES.has(table) || !q || typeof q !== "object") {
        return q;
      }
      return new Proxy(q, {
        get(target, prop) {
          const val = Reflect.get(target, prop, target);
          if (
            typeof val === "function" &&
            (prop === "insert" || prop === "update" || prop === "upsert" || prop === "delete")
          ) {
            return function (...args) {
              const resBuilder = val.apply(target, args);
              return wrapWriteBuilder(resBuilder, table);
            };
          }
          return typeof val === "function" ? val.bind(target) : val;
        }
      });
    };
    client.__sosaCacheHooked = true;
    return client;
  }

  const api = Object.freeze({
    DB_NAME,
    CACHE_SCHEMA_VERSION,
    DEFAULT_TTL_MS,
    CACHED_TABLES,
    getTable,
    setTable,
    getOrFetch,
    invalidate,
    invalidateAll,
    attachClientInvalidator
  });

  if (global) {
    global.SosaDataCache = api;
    if (global.supabaseClient) {
      attachClientInvalidator(global.supabaseClient);
    }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
