import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import hljs from 'highlight.js';
import { posts } from '../content/posts.mjs';
import { projects } from '../content/projects.mjs';
const site = 'https://r3t0x.me';
const assetVersion = createHash('sha256')
  .update(await readFile('static/css/site.css'))
  .update(await readFile('static/js/site.js'))
  .digest('hex').slice(0, 12);
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const renderCode = (code, language = '') => hljs.getLanguage(language)
  ? hljs.highlight(code, { language, ignoreIllegals: true }).value
  : esc(code);
const archiveUrl = challenge => `/blog/?${new URLSearchParams({ collection: challenge.collection, category: challenge.category })}`;
const collectionOrder = ['Securinets ENIT Friendly CTF 2026', 'Securinets Friendly CTF 2026', 'MOJO-JOJO CTF', 'FST Bootcamp'];
const summarize = s => {
  const clipped = s.length > 138 ? s.slice(0, 138).replace(/\s+\S*$/, '') : s;
  return clipped && !/[.!?…]$/.test(clipped) ? `${clipped.replace(/[\s,;:—-]+$/, '')}…` : clipped;
};
async function loadFriendly(category) {
  try {
    const entries = JSON.parse(await readFile(`content/friendly-ctf-2026-${category}.json`, 'utf8'));
    return entries.map(entry => ({
      ...entry,
      description: entry.description.replace(/\s+/g, ' ').trim(),
      url: `/challenge/securinets-friendly-ctf-2026/${category}/${entry.slug}/index.html`,
      source: 'friendly',
    }));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}
const friendlyChallenges = [
  ...await loadFriendly('misc'),
  ...await loadFriendly('pwn'),
];
async function loadEnitFriendlyPwn() {
  try {
    const entries = JSON.parse(await readFile('content/securinets-enit-friendly-2026-pwn.json', 'utf8'));
    return entries.map(entry => ({
      ...entry,
      description: entry.description.replace(/\s+/g, ' ').trim(),
      url: `/challenge/securinets-enit-friendly-2026/pwn/${entry.slug}/index.html`,
      source: 'enit-friendly',
    }));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}
const enitFriendlyChallenges = await loadEnitFriendlyPwn();
const legacyChallenges = JSON.parse(await readFile('content/legacy-writeups.json', 'utf8')).map(entry => ({
  ...entry,
  description: summarize(entry.description.replace(/\s+/g, ' ').trim()) || `${entry.collection} binary-exploitation writeup.`,
}));
const challenges = [...legacyChallenges, ...friendlyChallenges, ...enitFriendlyChallenges];
challenges.sort((a,b) => a.collection.localeCompare(b.collection) || a.category.localeCompare(b.category) || a.title.localeCompare(b.title));
const arrow = '<span aria-hidden="true">↗</span>';
const cv = '/static/docs/Ghaith-Amdouni-CV-English.pdf';
const navLink = (href, label, key, active) => `<a href="${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`;
function shell(title, description, body, {url='/', active='home', type='website'}={}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#08080c"><title>${esc(title)} — r3t0x</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${site}${url}"><meta property="og:type" content="${type}"><meta property="og:title" content="${esc(title)} — r3t0x"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${site}${url}"><meta property="og:image" content="${site}/static/img/social-card.png"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/static/img/favicon.svg" type="image/svg+xml"><link rel="alternate" type="application/rss+xml" title="r3t0x" href="/feed.xml"><link rel="preload" href="/static/fonts/ShipporiMincho-ExtraBold-subset.woff" as="font" type="font/woff" crossorigin><script>(()=>{const r=document.documentElement;r.classList.add('js');try{const d=JSON.parse(sessionStorage.getItem('r3t0x-domain')||'null');if(d&&Date.now()-d.t<4000&&!matchMedia('(prefers-reduced-motion: reduce)').matches){r.dataset.domain=d.k;r.dataset.domainEn=d.en;r.classList.add('domain-in')}}catch{}})()</script><link rel="stylesheet" href="/static/css/site.css?v=${assetVersion}"><script src="/static/js/site.js?v=${assetVersion}" defer></script></head><body>
<a class="skip" href="#main">Skip to content</a><div class="progress" aria-hidden="true"></div>
<header class="top"><div class="wrap top-in"><a class="brand" href="/" aria-label="r3t0x home"><span class="brand-seal" lang="ja" aria-hidden="true">呪</span>r3t0x</a><nav aria-label="Main navigation">${navLink('/', 'home', 'home', active)}${navLink('/blog/', 'archive', 'blog', active)}${navLink('/projects/', 'projects', 'projects', active)}<a href="${cv}" download>cv</a></nav><button class="search-btn" type="button" data-open-search aria-label="Search the site">search <kbd>^K</kbd></button></div></header>
<main id="main">${body}</main>
<footer class="foot"><div class="wrap foot-in"><span>© ${new Date().getUTCFullYear()} Ghaith Amdouni <span class="dim">// r3t0x</span></span><nav aria-label="Elsewhere"><a href="https://github.com/Ghaith-amdouni">github</a><a href="https://www.linkedin.com/in/amdouni-ghaith">linkedin</a><a href="/feed.xml">rss</a><a href="#main">top ↑</a></nav></div></footer>
<dialog id="search-dialog" class="search" aria-labelledby="search-title"><div class="search-head"><h2 id="search-title">search</h2><button type="button" data-close-dialog aria-label="Close search">esc</button></div><label class="prompt-input"><span aria-hidden="true">&gt;</span><span class="sr-only">Search challenges, projects and pages</span><input id="site-search" type="search" placeholder="challenge, technique, project…" autocomplete="off" spellcheck="false"></label><div class="search-scopes" role="group" aria-label="Search scope"><button type="button" data-search-scope="All" aria-pressed="true">all</button><button type="button" data-search-scope="Challenge" aria-pressed="false">challenges</button><button type="button" data-search-scope="Project" aria-pressed="false">projects</button><b id="search-count"></b></div><div id="search-results" aria-live="polite"></div><div class="search-keys"><span>↑↓ move</span><span>enter open</span><span>esc close</span></div></dialog>
<div class="toast" id="toast" role="status"></div></body></html>`;
}


const inlineMarkdown = value => {
  const code = [];
  let rendered = esc(value).replace(/`([^`]+)`/g, (_, source) => {
    const marker = `@@INLINE_CODE_${code.length}@@`;
    code.push(`<code>${source}</code>`);
    return marker;
  });
  rendered = rendered
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1 ↗</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  code.forEach((snippet, index) => { rendered = rendered.replace(`@@INLINE_CODE_${index}@@`, snippet); });
  return rendered;
};

function renderMarkdown(markdown) {
  const output = [];
  const paragraph = [];
  let list = null;
  let quote = [];
  let fence = null;
  let fenceLanguage = '';
  let fenceLines = [];
  const usedIds = new Map();
  const headingId = text => {
    const base = text.toLowerCase().replace(/`/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
    const count = usedIds.get(base) || 0;
    usedIds.set(base, count + 1);
    return count ? `${base}-${count + 1}` : base;
  };
  const flushParagraph = () => {
    if (paragraph.length) output.push(`<p>${inlineMarkdown(paragraph.join(' '))}</p>`);
    paragraph.length = 0;
  };
  const flushList = () => {
    if (list) output.push(`<${list.type}>${list.items.map(item => `<li>${inlineMarkdown(item)}</li>`).join('')}</${list.type}>`);
    list = null;
  };
  const flushQuote = () => {
    if (quote.length) output.push(`<blockquote><p>${inlineMarkdown(quote.join(' '))}</p></blockquote>`);
    quote = [];
  };
  const flushText = () => { flushParagraph(); flushList(); flushQuote(); };

  for (const line of markdown.replace(/\r/g, '').split('\n')) {
    const fenceMatch = line.match(/^(```|~~~)([a-zA-Z0-9_+-]*)\s*$/);
    if (fence) {
      if (fenceMatch?.[1] === fence) {
        output.push(`<pre><code${fenceLanguage ? ` class="language-${esc(fenceLanguage)}"` : ''}>${renderCode(fenceLines.join('\n'), fenceLanguage)}</code></pre>`);
        fence = null;
        fenceLanguage = '';
        fenceLines = [];
      } else fenceLines.push(line);
      continue;
    }
    if (fenceMatch) {
      flushText();
      fence = fenceMatch[1];
      fenceLanguage = fenceMatch[2];
      continue;
    }
    if (!line.trim()) {
      flushText();
      continue;
    }
    const heading = line.match(/^(#{2,4})\s+(.+)$/);
    if (heading) {
      flushText();
      const level = Math.min(4, heading[1].length + 1);
      output.push(`<h${level} id="${headingId(heading[2])}">${inlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }
    const listItem = line.match(/^\s*(?:(\d+)\.|-)\s+(.+)$/);
    if (listItem) {
      flushParagraph();
      flushQuote();
      const type = listItem[1] ? 'ol' : 'ul';
      if (list?.type !== type) { flushList(); list = { type, items: [] }; }
      list.items.push(listItem[2]);
      continue;
    }
    if (list && /^\s{2,}\S/.test(line)) {
      list.items[list.items.length - 1] += ` ${line.trim()}`;
      continue;
    }
    if (line.startsWith('> ')) {
      flushParagraph();
      flushList();
      quote.push(line.slice(2));
      continue;
    }
    flushList();
    flushQuote();
    paragraph.push(line.trim());
  }
  if (fence) output.push(`<pre><code>${esc(fenceLines.join('\n'))}</code></pre>`);
  flushText();
  return output.join('\n');
}

const difficultyLabel = difficulty => difficulty <= 2 ? 'easy' : difficulty === 3 ? 'medium' : 'hard';

// Difficulty is shown as a sorcerer grade: 1 → Grade 4 … 5 → Special Grade.
const grades = [['四級', 'grade 4'], ['三級', 'grade 3'], ['二級', 'grade 2'], ['一級', 'grade 1'], ['特級', 'special grade']];
const meter = d => {
  const [kanji, label] = grades[Math.min(Math.max(Number(d) || 1, 1), 5) - 1];
  return `<span class="grade${d >= 5 ? ' grade-special' : ''}"><span class="seal" lang="ja" aria-hidden="true">${kanji}</span><span class="grade-en">${label}</span></span>`;
};
const shortEvent = collection => collection.replace('Securinets ', '').replace(' CTF 2026', ' 2026');
const numerals = { '01': '壱', '02': '弐', '03': '参', '04': '肆', '05': '伍', '06': '陸' };
const sectionHead = (n, title, id, link = '') => `<div class="sh"><h2${id ? ` id="${id}-title"` : ''}><span class="sh-n" lang="ja" aria-hidden="true">${numerals[n] || n}</span>${title}</h2><span class="sh-rule" aria-hidden="true"></span>${link}</div>`;
const eyebrow = (jp, en) => `<p class="eyebrow"><span lang="ja">${jp}</span>${en}</p>`;

async function buildChallengeWriteup(challenge) {
  const url = challenge.url.replace(/index\.html$/, '');
  // Imported archive HTML uses h2 for its own sections; the generated pages render
  // walkthrough headings at h3. Shift them down one level so both look the same.
  const walkThrough = challenge.writeupHtml
    ? challenge.writeupHtml
        .replace(/<(\/?)h3\b/g, '<$1h4')
        .replace(/<(\/?)h2\b/g, '<$1h3')
        // The archived walkthroughs pasted an excerpt of the solver under their own
        // "Exploit" heading; the complete script already follows under "Reference solver".
        .replace(/<h3>Exploit(?: Code)?<\/h3>[\s\S]*?(?=<h3>|$)/g, '')
    : renderMarkdown(challenge.writeup);
  const tags = (challenge.tags?.length ? challenge.tags : [challenge.category.toLowerCase()]).map(tag => `<span>${esc(tag)}</span>`).join('');
  const points = challenge.points ? `${esc(challenge.points)} pts` : 'archived';
  const back = esc(archiveUrl(challenge));
  const body = `<article class="wrap writeup">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/blog/">~/archive</a><span>/</span><a href="${back}">${esc(shortEvent(challenge.collection))}</a><span>/</span><span>${esc(challenge.category.toLowerCase())}</span></nav>
    <header class="writeup-head">
      <h1>${esc(challenge.title)}</h1>
      <p class="lede">${esc(challenge.description)}</p>
      <dl class="facts"><div><dt>author</dt><dd>${esc(challenge.author)}</dd></div><div><dt>date</dt><dd>${esc(challenge.date)}</dd></div><div><dt>category</dt><dd>${esc(challenge.category)}</dd></div><div><dt>points</dt><dd>${points}</dd></div><div><dt>grade</dt><dd>${meter(challenge.difficulty)}</dd></div></dl>
      <div class="tags">${tags}</div>
      <a class="jump" href="#solver">jump to solver ↓</a>
    </header>
    <div class="prose writeup-prose"><h2 id="walkthrough">Walkthrough</h2>${walkThrough}<h2 id="solver">Reference solver</h2><pre><code class="language-${challenge.solverLanguage}">${renderCode(challenge.solver.trim().replace(/[ \t]+$/gm, ''), challenge.solverLanguage)}</code></pre><h2 id="flag">Flag</h2><pre class="flag-output"><code>${esc(challenge.flag)}</code></pre></div>
    <footer class="writeup-end"><a href="${back}">← back to ${esc(shortEvent(challenge.collection))} / ${esc(challenge.category.toLowerCase())}</a><button type="button" class="share-post">copy link</button></footer>
  </article>`;
  const directory = challenge.url.slice(1).replace(/\/index\.html$/, '');
  await mkdir(directory, { recursive: true });
  await writeFile(`${directory}/index.html`, shell(`${challenge.title} · ${challenge.category} writeup`, challenge.description, body, { url, active: 'blog', type: 'article' }));
}

// Every collection renders through the same writeup template, so the FST Bootcamp
// and MOJO-JOJO pages match the Friendly CTF ones.
for (const challenge of challenges) await buildChallengeWriteup(challenge);

const postUrl = post => post.slug === 'taskmanager' ? '/projects/#taskpilot-devops' : post.slug === 'network-simulations' ? '/projects/#omnetpp-mesh-5g' : '/#about';
const challengeRow = c => `<a class="row" href="${c.url.replace(/index\.html$/, '')}"><span class="row-date">${esc(c.date)}</span><span class="row-event">${esc(shortEvent(c.collection))}</span><span class="cat">${esc(c.category.toLowerCase())}</span><span class="row-title">${esc(c.title)}</span>${meter(c.difficulty)}</a>`;
const latest = [...challenges].sort((a, b) => b.date.localeCompare(a.date) || collectionOrder.indexOf(a.collection) - collectionOrder.indexOf(b.collection)).slice(0, 6);
const cves = [
  { id: 'CVE-2026-160655', product: 'justhtml', title: 'XSS in to_markdown(): sanitized code text leaves its code block', affected: '0.20.0 to 3.23.0', fixed: '3.24.0', severity: 'medium 6.1', advisory: 'https://github.com/EmilStenstrom/justhtml/security/advisories/GHSA-2m7w-vjxh-3jpw', vulncheck: 'https://www.vulncheck.com/advisories/justhtml-0.20.0-before-3.24.0-xss-via-to-markdown-code-boundary-escape' },
];
const cveRow = c => `<tr><td class="cve-id"><a href="https://www.cve.org/CVERecord?id=${c.id}">${c.id}</a></td><td>${esc(c.product)} <span class="dim">· ${esc(c.title)}</span><br><small class="dim">affected ${esc(c.affected)} · fixed in ${esc(c.fixed)} · <a href="${c.advisory}">github advisory ${arrow}</a> · <a href="${c.vulncheck}">vulncheck ${arrow}</a></small></td><td class="dim">${esc(c.severity)}</td></tr>`;
const awards = [ ['02','SecuriNets International Finals 2026','International finals · 2nd place'], ['01','SecuriNets ISI National Finals','National finals'], ['01','SecuriNets ISI Qualifications','Qualifications'], ['01','Friendly CTF ENIT','Competition'], ['03','SecuriNets International Quals 2026','MENA ranking'], ['04','SecuriNets International Quals 2025','Qualifications · Africa'], ['07','SecuriNets International Finals 2025','International finals'], ['08','Claw The Flag','Top 8 finish'], ['12','SecuriNets International Quals 2026','International ranking'], ['finalist','Zodiac CTF','Qualified for finals'] ];
const experience = [
  ['now', 'Cybersecurity Consultant', 'Vamisec GmbH', 'Cybersecurity consulting at Vamisec GmbH.'],
  ['ongoing', 'Technical Team Instructor', 'SecuriNets', 'Teach technical workshops and guide learners through practical cybersecurity and binary-exploitation material.'],
  ['aug 2026', 'Digital Forensics Police Internship', 'FACEIS · AI & security engineering', 'Designed and built a facial investigation platform combining RetinaFace detection, ArcFace embeddings, FAISS similarity search, role-based access, and audited investigation workflows. <a href="/projects/#faceis">case notes ↗</a>'],
  ['jun–aug 2024', 'Web Development Intern', 'Zedka Services', 'Contributed to the MSJVerre website across front end and back end, page optimization, content integration, and technical configuration.'],
  ['student', 'Networks & Telecommunications', 'INSAT · Tunis', 'National Institute of Applied Science and Technology, with interests spanning cybersecurity, networking, and software development.'],
];
const certs = [['Wiz Cloud Delivery Professional','Wiz','https://certified.training.wiz.io/0fdb705c-512f-4057-8daa-cea5dcc98963'],['CCNA: Introduction to Networks','Cisco'],['CCNA: Switching, Routing & Wireless Essentials','Cisco'],['Google Cybersecurity','Coursera'],["CS50's Introduction to Computer Science",'Harvard'],['Certified Red Team Operations Management','']];
const homeProjects = projects.filter(project => project.featured);
const projectRow = p => `<a class="row project-row" href="/projects/#${p.slug}"><span class="row-title">${esc(p.title)}</span><span class="row-kicker">${esc(p.kicker.toLowerCase())}</span><span class="row-desc">${esc(p.description)}</span></a>`;

const home = `<section class="wrap hero" aria-labelledby="hero-title">
  <div class="hero-copy">
    ${eyebrow('領域展開', 'domain expansion')}
    <h1 id="hero-title">Ghaith Amdouni</h1>
    <p class="hero-role">binary exploitation <span class="dim">/</span> systems <span class="dim">/</span> networks</p>
    <p class="hero-text">I pull things apart to understand how they work. Cybersecurity Consultant at Vamisec GmbH, SecuriNets Technical Team Instructor, CTF player and challenge author, studying Networks &amp; Telecommunications at INSAT in Tunis.</p>
    <div class="actions"><a class="btn btn-primary" href="/blog/">open the archive ${arrow}</a><a class="btn" href="${cv}" download>cv.pdf ↓</a></div>
    <p class="links"><a href="https://github.com/Ghaith-amdouni">github</a><a href="https://www.linkedin.com/in/amdouni-ghaith">linkedin</a><a href="mailto:ghaith.amdouni@insat.ucar.tn">email</a></p>
  </div>
  <figure class="portrait"><img src="/static/img/ghaith.webp" alt="Ghaith Amdouni at a technology event" width="800" height="1200" fetchpriority="high"><figcaption><span lang="ja">術師</span> r3t0x</figcaption></figure>
</section>

<section class="wrap section" aria-labelledby="latest-title">${sectionHead('01', 'latest writeups', 'latest', `<a class="sh-link" href="/blog/">all ${challenges.length} ${arrow}</a>`)}
  <div class="rows">${latest.map(challengeRow).join('')}</div>
</section>

<section class="wrap section" id="about" aria-labelledby="about-title">${sectionHead('02', 'about', 'about')}
  <div class="split">
    <div class="prose-sm">
      <p>Somewhere between a packet trace and a debugger, I feel at home.</p>
      <p>I'm a Cybersecurity Consultant at Vamisec GmbH, a SecuriNets Technical Team Instructor, and a Networks &amp; Telecommunications student at <a href="https://insat.rnu.tn/">INSAT</a>, based in Tunis. My work connects cybersecurity, Linux, networking and software development.</p>
      <p>I build challenges, compete in CTFs, and explore the layers underneath the interface. From network simulations to cloud-native applications, I like understanding the whole system.</p>
      <div class="tags">${['binary exploitation','c / c++','python','linux','docker','kubernetes','networking','devsecops'].map(t => `<span>${t}</span>`).join('')}</div>
    </div>
    <div class="term" aria-label="Interactive terminal">
      <div class="term-bar"><span>r3t0x@arch: ~</span><span>zsh</span></div>
      <div id="terminal-output" class="term-out" role="log" aria-live="polite"><p class="dim">type <span class="acc">help</span> to look around.</p></div>
      <form id="terminal-form" class="term-in"><label for="terminal-input"><span class="acc">r3t0x</span>@arch <span class="hot">❯</span></label><input id="terminal-input" placeholder="help" autocomplete="off" spellcheck="false" maxlength="120"></form>
    </div>
  </div>
</section>

<section class="wrap section" id="achievements" aria-labelledby="ctf-title">${sectionHead('03', 'achievements', 'ctf')}
  <table class="table cves" id="cves"><thead><tr><th scope="col">cve</th><th scope="col">finding</th><th scope="col">cvss 3.1</th></tr></thead><tbody>${cves.map(cveRow).join('')}</tbody></table>
  <table class="table"><thead><tr><th scope="col">rank</th><th scope="col">event</th><th scope="col">stage</th></tr></thead><tbody>${awards.map(([rank, name, detail]) => `<tr${rank === '01' || rank === '02' ? ' class="first"' : ''}><td class="rank${/^\d+$/.test(rank) ? '' : ' rank-text'}">${/^\d+$/.test(rank) ? `#${rank}` : rank}</td><td>${name}</td><td class="dim">${detail}</td></tr>`).join('')}</tbody></table>
</section>

<section class="wrap section" id="projects" aria-labelledby="projects-title">${sectionHead('04', 'projects', 'projects', `<a class="sh-link" href="/projects/">all projects ${arrow}</a>`)}
  <div class="rows">${homeProjects.map(projectRow).join('')}</div>
</section>

<section class="wrap section" id="experience" aria-labelledby="exp-title">${sectionHead('05', 'experience', 'exp')}
  <div class="split">
    <ol class="log">${experience.map(([when, role, org, text]) => `<li><span class="log-when">${when}</span><div><h3>${role}</h3><p class="dim">${org}</p><p>${text}</p></div></li>`).join('')}</ol>
    <div class="certs"><h3>certifications</h3><ul>${certs.map(([name, issuer, url]) => `<li><span>${url ? `<a href="${url}">${name}</a>` : name}</span>${issuer ? `<small>${issuer}</small>` : ''}</li>`).join('')}</ul><a href="https://www.credly.com/users/ghaith-amdouni">credly profile ${arrow}</a></div>
  </div>
</section>

<section class="wrap section contact" id="contact" aria-labelledby="contact-title">${sectionHead('06', 'contact', 'contact')}
  <p class="contact-line">Projects, CTFs, systems, or a good conversation. My inbox is open.</p>
  <div class="actions"><a class="btn btn-primary" href="mailto:ghaith.amdouni@insat.ucar.tn">say hello ${arrow}</a><button class="btn" type="button" data-copy-email>copy email</button></div>
  <p class="visits"><img src="https://hits.sh/ghaith-amdouni.github.io.svg?view=total&amp;style=flat-square&amp;label=visits&amp;color=ffb000&amp;labelColor=111114" alt="Visit count" width="96" height="20" loading="lazy"></p>
</section>`;
await writeFile('index.html', shell('Ghaith Amdouni · Binary exploitation & systems', 'The personal blog and portfolio of Ghaith Amdouni (r3t0x). CTF challenges, Linux, networking, and projects.', home));
// Keep old résumé bookmarks working; the full portfolio now lives on the home page.
await mkdir('resume', {recursive:true});
await writeFile('resume/index.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/#experience"><link rel="canonical" href="${site}/"><title>Experience · Ghaith Amdouni</title></head><body><p>The résumé is now part of the <a href="/#experience">main portfolio</a>. <a href="${cv}" download>Download the English CV</a>.</p></body></html>`);

const projectCase = (project, index) => `<details id="${project.slug}" class="case">
  <summary><span class="case-n">${String(index + 1).padStart(2, '0')}</span><span class="case-main"><span class="case-kicker">${esc(project.kicker.toLowerCase())}</span><span class="case-title">${esc(project.title)}</span><span class="case-desc">${esc(project.description)}</span><span class="case-stack">${project.stack.map(s => esc(s)).join(' · ')}</span></span><span class="case-toggle" aria-hidden="true"></span></summary>
  <div class="prose case-body">${project.body}<div class="actions"><a class="btn btn-primary" href="${project.repo}">source on github ${arrow}</a><button class="btn" type="button" data-close-project>close ↑</button></div></div>
</details>`;
const projectsBody = `<div class="wrap page">
  <header class="page-head">${eyebrow('術式', 'cursed techniques')}<h1>projects</h1><p class="lede">Security research, exploit development, infrastructure, networks and embedded systems, selected from my public GitHub work. <a href="https://github.com/Ghaith-amdouni?tab=repositories">all repositories ${arrow}</a></p></header>
  <div class="cases">${projects.map(projectCase).join('')}</div>
</div>`;
await mkdir('projects',{recursive:true});
await writeFile('projects/index.html', shell('Projects', 'Selected security, systems, DevOps, networking, and embedded projects by Ghaith Amdouni.', projectsBody, {url:'/projects/', active:'projects'}));

function challengeEntry(c, i) {
  const tier = c.difficulty <= 2 ? 'entry' : c.difficulty === 3 ? 'intermediate' : 'advanced';
  return `<article class="archive-entry" data-index="${i}" data-title="${esc(c.title)}" data-category="${esc(c.category)}" data-collection="${esc(c.collection)}" data-search="${esc(`${c.description} ${(c.tags || []).join(' ')}`)}" data-difficulty="${c.difficulty}" data-level="${tier}">
    <a class="row" href="${c.url.replace(/index\.html$/, '')}"><span class="cat">${esc(c.category.toLowerCase())}</span><span class="row-title">${esc(c.title)}</span><span class="row-desc">${esc(summarize(c.description))}</span><span class="row-pts">${c.points ? esc(c.points) : '—'}</span>${meter(c.difficulty)}</a>
  </article>`;
}
const difficultyFilters = [
  ['All','all',challenges.length],
  ['entry','grade 4–3',challenges.filter(c=>c.difficulty<=2).length],
  ['intermediate','grade 2',challenges.filter(c=>c.difficulty===3).length],
  ['advanced','grade 1+',challenges.filter(c=>c.difficulty>=4).length]
];
const collectionDescriptions = {
  'FST Bootcamp': 'Binary-exploitation training labs created for the FST Bootcamp.',
  'MOJO-JOJO CTF': 'Original pwn challenges authored for the MOJO-JOJO CTF collection.',
  'Securinets ENIT Friendly CTF 2026': 'Pwn challenges authored by r3t0x for Securinets ENIT Friendly CTF 2026.',
  'Securinets Friendly CTF 2026': 'Official misc and pwn walkthroughs from Securinets Friendly CTF 2026.'
};
const challengeCollections = collectionOrder.map(collection => {
  const entries = challenges.map((challenge, index) => ({challenge, index})).filter(item => item.challenge.collection === collection);
  const slug = collection.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const categories = [...new Set(entries.map(({ challenge }) => challenge.category))];
  const tracks = categories.map(category => {
    const list = entries.filter(({ challenge }) => challenge.category === category);
    const label = categories.length > 1 ? `<h3 class="track-head">${esc(category.toLowerCase())} <span data-category-count>${list.length}</span></h3>` : '';
    return `<section class="track" data-category-track="${esc(category)}">${label}<div class="rows" data-category-grid="${esc(category)}">${list.map(({challenge,index}) => challengeEntry(challenge,index)).join('')}</div></section>`;
  }).join('');
  return `<section class="challenge-collection" data-collection-group="${esc(collection)}" aria-labelledby="collection-${slug}"><header class="coll-head"><h2 id="collection-${slug}">${esc(collection)}</h2><span class="dim" data-collection-count>${entries.length} challenges</span><p>${collectionDescriptions[collection] || 'CTF challenge writeups and reference solvers.'}</p></header>${tracks}</section>`;
}).join('');
const categoryOptions = [...new Set(challenges.map(challenge => challenge.category))].sort().map(category => `<option>${esc(category)}</option>`).join('');
const eventTabs = [...collectionOrder, 'All'].map(collection => {
  const label = collection === 'All' ? 'all events' : shortEvent(collection);
  const count = challenges.filter(challenge => collection === 'All' || challenge.collection === collection).length;
  return `<a href="/blog/?collection=${encodeURIComponent(collection)}" data-event="${esc(collection)}">${esc(label)}<span>${count}</span></a>`;
}).join('');
const archiveBody = `<div class="wrap page archive">
  <header class="page-head">${eyebrow('呪物録', 'cursed object registry')}<h1>challenge archive</h1><p class="lede">CTF writeups, complete solvers and original labs, organized by event, category and difficulty.</p></header>
  <nav class="event-tabs" aria-label="Choose CTF event">${eventTabs}</nav>
  <form class="toolbar" id="archive-form" role="search">
    <label class="prompt-input"><span aria-hidden="true">&gt;</span><span class="sr-only">Search challenges</span><input type="search" id="archive-search" name="q" placeholder="search the registry…" autocomplete="off" spellcheck="false"></label>
    <div class="filters" role="group" aria-label="Filter difficulty">${difficultyFilters.map(([id,label,count],i)=>`<button type="button" data-level="${id}" aria-pressed="${i===0}">${label} <span>${count}</span></button>`).join('')}</div>
    <label class="select"><span class="sr-only">Category</span><select id="category-filter"><option value="All">all categories</option>${categoryOptions}</select></label>
    <label class="select"><span class="sr-only">Sort</span><select id="archive-sort" name="sort"><option value="default">default order</option><option value="difficulty-asc">grade 4 first</option><option value="difficulty-desc">special grade first</option><option value="az">title a–z</option><option value="za">title z–a</option></select></label>
  </form>
  <p class="readout"><span id="result-hint">choose an event or search the registry.</span><b id="result-count" role="status">${challenges.length} challenges</b></p>
  <div id="archive-results">${challengeCollections}</div>
  <div id="archive-empty" class="empty" hidden><p>No cursed energy detected.</p><button class="btn" type="button" id="reset-filters">reset filters</button></div>
</div>`;
await mkdir('blog',{recursive:true});
await writeFile('blog/index.html', shell('The challenge archive', 'Explore Ghaith Amdouni’s CTF writeups, reference solvers, and original challenge collections.', archiveBody, {url:'/blog/', active:'blog'}));
// Older note URLs stay compatible after project notes move to ~/projects.
for (const p of posts) {
  const target = postUrl(p);
  await mkdir(`blog/${p.slug}`, {recursive:true});
  await writeFile(`blog/${p.slug}/index.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${target}"><link rel="canonical" href="${site}${target}"><title>${esc(p.title)}</title></head><body><a href="${target}">Continue to ${esc(p.title)}</a></body></html>`);
}
await writeFile('404.html', shell('404 · Not found', 'This page does not exist. Return to the r3t0x archive.', `<section class="wrap page error">${eyebrow('未登録', 'unregistered')}<h1>404 · not found</h1><p class="lede">No cursed energy detected at this address. The page may have moved.</p><div class="actions"><a class="btn btn-primary" href="/">return home</a><a class="btn" href="/blog/">open the registry</a></div></section>`, {url:'/404.html'}));

const pages=[{title:'Home',url:'/',category:'Page',description:'Ghaith Amdouni · r3t0x'},{title:'About Ghaith',url:'/#about',category:'Page',description:'Biography and interactive terminal'},{title:'Projects',url:'/projects/',category:'Page',description:'Security, systems, DevOps, networking, and embedded project notes'},{title:'Experience',url:'/#experience',category:'Page',description:'Cybersecurity Consultant at Vamisec GmbH · SecuriNets Technical Team Instructor · certifications'},{title:'English CV · Download',url:'/static/docs/Ghaith-Amdouni-CV-English.pdf',category:'PDF',description:'Ghaith Amdouni’s English résumé'},{title:'Challenge archive',url:'/blog/',category:'Page',description:'Browse CTF writeups, complete solvers, and original challenge collections'},...cves.map(c=>({title:`${c.id} · ${c.product}`,url:'/#cves',category:'Page',description:c.title})),...projects.map(project=>({title:project.title,url:`/projects/#${project.slug}`,category:'Project',description:project.description})),...posts.map(p=>({...p,body:undefined,url:postUrl(p)})),...challenges.map(({title,url,category,collection,description,difficulty})=>({title,url,category,collection,description,difficulty}))];
await mkdir('static/data',{recursive:true}); await writeFile('static/data/search.json',JSON.stringify(pages));
await writeFile('feed.xml',`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>r3t0x · Ghaith Amdouni</title><link>${site}</link><description>Notes on systems, networking, and projects.</description><language>en</language><atom:link href="${site}/feed.xml" rel="self" type="application/rss+xml"/>${posts.map(p=>`<item><title>${esc(p.title)}</title><link>${site}${postUrl(p)}</link><guid>${site}${postUrl(p)}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`).join('')}</channel></rss>`);
await writeFile('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/','/blog/','/projects/',...challenges.map(c=>c.url)].map(u=>`<url><loc>${site}${esc(u)}</loc></url>`).join('')}</urlset>`);
await writeFile('robots.txt',`User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
console.log(`Built Home, ${challenges.length}-card Challenge Archive, and ${projects.length}-case Projects page, plus compatibility redirects, search, RSS, and sitemap.`);
