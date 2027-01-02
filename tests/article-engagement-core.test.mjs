import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const Eng = require("../assets/js/article-engagement-core.js");

test("ARTICLE_REACTIONS exposes the 6 approved Style B 16x16 pixel emoticons", () => {
  const keys = Eng.ARTICLE_REACTIONS.map((r) => r.key);
  assert.deepEqual(keys, ["loved", "good_read", "real", "moved", "put_me_on", "food_for_thought"]);
  assert.deepEqual(
    Eng.ARTICLE_REACTIONS.map((r) => r.label),
    ["Loved it", "Good read", "Real", "Moved", "Put me on", "Food for thought"]
  );

  for (const key of keys) {
    assert.equal(Eng.isValidReactionKey(key), true);
    const svg = Eng.renderPixelEmoteSvg(key, 17);
    assert.match(svg, /<svg[^>]+viewBox="0 0 16 16"[^>]+shape-rendering="crispEdges"/);
    assert.match(svg, /<rect /);
  }
  assert.equal(Eng.isValidReactionKey("invalid_key"), false);
});

test("sanitizeSignerName and sanitizeAuthorUrl strip links/HTML and normalize safe URLs", () => {
  assert.equal(Eng.sanitizeSignerName("  maya   "), "maya");
  assert.equal(Eng.sanitizeSignerName("https://spam.example"), "");
  assert.equal(Eng.sanitizeSignerName("www.spam.com"), "");
  assert.equal(Eng.sanitizeSignerName("<b>hi</b>"), "bhi/b");
  assert.equal(Eng.sanitizeSignerName("a".repeat(40)).length, 24);

  assert.equal(Eng.sanitizeAuthorUrl("maya.neocities.org"), "https://maya.neocities.org/");
  assert.equal(Eng.sanitizeAuthorUrl("https://kieran.blog/notes"), "https://kieran.blog/notes");
  assert.equal(Eng.sanitizeAuthorUrl("javascript:alert(1)"), null);
  assert.equal(Eng.sanitizeAuthorUrl("data:text/html,hi"), null);
  assert.equal(Eng.formatDisplayUrl("https://www.maya.neocities.org/blog/"), "maya.neocities.org/blog");
});

test("summarizeReactions counts per-key totals, separates AO3 signers from guests, and ignores invalid rows", () => {
  const res = Eng.summarizeReactions([
    { id: 1, reaction_key: "loved", signer_name: "maya", article_slug: "bftd2" },
    { id: 2, reaction_key: "loved", signer_name: null, article_slug: "bftd2" },
    { id: 3, reaction_key: "put_me_on", signer_name: "kieran", article_slug: "bftd2" },
    { id: 4, reaction_key: "food_for_thought", signer_name: "", article_slug: "bftd2" },
    { id: 5, reaction_key: "bogus", signer_name: "spam" }
  ]);
  assert.equal(res.total, 4);
  assert.equal(res.countsByKey.loved, 2);
  assert.equal(res.countsByKey.put_me_on, 1);
  assert.equal(res.countsByKey.food_for_thought, 1);
  assert.equal(res.guestCount, 2);
  assert.equal(res.signers.length, 2);
  assert.equal(res.signers[0].name, "maya");
  assert.equal(res.signers[1].name, "kieran");
});

test("groupCommentsWithReplies nests 1-level author replies and counts approved vs pending accurately", () => {
  const grouped = Eng.groupCommentsWithReplies([
    { id: 10, parent_id: null, author_name: "maya", comment_text: "Great piece", status: "approved", is_author: false },
    { id: 11, parent_id: 10, author_name: "Sosa", comment_text: "Thank you!", status: "approved", is_author: true },
    { id: 12, parent_id: null, author_name: "devon", comment_text: "Waiting mod", status: "pending", is_author: false }
  ]);
  assert.equal(grouped.totalApproved, 2);
  assert.equal(grouped.totalPending, 1);
  assert.equal(grouped.topLevel.length, 2);
  assert.equal(grouped.topLevel[0].replies.length, 1);
  assert.equal(grouped.topLevel[0].replies[0].is_author, true);
});

test("SQL 037, article.html, studio.html, and JS/CSS wiring follow security and UI invariants", () => {
  const sql = fs.readFileSync(path.join(ROOT, "sql/037_article_comments_and_reactions.sql"), "utf8");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.article_reactions/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.article_comments/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.upsert_article_reaction/);
  assert.match(sql, /ON CONFLICT ON CONSTRAINT uq_article_reactions_slug_visitor/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.remove_article_reaction/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION private\.enforce_article_comment_rate_limit/);
  assert.match(sql, /TO anon[\s\S]*USING \(status = 'approved'\)/);
  assert.match(sql, /\(SELECT private\.is_admin\(\)\)/);

  const articleHtml = fs.readFileSync(path.join(ROOT, "article.html"), "utf8");
  assert.match(articleHtml, /id="articleEngagementSection"/);
  assert.match(articleHtml, /article-engagement-core\.js\?v=/);

  const studioHtml = fs.readFileSync(path.join(ROOT, "studio.html"), "utf8");
  assert.match(studioHtml, /id="openCommentsInboxBtn"/);
  assert.match(studioHtml, /id="commentsInboxModal"/);
  assert.match(studioHtml, /article-engagement-core\.js\?v=/);

  const readerJs = fs.readFileSync(path.join(ROOT, "assets/js/article-reader.js"), "utf8");
  assert.match(readerJs, /async function mountArticleEngagement/);
  assert.doesNotMatch(readerJs, /✦\s*React to this/i, "RC-1A kicker must not include a symbol next to React to this essay");
});
