/* ==========================================================================
   SosaSpeaks & SosaSpins — Centralized Frontend SEO Constants & JSON-LD Builders
   Zero-build browser/Node dual-export module (`window.SosaSEO`).
   ========================================================================== */
(function (root) {
  "use strict";

  const SITE_URL = "https://sosaspeaks.org";
  const SITE_NAME = "SosaSpeaks";
  const SPINS_NAME = "SosaSpins";
  const SITE_LOCALE = "en_US";
  const AUTHOR_NAME = "Sosa";
  const AUTHOR_URL = `${SITE_URL}/about`;
  const AUTHOR_ID = `${SITE_URL}/#person`;
  const WEBSITE_ID = `${SITE_URL}/#website`;
  const OG_IMAGE_URL = `${SITE_URL}/assets/images/homepics/og-card-1200x630.jpg`;
  const OG_IMAGE_WIDTH = 1200;
  const OG_IMAGE_HEIGHT = 630;
  const SAME_AS = [
    "https://github.com/sosaspeaks",
    "https://www.instagram.com/6tero/",
    "https://www.goodreads.com/user/show/186650794-sosaspeaks"
  ];

  function canonicalUrl(inputPath) {
    const raw = String(inputPath || "/").trim();
    if (/^https?:\/\//i.test(raw)) return raw;
    const [rawPathname, ...queryParts] = raw.split("?");
    const query = queryParts.length ? `?${queryParts.join("?")}` : "";
    let pathname = rawPathname.startsWith("/") ? rawPathname : `/${rawPathname}`;
    pathname = pathname.replace(/\/{2,}/g, "/");
    if (pathname === "/") return `${SITE_URL}/${query}`;
    pathname = pathname.replace(/\/+$/, "");
    return `${SITE_URL}${pathname}${query}`;
  }

  function resolveAbsoluteAssetUrl(rawUrl) {
    const clean = String(rawUrl || "").trim();
    if (!clean) return OG_IMAGE_URL;
    if (/^https?:\/\//i.test(clean)) return clean;
    return canonicalUrl(clean.replace(/^\.\.\//, "/"));
  }

  function stripMarkup(input) {
    return String(input || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/\s+/g, " ")
      .trim();
  }

  function truncateDescription(input, maxLen = 160) {
    const clean = stripMarkup(input);
    if (clean.length <= maxLen) return clean;
    const sliced = clean.slice(0, maxLen - 1);
    const lastSpace = sliced.lastIndexOf(" ");
    return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
  }

  function personJsonLd() {
    return {
      "@context": "https://schema.org",
      "@type": "Person",
      "@id": AUTHOR_ID,
      name: AUTHOR_NAME,
      url: AUTHOR_URL,
      image: `${SITE_URL}/assets/images/authors/sosaicon2.jpg`,
      description:
        "Writer, web developer, classical violinist, and music archivist behind SosaSpeaks and SosaSpins.",
      sameAs: SAME_AS.slice()
    };
  }

  function websiteJsonLd() {
    return {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name: SITE_NAME,
      alternateName: SPINS_NAME,
      url: `${SITE_URL}/`,
      description:
        "Independent essays on politics, philosophy, and history alongside SosaSpins — a personal music listening archive, album reviews, and monthly challenges.",
      inLanguage: "en-US",
      author: { "@id": AUTHOR_ID },
      publisher: { "@id": AUTHOR_ID }
    };
  }

  function breadcrumbListJsonLd(items) {
    return {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: (items || []).map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: String(item.name || ""),
        item: canonicalUrl(item.url || "/")
      }))
    };
  }

  function blogPostingJsonLd(article, pageUrl) {
    const url = canonicalUrl(pageUrl || (article && article.slug ? `/article?slug=${encodeURIComponent(article.slug)}` : "/article"));
    const titleBase = stripMarkup(article && article.title);
    const titleSub = stripMarkup(article && article.title_subtitle);
    const headline =
      article && article.post_type === "sosa-study" && article.study_artist
        ? `A Sosa Study: ${article.study_artist} - ${article.study_album || titleBase}${article.study_year ? ` (${article.study_year})` : ""}`
        : titleSub
          ? `${titleBase}: ${titleSub}`
          : titleBase || SITE_NAME;

    const description = truncateDescription(
      (article && (article.subtitle || article.excerpt)) ||
        "Long-form essays and music studies published on SosaSpeaks.",
      160
    );

    const rawAuthors = Array.isArray(article && article.authors) && article.authors.length
      ? article.authors
      : [{ name: AUTHOR_NAME }];

    const authorNodes = rawAuthors
      .map((a) => {
        const name = stripMarkup(typeof a === "string" ? a : a && a.name) || AUTHOR_NAME;
        if (name.toLowerCase() === AUTHOR_NAME.toLowerCase()) {
          return { "@type": "Person", "@id": AUTHOR_ID, name: AUTHOR_NAME, url: AUTHOR_URL };
        }
        return { "@type": "Person", name };
      })
      .filter(Boolean);

    const imageUrl = resolveAbsoluteAssetUrl(article && article.hero_image_url);
    const ld = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      headline,
      description,
      url,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      image: imageUrl,
      inLanguage: "en-US",
      isPartOf: { "@id": WEBSITE_ID },
      author: authorNodes.length === 1 ? authorNodes[0] : authorNodes,
      publisher: { "@type": "Person", "@id": AUTHOR_ID, name: AUTHOR_NAME, url: AUTHOR_URL }
    };

    if (article && article.published_at) {
      ld.datePublished = article.published_at;
      ld.dateModified = article.updated_at || article.published_at;
    } else if (article && article.updated_at) {
      ld.dateModified = article.updated_at;
    }

    if (article && Array.isArray(article.categories) && article.categories.length) {
      ld.articleSection = article.categories.map((c) => stripMarkup(c)).filter(Boolean).join(", ");
    } else if (article && article.category) {
      ld.articleSection = stripMarkup(article.category);
    }

    return ld;
  }

  function upsertMetaTag(doc, attrName, attrValue, content) {
    if (!doc || !doc.head) return;
    const selector = `meta[${attrName}="${attrValue}"]`;
    let el = doc.head.querySelector(selector);
    if (!content) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = doc.createElement("meta");
      el.setAttribute(attrName, attrValue);
      doc.head.appendChild(el);
    }
    el.setAttribute("content", String(content));
  }

  function setCanonicalLink(doc, href) {
    if (!doc || !doc.head) return;
    let link = doc.head.querySelector('link[rel="canonical"]');
    if (!href) {
      if (link) link.remove();
      return;
    }
    if (!link) {
      link = doc.createElement("link");
      link.setAttribute("rel", "canonical");
      doc.head.appendChild(link);
    }
    link.setAttribute("href", canonicalUrl(href));
  }

  function setJsonLdScript(doc, id, data) {
    if (!doc || !doc.head) return;
    const existing = doc.getElementById(id);
    if (!data) {
      if (existing) existing.remove();
      return;
    }
    const script = existing || doc.createElement("script");
    script.id = id;
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(data);
    if (!existing) doc.head.appendChild(script);
  }

  function applySocialMeta(doc, opts) {
    if (!doc || !doc.head || !opts) return;
    const title = String(opts.title || SITE_NAME);
    const description = truncateDescription(opts.description || "", 160);
    const url = opts.url ? canonicalUrl(opts.url) : "";
    const image = resolveAbsoluteAssetUrl(opts.image);
    const ogType = opts.type || "website";

    if (description) upsertMetaTag(doc, "name", "description", description);
    upsertMetaTag(doc, "property", "og:type", ogType);
    upsertMetaTag(doc, "property", "og:site_name", SITE_NAME);
    upsertMetaTag(doc, "property", "og:locale", SITE_LOCALE);
    if (url) upsertMetaTag(doc, "property", "og:url", url);
    upsertMetaTag(doc, "property", "og:title", title);
    if (description) upsertMetaTag(doc, "property", "og:description", description);
    upsertMetaTag(doc, "property", "og:image", image);

    upsertMetaTag(doc, "name", "twitter:card", "summary_large_image");
    upsertMetaTag(doc, "name", "twitter:title", title);
    if (description) upsertMetaTag(doc, "name", "twitter:description", description);
    upsertMetaTag(doc, "name", "twitter:image", image);
  }

  const api = {
    SITE_URL,
    SITE_NAME,
    SPINS_NAME,
    SITE_LOCALE,
    AUTHOR_NAME,
    AUTHOR_URL,
    AUTHOR_ID,
    WEBSITE_ID,
    OG_IMAGE_URL,
    OG_IMAGE_WIDTH,
    OG_IMAGE_HEIGHT,
    SAME_AS,
    canonicalUrl,
    resolveAbsoluteAssetUrl,
    stripMarkup,
    truncateDescription,
    personJsonLd,
    websiteJsonLd,
    breadcrumbListJsonLd,
    blogPostingJsonLd,
    upsertMetaTag,
    setCanonicalLink,
    setJsonLdScript,
    applySocialMeta
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SosaSEO = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
