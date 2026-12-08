// Backfill side-by-side 360x360 WebP cover thumbnails into Cloudflare R2 ("covers/thumbs/<stem>.webp")
// Leaves every original in "covers/" untouched and skips animated .gif covers (e.g. Dariacore series).
//
// Usage:
//   node scripts/generate_r2_cover_thumbs.mjs                # backfill all missing covers across all tables
//   node scripts/generate_r2_cover_thumbs.mjs --only-top100  # backfill only top_albums covers first
//   node scripts/generate_r2_cover_thumbs.mjs --dry-run      # download + generate locally & report savings without uploading
//   node scripts/generate_r2_cover_thumbs.mjs --force        # regenerate even if remote thumb already exists

import fs from "node:fs";
import path from "node:path";
import { exec, execFile } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);
const execFileAsync = promisify(execFile);

const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";
const R2_PUBLIC_BASE = "https://assets.sosaspeaks.org";
const LEGACY_PREFIX = "https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/";
const R2_BUCKET = "sosaspeaks-media";
const CACHE_CONTROL = "public, max-age=31536000, immutable";

const WORK_DIR = path.resolve("r2-migration/thumbs-work");
const SRC_DIR = path.join(WORK_DIR, "originals");
const OUT_DIR = path.join(WORK_DIR, "webp");
const DONE_PATH = path.resolve("r2-migration/thumbs-uploaded.json");

const MAX_DIM = 360;
const WEBP_QUALITY = 82;
const DOWNLOAD_CONCURRENCY = 8;
const UPLOAD_CONCURRENCY = 4;

const args = new Set(process.argv.slice(2));
const ONLY_TOP100 = args.has("--only-top100");
const DRY_RUN = args.has("--dry-run");
const FORCE = args.has("--force");

fs.mkdirSync(SRC_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

function normalizeCoverUrl(raw) {
  let u = String(raw || "").trim();
  if (!u) return "";
  if (u.startsWith(LEGACY_PREFIX)) {
    const rest = u.slice(LEGACY_PREFIX.length);
    if (rest.startsWith("covers/")) u = `${R2_PUBLIC_BASE}/${rest}`;
  }
  return u;
}

function parseR2Cover(url) {
  const m = normalizeCoverUrl(url).match(/^https:\/\/assets\.sosaspeaks\.org\/covers\/([^/?#]+)$/i);
  if (!m) return null;
  const filename = m[1];
  const dotIdx = filename.lastIndexOf(".");
  const ext = dotIdx > 0 ? filename.slice(dotIdx + 1).toLowerCase() : "";
  const stem = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
  if (!stem) return null;
  return {
    filename,
    stem,
    ext,
    isGif: ext === "gif",
    origUrl: `${R2_PUBLIC_BASE}/covers/${filename}`,
    thumbKey: `covers/thumbs/${stem}.webp`,
    thumbUrl: `${R2_PUBLIC_BASE}/covers/thumbs/${stem}.webp`,
  };
}

async function fetchTableCoverUrls(table, column = "cover_url") {
  const all = [];
  let offset = 0;
  const pageSize = 1000;
  while (true) {
    const url = `${SUPABASE_URL}/rest/v1/${table}?select=${column}&${column}=not.is.null&limit=${pageSize}&offset=${offset}`;
    const res = await fetch(url, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    });
    if (!res.ok) throw new Error(`Supabase query failed on ${table} (HTTP ${res.status})`);
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) break;
    for (const r of rows) {
      if (r && r[column]) all.push(r[column]);
    }
    if (rows.length < pageSize) break;
    offset += pageSize;
  }
  return all;
}

async function runPool(items, concurrency, fn) {
  let idx = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length || 1) }, async () => {
      while (idx < items.length) {
        const cur = idx++;
        await fn(items[cur], cur);
      }
    })
  );
}

function q(val) {
  return `"${String(val).replace(/"/g, '\\"')}"`;
}

