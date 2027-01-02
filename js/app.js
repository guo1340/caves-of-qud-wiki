(function () {
  const D = window.WikiData;
  const main = document.getElementById('main');
  const leftNav = document.getElementById('leftNav');
  const rightNav = document.getElementById('rightNav');
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  const menuToggle = document.getElementById('menuToggle');

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const category = (id) => D.categories.find((c) => c.id === id);
  const pagesIn = (id) => D.pages.filter((p) => p.category === id);
  const page = (cat, id) => D.pages.find((p) => p.category === cat && p.id === id);
  const route = () => (location.pathname.replace(/\/$/, '') || '/').replace('/index.html', '/');
  const cleanHref = (href) => {
    if (!href || href === '/' || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('#')) return href;
    if (!href.startsWith('/') || /\/$/.test(href) || /\.[a-z0-9]+$/i.test(href)) return href;
    return href + '/';
  };

  const icons = {
    compass: 'M50 12 62 38 88 50 62 62 50 88 38 62 12 50 38 38zM50 34v32M34 50h32',
    dna: 'M30 16c40 20 40 48 0 68M70 16C30 36 30 64 70 84M36 30h28M31 48h38M36 66h28',
    profile: 'M50 18a18 18 0 110 36 18 18 0 010-36zM22 84c8-20 48-20 56 0',
    nodes: 'M24 28h22v22H24zM54 50h22v22H54zM25 74h18M44 39h12M40 50l18 10',
    chip: 'M30 30h40v40H30zM40 40h20v20H40zM18 38h12M18 52h12M18 66h12M70 38h12M70 52h12M70 66h12',
    sigil: 'M50 12l30 18v24c0 19-12 31-30 40-18-9-30-21-30-40V30zM36 48h28M50 34v28',
    map: 'M18 24l20-8 24 8 20-8v60l-20 8-24-8-20 8zM38 16v60M62 24v60',
    cube: 'M50 16l30 17v34L50 84 20 67V33zM20 33l30 17 30-17M50 50v34',
    eye: 'M12 50s16-24 38-24 38 24 38 24-16 24-38 24-38-24-38-24zM50 38a12 12 0 100 24 12 12 0 000-24z',
    scroll: 'M30 18h40c7 0 10 5 10 11s-4 10-10 10H36v43c-8 0-14-5-14-13V27c0-5 3-9 8-9z',
    gear: 'M50 20l7 9 12-2 4 11-9 8 3 12-10 7-8-8-10 8-10-7 3-12-9-8 4-11 12 2z',
    signal: 'M20 70a42 42 0 0160 0M32 58a25 25 0 0136 0M46 72h8'
  };
  const icon = (name) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${icons[name] || icons.scroll}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  function isAdFreeDirectory() {
    return ['/updates', '/lore', '/mods', '/beginner-guide'].includes(route().replace(/\/$/, ''));
  }

  function adSlot(kind) {
    if (kind === 'banner') return '';
    if (isAdFreeDirectory()) return '';
    if (D.infoPages[route().split('/')[1]]) return '';
    return `<div class="ad-slot ad-${esc(kind)}" role="complementary" aria-label="Advertisement"><span class="ad-label">Advertisements</span><ins class="adsbygoogle" style="display:block;" data-ad-client="ca-pub-1319817671788428" data-ad-slot="6141169453" data-ad-format="auto" data-full-width-responsive="true"></ins></div>`;
  }
  function loadAds() {
    if (isAdFreeDirectory()) return;
    if (window.__GW_PRERENDER__) return;
    const script = document.querySelector('script[src*="/pagead/js/adsbygoogle.js"]');
    if (!script) return;

    // The asynchronous library and the initial loading screen can finish in either order.
    function start() {
      const pending = new Map();
      for (const unit of document.querySelectorAll('.ad-slot > ins.adsbygoogle:not([data-adsbygoogle-status])')) {
        pending.set(unit.parentElement, unit);
        // A push selects the next unit in DOM order. Do not let a hidden
        // sidebar take the request intended for an article.
        unit.remove();
      }
      if (!pending.size) return;
      const observer = window.ResizeObserver ? new ResizeObserver(requestVisible) : null;
      const reveal = new MutationObserver(requestVisible);
      function requestVisible() {
        if (document.documentElement.classList.contains('loading') || document.body.classList.contains('is-loading')) return;
        for (const [box, unit] of pending) {
          if (!box.isConnected || !box.clientWidth || getComputedStyle(box).visibility !== 'visible') continue;
          pending.delete(box);
          if (observer) observer.unobserve(box);
          box.appendChild(unit);
          try { window.adsbygoogle.push({}); } catch (e) { /* Ads unavailable. */ }
        }
        if (!pending.size) {
          reveal.disconnect();
          window.removeEventListener('resize', requestVisible);
        }
      }
      if (observer) pending.forEach((unit, box) => observer.observe(box));
      else window.addEventListener('resize', requestVisible);
      for (const node of [document.documentElement, document.body]) {
        reveal.observe(node, { attributes: true, attributeFilter: ['class'] });
      }
      requestVisible();
    }

    if (window.adsbygoogle) start();
    else script.addEventListener('load', start, { once: true });
  }
  function releaseLoadingBuffer() {
    const root = document.documentElement;
    if (root && root.classList) root.classList.remove('loading');
  }
  function sourceNotes(entity) {
    if (entity?.references?.length) {
      const links = entity.references.map(s => `<li><a href="${esc(s.url)}">${esc(s.label)}</a></li>`).join('');
      return `<aside class="source-notes"><b>Sources and scope</b><div class="src-meta"><span>${esc(entity.scope)}</span> <span>Updated <time datetime="${esc(entity.lastUpdated)}">${esc(entity.lastUpdated)}</time></span></div><ul>${links}</ul><a href="/contact/">Report a correction</a></aside>`;
    }
    if (entity?.releaseSources) {
      const links = entity.releaseSources.map((s) => `<li><a href="${esc(s.url)}">${esc(s.label)}</a></li>`).join('');
      return `<aside class="source-notes"><b>Developer sources</b><div class="src-meta">Guide updated <time datetime="${esc(entity.lastUpdated)}">${esc(entity.lastUpdated)}</time></div><ul>${links}</ul><a href="https://gamewikihub.com/news/#caves-of-qud">More Caves of Qud news on GameWikiHub</a></aside>`;
    }
    const list = (entity && entity.sources || ['officialWiki', 'officialSite']).map((k) => D.sourceRegistry[k]).filter(Boolean);
    return `<aside class="source-notes"><div class="src-head">Source Packet</div><div class="src-meta"><span><strong>Last updated:</strong> ${esc(D.site.lastUpdated)}</span><span><strong>Version note:</strong> ${esc(D.site.buildStatus)}</span></div><ul>${list.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a> - ${esc(s.note)}</li>`).join('')}</ul><p>Qud is dense and version-sensitive. Treat exact numbers, spawn behavior and mod compatibility as things to verify when a run depends on them.</p></aside>`;
  }
  function relatedBlock(p) {
    const related = relatedPages(p);
    if (!related.length) return '';
    return `<nav class="related" aria-label="Related pages"><h3>Related Archive Records</h3><div class="related-grid">${related.map((r) => `<a href="${esc(cleanHref(r.href))}">${esc(r.label)}</a>`).join('')}</div></nav>`;
  }
  function relatedPages(p, count = 5) {
    const sameCategory = D.pages
      .filter((candidate) => candidate.category === p.category && candidate.id !== p.id)
      .slice(0, count)
      .map((candidate) => ({ label: candidate.title, href: `/${candidate.category}/${candidate.id}` }));
    const explicit = (p.related || [])
      .filter((r) => r && r.href && r.href !== `/${p.category}`)
      .map((r) => ({ label: r.label, href: r.href }));
    const seen = new Set();
    return [...explicit, ...sameCategory].filter((item) => {
      if (seen.has(item.href)) return false;
      seen.add(item.href);
      return true;
    }).slice(0, count);
  }
  function sectionsHTML(sections) {
    return sections.map((s) => `<section class="article-section"><h3>${esc(s.h)}</h3>${s.body || ''}${s.list ? `<ul>${s.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</section>`).join('');
  }
  function setMeta(attr, key, value) {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.content = value || '';
  }
  function applySeo(r) {
    if (!window.WikiMeta || !document.head) return;
    const seo = window.WikiMeta.seoFor(r);
    document.title = seo.title;
    setMeta('name', 'description', seo.description);
    setMeta('name', 'keywords', seo.keywords.join(', '));
    setMeta('property', 'og:title', seo.ogTitle);
    setMeta('property', 'og:description', seo.ogDescription);
    setMeta('property', 'og:type', seo.ogType);
    setMeta('property', 'og:url', seo.canonical);
    setMeta('property', 'og:image', seo.ogImage);
    setMeta('name', 'twitter:title', seo.ogTitle);
    setMeta('name', 'twitter:description', seo.ogDescription);
    setMeta('name', 'twitter:image', seo.ogImage);
    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = seo.canonical;
    let ld = document.getElementById('coq-jsonld');
    if (!ld) {
      ld = document.createElement('script');
      ld.type = 'application/ld+json';
      ld.id = 'coq-jsonld';
      document.head.appendChild(ld);
    }
    ld.textContent = JSON.stringify(window.WikiMeta.jsonLdFor(r));
  }

  function renderLeftNav(active) {
    leftNav.innerHTML = `<h3>Zone Index</h3><ul>${D.categories.map((c) => `<li><a href="/${esc(c.id)}/" data-r="/${esc(c.id)}"><span>${esc(c.title.slice(0, 2).toUpperCase())}</span>${esc(c.title)}</a></li>`).join('')}</ul><h3>Site Info</h3><ul><li><a href="/about/" data-r="/about"><span>AB</span>About</a></li><li><a href="/privacy-policy/" data-r="/privacy-policy"><span>PP</span>Privacy Policy</a></li><li><a href="/contact/" data-r="/contact"><span>CT</span>Contact</a></li></ul>`;
    leftNav.querySelectorAll('a').forEach((a) => {
      const r = a.getAttribute('data-r');
      if (active === r || (r !== '/' && active.startsWith(r + '/'))) a.classList.add('active');
    });
  }
  function renderRightNav() {
    const fieldNote = {
      '/updates': 'Before comparing two patch notes, write down the branch, build number and one thing you expected to happen.',
      '/updates/recent-updates': 'Check the number of Floating Nearby slots before spending four points on Psionic Hands.',
      '/updates/patch-notes': 'For a world map report, record thirst and water carried separately. Include your build and branch.',
      '/mutations/best-mutations': 'Trace a route to open ground before you phase through a wall. Where will you stand when the effect ends?',
      '/mutations/physical-mutations': 'Think back to the last action that left you exposed. Did you need a faster step or a faster reload?',
      '/mutations/mental-mutations': 'Before firing your last Lase charge, check whether you have another source of light.',
      '/mutations/mutation-combos': 'Check the edges of the teleport area. You may land well beyond the room you scouted.',
      '/': 'Check the drams left after a trade before you head out of Joppa.',
      '/beginner-guide': 'Look at a creature before closing the distance. Check its attitude and difficulty.',
      '/beginner-guide/beginner-guide': 'For the watervine errand, ask Mehmet for work and bring your proof back to Elder Irudad.',
      '/beginner-guide/starting-builds': 'Check your final Strength after the Marauder bonus. The bonus costs no attribute points.'
    }[route()];
    const fact = fieldNote || D.facts[Math.floor(Math.random() * D.facts.length)];
    rightNav.innerHTML = `<h3>${fieldNote ? 'Explore guides' : 'Popular Queries'}</h3><ul><li><a href="/mutations/best-mutations/"><span>MU</span>Best Mutations</a></li><li><a href="/builds/best-builds/"><span>BU</span>Best Builds</a></li><li><a href="/comparisons/true-kin-vs-mutant/"><span>CO</span>True Kin vs Mutant</a></li><li><a href="/builds/true-kin-guide/"><span>TK</span>True Kin Guide</a></li><li><a href="/builds/esper-build/"><span>ES</span>Esper Build</a></li><li><a href="/cybernetics/best-cybernetics/"><span>CY</span>Best Cybernetics</a></li><li><a href="/factions/reputation-guide/"><span>FA</span>Reputation Guide</a></li><li><a href="/maps/golgotha/"><span>GO</span>Golgotha Guide</a></li></ul><h3>${fieldNote ? 'Field note' : 'Daily Qud Fact'}</h3><p class="terminal-note">${esc(fact)}</p>`;
  }

  function renderHome() {
    const choices = [
      ['beginner-guide', 'Choose a first errand and practice getting back.'],
      ['starting-builds', 'Spend your points on a Marauder with natural armor.'],
      ['best-mutations', 'Compare physical and mental options.'],
      ['best-builds', 'Compare the rifle and pistol starts.'],
      ['true-kin-guide', 'Choose an implant for the Face slot.'],
      ['esper-build', 'Plan a mental build around Sunder Mind.'],
      ['golgotha', 'Pick a shaft and plan the return trip.']
    ];
    const guides = choices.map(([id, label]) => {
      const p = D.pages.find((item) => item.id === id);
      return `<li><a href="/${esc(p.category)}/${esc(p.id)}/">${esc(p.title)}<span>${esc(label)}</span></a></li>`;
    });
    const archive = D.categories.map((c) => {
      const topics = pagesIn(c.id).slice(0, 3).map((p) => p.title);
      return `<a class="card cat-card" href="/${esc(c.id)}/"><span class="ico">${icon(c.icon)}</span><h4>${esc(c.title)}</h4><p>${esc(topics.join(' · '))}</p></a>`;
    });
    main.innerHTML = `<section class="hero">
      <img src="/assets/images/hero/homepage-hero.svg" alt="Tile map of desert ruins and machinery" />
      <div class="hero-content">
        <span class="hero-kicker">Live and drink</span>
        <h1>Caves of Qud Wiki</h1>
        <p>Planning your first trip from Joppa? Find the people who can give you work, set aside water for the return and check who might object to a new alliance.</p>
        <nav class="hero-buttons" aria-label="First trip from Joppa">
          <a class="btn" href="/maps/joppa/">1. Explore Joppa</a>
          <a class="btn" href="/beginner-guide/water-economy/">2. Set a water budget</a>
          <a class="btn" href="/factions/water-rituals/">3. Check water rituals</a>
        </nav>
      </div>
    </section>
    <nav class="game-news" aria-label="Game updates"><strong>News</strong><a data-gwh-news="caves-of-qud" href="https://gamewikihub.com/news/#caves-of-qud">Caves of Qud news on GameWikiHub</a><a href="https://gamewikihub.com/news/feed.xml" type="application/rss+xml">All games RSS</a><a href="/updates/patch-notes/">Patch guide</a></nav>
    <div class="home-grid">
      <section class="page"><h2>Choose a guide</h2><ul class="link-list">${guides.join('')}</ul></section>
      <section class="page terminal-panel">
        <h2>Should you buy it at Tam’s shop?</h2>
        <p>In a Joppa start, look for Tam in the southeast corner. Fresh water pays for goods and keeps you hydrated. Decide how much to save before you trade.</p>
        <p>Suppose you have 24 drams and want 16 left for travel. You can spend 8. If the deal costs 9 drams, you will leave with 15. Take something off the shopping list or trade an item to bring the cost down by at least one dram.</p>
        <p>Planning a water ritual too? If your partner wants a dram of fresh water, set that aside as well. Your shopping limit drops to 7 drams. Check their faction ties before you agree.</p>
        ${sourceNotes(D.home)}
      </section>
    </div>
    <h2 class="section-head">Browse by topic</h2><div class="cards cat-cards">${archive.join('')}</div>${adSlot('in-article')}`;
  }
  function renderCategory(id) {
    const c = category(id);
    if (!c) return render404(id);
    const pages = pagesIn(id);
    const routeAdvice = (c.decisions || []).map(x => `<h2>${esc(x.heading)}</h2><p>${esc(x.body)}</p>`).join('');
    const firstTrip = id === 'beginner-guide' ? `<h2>Did the problem start before or after the first swing?</h2>
      <p>Suppose your faction reputation is zero. A creature with a neutral demeanor may leave you alone on the road and attack in its faction’s holy place. An aggressive one can attack in either location. Use Look to check its attitude. If the trouble started before you swung, open <a href="/beginner-guide/reputation-basics/">Reputation Basics</a>.</p>
      <p>If you chose to fight, read the result of one swing. A miss points you toward the hit roll. A hit that deals no ordinary weapon damage calls for a look at armor and penetration. Follow the two stages in <a href="/beginner-guide/combat-basics/">Combat Basics</a>.</p>
      <h2>Can you reach the exit without swinging?</h2>
      <p>Suppose a hostile creature is beside you and Sprint is ready. A clear path leads back the way you came. The shorter route goes through the creature. Which route would you take?</p>
      <details style="padding:0.9em;border:1px solid currentColor;margin:1em 0">
        <summary style="cursor:pointer"><strong>Compare the two routes</strong></summary>
        <p><strong>Open path.</strong> Activate Sprint and move along the clear tiles. By default it doubles movement speed for ten turns. Watch the route as you move. A new obstacle can change your plan.</p>
        <p><strong>Blocked shortcut.</strong> A melee attack ends the sprint. If reaching the exit is the goal, avoid a route that requires a swing. The movement bonus alone cannot guarantee an escape.</p>
      </details>
      <h2>Choose your next step</h2>` : '';
    main.innerHTML = `${adSlot('banner')}<section class="page"><h1>${esc(c.heading || c.title)}</h1><div class="breadcrumb">Home / ${esc(c.title)}</div><p class="lead">${esc(c.summary)}</p>${firstTrip}${routeAdvice}<div class="cards">${pages.map((p) => `<a class="card" href="/${esc(p.category)}/${esc(p.id)}/"><h4>${esc(p.heading || p.title)}</h4><p>${esc(c.cardNotes?.[p.id] || p.summary)}</p></a>`).join('')}</div>${c.references ? sourceNotes(c) : ''}</section>${adSlot('in-article')}`;
  }
  function renderDetail(cat, id) {
    const c = category(cat);
    const p = page(cat, id);
    if (!c || !p) return render404(cat + '/' + id);
    main.innerHTML = `${adSlot('banner')}<article class="page article"><div class="breadcrumb"><a href="/${esc(c.id)}/">${esc(c.title)}</a> / ${esc(p.heading || p.title)}</div><h1>${esc(p.heading || p.title)}</h1><p class="lead">${esc(p.summary)}</p><div class="info-grid"><div>${sectionsHTML(p.sections)}${relatedBlock(p)}${sourceNotes(p)}</div><aside class="infobox"><div class="infobox-head">Quick Stats</div><dl>${p.stats.map((x, i) => `<dt>${String(i + 1).padStart(2, '0')}</dt><dd>${esc(x)}</dd>`).join('')}</dl></aside></div></article>${adSlot('in-article')}`;
  }
  function renderInfo(slug) {
    const p = D.infoPages[slug];
    if (!p) return render404(slug);
    main.innerHTML = `${adSlot('banner')}<section class="page legal-page"><h1>${esc(p.title)}</h1><div class="breadcrumb">Home / ${esc(p.title)}</div>${p.body}</section>`;
  }
  function render404(slug) {
    main.innerHTML = `<section class="page"><h1>Archive Record Missing</h1><p>No terminal record found for <code>${esc(slug)}</code>.</p><p><a href="/">Return to the archive root</a></p></section>`;
  }
  function navigate() {
    const r = route();
    renderLeftNav(r);
    renderRightNav();
    const seg = r.split('/').filter(Boolean);
    if (r === '/') renderHome();
    else if (seg.length === 1 && category(seg[0])) renderCategory(seg[0]);
    else if (seg.length === 1 && D.infoPages[seg[0]]) renderInfo(seg[0]);
    else if (seg.length === 2) renderDetail(seg[0], seg[1]);
    else render404(r);
    applySeo(r);
    setTimeout(loadAds, 0);
  }
  function go(path) {
    const clean = path.replace(/\/$/, '') || '/';
    if (clean === route()) return;
    history.pushState({}, '', clean);
    leftNav.classList.remove('open');
    navigate();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const searchIndex = Array.isArray(D.searchIndex) ? D.searchIndex : [
    ...D.categories.map((c) => ({ title: c.heading || c.title, sub: 'Category', href: '/' + c.id + '/' })),
    ...D.pages.map((p) => ({ title: p.heading || p.title, sub: category(p.category).title, href: '/' + p.category + '/' + p.id + '/', tags: p.stats.join(' ') })),
    ...Object.entries(D.infoPages).map(([k, p]) => ({ title: p.title, sub: 'Site Info', href: '/' + k + '/' }))
  ];
  function runSearch(q) {
    if (!q) {
      searchResults.classList.remove('open');
      return;
    }
    const low = q.toLowerCase();
    const matches = searchIndex.filter((x) => (x.title + ' ' + x.sub + ' ' + (x.tags || '')).toLowerCase().includes(low)).slice(0, 12);
    searchResults.innerHTML = matches.length ? matches.map((m) => `<a href="${esc(cleanHref(m.href))}">${esc(m.title)}<span>${esc(m.sub)}</span></a>`).join('') : '<div class="empty">No archive records match.</div>';
    searchResults.classList.add('open');
  }
  if (!window.__GW_PRERENDER__ && route() === '/') {
    const query = new URLSearchParams(location.search).get('q')?.trim();
    if (query) {
      searchInput.value = query;
      runSearch(query);
    }
  }
  searchInput.addEventListener('input', () => runSearch(searchInput.value.trim()));
  searchInput.addEventListener('focus', () => runSearch(searchInput.value.trim()));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) {
      if (!e.target.closest('.search')) searchResults.classList.remove('open');
      return;
    }
    const href = a.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('#')) return;
    const url = new URL(href, location.origin);
    if (url.origin !== location.origin) return;
    if (!window.__GW_PRERENDER__) {
      searchInput.value = '';
      searchResults.classList.remove('open');
      return;
    }
    e.preventDefault();
    searchInput.value = '';
    searchResults.classList.remove('open');
    go(url.pathname);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    }
    if (e.key === 'Escape') searchResults.classList.remove('open');
  });
  window.addEventListener('popstate', () => { if (window.__GW_PRERENDER__) navigate(); });
  if (menuToggle) menuToggle.onclick = () => leftNav.classList.toggle('open');
  if (window.__GW_PRERENDER__) {
    navigate();
  } else {
    setTimeout(loadAds, 0);
  }
  setTimeout(releaseLoadingBuffer, 320);
  if (document.documentElement?.hasAttribute?.('data-gwh-static')) document.documentElement.classList.add('gwh-bound');
})();
