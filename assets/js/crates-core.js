/**
 * ============================================================================
 * CratesCore — Pure UMD Core Logic for SosaSpins 7" Crates (crates.html)
 * Zero-build ES6+ module exporting window.CratesCore (browser) & module.exports (Node).
 * Centralizes RYM-style parent crates, seeded mapping for existing SosaSpins DB genres,
 * shelf aggregation, subgenre/status filtering, Jukebox randomization, and LP promotion.
 * ============================================================================
 */
(function initCratesCore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CratesCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : this, function buildCratesCore() {
  "use strict";

  const TRIAGE_STATUSES = Object.freeze([
    { id: "unplayed", label: "Unplayed", shortLabel: "Unplayed", tone: "slate" },
    { id: "keep", label: "Keep 45", shortLabel: "Keep 45", tone: "emerald" },
    { id: "promote_lp", label: "Promote to LP", shortLabel: "Promote LP", tone: "sky" },
    { id: "pass", label: "Pass", shortLabel: "Pass", tone: "rose" }
  ]);

  const VALID_STATUS_SET = new Set(TRIAGE_STATUSES.map((s) => s.id));

  /**
   * RateYourMusic-inspired top-level parent crates.
   * Keeps distinct lineages separated (Punk / Post-Punk / Hardcore, R&B / Soul / Funk,
   * Electronic / Dance, Ambient / Experimental / Industrial / Noise, etc.).
   */
  const RYM_PARENT_CRATES = Object.freeze([
    { id: "Hip Hop", slug: "hip-hop", accent: "#f59e0b", tint: "rgba(245, 158, 11, 0.22)", labelColor: "#d97706", code: "HH" },
    { id: "Electronic", slug: "electronic", accent: "#06b6d4", tint: "rgba(6, 182, 212, 0.22)", labelColor: "#0891b2", code: "EL" },
    { id: "Dance", slug: "dance", accent: "#ec4899", tint: "rgba(236, 72, 153, 0.22)", labelColor: "#db2777", code: "DN" },
    { id: "Pop", slug: "pop", accent: "#38bdf8", tint: "rgba(56, 189, 248, 0.22)", labelColor: "#0284c7", code: "PP" },
    { id: "Rock", slug: "rock", accent: "#ef4444", tint: "rgba(239, 68, 68, 0.22)", labelColor: "#dc2626", code: "RK" },
    { id: "Punk", slug: "punk", accent: "#f97316", tint: "rgba(249, 115, 22, 0.24)", labelColor: "#ea580c", code: "PK" },
    { id: "Post-Punk", slug: "post-punk", accent: "#6366f1", tint: "rgba(99, 102, 241, 0.22)", labelColor: "#4f46e5", code: "PPK" },
    { id: "Hardcore", slug: "hardcore", accent: "#dc2626", tint: "rgba(220, 38, 38, 0.24)", labelColor: "#b91c1c", code: "HC" },
    { id: "Metal", slug: "metal", accent: "#64748b", tint: "rgba(100, 116, 139, 0.24)", labelColor: "#475569", code: "MT" },
    { id: "R&B", slug: "rnb", accent: "#a855f7", tint: "rgba(168, 85, 247, 0.22)", labelColor: "#9333ea", code: "RB" },
    { id: "Soul", slug: "soul", accent: "#d97706", tint: "rgba(217, 119, 6, 0.24)", labelColor: "#b45309", code: "SL" },
    { id: "Funk", slug: "funk", accent: "#eab308", tint: "rgba(234, 179, 8, 0.24)", labelColor: "#ca8a04", code: "FK" },
    { id: "Jazz", slug: "jazz", accent: "#0ea5e9", tint: "rgba(14, 165, 233, 0.22)", labelColor: "#0369a1", code: "JZ" },
    { id: "Blues", slug: "blues", accent: "#2563eb", tint: "rgba(37, 99, 235, 0.22)", labelColor: "#1d4ed8", code: "BL" },
    { id: "Folk", slug: "folk", accent: "#16a34a", tint: "rgba(22, 163, 74, 0.22)", labelColor: "#15803d", code: "FL" },
    { id: "Singer-Songwriter", slug: "singer-songwriter", accent: "#10b981", tint: "rgba(16, 185, 129, 0.22)", labelColor: "#059669", code: "SS" },
    { id: "Country", slug: "country", accent: "#b45309", tint: "rgba(180, 83, 9, 0.22)", labelColor: "#92400e", code: "CT" },
    { id: "Psychedelia", slug: "psychedelia", accent: "#c026d3", tint: "rgba(192, 38, 211, 0.22)", labelColor: "#a21caf", code: "PS" },
    { id: "Ambient", slug: "ambient", accent: "#14b8a6", tint: "rgba(20, 184, 166, 0.22)", labelColor: "#0d9488", code: "AM" },
    { id: "Experimental", slug: "experimental", accent: "#8b5cf6", tint: "rgba(139, 92, 246, 0.22)", labelColor: "#7c3aed", code: "EX" },
    { id: "Industrial", slug: "industrial", accent: "#52525b", tint: "rgba(82, 82, 91, 0.26)", labelColor: "#3f3f46", code: "IN" },
    { id: "Noise", slug: "noise", accent: "#e11d48", tint: "rgba(225, 29, 72, 0.24)", labelColor: "#be123c", code: "NS" },
    { id: "Classical", slug: "classical", accent: "#0284c7", tint: "rgba(2, 132, 199, 0.20)", labelColor: "#0369a1", code: "CL" },
    { id: "New Age", slug: "new-age", accent: "#2dd4bf", tint: "rgba(45, 212, 191, 0.22)", labelColor: "#0f766e", code: "NA" },
    { id: "Reggae / Dub", slug: "reggae-dub", accent: "#22c55e", tint: "rgba(34, 197, 94, 0.22)", labelColor: "#15803d", code: "RD" },
    { id: "Regional / Global", slug: "regional-global", accent: "#f43f5e", tint: "rgba(244, 63, 94, 0.22)", labelColor: "#e11d48", code: "RG" },
    { id: "Soundtrack / Stage", slug: "soundtrack-stage", accent: "#3b82f6", tint: "rgba(59, 130, 246, 0.22)", labelColor: "#2563eb", code: "ST" },
    { id: "Spoken Word", slug: "spoken-word", accent: "#78716c", tint: "rgba(120, 113, 108, 0.22)", labelColor: "#57534e", code: "SW" },
    { id: "Gospel", slug: "gospel", accent: "#ca8a04", tint: "rgba(202, 138, 4, 0.22)", labelColor: "#a16207", code: "GP" }
  ]);

  const UNFILED_CRATE = Object.freeze({
    id: "Unfiled",
    slug: "unfiled",
    accent: "#94a3b8",
    tint: "rgba(148, 163, 184, 0.22)",
    labelColor: "#64748b",
    code: "??"
  });

  const CRATE_META_BY_ID = new Map(RYM_PARENT_CRATES.map((c) => [c.id, c]));
  CRATE_META_BY_ID.set(UNFILED_CRATE.id, UNFILED_CRATE);

  /**
   * Seeded parent-child mappings covering all 578 existing genres in SosaSpins DB
   * (spins + challenge_backlog). Grouped by RYM parent crate for clarity & maintainability.
   * Rows in Supabase `public.genre_parents` override or extend this map dynamically.
   */
  const SEEDED_GENRES_BY_PARENT = Object.freeze({
    "Hip Hop": [
      "Abstract Hip Hop", "Ambient Plugg", "Beatboxing", "Boom Bap", "Chicago Drill",
      "Chipmunk Soul", "Chopped and Screwed", "Chopper", "Christian Hip Hop", "Cloud Rap",
      "Coke Rap", "Comedy Rap", "Conscious Hip Hop", "Crunk", "Dark Plugg", "Dirty South",
      "Drill", "Drumless", "Electro Hop", "Emo Rap", "Experimental Hip Hop", "Frat Rap",
      "Free Car Music", "Futuristic Swag", "G-Funk", "Gangsta Rap", "Grime",
      "Hardcore Hip Hop", "Hip Hop", "Horrorcore", "Hyphy", "Industrial Hip Hop",
      "Instrumental Hip Hop", "Jazz Rap", "Jerk", "Jersey Club Rap", "Lo-Fi Hip Hop",
      "Lowend", "Mafioso Rap", "Memphis Rap", "Mobb Music", "Nerdcore Hip Hop",
      "No Melody", "Philly Drill", "Phonk", "Pimp Rap", "Plugg", "PluggnB",
      "Political Hip Hop", "Pop Rap", "Rage", "Rare Phonk", "Regalia", "Road Rap",
      "Scam Rap", "Sexy Drill", "Snap", "Stoner Rap", "Terror Plugg", "Trap",
      "Tread", "Turntablism"
    ],
    "Electronic": [
      "Barber Beats", "Bitpop", "Breakcore", "Broken Transmission", "Chillout",
      "Chillwave", "Dariacore", "Deconstructed Club", "Digicore", "Downtempo",
      "Drill and Bass", "Dungeon Synth", "Eccojams", "Electronic", "Folktronica",
      "Future Bass", "Glitch", "Glitch Hop", "Glitch Hop [EDM]", "HexD", "Horror Synth",
      "IDM", "Indietronica", "Kawaii Future Bass", "Mashcore", "Mashup", "Melodic Bass",
      "Midtempo Bass", "Minimal Synth", "Moogsploitation", "Nightcore",
      "Progressive Electronic", "Sequence & Tracker", "Sigilkore", "Skweee", "Synthwave",
      "Trip Hop", "Vapor", "Vaportrap", "Vaporwave", "Wave", "Winter Synth",
      "Witch House", "Wonky", "YTPMV"
    ],
    "Dance": [
      "2-Step", "Acid Breaks", "Acid House", "Acid Techno", "Acid Trance", "Acidcore",
      "Afro House", "Alternative Dance", "Ambient House", "Ambient Techno",
      "Atlanta Bass", "Atmospheric Drum and Bass", "Ballroom", "Baltimore Club",
      "Bass House", "Big Beat", "Brazilian Bass", "Breakbeat", "Brostep", "Complextro",
      "Deep House", "Detroit Techno", "Disco", "Diva House", "Drum and Bass",
      "East Coast Club", "Electro", "Electro House", "Electro Swing", "Electro Trance",
      "Electro-Disco", "Electronic Dance Music", "Euro House", "Euro Trance",
      "Euro-Disco", "Festival Progressive House", "Fidget House", "Footwork",
      "Footwork Jungle", "Forest Psytrance", "Freeform Hardcore", "Freestyle",
      "French Electro", "French House", "Frenchcore", "Full-On Psytrance",
      "Funky House", "Future House", "Futurepop", "Gabber", "Garage House", "Ghettotech",
      "Hands Up", "Happy Hardcore", "Hard Dance", "Hard Drum", "Hard Trance",
      "Hardcore Breaks", "Hardcore [EDM]", "Hardstyle", "Hardtek", "Hi-NRG",
      "Hi-Tech Psytrance", "Hip House", "House", "Hybrid Trap", "Industrial Hardcore",
      "Industrial Techno", "Jersey Club", "Juke", "Jungle", "Latin Electronic",
      "Liquid Drum and Bass", "Miami Bass", "Moombahton", "Mutant Disco", "Neoperreo",
      "Nerdcore Techno", "New Rave", "Nu Style Gabber", "Nu-Disco", "Philly Club",
      "Post-Dubstep", "Progressive House", "Progressive Psytrance", "Psystyle",
      "Psytrance", "Rawphoric", "Rawstyle", "Riddim", "Speed House", "Speedcore",
      "Suomisaundi", "Tearout", "Tech Trance", "Techno", "Trance", "Trap [EDM]",
      "Tribal House", "UK Bass", "UK Funky", "UK Garage", "UK Hardcore",
      "Uplifting Trance", "Uptempo Hardcore", "Vocal Trance", "Xtra Raw"
    ],
    "Pop": [
      "A cappella", "Adult Contemporary", "Alt-Pop", "Alternative Idol", "Ambient Pop",
      "Art Pop", "Baroque Pop", "Bedroom Pop", "Brill Building", "Bubblegum",
      "Bubblegum Bass", "C86", "Chamber Pop", "Children's Music", "Christmas Music",
      "City Pop", "Cocktail Nation", "Contemporary A Cappella", "Dance-Pop", "Dream Pop",
      "Easy Listening", "Educational Music", "Electroclash", "Electropop", "Europop",
      "Exotica", "Folk Pop", "French Pop", "Glitch Pop", "Halloween Music", "Hyperpop",
      "Hypnagogic Pop", "Indie Pop", "J-Pop", "Jangle Pop", "Jingles", "K-Pop",
      "Kayōkyoku", "Latin Pop", "Lounge", "Math Pop", "Musical Comedy", "Musical Parody",
      "New Pop", "Noise Pop", "Novelty", "Operatic Pop", "Pop", "Power Pop",
      "Progressive Pop", "Shibuya-kei", "Sophisti-Pop", "Space Age Pop", "Spy Music",
      "Standards", "Sunshine Pop", "Synthpop", "Teen Pop", "Traditional Pop", "Twee Pop",
      "Yé-yé"
    ],
    "Rock": [
      "AOR", "Acoustic Rock", "Alternative Rock", "Art Rock", "Asian Rock", "Avant-Prog",
      "Baggy", "Big Music", "Britpop", "Brutal Prog", "Christian Rock", "Comedy Rock",
      "Experimental Rock", "Folk Rock", "Funk Rock", "Garage Rock", "Garage Rock Revival",
      "Geek Rock", "Glam Rock", "Grunge", "Hard Rock", "Indie Rock", "Indie Surf",
      "Krautrock", "Latin Rock", "Machine Rock", "Math Rock", "Noise Rock", "Piano Rock",
      "Pigfuck", "Pop Rock", "Post-Britpop", "Post-Grunge", "Post-Rock",
      "Progressive Rock", "Rap Rock", "Rock", "Rock Opera", "Shitgaze", "Shoegaze",
      "Slacker Rock", "Slowcore", "Soft Rock", "Space Rock Revival", "Stoner Rock",
      "Surf Rock", "Symphonic Prog", "Yacht Rock"
    ],
    "Punk": [
      "Anarcho-Punk", "Cuddlecore", "Emo", "Emo-Pop", "Folk Punk", "Garage Punk",
      "Glam Punk", "Horror Punk", "Midwest Emo", "Neon Pop Punk", "Pop Punk", "Punk",
      "Punk Blues", "Punk Rock", "Skate Punk", "Surf Punk", "Synth Punk"
    ],
    "Post-Punk": [
      "Coldwave", "Dance-Punk", "Dance-Punk Revival", "Darkwave", "Ethereal Wave",
      "Gothic Rock", "Minimal Wave", "Neoclassical Darkwave", "New Wave", "Post-Punk",
      "Post-Punk Revival"
    ],
    "Hardcore": [
      "Crossover Thrash", "Deathcore", "Digital Hardcore", "Emocore", "Grindcore",
      "Hardcore", "Hardcore Punk", "Mall Screamo", "Mathcore", "Melodic Hardcore",
      "Melodic Metalcore", "Metalcore", "Noisecore", "Post-Hardcore", "Sass", "Screamo",
      "Swancore"
    ],
    "Metal": [
      "Alternative Metal", "Atmospheric Black Metal", "Atmospheric Sludge Metal",
      "Avant-Garde Metal", "Black Metal", "Blackgaze", "Brutal Death Metal", "DSBM",
      "Death Metal", "Djent", "Drone Metal", "Folk Metal", "Funk Metal", "Groove Metal",
      "Heavy Metal", "Industrial Metal", "Kawaii Metal", "Melodic Black Metal",
      "Melodic Death Metal", "Metal", "Nu Metal", "Post-Metal", "Power Metal",
      "Progressive Metal", "Rap Metal", "Speed Metal", "Stoner Metal",
      "Technical Death Metal", "Technical Thrash Metal", "Thrash Metal", "Trance Metal",
      "Trap Metal"
    ],
    "R&B": [
      "Alternative R&B", "Contemporary R&B", "New Jack Swing", "R&B", "Rhythm & Blues",
      "Trap Soul"
    ],
    "Soul": [
      "Deep Soul", "Hip Hop Soul", "Neo-Soul", "Pop Soul", "Progressive Soul",
      "Psychedelic Soul", "Samba Soul", "Smooth Soul", "Soul", "Southern Soul",
      "UK Street Soul"
    ],
    "Funk": [
      "Boogie", "Deep Funk", "Funk", "Funktronica", "P-Funk", "Synth Funk"
    ],
    "Jazz": [
      "Acid Jazz", "Avant-Garde Jazz", "Big Band", "Bop", "Cool Jazz", "Crime Jazz",
      "Dark Jazz", "Digital Fusion", "Experimental Big Band", "Free Jazz", "Hard Bop",
      "Indo Jazz", "Jazz", "Jazz Fusion", "Jazz Pop", "Jazz-Funk", "Jazz-Rock",
      "Latin Jazz", "Modal Jazz", "New Jazz", "Nu Jazz", "Post-Bop", "Smooth Jazz",
      "Soul Jazz", "Spiritual Jazz", "Vocal Jazz"
    ],
    "Blues": [
      "Blues", "Blues Rock"
    ],
    "Folk": [
      "Anti-Folk", "Avant-Folk", "Brazilian Folk Music", "Chamber Folk",
      "Chukchi Folk Music", "Contemporary Folk", "Country Folk", "Dark Folk",
      "European Folk Music", "Folk", "Freak Folk", "Free Folk", "Icelandic Folk Music",
      "Indie Folk", "Loner Folk", "Neo-Acoustic", "Neo-Medieval Folk",
      "Progressive Folk", "Psychedelic Folk", "Romani Folk Music", "Stomp and Holler",
      "Work Song", "Wyrd Folk", "Yodeling"
    ],
    "Singer-Songwriter": [
      "Singer-Songwriter"
    ],
    "Country": [
      "Alt-Country", "Americana", "Country", "Country Pop", "Countrypolitan",
      "Neo-Traditionalist Country"
    ],
    "Psychedelia": [
      "Acid Rock", "Neo-Psychedelia", "Psychedelia", "Psychedelic Pop",
      "Psychedelic Rock", "Xian Psych"
    ],
    "Ambient": [
      "Ambient", "Ambient Dub", "Black Ambient", "Dark Ambient", "Drone", "Illbient",
      "Ritual Ambient", "Space Ambient", "Tribal Ambient"
    ],
    "Experimental": [
      "Electroacoustic", "Epic Collage", "Experimental", "Field Recording",
      "Free Improvisation", "Musique concrète", "Plunderphonics", "Sound Collage",
      "Tape Music"
    ],
    "Industrial": [
      "Death Industrial", "EBM", "Electro-Industrial", "Industrial", "Industrial Rock",
      "Post-Industrial", "Power Noise"
    ],
    "Noise": [
      "Harsh Noise Wall", "Noise", "Vapornoise"
    ],
    "Classical": [
      "British Brass Band", "Chamber Music", "Choral", "Cinematic Classical", "Classical",
      "Classical Crossover", "Fanfare", "Hindustani Classical Music", "March",
      "Minimalism", "Modern Classical", "New Music", "Orchestral Music",
      "Post-Minimalism", "South Asian Classical Music"
    ],
    "New Age": [
      "Celtic New Age", "New Age"
    ],
    "Reggae / Dub": [
      "Dancehall", "Dub", "Pop Reggae", "Reggae", "Reggae / Dub", "Reggae Rock"
    ],
    "Regional / Global": [
      "Afrobeat", "Afrobeats", "Al-Jadīd", "Arabic Pop", "Bachata", "Bolero",
      "Bolero son", "Bossa nova", "Dabke", "Danzón", "Descarga", "Flamenco nuevo",
      "Funk brasileiro", "Guajira", "Haitian Vodou Drumming", "Inuit Vocal Games",
      "Kuduro", "MPB", "Mahraganat", "Modern Laika", "Muzika mizrahit",
      "Mūsīqā lubnāniyya", "Noh", "Salsa dura", "Samba-rock", "Son cubano",
      "Tamborzão", "Worldbeat"
    ],
    "Soundtrack / Stage": [
      "Cabaret", "Dark Cabaret", "Film Score", "Film Soundtrack", "Music Hall", "Revue",
      "Show Tunes", "Television Music", "Video Game Music"
    ],
    "Spoken Word": [
      "ASMR", "Bird Sounds", "Interview", "Jazz Poetry", "Nature Recordings", "Poetry",
      "Radio Broadcast Recordings", "Sketch Comedy", "Sound Effects", "Spoken Word"
    ],
    "Gospel": [
      "Black Gospel", "CCM", "Gospel", "Spiritual", "Traditional Black Gospel", "Urban Contemporary Gospel"
    ]
  });

  /**
   * Multi-level intermediate parent edges (child -> immediate parent subgenre).
   * Combined with SEEDED_GENRES_BY_PARENT, this builds a true multi-level RYM
   * lineage tree (e.g. Hip Hop -> Trap -> Plugg -> Dark Plugg;
   * Gospel -> Black Gospel -> Traditional Black Gospel;
   * Rock -> Alternative Rock -> Shoegaze -> Shitgaze).
   * Top-level wooden crates resolve cleanly by walking up to the root crate.
   */
  const SEEDED_SUBGENRE_PARENTS = Object.freeze({
    // Hip Hop multi-level tree
    "Plugg": "Trap",
    "Dark Plugg": "Plugg",
    "Ambient Plugg": "Plugg",
    "Terror Plugg": "Plugg",
    "PluggnB": "Plugg",
    "Rage": "Trap",
    "Tread": "Trap",
    "No Melody": "Trap",
    "Chicago Drill": "Drill",
    "Philly Drill": "Drill",
    "Sexy Drill": "Drill",
    "Industrial Hip Hop": "Experimental Hip Hop",
    "Abstract Hip Hop": "Experimental Hip Hop",
    "Cloud Rap": "Experimental Hip Hop",
    "Drumless": "Boom Bap",
    "Jazz Rap": "Boom Bap",
    "Gangsta Rap": "Hardcore Hip Hop",
    "G-Funk": "Gangsta Rap",
    "Mafioso Rap": "Gangsta Rap",
    "Coke Rap": "Gangsta Rap",
    "Memphis Rap": "Hardcore Hip Hop",
    "Horrorcore": "Hardcore Hip Hop",
    "Phonk": "Memphis Rap",
    "Rare Phonk": "Phonk",
    "Mobb Music": "Gangsta Rap",
    "Hyphy": "West Coast Hip Hop",
    "Dirty South": "Trap",
    "Crunk": "Dirty South",
    "Snap": "Crunk",
    "Chopped and Screwed": "Dirty South",
    "Jersey Club Rap": "Pop Rap",
    "Emo Rap": "Cloud Rap",
    "Chipmunk Soul": "Boom Bap",
    "Instrumental Hip Hop": "Abstract Hip Hop",
    "Lo-Fi Hip Hop": "Instrumental Hip Hop",
    "Political Hip Hop": "Conscious Hip Hop",
    "Scam Rap": "Trap",
    "Free Car Music": "Drill",
    "Jerk": "Experimental Hip Hop",

    // Electronic multi-level tree
    "Eccojams": "Vaporwave",
    "Vaportrap": "Vaporwave",
    "Barber Beats": "Vaporwave",
    "Broken Transmission": "Vaporwave",
    "Vapor": "Vaporwave",
    "Dariacore": "Digicore",
    "HexD": "Digicore",
    "Sigilkore": "Digicore",
    "Nightcore": "Digicore",
    "Drill and Bass": "IDM",
    "Breakcore": "IDM",
    "Mashcore": "Breakcore",
    "Glitch Hop": "Glitch",
    "Glitch Hop [EDM]": "Glitch",
    "Trip Hop": "Downtempo",
    "Chillout": "Downtempo",
    "Chillwave": "Downtempo",
    "Horror Synth": "Synthwave",
    "Winter Synth": "Dungeon Synth",
    "Kawaii Future Bass": "Future Bass",
    "Melodic Bass": "Future Bass",
    "Midtempo Bass": "Electronic",
    "Witch House": "Electronic",

    // Dance multi-level tree
    "Deep House": "House",
    "Electro House": "House",
    "Complextro": "Electro House",
    "Fidget House": "Electro House",
    "Bass House": "Electro House",
    "French House": "House",
    "Acid House": "House",
    "Ambient House": "House",
    "Afro House": "House",
    "Diva House": "House",
    "Euro House": "House",
    "Funky House": "House",
    "Future House": "House",
    "Garage House": "House",
    "Hip House": "House",
    "Progressive House": "House",
    "Festival Progressive House": "Progressive House",
    "Speed House": "Bass House",
    "Tribal House": "House",
    "Brazilian Bass": "Bass House",
    "Detroit Techno": "Techno",
    "Acid Techno": "Techno",
    "Ambient Techno": "Techno",
    "Industrial Techno": "Techno",
    "Hardtek": "Techno",
    "Nerdcore Techno": "Techno",
    "Acid Trance": "Trance",
    "Electro Trance": "Trance",
    "Euro Trance": "Trance",
    "Hard Trance": "Trance",
    "Tech Trance": "Trance",
    "Uplifting Trance": "Trance",
    "Vocal Trance": "Trance",
    "Psytrance": "Trance",
    "Forest Psytrance": "Psytrance",
    "Full-On Psytrance": "Psytrance",
    "Hi-Tech Psytrance": "Psytrance",
    "Progressive Psytrance": "Psytrance",
    "Suomisaundi": "Psytrance",
    "Atmospheric Drum and Bass": "Drum and Bass",
    "Liquid Drum and Bass": "Drum and Bass",
    "Jungle": "Drum and Bass",
    "Footwork Jungle": "Jungle",
    "Hardcore Breaks": "Breakbeat",
    "Acid Breaks": "Breakbeat",
    "Big Beat": "Breakbeat",
    "2-Step": "UK Garage",
    "UK Funky": "UK Garage",
    "UK Bass": "UK Garage",
    "Post-Dubstep": "UK Garage",
    "Brostep": "Post-Dubstep",
    "Riddim": "Brostep",
    "Tearout": "Brostep",
    "Hybrid Trap": "Trap [EDM]",
    "Gabber": "Hardcore [EDM]",
    "Nu Style Gabber": "Gabber",
    "Hardstyle": "Hardcore [EDM]",
    "Rawstyle": "Hardstyle",
    "Xtra Raw": "Rawstyle",
    "Rawphoric": "Hardstyle",
    "Psystyle": "Hardstyle",
    "Happy Hardcore": "Hardcore [EDM]",
    "UK Hardcore": "Happy Hardcore",
    "Freeform Hardcore": "UK Hardcore",
    "Frenchcore": "Gabber",
    "Industrial Hardcore": "Hardcore [EDM]",
    "Speedcore": "Hardcore [EDM]",
    "Uptempo Hardcore": "Hardcore [EDM]",
    "Acidcore": "Hardcore [EDM]",
    "Hands Up": "Hard Dance",
    "Nu-Disco": "Disco",
    "Electro-Disco": "Disco",
    "Euro-Disco": "Disco",
    "Hi-NRG": "Disco",
    "Mutant Disco": "Disco",
    "Juke": "Footwork",
    "Jersey Club": "East Coast Club",
    "Baltimore Club": "East Coast Club",
    "Philly Club": "East Coast Club",
    "Ghettotech": "Miami Bass",
    "Atlanta Bass": "Miami Bass",
    "New Rave": "Alternative Dance",

    // Pop multi-level tree
    "Electropop": "Synthpop",
    "Electroclash": "Synthpop",
    "Hyperpop": "Electropop",
    "Bubblegum Bass": "Hyperpop",
    "Dream Pop": "Indie Pop",
    "Bedroom Pop": "Indie Pop",
    "Twee Pop": "Indie Pop",
    "Jangle Pop": "Indie Pop",
    "Noise Pop": "Indie Pop",
    "C86": "Indie Pop",
    "Chamber Pop": "Art Pop",
    "Baroque Pop": "Art Pop",
    "Progressive Pop": "Art Pop",
    "Ambient Pop": "Art Pop",
    "Glitch Pop": "Art Pop",
    "Hypnagogic Pop": "Art Pop",
    "Sophisti-Pop": "Art Pop",
    "Alt-Pop": "Art Pop",
    "K-Pop": "Dance-Pop",
    "J-Pop": "Dance-Pop",
    "City Pop": "J-Pop",
    "Kayōkyoku": "J-Pop",
    "Alternative Idol": "J-Pop",
    "Shibuya-kei": "J-Pop",
    "Europop": "Dance-Pop",
    "Latin Pop": "Dance-Pop",
    "Bubblegum": "Pop",
    "Teen Pop": "Dance-Pop",
    "French Pop": "Pop",
    "Yé-yé": "French Pop",
    "Sunshine Pop": "Pop",
    "Brill Building": "Pop",
    "Space Age Pop": "Easy Listening",
    "Lounge": "Easy Listening",
    "Exotica": "Easy Listening",
    "Cocktail Nation": "Lounge",
    "Contemporary A Cappella": "A cappella",

    // Rock multi-level tree
    "Indie Rock": "Alternative Rock",
    "Slacker Rock": "Indie Rock",
    "Slowcore": "Indie Rock",
    "Math Rock": "Indie Rock",
    "Noise Rock": "Alternative Rock",
    "Shoegaze": "Alternative Rock",
    "Shitgaze": "Shoegaze",
    "Britpop": "Alternative Rock",
    "Post-Britpop": "Britpop",
    "Grunge": "Alternative Rock",
    "Post-Grunge": "Grunge",
    "Baggy": "Alternative Rock",
    "Geek Rock": "Alternative Rock",
    "Garage Rock Revival": "Indie Rock",
    "Post-Rock": "Experimental Rock",
    "Krautrock": "Experimental Rock",
    "Progressive Rock": "Art Rock",
    "Avant-Prog": "Progressive Rock",
    "Brutal Prog": "Avant-Prog",
    "Symphonic Prog": "Progressive Rock",
    "Rock Opera": "Art Rock",
    "Stoner Rock": "Hard Rock",
    "Glam Rock": "Hard Rock",
    "Power Pop": "Pop Rock",
    "Soft Rock": "Pop Rock",
    "Yacht Rock": "Soft Rock",
    "AOR": "Soft Rock",
    "Piano Rock": "Pop Rock",
    "Indie Surf": "Surf Rock",

    // Punk, Post-Punk & Hardcore multi-level trees
    "Pop Punk": "Punk Rock",
    "Neon Pop Punk": "Pop Punk",
    "Skate Punk": "Punk Rock",
    "Anarcho-Punk": "Punk Rock",
    "Garage Punk": "Punk Rock",
    "Glam Punk": "Punk Rock",
    "Horror Punk": "Punk Rock",
    "Folk Punk": "Punk Rock",
    "Surf Punk": "Punk Rock",
    "Synth Punk": "Punk Rock",
    "Punk Blues": "Punk Rock",
    "Midwest Emo": "Emo",
    "Emo-Pop": "Emo",
    "Darkwave": "Gothic Rock",
    "Coldwave": "Darkwave",
    "Ethereal Wave": "Darkwave",
    "Neoclassical Darkwave": "Darkwave",
    "Minimal Wave": "New Wave",
    "Dance-Punk Revival": "Dance-Punk",
    "Melodic Hardcore": "Hardcore Punk",
    "Crossover Thrash": "Hardcore Punk",
    "Grindcore": "Hardcore Punk",
    "Noisecore": "Grindcore",
    "Emocore": "Post-Hardcore",
    "Screamo": "Post-Hardcore",
    "Mall Screamo": "Screamo",
    "Sass": "Post-Hardcore",
    "Swancore": "Post-Hardcore",
    "Melodic Metalcore": "Metalcore",
    "Mathcore": "Metalcore",
    "Deathcore": "Metalcore",

    // Metal multi-level tree
    "Power Metal": "Heavy Metal",
    "Speed Metal": "Heavy Metal",
    "Thrash Metal": "Heavy Metal",
    "Technical Thrash Metal": "Thrash Metal",
    "Groove Metal": "Thrash Metal",
    "Melodic Death Metal": "Death Metal",
    "Technical Death Metal": "Death Metal",
    "Brutal Death Metal": "Death Metal",
    "Atmospheric Black Metal": "Black Metal",
    "Melodic Black Metal": "Black Metal",
    "DSBM": "Black Metal",
    "Blackgaze": "Black Metal",
    "Nu Metal": "Alternative Metal",
    "Rap Metal": "Alternative Metal",
    "Funk Metal": "Alternative Metal",
    "Industrial Metal": "Alternative Metal",
    "Trap Metal": "Nu Metal",
    "Kawaii Metal": "Alternative Metal",
    "Djent": "Progressive Metal",
    "Atmospheric Sludge Metal": "Post-Metal",
    "Drone Metal": "Stoner Metal",

    // R&B, Soul, Funk, Jazz, Folk, Ambient, Experimental, Industrial, Classical, Gospel
    "Alternative R&B": "Contemporary R&B",
    "Trap Soul": "Contemporary R&B",
    "New Jack Swing": "Contemporary R&B",
    "Hard Bop": "Bop",
    "Post-Bop": "Bop",
    "Cool Jazz": "Bop",
    "Modal Jazz": "Bop",
    "Free Jazz": "Avant-Garde Jazz",
    "Spiritual Jazz": "Avant-Garde Jazz",
    "Dark Jazz": "Avant-Garde Jazz",
    "Jazz-Rock": "Jazz Fusion",
    "Jazz-Funk": "Jazz Fusion",
    "Acid Jazz": "Jazz-Funk",
    "Nu Jazz": "Jazz Fusion",
    "Smooth Jazz": "Jazz Fusion",
    "Soul Jazz": "Hard Bop",
    "Digital Fusion": "Jazz Fusion",
    "Experimental Big Band": "Big Band",
    "Indie Folk": "Contemporary Folk",
    "Chamber Folk": "Contemporary Folk",
    "Free Folk": "Avant-Folk",
    "Freak Folk": "Psychedelic Folk",
    "Wyrd Folk": "Avant-Folk",
    "Acid Rock": "Psychedelic Rock",
    "Black Ambient": "Dark Ambient",
    "Ritual Ambient": "Dark Ambient",
    "Sound Collage": "Plunderphonics",
    "Epic Collage": "Sound Collage",
    "Tape Music": "Musique concrète",
    "Electro-Industrial": "Post-Industrial",
    "EBM": "Electro-Industrial",
    "Death Industrial": "Post-Industrial",
    "Power Noise": "Post-Industrial",
    "Harsh Noise Wall": "Noise",
    "Minimalism": "Modern Classical",
    "Post-Minimalism": "Minimalism",
    "Traditional Black Gospel": "Black Gospel",
    "Urban Contemporary Gospel": "Black Gospel"
  });

  function normalizeGenreKey(raw) {
    return String(raw || "").trim().toLowerCase();
  }

  const ROOT_CRATE_KEY_SET = new Set(RYM_PARENT_CRATES.map((c) => normalizeGenreKey(c.id)));

  /**
   * Builds a normalized Map<lowercaseGenre, { genre, parent_crate, source }>
   * where `parent_crate` stores the IMMEDIATE parent genre (which may be either
   * a top-level RYM crate OR an intermediate subgenre like "Trap", "House",
   * "Alternative Rock", or "Black Gospel").
   * Walking up `resolveGenreLineage()` yields the full multi-level RYM path
   * AND the top-level wooden crate root!
   */
  function buildGenreParentMap(remoteRows = [], { includeDefaults = true } = {}) {
    const map = new Map();
    if (includeDefaults) {
      // 1. Top-level RYM parent crates map to themselves as roots
      for (const crate of RYM_PARENT_CRATES) {
        const key = normalizeGenreKey(crate.id);
        map.set(key, { genre: crate.id, parent_crate: crate.id, source: "seed" });
      }
      // 2. Flat crate assignment baseline for all 578+ DB genres
      for (const [parentCrate, genreList] of Object.entries(SEEDED_GENRES_BY_PARENT)) {
        for (const genre of genreList) {
          const key = normalizeGenreKey(genre);
          if (!key) continue;
          map.set(key, { genre, parent_crate: parentCrate, source: "seed" });
        }
      }
      // 3. Apply multi-level intermediate parent edges (child -> intermediate parent)
      for (const [childGenre, immediateParent] of Object.entries(SEEDED_SUBGENRE_PARENTS)) {
        const key = normalizeGenreKey(childGenre);
        const parentKey = normalizeGenreKey(immediateParent);
        if (!key || !parentKey || key === parentKey) continue;
        // Only link if the parent itself resolves into our hierarchy (avoid dangling roots)
        if (map.has(parentKey)) {
          map.set(key, { genre: childGenre, parent_crate: immediateParent, source: "seed" });
        }
      }
    }
    if (Array.isArray(remoteRows)) {
      for (const row of remoteRows) {
        if (!row) continue;
        const genre = String(row.genre || "").trim();
        const parent = String(row.parent_crate || "").trim();
        const key = normalizeGenreKey(genre);
        if (!key || !parent) continue;
        map.set(key, { genre, parent_crate: parent, source: "db" });
      }
    }
    return map;
  }

  const DEFAULT_GENRE_PARENT_MAP = buildGenreParentMap([]);

  function getMapEntry(genre, genreParentMap = DEFAULT_GENRE_PARENT_MAP) {
    const key = normalizeGenreKey(genre);
    if (!key) return null;
    if (genreParentMap instanceof Map) {
      return genreParentMap.get(key) || null;
    }
    if (genreParentMap && typeof genreParentMap === "object") {
      const hit = genreParentMap[key] || genreParentMap[String(genre).trim()];
      if (!hit) return null;
      return typeof hit === "string" ? { genre: String(genre).trim(), parent_crate: hit } : hit;
    }
    return null;
  }

  /**
   * Returns the IMMEDIATE parent of a genre (e.g. "Dark Plugg" -> "Plugg",
   * "Traditional Black Gospel" -> "Black Gospel", "Hip Hop" -> "Hip Hop").
   */
  function getImmediateParent(genre, genreParentMap = DEFAULT_GENRE_PARENT_MAP) {
    const entry = getMapEntry(genre, genreParentMap);
    return entry ? entry.parent_crate : null;
  }

  /**
   * Walks up the multi-level parent chain with cycle protection.
   * Returns an ordered array from top-level crate root down to the genre:
   * e.g. ["Hip Hop", "Trap", "Plugg", "Dark Plugg"].
   * Returns [] if the genre is completely unmapped.
   */
  function resolveGenreLineage(genre, genreParentMap = DEFAULT_GENRE_PARENT_MAP) {
    const clean = String(genre || "").trim();
    const startEntry = getMapEntry(clean, genreParentMap);
    if (!startEntry) return [];

    const chain = [startEntry.genre || clean];
    const visited = new Set([normalizeGenreKey(startEntry.genre || clean)]);
    let currParent = startEntry.parent_crate;

    for (let depth = 0; depth < 12; depth++) {
      if (!currParent) break;
      const pKey = normalizeGenreKey(currParent);
      if (!pKey || visited.has(pKey)) break;
      visited.add(pKey);

      const parentEntry = getMapEntry(currParent, genreParentMap);
      const displayName = parentEntry ? parentEntry.genre : currParent;
      chain.unshift(displayName);

      // Stop once we reach a canonical top-level RYM crate root or a self-parenting root
      if (ROOT_CRATE_KEY_SET.has(pKey)) break;
      if (!parentEntry || normalizeGenreKey(parentEntry.parent_crate) === pKey) break;
      currParent = parentEntry.parent_crate;
    }

    return chain;
  }

  /**
   * Resolves the TOP-LEVEL RYM parent crate for any genre at any depth
   * (e.g. "Dark Plugg" -> "Hip Hop", "Traditional Black Gospel" -> "Gospel").
   */
  function getParentCrateForGenre(genre, genreParentMap = DEFAULT_GENRE_PARENT_MAP) {
    const lineage = resolveGenreLineage(genre, genreParentMap);
    if (!lineage.length) return null;
    return lineage[0];
  }

  /**
   * Checks whether assigning `childGenre -> proposedParent` would create a cycle.
   */
  function wouldCreateCycle(childGenre, proposedParent, genreParentMap = DEFAULT_GENRE_PARENT_MAP) {
    const childKey = normalizeGenreKey(childGenre);
    const propKey = normalizeGenreKey(proposedParent);
    if (!childKey || !propKey) return false;
    if (childKey === propKey) return !ROOT_CRATE_KEY_SET.has(childKey);

    const visited = new Set([childKey]);
    let curr = proposedParent;
    for (let depth = 0; depth < 14; depth++) {
      const k = normalizeGenreKey(curr);
      if (!k) return false;
      if (visited.has(k)) return true;
      visited.add(k);
      if (ROOT_CRATE_KEY_SET.has(k)) return false;
      const entry = getMapEntry(curr, genreParentMap);
      if (!entry || normalizeGenreKey(entry.parent_crate) === k) return false;
      curr = entry.parent_crate;
    }
    return false;
  }

  /**
   * Builds a true nested tree `{ genre, parent, depth, children: [...] }` rooted at `rootGenre`
   * for rendering the multi-level Hierarchy Org Chart!
   */
  function buildGenreSubtree(rootGenre, genreParentMap = DEFAULT_GENRE_PARENT_MAP, usageCounts = null) {
    const rootKey = normalizeGenreKey(rootGenre);
    const childrenByParentKey = new Map();

    if (genreParentMap instanceof Map) {
      for (const entry of genreParentMap.values()) {
        if (!entry || !entry.genre || !entry.parent_crate) continue;
        const gKey = normalizeGenreKey(entry.genre);
        const pKey = normalizeGenreKey(entry.parent_crate);
        if (!gKey || !pKey || gKey === pKey) continue;
        if (!childrenByParentKey.has(pKey)) childrenByParentKey.set(pKey, []);
        childrenByParentKey.get(pKey).push(entry.genre);
      }
    }

    const getUsage = (g) => {
      if (!(usageCounts instanceof Map)) return 0;
      return usageCounts.get(normalizeGenreKey(g)) || 0;
    };

    const visited = new Set();
    const buildNode = (name, depth) => {
      const k = normalizeGenreKey(name);
      visited.add(k);
      const rawKids = (childrenByParentKey.get(k) || []).filter((c) => !visited.has(normalizeGenreKey(c)));
      const childNodes = rawKids.map((c) => buildNode(c, depth + 1));
      // Sort branches with children first, then by usage descending, then alphabetical
      childNodes.sort((a, b) => {
        const aBranch = a.children.length > 0 ? 1 : 0;
        const bBranch = b.children.length > 0 ? 1 : 0;
        if (bBranch !== aBranch) return bBranch - aBranch;
        const ua = getUsage(a.genre);
        const ub = getUsage(b.genre);
        if (ub !== ua) return ub - ua;
        return a.genre.localeCompare(b.genre);
      });
      const descendantCount = childNodes.reduce((sum, ch) => sum + 1 + ch.descendantCount, 0);
      return {
        genre: name,
        depth,
        usage: getUsage(name),
        descendantCount,
        children: childNodes
      };
    };

    return buildNode(rootGenre, 0);
  }

  function getCrateMeta(crateId) {
    if (CRATE_META_BY_ID.has(crateId)) return CRATE_META_BY_ID.get(crateId);
    const id = String(crateId || "").trim() || UNFILED_CRATE.id;
    const slug = id.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "crate";
    const words = id.split(/[\s/&_-]+/).filter(Boolean);
    const code = words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : id.slice(0, 2).toUpperCase();
    return {
      id,
      slug,
      accent: "#10b981",
      tint: "rgba(16, 185, 129, 0.22)",
      labelColor: "#059669",
      code
    };
  }

  function toStringArray(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val.map((v) => String(v || "").trim()).filter(Boolean);
    if (typeof val === "string") {
      return val.split(",").map((s) => s.trim()).filter(Boolean);
    }
    return [];
  }

  function normalizeTriageStatus(raw) {
    const clean = String(raw || "").trim().toLowerCase();
    return VALID_STATUS_SET.has(clean) ? clean : "unplayed";
  }

  /**
   * Resolves all top-level parent crates for a single based on its primary genres
   * (falling back to secondary genres only when no primary genre is mapped).
   * Returns { crates: string[], primaryCrate: string, unmappedGenres: string[] }.
   */
  function resolveSingleParentCrates(single, genreParentMap = DEFAULT_GENRE_PARENT_MAP) {
    const primaryGenres = toStringArray(single && single.genres);
    const secondaryGenres = toStringArray(single && single.secondary_genres);
    const crates = [];
    const seen = new Set();
    const unmappedGenres = [];

    for (const g of primaryGenres) {
      const parent = getParentCrateForGenre(g, genreParentMap);
      if (parent) {
        if (!seen.has(parent)) {
          seen.add(parent);
          crates.push(parent);
        }
      } else {
        unmappedGenres.push(g);
      }
    }

    if (crates.length === 0 && secondaryGenres.length > 0) {
      for (const g of secondaryGenres) {
        const parent = getParentCrateForGenre(g, genreParentMap);
        if (parent && !seen.has(parent)) {
          seen.add(parent);
          crates.push(parent);
        }
      }
    }

    if (crates.length === 0) {
      crates.push(UNFILED_CRATE.id);
    }

    return {
      crates,
      primaryCrate: crates[0],
      unmappedGenres
    };
  }

  /**
   * Lists all known top-level parent crates (canonical RYM list + any custom root crates).
   */
  function getAllParentCrateIds(genreParentMap = DEFAULT_GENRE_PARENT_MAP) {
    const ordered = RYM_PARENT_CRATES.map((c) => c.id);
    const seen = new Set(ordered.map((x) => normalizeGenreKey(x)));
    if (genreParentMap instanceof Map) {
      for (const entry of genreParentMap.values()) {
        if (!entry || !entry.genre) continue;
        const top = getParentCrateForGenre(entry.genre, genreParentMap);
        if (top && !seen.has(normalizeGenreKey(top))) {
          seen.add(normalizeGenreKey(top));
          ordered.push(top);
        }
      }
    }
    return ordered;
  }

  /**
   * Builds shelf summaries for all parent crates.
   * By default, only returns crates that have >= 1 single (unless `showEmpty` is true).
   */
  function buildCrateShelfSummary(singles = [], genreParentMap = DEFAULT_GENRE_PARENT_MAP, options = {}) {
    const { showEmpty = false, statusFilter = "all", searchQuery = "", primaryCrateOnly = false, isLogged = null } = options;
    const checkLogged = typeof isLogged === "function" ? isLogged : (s) => !!(s && s.spin_id);
    const allCrateIds = getAllParentCrateIds(genreParentMap);
    const bucketMap = new Map();

    const ensureBucket = (crateId) => {
      if (!bucketMap.has(crateId)) {
        const meta = getCrateMeta(crateId);
        bucketMap.set(crateId, {
          ...meta,
          totalCount: 0,
          unplayedCount: 0,
          keepCount: 0,
          promoteCount: 0,
          passCount: 0,
          loggedCount: 0,
          ratingSum: 0,
          ratingCount: 0,
          previewSingles: [],
          subgenreCounts: new Map(),
          singles: []
        });
      }
      return bucketMap.get(crateId);
    };

    for (const cid of allCrateIds) {
      ensureBucket(cid);
    }

    const q = String(searchQuery || "").trim().toLowerCase();
    const isLinkMode = statusFilter === "queued" || statusFilter === "logged";
    const normStatus = !isLinkMode && statusFilter && statusFilter !== "all" ? normalizeTriageStatus(statusFilter) : "all";

    for (const single of Array.isArray(singles) ? singles : []) {
      if (!single) continue;
      const status = normalizeTriageStatus(single.status);
      const logged = !!checkLogged(single);
      if (statusFilter === "queued" && logged) continue;
      if (statusFilter === "logged" && !logged) continue;
      if (!isLinkMode && normStatus !== "all" && status !== normStatus) continue;
      if (q && !matchesSingleSearch(single, q)) continue;

      const resolved = resolveSingleParentCrates(single, genreParentMap);
      const allGenres = toStringArray(single.genres);
      const targetCrates = primaryCrateOnly ? [resolved.primaryCrate] : resolved.crates;

      for (const crateId of targetCrates) {
        const bucket = ensureBucket(crateId);
        bucket.totalCount += 1;
        if (logged) bucket.loggedCount += 1;
        const rNum = Number(single.rym_rating);
        if (Number.isFinite(rNum) && rNum > 0) {
          bucket.ratingSum += rNum;
          bucket.ratingCount += 1;
        }
        if (status === "unplayed") bucket.unplayedCount += 1;
        else if (status === "keep") bucket.keepCount += 1;
        else if (status === "promote_lp") bucket.promoteCount += 1;
        else if (status === "pass") bucket.passCount += 1;
        bucket.singles.push(single);
        if (bucket.previewSingles.length < 4) {
          bucket.previewSingles.push(single);
        }

        for (const g of allGenres) {
          const parent = getParentCrateForGenre(g, genreParentMap);
          if (parent === crateId || (crateId === UNFILED_CRATE.id && !parent)) {
            bucket.subgenreCounts.set(g, (bucket.subgenreCounts.get(g) || 0) + 1);
          }
        }
      }
    }

    const result = [];
    for (const bucket of bucketMap.values()) {
      if (bucket.id === UNFILED_CRATE.id && bucket.totalCount === 0) continue;
      if (!showEmpty && bucket.totalCount === 0) continue;
      const topSubgenres = Array.from(bucket.subgenreCounts.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([name, count]) => ({ name, count }));

      result.push({
        id: bucket.id,
        slug: bucket.slug,
        accent: bucket.accent,
        tint: bucket.tint,
        labelColor: bucket.labelColor,
        code: bucket.code,
        totalCount: bucket.totalCount,
        unplayedCount: bucket.unplayedCount,
        keepCount: bucket.keepCount,
        promoteCount: bucket.promoteCount,
        passCount: bucket.passCount,
        loggedCount: bucket.loggedCount,
        avgRating: bucket.ratingCount > 0 ? Math.round((bucket.ratingSum / bucket.ratingCount) * 100) / 100 : null,
        previewSingles: bucket.previewSingles,
        topSubgenres
      });
    }

    // Populated crates sorted by count descending then alphabetical; empty crates sorted alphabetically at end
    result.sort((a, b) => {
      if (a.id === UNFILED_CRATE.id && b.id !== UNFILED_CRATE.id) return 1;
      if (b.id === UNFILED_CRATE.id && a.id !== UNFILED_CRATE.id) return -1;
      if (a.totalCount > 0 && b.totalCount === 0) return -1;
      if (a.totalCount === 0 && b.totalCount > 0) return 1;
      if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
      return a.id.localeCompare(b.id);
    });

    return result;
  }

  function matchesSingleSearch(single, lowerQuery) {
    if (!lowerQuery) return true;
    const haystack = [
      single.artist,
      single.title,
      single.b_side_title,
      single.album_title,
      single.release_year,
      single.notes,
      ...toStringArray(single.genres),
      ...toStringArray(single.secondary_genres),
      ...toStringArray(single.descriptors),
      ...toStringArray(single.scenes),
      ...toStringArray(single.movements)
    ]
      .filter((v) => v !== null && v !== undefined && v !== "")
      .join(" ")
      .toLowerCase();
    return haystack.includes(lowerQuery);
  }

  /**
   * Filters and sorts singles for either a specific parent crate or the full All 45s view.
   */
  function filterCrateSingles(singles = [], filters = {}, genreParentMap = DEFAULT_GENRE_PARENT_MAP) {
    const {
      crateId = null,
      subgenre = null,
      status = "all",
      search = "",
      onlyDoubleSided = false,
      primaryCrateOnly = false,
      sortBy = "newest",
      isLogged = null
    } = filters;

    const checkLogged = typeof isLogged === "function" ? isLogged : (s) => !!(s && s.spin_id);
    const q = String(search || "").trim().toLowerCase();
    const isLinkMode = status === "queued" || status === "logged";
    const normStatus = !isLinkMode && status && status !== "all" ? normalizeTriageStatus(status) : "all";
    const normSub = subgenre ? normalizeGenreKey(subgenre) : "";

    const filtered = (Array.isArray(singles) ? singles : []).filter((s) => {
      if (!s) return false;
      const logged = !!checkLogged(s);
      if (status === "queued" && logged) return false;
      if (status === "logged" && !logged) return false;
      if (!isLinkMode && normStatus !== "all" && normalizeTriageStatus(s.status) !== normStatus) {
        return false;
      }
      if (onlyDoubleSided && !String(s.b_side_title || "").trim()) {
        return false;
      }
      if (crateId) {
        const resolved = resolveSingleParentCrates(s, genreParentMap);
        const cratesForSingle = primaryCrateOnly ? [resolved.primaryCrate] : resolved.crates;
        if (!cratesForSingle.includes(crateId)) return false;
      }
      if (normSub) {
        const allG = [...toStringArray(s.genres), ...toStringArray(s.secondary_genres)];
        const hasSub = allG.some((g) => normalizeGenreKey(g) === normSub);
        if (!hasSub) return false;
      }
      if (q && !matchesSingleSearch(s, q)) {
        return false;
      }
      return true;
    });

    const sorted = filtered.slice();
    if (sortBy === "queued_first") {
      sorted.sort((a, b) => {
        const ra = checkLogged(a) ? 1 : 0;
        const rb = checkLogged(b) ? 1 : 0;
        if (ra !== rb) return ra - rb;
        return getSingleTimestamp(b) - getSingleTimestamp(a);
      });
    } else if (sortBy === "unplayed_first") {
      const rank = { unplayed: 0, keep: 1, promote_lp: 2, pass: 3 };
      sorted.sort((a, b) => {
        const ra = rank[normalizeTriageStatus(a.status)] ?? 4;
        const rb = rank[normalizeTriageStatus(b.status)] ?? 4;
        if (ra !== rb) return ra - rb;
        return getSingleTimestamp(b) - getSingleTimestamp(a);
      });
    } else if (sortBy === "artist_asc") {
      sorted.sort((a, b) =>
        String(a.artist || "").localeCompare(String(b.artist || "")) ||
        String(a.title || "").localeCompare(String(b.title || ""))
      );
    } else if (sortBy === "year_desc") {
      sorted.sort((a, b) => (Number(b.release_year) || 0) - (Number(a.release_year) || 0));
    } else if (sortBy === "year_asc") {
      sorted.sort((a, b) => (Number(a.release_year) || 9999) - (Number(b.release_year) || 9999));
    } else {
      // newest first
      sorted.sort((a, b) => getSingleTimestamp(b) - getSingleTimestamp(a));
    }

    return sorted;
  }

  function getSingleTimestamp(single) {
    const raw = single && (single.queued_at || single.created_at);
    const ts = raw ? Date.parse(raw) : 0;
    return Number.isFinite(ts) ? ts : Number(single && single.id) || 0;
  }

  /**
   * Lists subgenres present inside a given crate (or all singles if crateId is null) with counts.
   */
  function getSubgenresForCrate(singles = [], crateId = null, genreParentMap = DEFAULT_GENRE_PARENT_MAP, options = {}) {
    const { primaryCrateOnly = false } = options;
    const counts = new Map();
    for (const s of Array.isArray(singles) ? singles : []) {
      if (!s) continue;
      if (crateId) {
        const resolved = resolveSingleParentCrates(s, genreParentMap);
        const cratesForSingle = primaryCrateOnly ? [resolved.primaryCrate] : resolved.crates;
        if (!cratesForSingle.includes(crateId)) continue;
      }
      for (const g of toStringArray(s.genres)) {
        const parent = getParentCrateForGenre(g, genreParentMap);
        if (!crateId || parent === crateId || (crateId === UNFILED_CRATE.id && !parent)) {
          counts.set(g, (counts.get(g) || 0) + 1);
        }
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }

  /**
   * Jukebox randomizer: prefers unplayed singles in the active scope, avoids repeating excludeId.
   */
  function pickJukeboxSingle(singles = [], options = {}) {
    const {
      crateId = null,
      excludeId = null,
      preferUnplayed = true,
      primaryCrateOnly = false,
      genreParentMap = DEFAULT_GENRE_PARENT_MAP,
      rng = Math.random
    } = options;

    const scoped = crateId
      ? filterCrateSingles(singles, { crateId, primaryCrateOnly }, genreParentMap)
      : (Array.isArray(singles) ? singles.filter(Boolean) : []);

    if (!scoped.length) return null;

    let pool = preferUnplayed
      ? scoped.filter((s) => normalizeTriageStatus(s.status) === "unplayed")
      : scoped.slice();

    let pickedFromFallback = false;
    if (!pool.length) {
      // Fallback: avoid already-passed singles first if possible
      const nonPassed = scoped.filter((s) => normalizeTriageStatus(s.status) !== "pass");
      pool = nonPassed.length ? nonPassed : scoped.slice();
      pickedFromFallback = true;
    }

    if (excludeId !== null && excludeId !== undefined && pool.length > 1) {
      const withoutCurrent = pool.filter((s) => String(s.id) !== String(excludeId));
      if (withoutCurrent.length) pool = withoutCurrent;
    }

    const r = typeof rng === "function" ? rng() : Math.random();
    const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(r * pool.length)));
    return {
      single: pool[idx],
      wasUnplayed: normalizeTriageStatus(pool[idx].status) === "unplayed",
      pickedFromFallback,
      poolSize: pool.length
    };
  }

  /**
   * Identifies any genres across known DB pools that lack a parent crate mapping.
   */
  function findUnmappedGenres(genreList = [], genreParentMap = DEFAULT_GENRE_PARENT_MAP) {
    const seen = new Set();
    const unmapped = [];
    for (const raw of Array.isArray(genreList) ? genreList : []) {
      const clean = String(raw || "").trim();
      const key = normalizeGenreKey(clean);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      if (!getParentCrateForGenre(clean, genreParentMap)) {
        unmapped.push(clean);
      }
    }
    return unmapped.sort((a, b) => a.localeCompare(b));
  }

  /**
   * Resolves a 45 RPM center label color (explicit hex override or parent crate color).
   */
  function getSingleLabelColor(single, genreParentMap = DEFAULT_GENRE_PARENT_MAP) {
    const custom = String(single && single.label_color ? single.label_color : "").trim();
    if (/^#[0-9a-f]{3,8}$/i.test(custom)) return custom;
    const resolved = resolveSingleParentCrates(single, genreParentMap);
    return getCrateMeta(resolved.primaryCrate).labelColor;
  }

  /**
   * Builds a clean insert payload for `public.challenge_backlog` when promoting a 7" single to LP.
   */
  function buildPromoteToBacklogPayload(single, opts = {}) {
    const month = String(opts.month || "").trim().toLowerCase();
    const year = Number.isFinite(Number(opts.year)) ? Number(opts.year) : new Date().getFullYear();
    const position = Number.isFinite(Number(opts.position)) ? Number(opts.position) : 0;
    const lpTitle = String(opts.albumTitle || (single && (single.album_title || single.title)) || "").trim();
    const artist = String(opts.artist || (single && single.artist) || "").trim();
    const releaseYear = Number.isFinite(Number(opts.releaseYear ?? (single && single.release_year)))
      ? Number(opts.releaseYear ?? single.release_year)
      : null;
    const coverUrl = String(opts.coverUrl || (single && single.cover_url) || "").trim() || "assets/images/spins/placeholder.png";
    const genres = toStringArray(opts.genres ?? (single && single.genres));
    const secondaryGenres = toStringArray(opts.secondaryGenres ?? (single && single.secondary_genres));

    return {
      artist,
      title: lpTitle,
      release_year: releaseYear,
      cover_url: coverUrl,
      runtime: String(opts.runtime || "").trim() || null,
      month: month || "recalibrate",
      year,
      position,
      genres,
      secondary_genres: secondaryGenres,
      descriptors: [],
      type: "Album"
    };
  }

  /**
   * Formats backlog month/year pairs chronologically for the Promote-to-LP target picker.
   */
  const MONTH_ORDER = [
    "january", "february", "march", "april", "may", "june",
    "july", "august", "september", "october", "november", "december"
  ];

  function parseMonthNameIndex(monthStr) {
    const clean = String(monthStr || "").trim().toLowerCase().replace(/-\d{2,4}$/, "");
    return MONTH_ORDER.indexOf(clean);
  }

  function getMonthSortKey(monthStr, yearVal) {
    const clean = String(monthStr || "").trim().toLowerCase();
    if (clean === "recalibrate" || clean === "relisten") return 999999;
    const mIdx = parseMonthNameIndex(clean);
    const yr = Number(yearVal) || 2026;
    return yr * 100 + (mIdx >= 0 ? mIdx : 99);
  }

  function formatBacklogMonthLabel(monthStr, yearVal) {
    const clean = String(monthStr || "").trim().toLowerCase();
    if (clean === "recalibrate" || clean === "relisten") return "Recalibrate Queue";
    const mIdx = parseMonthNameIndex(clean);
    if (mIdx < 0) return `${monthStr} ${yearVal || ""}`.trim();
    const cap = MONTH_ORDER[mIdx].charAt(0).toUpperCase() + MONTH_ORDER[mIdx].slice(1);
    return yearVal ? `${cap} ${yearVal}` : cap;
  }

  /**
   * Normalizes a JSON payload pasted from the SosaSpins RYM Exporter userscript
   * (supports both v2.1 "Copy 7\"" `seven_inch` exports and standard `release` exports)
   * into clean 7" Crate form fields (Side A, Side B, audio URLs, descriptors, rating, genres).
   */
  function parseRymSinglePayload(parsed) {
    if (!parsed || typeof parsed !== "object") return null;

    const tracklist = Array.isArray(parsed.tracklist)
      ? parsed.tracklist
      : Array.isArray(parsed.tracks)
      ? parsed.tracks
      : [];

    const isSideNum = (t, letter) => {
      const n = String(t && t.num ? t.num : "").trim().toUpperCase();
      return n === letter || new RegExp(`^${letter}[0-9]+$`).test(n) || (letter === "A" && n === "AA");
    };

    const sideATrack = tracklist.find((t) => isSideNum(t, "A")) || tracklist[0] || null;
    const sideBTrack =
      tracklist.find((t) => t !== sideATrack && isSideNum(t, "B")) ||
      (tracklist.length >= 2 ? tracklist[1] : null);

    let aTitle = String(parsed.a_side_title || "").trim();
    let bTitle = String(parsed.b_side_title || "").trim();

    if (!aTitle && sideATrack && sideATrack.title) {
      aTitle = String(sideATrack.title).trim();
    }
    if (!bTitle && sideBTrack && sideBTrack.title) {
      bTitle = String(sideBTrack.title).trim();
    }

    const rawTitle = String(parsed.title || "").trim();
    if (!aTitle && rawTitle) {
      const slashParts = rawTitle.split(/\s+\/\s+/).map((s) => s.trim()).filter(Boolean);
      if (slashParts.length === 2 && !bTitle) {
        aTitle = slashParts[0];
        bTitle = slashParts[1];
      } else {
        aTitle = rawTitle;
      }
    }

    const mediaUrls = Array.isArray(parsed.media_urls)
      ? parsed.media_urls.map((u) => String(u || "").trim()).filter((u) => /^https?:\/\//i.test(u))
      : [];
    const nonPlaylistMedia = mediaUrls.filter((u) => !/[?&]list=/i.test(u));

    let aAudio = String(parsed.audio_url || (sideATrack && sideATrack.url) || "").trim();
    let bAudio = String(parsed.b_side_audio_url || (sideBTrack && sideBTrack.url) || "").trim();

    if (!aAudio) {
      aAudio =
        nonPlaylistMedia[0] ||
        String(parsed.seed_url || "").trim() ||
        mediaUrls[0] ||
        "";
    }
    if (!bAudio && bTitle) {
      const secondUrl = nonPlaylistMedia.find((u) => u && u !== aAudio);
      if (secondUrl && nonPlaylistMedia.length >= 2) {
        bAudio = secondUrl;
      }
    }

    const runtime =
      String(parsed.a_side_runtime || "").trim() ||
      (sideATrack && sideATrack.duration ? String(sideATrack.duration).trim() : "") ||
      String(parsed.runtime || "").trim();

    const yearRaw = parsed.year ?? parsed.release_year;
    const year = Number.isFinite(Number(yearRaw)) && Number(yearRaw) > 0 ? Number(yearRaw) : null;
    const ratingRaw = parsed.rym_rating ?? parsed.avg_rating ?? parsed.rating;
    const rymRating = ratingRaw !== undefined && ratingRaw !== null && ratingRaw !== "" && Number.isFinite(Number(ratingRaw))
      ? Math.max(0, Math.min(5, Number(ratingRaw)))
      : null;

    return {
      artist: String(parsed.artist || "").trim(),
      title: aTitle,
      b_side_title: bTitle,
      audio_url: aAudio,
      b_side_audio_url: bAudio,
      album_title: String(parsed.album_title || parsed.parent_album || "").trim(),
      release_year: year,
      runtime,
      cover_url: String(parsed.cover_url || parsed.coverUrl || "").trim(),
      genres: toStringArray(parsed.genres),
      secondary_genres: toStringArray(parsed.secondary_genres || parsed.secondaryGenres),
      descriptors: toStringArray(parsed.descriptors),
      scenes: toStringArray(parsed.scenes),
      movements: toStringArray(parsed.movements),
      rym_rating: rymRating
    };
  }

  return Object.freeze({
    TRIAGE_STATUSES,
    RYM_PARENT_CRATES,
    UNFILED_CRATE,
    SEEDED_GENRES_BY_PARENT,
    SEEDED_SUBGENRE_PARENTS,
    DEFAULT_GENRE_PARENT_MAP,
    normalizeGenreKey,
    buildGenreParentMap,
    getImmediateParent,
    resolveGenreLineage,
    getParentCrateForGenre,
    wouldCreateCycle,
    buildGenreSubtree,
    getCrateMeta,
    toStringArray,
    normalizeTriageStatus,
    resolveSingleParentCrates,
    getAllParentCrateIds,
    buildCrateShelfSummary,
    matchesSingleSearch,
    filterCrateSingles,
    getSubgenresForCrate,
    pickJukeboxSingle,
    findUnmappedGenres,
    getSingleLabelColor,
    buildPromoteToBacklogPayload,
    getMonthSortKey,
    formatBacklogMonthLabel,
    parseRymSinglePayload
  });
});
