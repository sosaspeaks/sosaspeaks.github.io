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

test("extractScratchpadHandoffFields extracts draft_id, draft_rating, fav_tracks, and memo safely", () => {
  const fields = core.extractScratchpadHandoffFields({
    draft_id: "draft-abc-123",
    draft_rating: 4.5,
    fav_tracks: ['"Heroes" | https://soundcloud.com/a/h', "Beauty and the Beast"],
    memo: "Live memo paragraph."
  });
  assert.deepEqual(fields, {
    draftId: "draft-abc-123",
    draftRating: 4.5,
    favTracks: ['"Heroes" | https://soundcloud.com/a/h', "Beauty and the Beast"],
    memo: "Live memo paragraph."
  });

  const challengeOnly = core.extractScratchpadHandoffFields({
    artist: "Opeth",
    title: "Still Life"
  });
  assert.deepEqual(challengeOnly, {
    draftId: null,
    draftRating: null,
    favTracks: [],
    memo: ""
  });
});

test("draft handoff tracker preserves draft on cancel and deletes exactly once on save", async () => {
  const tracker = core.createDraftHandoffTracker();
  const deletedIds = [];
  const mockDelete = async (id) => {
    deletedIds.push(id);
  };

  // Begin handoff and cancel -> 0 deletes
  tracker.begin("draft-cancel-1");
  assert.equal(tracker.getPendingId(), "draft-cancel-1");
  tracker.cancel();
  assert.equal(tracker.getPendingId(), null);
  await tracker.completeAndDelete(mockDelete);
  assert.deepEqual(deletedIds, []);

  // Begin handoff and save -> deletes once and clears
  tracker.begin("draft-save-2");
  const didDelete = await tracker.completeAndDelete(mockDelete);
  assert.equal(didDelete, true);
  assert.deepEqual(deletedIds, ["draft-save-2"]);
  assert.equal(tracker.getPendingId(), null);

  // Subsequent save without draft_id -> 0 extra deletes
  const didDeleteAgain = await tracker.completeAndDelete(mockDelete);
  assert.equal(didDeleteAgain, false);
  assert.deepEqual(deletedIds, ["draft-save-2"]);
});