async function main() {
  const tables = ONLY_TOP100
    ? [["top_albums", "cover_url"]]
    : [
        ["top_albums", "cover_url"],
        ["spins", "cover_url"],
        ["challenge_backlog", "cover_url"],
        ["song_of_the_day", "cover_url"],
        ["top_artists", "top_album_cover"],
      ];

  console.log(`Discovering R2 cover URLs from ${tables.map((t) => t[0]).join(", ")}...`);
  const rawUrls = [];
  for (const [table, col] of tables) {
    try {
      const urls = await fetchTableCoverUrls(table, col);
      rawUrls.push(...urls);
    } catch (err) {
      console.warn(`Skipping ${table}: ${err.message}`);
    }
  }

  const byStem = new Map();
  let gifCount = 0;
  for (const u of rawUrls) {
    const parsed = parseR2Cover(u);
    if (!parsed) continue;
    if (parsed.isGif) {
      gifCount++;
      continue;
    }
    if (!byStem.has(parsed.stem)) {
      byStem.set(parsed.stem, parsed);
    }
  }

  const uniqueStatic = Array.from(byStem.values());
  console.log(`Found ${uniqueStatic.length} unique static R2 covers (skipped ${gifCount} animated .gif references).`);

  const doneSet = new Set(!FORCE && fs.existsSync(DONE_PATH) ? JSON.parse(fs.readFileSync(DONE_PATH, "utf8")) : []);
  const pending = [];

  await runPool(uniqueStatic, DOWNLOAD_CONCURRENCY, async (item) => {
    if (!FORCE && doneSet.has(item.thumbKey)) return;
    if (!FORCE) {
      try {
        const head = await fetch(item.thumbUrl, { method: "HEAD" });
        if (head.ok) {
          doneSet.add(item.thumbKey);
          return;
        }
      } catch {}
    }
    pending.push(item);
  });

  if (pending.length === 0) {
    console.log("All thumbnails already exist in R2. Nothing to do.");
    return;
  }

  console.log(`Downloading ${pending.length} original covers...`);
  let totalOrigBytes = 0;
  const downloaded = [];

  await runPool(pending, DOWNLOAD_CONCURRENCY, async (item) => {
    const srcPath = path.join(SRC_DIR, item.filename);
    const outPath = path.join(OUT_DIR, `${item.stem}.webp`);
    try {
      const res = await fetch(item.origUrl);
      if (!res.ok) {
        console.warn(`  [skip HTTP ${res.status}] ${item.filename}`);
        return;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      // Double-check magic bytes: skip any mislabeled animated GIF
      if (buf.length >= 6 && buf.slice(0, 6).toString("ascii").startsWith("GIF8")) {
        console.log(`  [skip GIF magic bytes] ${item.filename}`);
        return;
      }
      fs.writeFileSync(srcPath, buf);
      totalOrigBytes += buf.length;
      downloaded.push({ ...item, srcPath, outPath, origBytes: buf.length });
    } catch (err) {
      console.warn(`  [download error] ${item.filename}: ${err.message}`);
    }
  });

  if (downloaded.length === 0) {
    console.log("No covers downloaded.");
    return;
  }

  // Batch-convert via Python Pillow (handles EXIF orientation, RGBA, high-quality LANCZOS + WebP)
  const jobPath = path.join(WORK_DIR, "convert-jobs.json");
  fs.writeFileSync(jobPath, JSON.stringify(downloaded.map((d) => ({ src: d.srcPath, out: d.outPath }))));

  const pyScript = `
import json, sys
from PIL import Image, ImageOps

jobs = json.load(open(sys.argv[1], "r", encoding="utf-8"))
max_dim = int(sys.argv[2])
quality = int(sys.argv[3])
ok = 0
for job in jobs:
    try:
        with Image.open(job["src"]) as im:
            if getattr(im, "is_animated", False) and getattr(im, "n_frames", 1) > 1:
                continue
            im = ImageOps.exif_transpose(im)
            if im.mode not in ("RGB", "RGBA"):
                im = im.convert("RGBA" if "A" in im.getbands() else "RGB")
            im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
            im.save(job["out"], format="WEBP", quality=quality, method=6)
            ok += 1
    except Exception as e:
        print(f"WARN {job['src']}: {e}", file=sys.stderr)
print(f"Converted {ok}/{len(jobs)} thumbnails")
`;

  console.log(`Generating ${MAX_DIM}x${MAX_DIM} WebP (q=${WEBP_QUALITY}) thumbnails with Pillow...`);
  const { stdout, stderr } = await execFileAsync("python", ["-c", pyScript, jobPath, String(MAX_DIM), String(WEBP_QUALITY)], {
    maxBuffer: 10 * 1024 * 1024,
  });
  if (stdout.trim()) console.log(stdout.trim());
  if (stderr.trim()) console.warn(stderr.trim());

  const readyToUpload = downloaded.filter((d) => fs.existsSync(d.outPath));
  let totalThumbBytes = 0;
  for (const d of readyToUpload) {
    d.thumbBytes = fs.statSync(d.outPath).size;
    totalThumbBytes += d.thumbBytes;
  }

  const origMB = (totalOrigBytes / 1048576).toFixed(2);
  const thumbMB = (totalThumbBytes / 1048576).toFixed(2);
  const savedPct = totalOrigBytes > 0 ? (((totalOrigBytes - totalThumbBytes) / totalOrigBytes) * 100).toFixed(1) : "0.0";
  console.log(`Payload reduction: ${origMB} MB -> ${thumbMB} MB (${savedPct}% smaller across ${readyToUpload.length} covers).`);

  if (DRY_RUN) {
    console.log("--dry-run set; skipping R2 upload.");
    return;
  }

  console.log(`Uploading ${readyToUpload.length} thumbnails to R2 bucket "${R2_BUCKET}"...`);
  let uploadedCount = 0;
  let sinceSave = 0;

  await runPool(readyToUpload, UPLOAD_CONCURRENCY, async (item) => {
    const cmd = [
      "npx --no-install wrangler r2 object put",
      q(`${R2_BUCKET}/${item.thumbKey}`),
      `--file=${q(item.outPath)}`,
      `--content-type="image/webp"`,
      `--cache-control=${q(CACHE_CONTROL)}`,
      "--remote",
    ].join(" ");

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await execAsync(cmd, { maxBuffer: 10 * 1024 * 1024 });
        doneSet.add(item.thumbKey);
        uploadedCount++;
        sinceSave++;
        if (sinceSave >= 15 || uploadedCount === readyToUpload.length) {
          sinceSave = 0;
          fs.writeFileSync(DONE_PATH, JSON.stringify([...doneSet], null, 2));
          console.log(`Uploaded ${uploadedCount}/${readyToUpload.length}`);
        }
        return;
      } catch (err) {
        if (attempt === 3) {
          throw new Error(`Upload failed for ${item.thumbKey}: ${err.stderr || err.message}`);
        }
        await new Promise((r) => setTimeout(r, 1500 * attempt));
      }
    }
  });

  fs.writeFileSync(DONE_PATH, JSON.stringify([...doneSet], null, 2));
  console.log(`Done! Uploaded ${uploadedCount} WebP thumbnails to R2 (${origMB} MB -> ${thumbMB} MB, -${savedPct}%).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
