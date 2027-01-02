"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = __dirname;

function mkEl() {
  return {
    _html: "",
    _text: "",
    attributes: {},
    classList: {
      add() {},
      remove() {},
      toggle() {},
      contains() {
        return false;
      },
    },
    set innerHTML(v) {
      this._html = String(v);
    },
    get innerHTML() {
      return this._html;
    },
    set textContent(v) {
      this._text = String(v);
    },
    get textContent() {
      return this._text;
    },
    setAttribute(k, v) {
      this.attributes[k] = v;
    },
    getAttribute(k) {
      return this.attributes[k] || null;
    },
    addEventListener() {},
    querySelector() {
      return mkEl();
    },
    querySelectorAll() {
      return [];
    },
    appendChild() {},
    remove() {},
    closest() {
      return null;
    },
    focus() {},
    blur() {},
  };
}

const els = {};
[
  "main",
  "leftNav",
  "rightNav",
  "searchInput",
  "searchResults",
  "menuToggle",
].forEach((id) => {
  els[id] = mkEl();
});
const headEl = mkEl();
global.document = {
  getElementById: (id) => els[id] || null,
  querySelector: () => mkEl(),
  querySelectorAll: () => [],
  createElement: () => mkEl(),
  addEventListener() {},
  get activeElement() {
    return mkEl();
  },
  head: headEl,
};
global.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
global.history = { pushState() {} };
let CURRENT = "/";
global.location = {
  get pathname() {
    return CURRENT;
  },
  origin: "https://caves-of-qud.gamewikihub.com",
};
global.window = { addEventListener() {}, scrollTo() {}, adsbygoogle: [] };
global.URL = URL;
global.setTimeout = () => {};

require("./js/data.js");
global.window.WikiData = window.WikiData;
require("./js/meta.js");
global.window.WikiMeta = window.WikiMeta;
const D = window.WikiData;
const M = window.WikiMeta;
const APP = require.resolve("./js/app.js");
const PARTIAL_DIR = path.join(ROOT, "partials");

