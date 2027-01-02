import rawTest from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const corePath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assets/js/scratchpad-core.js");
const HAS_SCRATCHPAD = fs.existsSync(corePath);
const core = HAS_SCRATCHPAD ? require(corePath) : null;
const test = HAS_SCRATCHPAD
  ? rawTest
  : (name, fn) => rawTest(name, { skip: "feat/album-scratchpad (scratchpad-core.js) not present on this branch" }, fn);

test("Critical #1: buildR2UploadOptions uses blobOrFile matching SosaShared.r2UploadBlob", () => {
  const fakeFile = { name: "cover.png", type: "image/png" };
  const opts = core.buildR2UploadOptions({
    endpoint: "https://upload.sosaspeaks.org/upload",
    token: "jwt-123",
    file: fakeFile,
    artist: "ODD EYE CIRCLE",
    ext: "png",
    now: 1700000000000
  });
  assert.equal(opts.blobOrFile, fakeFile);
  assert.equal("blob" in opts, false);
  assert.equal(opts.folder, "covers");
  assert.equal(opts.filename, "memo_odd_eye_circle_1700000000000.png");
});

test("Critical #2: mergeOfflineCacheWithRemote preserves local_ drafts and newer unsynced edits", () => {
  const remote = [
    { id: "uuid-1", artist: "Opeth", title: "Still Life", memo: "old remote", updated_at: "2026-12-03T10:00:00.000Z" },
    { id: "uuid-2", artist: "LOONA", title: "[X X]", memo: "newer remote", updated_at: "2026-12-03T11:00:00.000Z" }
  ];
  const cached = [
    { id: "uuid-1", artist: "Opeth", title: "Still Life", memo: "offline edit", updated_at: "2026-12-03T10:30:00.000Z", _pendingSync: true },
    { id: "uuid-2", artist: "LOONA", title: "[X X]", memo: "stale local", updated_at: "2026-12-03T09:00:00.000Z", _pendingSync: false },
    { id: "local_1700000_abc", artist: "Sweet Trip", title: "VDC", memo: "commute notes", updated_at: "2026-12-03T10:45:00.000Z", _pendingSync: true }
  ];

  const merged = core.mergeOfflineCacheWithRemote(remote, cached);
  assert.equal(merged.drafts.length, 3);
  const byId = new Map(merged.drafts.map((d) => [d.id, d]));
  assert.equal(byId.get("uuid-1").memo, "offline edit");
  assert.equal(byId.get("uuid-2").memo, "newer remote");
  assert.equal(byId.get("local_1700000_abc").memo, "commute notes");
  assert.deepEqual(merged.localToPromoteIds, ["local_1700000_abc"]);
  assert.deepEqual(merged.dirtyRemoteIds, ["uuid-1"]);
});

test("Critical #2b: evictDraftFromLocalCache removes promoted local_ draft cleanly", () => {
  const raw = JSON.stringify({
    activeDraftId: "local_1",
    drafts: [
      { id: "local_1", title: "Done" },
      { id: "uuid-2", title: "Keep" }
    ]
  });
  const next = JSON.parse(core.evictDraftFromLocalCache(raw, "local_1"));
  assert.equal(next.drafts.length, 1);
  assert.equal(next.drafts[0].id, "uuid-2");
  assert.equal(next.activeDraftId, "uuid-2");
});

test("Critical #3: memo tokens use double brackets [[track:...]] and [[spin:...]] and handle ] inside titles", () => {
  const appended = core.appendTrackNoteToMemo("", "LOONA [X X]", "lush synth swell");
  assert.equal(appended, "[[track:LOONA [X X]]] — lush synth swell");

  const html = core.renderScratchpadMemoPreview(
    'Spinning [[track:LOONA [X X]]] next to [[spin:LOONA - [X X]]] and <a href="https://example.com" target="_blank">essay</a>.',
    [{ title: "LOONA [X X]", url: "https://soundcloud.com/a/xx" }]
  );
  assert.equal(html.includes("sp-inline-track is-playable"), true);
  assert.equal(html.includes("LOONA [X X]"), true);
  assert.equal(html.includes("sp-inline-spin"), true);
  assert.equal(html.includes("LOONA - [X X]"), true);
  assert.equal(html.includes('<a href="https://example.com"'), true);
});

test("Important #1: createSaveCoordinator never drops mid-flight edits and awaits completion", async () => {
  const savedPayloads = [];
  let stateText = "v1";
  let releaseFirstSave;

  const coord = core.createSaveCoordinator(async () => {
    const snap = stateText;
    if (savedPayloads.length === 0) {
      await new Promise((r) => { releaseFirstSave = r; });
    }
    savedPayloads.push(snap);
    return { ok: true };
  });

  coord.markDirty();
  const p1 = coord.flushNow();
  // Edit arrives mid-flight while first save is pending
  stateText = "v2";
  coord.markDirty();
  const p2 = coord.flushNow();

  // Release first save — coordinator must run a second save for v2
  releaseFirstSave();
  await Promise.all([p1, p2]);

  assert.deepEqual(savedPayloads, ["v1", "v2"]);
  assert.equal(coord.isDirty(), false);
});