function escAttr(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
function escText(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
function cleanInternalLinks(html) {
  return html.replace(/href="(\/[^"?#]*)"/g, (full, href) => {
    if (
      href === "/" ||
      href.endsWith("/") ||
      /\.[a-z0-9]+$/i.test(href) ||
      href.startsWith("/assets/") ||
      href.startsWith("/css/") ||
      href.startsWith("/js/")
    ) {
      return full;
    }
    return `href="${href}/"`;
  });
}
// Keep the existing prerendered note for each route. Browser rotation stays independent.
// Future routes use the first fact until an editor selects a different one.
const staticFact = new Map(Object.entries({
  "/about": 4,
  "/beginner-guide/beginner-guide": 0,
  "/beginner-guide/beginner-mistakes": 6,
  "/beginner-guide/combat-basics": 1,
  "/beginner-guide/reputation-basics": 3,
  "/beginner-guide/water-economy": 0,
  "/builds": 0,
  "/builds/best-builds": 5,
  "/builds/esper-build": 4,
  "/builds/gunslinger-build": 1,
  "/builds/melee-build": 6,
  "/builds/tinker-build": 1,
  "/builds/true-kin-guide": 2,
  "/comparisons": 2,
  "/comparisons/true-kin-vs-mutant": 6,
  "/contact": 6,
  "/creatures": 4,
  "/creatures/chrome-pyramids": 5,
  "/creatures/goatfolk": 5,
  "/creatures/madpoles": 3,
  "/creatures/slumberlings": 6,
  "/creatures/snapjaws": 2,
  "/cybernetics": 2,
  "/cybernetics/best-cybernetics": 4,
  "/cybernetics/implant-farming": 5,
  "/cybernetics/implant-slots": 4,
  "/cybernetics/motorized-treads": 6,
  "/cybernetics/true-kin-cybernetics": 1,
  "/factions": 3,
  "/factions/barathrumites": 4,
  "/factions/goatfolk": 5,
  "/factions/mechanimists": 6,
  "/factions/putus-templar": 5,
  "/factions/reputation-guide": 3,
  "/factions/water-rituals": 3,
  "/items": 1,
  "/items/armor-guide": 0,
  "/items/artifacts": 3,
  "/items/best-weapons": 4,
  "/items/injectors": 0,
  "/items/relics": 1,
  "/lore": 5,
  "/lore/history-of-qud": 5,
  "/lore/important-npcs": 3,
  "/lore/religious-groups": 6,
  "/lore/sultan-history": 1,
  "/maps": 4,
  "/maps/bethesda-susa": 3,
  "/maps/golgotha": 2,
  "/maps/joppa": 0,
  "/maps/rainbow-wood": 3,
  "/maps/salt-marshes": 0,
  "/maps/six-day-stilt": 0,
  "/mods": 0,
  "/mods/best-mods": 5,
  "/mods/installation-guide": 0,
  "/mods/qol-mods": 3,
  "/mods/ui-mods": 3,
  "/mutations": 3,
  "/mutations/best-mutations": 3,
  "/mutations/mutation-tier-list": 1,
  "/mutations/teleportation": 4,
  "/mutations/temporal-fugue": 0,
  "/privacy-policy": 3,
  "/skills": 2,
  "/skills/best-skills": 4,
  "/skills/long-blades": 1,
  "/skills/persuasion": 5,
  "/skills/rifles": 4,
  "/skills/skill-progression": 6,
  "/skills/tinkering": 4,
  "/updates": 3,
  "/updates/patch-notes": 2,
  "/updates/recent-updates": 5
}));
function renderMain(route) {
  CURRENT = route;
  delete require.cache[APP];
  els.main._html = "";
  els.leftNav._html = "";
  els.rightNav._html = "";
  const facts = D.facts;
  const selected = facts[staticFact.get(route) ?? 0];
  if (!selected) throw new Error("Missing static note for " + route);
  try {
    D.facts = [selected];
    require("./js/app.js");
  } finally {
    D.facts = facts;
  }
  return els.main._html;
}
function partial(name) {
  return fs.readFileSync(path.join(PARTIAL_DIR, name + ".html"), "utf8").trim();
}
function loadTemplate() {
  return fs
    .readFileSync(path.join(PARTIAL_DIR, "page-shell.html"), "utf8")
    .replace("<!-- coq:header -->", partial("header"))
    .replace("<!-- coq:left-sidebar -->", partial("left-sidebar"))
    .replace("<!-- coq:right-sidebar -->", partial("right-sidebar"))
    .replace("<!-- coq:footer -->", partial("footer"));
}
function headBlock(route) {
  const seo = M.seoFor(route);
  return (
    "    " +
    [
      `<title>${escText(seo.title)}</title>`,
      `<meta name="description" content="${escAttr(seo.description)}" />`,
      `<meta name="keywords" content="${escAttr((seo.keywords || []).join(", "))}" />`,
      `<link rel="canonical" href="${escAttr(seo.canonical)}" />`,
      ...(route === '/' ? ['<link rel="alternate" type="application/rss+xml" title="GameWikiHub news" href="https://gamewikihub.com/news/feed.xml" />'] : []),
      `<meta property="og:site_name" content="Caves of Qud Wiki" />`,
      `<meta property="og:title" content="${escAttr(seo.ogTitle)}" />`,
      `<meta property="og:description" content="${escAttr(seo.ogDescription)}" />`,
      `<meta property="og:type" content="${escAttr(seo.ogType)}" />`,
      `<meta property="og:url" content="${escAttr(seo.canonical)}" />`,
      `<meta property="og:image" content="${escAttr(seo.ogImage)}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${escAttr(seo.ogTitle)}" />`,
      `<meta name="twitter:description" content="${escAttr(seo.ogDescription)}" />`,
      `<meta name="twitter:image" content="${escAttr(seo.ogImage)}" />`,
    ].join("\n    ")
  );
}
function buildPage(template, route) {
  let html = template.replace(/\s*<script defer src="\/js\/hub-news\.js"><\/script>/g, '');
  if (route === '/') {
    // Serve the complete record immediately. Only switch to the mobile menu
    // and search box once app.js has actually attached their handlers.
    html = html
      .replace(/\s*<script>\s*document\.documentElement\.classList\.add\("loading"\);\s*<\/script>/, '')
      .replace(/\s*<div class="page-loader"[^>]*>[\s\S]*?<\/div>/, '')
      .replace(/<script>\s*window\.addEventListener\("load",[\s\S]*?<\/script>/, `<script>
      if (typeof document.getElementById('menuToggle')?.onclick === 'function') {
        document.documentElement.classList.add('controls-ready');
      }
    </script>`);
    if (html.includes('classList.add("loading")') || !html.includes("classList.add('controls-ready')")) {
      throw new Error('Unexpected homepage loading markup');
    }
    html = html.replace('</head>', `  <style>
      body { min-width: 0; }
      html:not(.controls-ready) .search, html:not(.controls-ready) .menu-toggle { display: none; }
      @media (max-width: 780px) {
        html:not(.controls-ready) nav.top {
          display: flex; width: 100%; flex-wrap: nowrap; overflow-x: auto;
        }
        html:not(.controls-ready) nav.top a { flex: none; min-height: 40px; display: flex; align-items: center; }
      }
    </style>
  </head>`);
    html = html.replace('</head>', '  <script defer src="/js/hub-news.js"></script>\n  </head>');
  }
  if (['/updates', '/lore', '/mods', '/beginner-guide'].includes(route) || M.routeInfo(route).kind === 'info') {
    html = html.replace(/\s*<script\b[^>]*\bsrc="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^"]*"[^>]*><\/script>/g, '');
  }
  html = html.replace(
    /<!-- coq:head -->[\s\S]*?<!-- \/coq:head -->/,
    "<!-- coq:head -->\n" + headBlock(route) + "\n    <!-- /coq:head -->",
  );
  html = html.replace(
    /<script type="application\/ld\+json" id="coq-jsonld">[\s\S]*?<\/script>/,
    '<script type="application/ld+json" id="coq-jsonld">' +
      JSON.stringify(M.jsonLdFor(route)) +
      "</script>",
  );
  const mainHtml = renderMain(route);
  html = html.replace(
    /<!-- coq:left-sidebar -->/,
    els.leftNav._html,
  );
  html = html.replace(
    /<!-- coq:right-sidebar -->/,
    els.rightNav._html,
  );
  html = html.replace(
    /<!-- coq:main -->/,
    mainHtml,
  );
  return cleanInternalLinks(html);
}
function routes() {
  return ["/", "/about", "/privacy-policy", "/contact"]
    .concat(D.categories.map((c) => "/" + c.id))
    .concat(D.pages.map((p) => "/" + p.category + "/" + p.id));
}
function outPath(route) {
  return route === "/"
    ? path.join(ROOT, "index.html")
    : path.join(ROOT, route.replace(/^\//, ""), "index.html");
}
function writeSitemap(allRoutes) {
  const urls = allRoutes
    .map((r) => {
      const info = M.routeInfo(r);
      const modified = info.page?.lastUpdated || (info.kind === "home" ? D.home.lastUpdated : info.kind === "category" ? info.category.lastUpdated : null) || D.site.lastUpdated;
      const loc = D.site.baseUrl + (r === "/" ? "/" : r + "/");
      const depth = r.split("/").filter(Boolean).length;
      return `  <url><loc>${loc}</loc><lastmod>${r === '/privacy-policy' ? '2026-12-30' : modified}</lastmod><changefreq>${r === "/" ? "daily" : "weekly"}</changefreq><priority>${r === "/" ? "1.0" : depth === 1 ? "0.8" : "0.7"}</priority></url>`;
    })
    .join("\n");
  fs.writeFileSync(
    path.join(ROOT, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    "utf8",
  );
}
function verifySitemapCoverage(allRoutes) {
  const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  const missing = allRoutes.filter((r) => {
    const loc = D.site.baseUrl + (r === "/" ? "/" : r + "/");
    return !sitemap.includes("<loc>" + loc + "</loc>");
  });
  if (missing.length) {
    throw new Error("Sitemap missing routes: " + missing.join(", "));
  }
}
function run() {
  const template = loadTemplate();
  const allRoutes = routes();
  allRoutes.forEach((route) => {
    const file = outPath(route);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, staticArticle(route, buildPage(template, route)), 'utf8');
  });
  writeSitemap(allRoutes);
  verifySitemapCoverage(allRoutes);
  console.log(
    "Static prerender complete: " + allRoutes.length + " HTML files generated.",
  );
}
run();

// Include hand-picked next steps in the static article, even without JavaScript.
function addFurtherReading() {
  const links = {
    "beginner-guide/beginner-mistakes/index.html": [
      [
        "https://caves-of-qud.gamewikihub.com/maps/rainbow-wood/",
        "Plan the final approach to the Rainbow Wood"
      ]
    ],
    "beginner-guide/reputation-basics/index.html": [
      [
        "https://caves-of-qud.gamewikihub.com/factions/goatfolk/",
        "Check the Goatfolk reputation bonus from a fork-horned helm"
      ]
    ],
    "factions/reputation-guide/index.html": [
      [
        "https://caves-of-qud.gamewikihub.com/factions/putus-templar/",
        "Putus Templar faction guide"
      ]
    ],
    "skills/skill-progression/index.html": [
      [
        "https://caves-of-qud.gamewikihub.com/builds/tinker-build/",
        "Budget skill points for a Tinker build"
      ]
    ]
  };
  const escapeText = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  for (const [name, items] of Object.entries(links)) {
    const file = require('path').join(__dirname, name);
    const doc = fs.readFileSync(file, 'utf8');
    if (doc.split('</main>').length !== 2 || doc.includes('aria-label="Further reading"')) {
      throw new Error('Unexpected article layout in ' + name);
    }
    const anchors = items.map(([url, label]) =>
      '<a style="display:block;min-width:0;padding:.5rem 0;overflow-wrap:anywhere;text-decoration:underline;text-underline-offset:.22em;color:inherit;font-size:1rem" href="' + url + '">' + escapeText(label) + '</a>'
    ).join('');
    const nav = '<nav aria-label="Further reading" style="display:flex;flex-wrap:wrap;align-items:center;gap:.55rem 1rem;margin:2.25rem 0 1.25rem;padding:1rem;border:1px solid currentColor;border-radius:.45rem;text-align:left;line-height:1.45"><strong style="font-size:.9rem">Further reading</strong>' + anchors + '</nav>';
    fs.writeFileSync(file, doc.replace('</main>', () => nav + '\n</main>'));
  }
}
addFurtherReading();

// Serve the article immediately. Only interactive navigation waits for app.js.
function staticArticle(route, html) {
  const key = route.replace(/\/+$/, '');
  if (!key || key === '/404' || /<meta name="robots" content="noindex/i.test(html)) return html;
  const collections = {
    "/maps/joppa": "<nav class=\"gwh-collection\" aria-label=\"Related guide collection\"><a href=\"https://gamewikihub.com/guide-planner#read=caves-of-qud.maps.joppa,caves-of-qud.beginner-guide.water-economy,caves-of-qud.maps.salt-marshes\">Joppa trip in Guide Planner <span aria-hidden=\"true\">→</span></a><p>Scout from Joppa. Choose a starting point, set aside water for the return trip and check the Salt Marshes map.</p></nav>",
    "/beginner-guide/water-economy": "<nav class=\"gwh-collection\" aria-label=\"Related guide collection\"><a href=\"https://gamewikihub.com/guide-planner#read=caves-of-qud.maps.joppa,caves-of-qud.beginner-guide.water-economy,caves-of-qud.maps.salt-marshes\">Joppa trip in Guide Planner <span aria-hidden=\"true\">→</span></a><p>Scout from Joppa. Choose a starting point, set aside water for the return trip and check the Salt Marshes map.</p></nav>",
    "/maps/salt-marshes": "<nav class=\"gwh-collection\" aria-label=\"Related guide collection\"><a href=\"https://gamewikihub.com/guide-planner#read=caves-of-qud.maps.joppa,caves-of-qud.beginner-guide.water-economy,caves-of-qud.maps.salt-marshes\">Joppa trip in Guide Planner <span aria-hidden=\"true\">→</span></a><p>Scout from Joppa. Choose a starting point, set aside water for the return trip and check the Salt Marshes map.</p></nav>"
  };
  const pack = collections[key];
  const styles = `<style id="gwh-static">
    html[data-gwh-static] .page-loader { display: none !important; }
    html[data-gwh-static] body { min-width: 0; }
    html[data-gwh-static] #main { min-width: 0; visibility: visible; opacity: 1; pointer-events: auto; transform: none; }
    html[data-gwh-static]:not(.gwh-bound) :is(header .search, #menuToggle) { display: none; }
    #main .gwh-collection { display: block; margin: 2rem 0 1rem; padding: 1rem 1.15rem; border-inline-start: .22rem solid currentColor; background: color-mix(in srgb,currentColor 5%,transparent); font: inherit; line-height: 1.55; overflow-wrap: anywhere; }
    #main .gwh-collection a { display: inline-block; padding: .25rem 0; font-weight: 700; text-decoration: underline; text-underline-offset: .18em; }
    #main .gwh-collection a:focus-visible { outline: 2px solid currentColor; outline-offset: .2rem; }
    #main .gwh-collection p { margin: .3rem 0 0; color: inherit; }
  </style>`;
  return html.replace('<html lang="en">', '<html lang="en" data-gwh-static>')
    .replace(/<body class="(?:is-loading|pzw-loading|site-loading)">/, '<body>')
    .replace(/<script>\s*document\.documentElement\.classList\.add\("loading"\);\s*<\/script>/, '')
    .replace('</head>', () => styles + '\n</head>')
    .replace('src="/js/app.js"', 'src="/js/app.js?v=static-20270102"')
    .replace('</main>', () => (pack || '') + '</main>');
}
