const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escapeHtml = (value) => String(value).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
const EMAIL = 'ghaith.amdouni@insat.ucar.tn';

const toast = (message) => {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2200);
};

const copyText = async (value, success) => {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const focused = document.activeElement;
    const input = document.createElement('textarea');
    input.value = value;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { /* Manual selection remains available. */ }
    input.remove();
    focused?.focus({ preventScroll: true });
    if (!copied) { toast('copy unavailable — select the text manually'); return false; }
  }
  toast(success);
  return true;
};

// Code blocks get a terminal-style title bar with a copy button kept outside the scrollable code.
$$('.writeup-prose pre').forEach((pre) => {
  const code = $('code', pre) || pre;
  const source = code.textContent;
  const language = code.className.match(/language-([\w+-]+)/)?.[1];
  const label = pre.classList.contains('flag-output') ? 'flag' : language || 'code';
  const block = document.createElement('div');
  block.className = 'code-block-tools';
  const toolbar = document.createElement('div');
  toolbar.className = 'code-toolbar';
  const name = document.createElement('span');
  name.textContent = label;
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = 'copy';
  copy.setAttribute('aria-label', `Copy ${label}`);
  let resetTimer;
  copy.addEventListener('click', async () => {
    clearTimeout(resetTimer);
    const copied = await copyText(source, 'copied to clipboard');
    copy.textContent = copied ? 'copied ✓' : 'retry';
    resetTimer = setTimeout(() => { copy.textContent = 'copy'; }, 2000);
  });
  toolbar.append(name, copy);
  const host = pre.parentElement?.classList.contains('codehilite') ? pre.parentElement : pre;
  host.before(block);
  block.append(toolbar, host);
  pre.tabIndex = 0;
  pre.setAttribute('aria-label', `${label} block; scroll horizontally for long lines`);
});

// Reading progress: a thin amber line at the top.
const progress = $('.progress');
if (progress) {
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = `${max > 0 ? Math.min(Math.max(scrollY / max, 0), 1) * 100 : 0}%`;
  };
  addEventListener('scroll', update, { passive: true });
  update();
}

// Command palette shared by every page (Ctrl/⌘ K).
const dialog = $('#search-dialog');
const searchInput = $('#site-search');
const searchResults = $('#search-results');
const searchCount = $('#search-count');
const searchScopeButtons = $$('[data-search-scope]');
let searchIndex = [];
let activeSearchScope = 'All';
const loadSearch = async () => {
  if (searchIndex.length) return searchIndex;
  try {
    const response = await fetch('/static/data/search.json');
    if (!response.ok) throw new Error('index unavailable');
    searchIndex = await response.json();
  } catch {
    searchIndex = [
      { title: 'Home', url: '/', category: 'Page', description: 'Ghaith Amdouni · r3t0x' },
      { title: 'Challenge archive', url: '/blog/', category: 'Page', description: 'CTF writeups and reference solvers' },
      { title: 'Projects', url: '/projects/', category: 'Page', description: 'Security, systems and networking projects' }
    ];
  }
  return searchIndex;
};
const kindOf = (item) => ['Pwn', 'Misc', 'Web', 'Crypto', 'Reverse', 'Forensics'].includes(item.category) ? 'Challenge' : item.category || 'Page';
const renderSearch = (query = '') => {
  if (!searchResults) return;
  const needle = query.trim().toLowerCase();
  let matches = searchIndex.filter((item) => {
    const scopeMatch = activeSearchScope === 'All' || kindOf(item) === activeSearchScope;
    const textMatch = `${item.title} ${item.category} ${item.description || ''} ${item.collection || ''}`.toLowerCase().includes(needle);
    return scopeMatch && textMatch;
  });
  if (!needle && activeSearchScope === 'All') matches = matches.filter((item) => ['Challenge', 'Project'].includes(kindOf(item)));
  const total = matches.length;
  matches = matches.slice(0, 12);
  if (searchCount) searchCount.textContent = `${total} ${total === 1 ? 'match' : 'matches'}`;
  searchResults.innerHTML = matches.length
    ? matches.map((item) => {
      const kind = kindOf(item);
      const sigil = kind === 'Challenge' ? item.category.toLowerCase() : kind === 'Project' ? 'project' : kind === 'PDF' ? 'pdf' : 'page';
      return `<a class="search-result" href="${escapeHtml(item.url)}"><span class="result-sigil">[${escapeHtml(sigil)}]</span><span class="result-copy"><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.collection ? `${item.collection} — ${item.description || ''}` : item.description || '')}</small></span></a>`;
    }).join('')
    : '<div class="search-result"><span class="result-sigil hot">[404]</span><span class="result-copy"><strong>no cursed energy detected</strong><small>try pwn, rop, ret2libc, kubernetes, or a challenge name</small></span></div>';
  $$('a[href$=".pdf"]', searchResults).forEach(link => link.setAttribute('download', ''));
};
const openSearch = async () => {
  if (!dialog || !searchInput) return;
  if (!dialog.open) dialog.showModal();
  requestAnimationFrame(() => searchInput.focus());
  await loadSearch();
  renderSearch(searchInput.value);
};
$$('[data-open-search]').forEach((button) => button.addEventListener('click', openSearch));
$$('[data-close-dialog]').forEach((button) => button.addEventListener('click', () => dialog?.close()));
searchInput?.addEventListener('input', () => renderSearch(searchInput.value));
searchScopeButtons.forEach((button) => button.addEventListener('click', () => {
  activeSearchScope = button.dataset.searchScope;
  searchScopeButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  renderSearch(searchInput?.value || '');
  searchInput?.focus();
}));
dialog?.addEventListener('click', (event) => {
  if (event.target !== dialog) return;
  const b = dialog.getBoundingClientRect();
  if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) dialog.close();
});
dialog?.addEventListener('keydown', (event) => {
  const links = $$('a.search-result', searchResults);
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const current = links.indexOf(document.activeElement);
    const next = current + (event.key === 'ArrowDown' ? 1 : -1);
    (links[(next + links.length) % links.length] || searchInput).focus();
  }
  if (event.key === 'Enter' && document.activeElement === searchInput && links[0]) {
    event.preventDefault(); links[0].click();
  }
});
addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    dialog?.open ? dialog.close() : openSearch();
  }
  if (event.key === 'Escape' && dialog?.open) dialog.close();
});

// The small terminal on the home page doubles as navigation and an easter egg.
const terminalForm = $('#terminal-form');
const terminalInput = $('#terminal-input');
const terminalOutput = $('#terminal-output');
const terminalCommands = {
  help: 'commands: <span class="red">whoami</span> · neofetch · ls · blog · projects · resume · github · contact · uname · pacman · clear',
  whoami: 'Ghaith (r3t0x) — Cybersecurity Consultant at Vamisec GmbH, SecuriNets Technical Team Instructor, INSAT student, challenge author, CTF player.',
  neofetch: '<span class="red">OS</span> Arch Linux x86_64<br><span class="red">Shell</span> zsh<br><span class="red">Focus</span> pwn / systems / networks<br><span class="red">Status</span> <span class="green">learning</span>',
  ls: '<a href="/blog/">archive/</a> &nbsp; <a href="/projects/">projects/</a> &nbsp; <a href="/static/docs/Ghaith-Amdouni-CV-English.pdf" download>resume.pdf</a> &nbsp; <span class="muted">flag.txt</span>',
  uname: 'Linux arch 6.x.x-arch1-1 #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux',
  pacman: ':: Synchronizing curiosity databases…<br><span class="green">there is nothing to do</span>',
  blog: '<a href="/blog/">opening ~/archive →</a>',
  projects: '<a href="/projects/">opening ~/projects →</a>',
  resume: '<a href="/static/docs/Ghaith-Amdouni-CV-English.pdf" download>download cv ↓</a>',
  github: '<a href="https://github.com/Ghaith-amdouni">github.com/Ghaith-amdouni ↗</a>',
  contact: `<a href="mailto:${EMAIL}">${EMAIL} ↗</a>`,
  'cat flag.txt': '<span class="red">r3t0x{curiosity_is_the_real_primitive}</span>'
};
terminalForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const raw = terminalInput.value.trim();
  if (!raw) return;
  const command = raw.toLowerCase().replace(/\s+/g, ' ');
  const prompt = document.createElement('p');
  prompt.textContent = `r3t0x@arch ❯ ${raw}`;
  terminalOutput.appendChild(prompt);
  if (command === 'clear') {
    terminalOutput.innerHTML = '';
  } else {
    const line = document.createElement('p');
    line.innerHTML = terminalCommands[command] || `<span class="error">zsh: command not found: ${escapeHtml(raw)}</span>`;
    terminalOutput.appendChild(line);
  }
  while (terminalOutput.children.length > 60) terminalOutput.firstElementChild.remove();
  terminalInput.value = '';
  terminalOutput.scrollTop = terminalOutput.scrollHeight;
});

// Archive: event tabs, grep, difficulty/category filters, sorting, and shareable URL state.
const archiveEntries = $$('.archive-entry');
const archiveSearch = $('#archive-search');
const archiveSort = $('#archive-sort');
const eventTabs = $$('.event-tabs [data-event]');
const defaultCollection = eventTabs[0]?.dataset.event || 'All';
const categoryFilter = $('#category-filter');
const levelButtons = $$('.filters [data-level]');
const resultCount = $('#result-count');
const resultHint = $('#result-hint');
const archiveEmpty = $('#archive-empty');
const archiveGroups = $$('.challenge-collection');
let activeCollection = defaultCollection;
let activeLevel = 'All';
const filterArchive = ({ updateUrl = true } = {}) => {
  if (!archiveEntries.length) return [];
  const query = (archiveSearch?.value || '').trim().toLowerCase();
  const collection = activeCollection;
  const category = categoryFilter?.value || 'All';
  const visible = archiveEntries.filter((entry) => {
    const match = (activeLevel === 'All' || entry.dataset.level === activeLevel)
      && (collection === 'All' || entry.dataset.collection === collection)
      && (category === 'All' || entry.dataset.category === category)
      && (!query || `${entry.dataset.title} ${entry.dataset.search} ${entry.dataset.collection}`.toLowerCase().includes(query));
    entry.hidden = !match;
    return match;
  });
  const sort = archiveSort?.value;
  visible.sort((a, b) => {
    if (sort === 'az' || sort === 'za') return a.dataset.title.localeCompare(b.dataset.title) * (sort === 'za' ? -1 : 1);
    if (sort === 'difficulty-asc' || sort === 'difficulty-desc') return (Number(a.dataset.difficulty) - Number(b.dataset.difficulty)) * (sort === 'difficulty-desc' ? -1 : 1);
    return Number(a.dataset.index) - Number(b.dataset.index);
  });
  visible.forEach((entry) => {
    const group = archiveGroups.find((item) => item.dataset.collectionGroup === entry.dataset.collection);
    const grid = group && $$('[data-category-grid]', group).find((item) => item.dataset.categoryGrid === entry.dataset.category);
    grid?.appendChild(entry);
  });
  archiveGroups.forEach((group) => {
    const inGroup = visible.filter((entry) => entry.dataset.collection === group.dataset.collectionGroup);
    group.hidden = inGroup.length === 0;
    const label = $('[data-collection-count]', group);
    if (label) label.textContent = `${inGroup.length} ${inGroup.length === 1 ? 'challenge' : 'challenges'}`;
    $$('[data-category-track]', group).forEach((track) => {
      const count = inGroup.filter((entry) => entry.dataset.category === track.dataset.categoryTrack).length;
      track.hidden = count === 0;
      const trackLabel = $('[data-category-count]', track);
      if (trackLabel) trackLabel.textContent = count;
    });
  });
  eventTabs.forEach((tab) => {
    if (tab.dataset.event === collection) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });
  levelButtons.forEach((button) => {
    const count = archiveEntries.filter((entry) =>
      (collection === 'All' || entry.dataset.collection === collection) &&
      (category === 'All' || entry.dataset.category === category) &&
      (button.dataset.level === 'All' || entry.dataset.level === button.dataset.level)
    ).length;
    $('span', button).textContent = count;
  });
  if (resultCount) resultCount.textContent = `${visible.length} ${visible.length === 1 ? 'challenge' : 'challenges'}`;
  if (resultHint) {
    const single = Boolean(query && visible.length === 1);
    resultHint.textContent = single ? 'press enter to open this writeup.' : 'choose an event or search the registry.';
    resultHint.classList.toggle('is-match', single);
  }
  if (archiveEmpty) archiveEmpty.hidden = visible.length !== 0;
  if (updateUrl) {
    const params = new URLSearchParams();
    if (query) params.set('q', archiveSearch.value.trim());
    if (activeLevel !== 'All') params.set('level', activeLevel);
    if (category !== 'All') params.set('category', category);
    params.set('collection', collection);
    if (sort && sort !== 'default') params.set('sort', sort);
    history.replaceState({}, '', `${location.pathname}?${params}${location.hash}`);
  }
  return visible;
};
const restoreArchiveState = () => {
  const params = new URLSearchParams(location.search);
  if (archiveSearch) archiveSearch.value = params.get('q') || '';
  const requestedLevel = params.get('level');
  activeLevel = levelButtons.some((button) => button.dataset.level === requestedLevel) ? requestedLevel : 'All';
  const requestedCollection = params.get('collection') === 'MOJO-JOJO' ? 'MOJO-JOJO CTF' : params.get('collection');
  activeCollection = eventTabs.some((tab) => tab.dataset.event === requestedCollection) ? requestedCollection : defaultCollection;
  if (categoryFilter) categoryFilter.value = [...categoryFilter.options].some((option) => option.value === params.get('category')) ? params.get('category') : 'All';
  if (archiveSort) archiveSort.value = [...archiveSort.options].some((option) => option.value === params.get('sort')) ? params.get('sort') : 'default';
  levelButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.level === activeLevel)));
  filterArchive({ updateUrl: false });
};
if (archiveEntries.length) {
  restoreArchiveState();
  addEventListener('popstate', restoreArchiveState);
  eventTabs.forEach((tab) => tab.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (activeCollection === tab.dataset.event) return;
    activeCollection = tab.dataset.event;
    if (categoryFilter && activeCollection !== 'All' && !archiveEntries.some((entry) => entry.dataset.collection === activeCollection && entry.dataset.category === categoryFilter.value)) categoryFilter.value = 'All';
    const params = new URLSearchParams(location.search);
    params.set('collection', activeCollection);
    history.pushState({}, '', `${location.pathname}?${params}`);
    filterArchive();
  }));
  levelButtons.forEach((button) => button.addEventListener('click', () => {
    activeLevel = button.dataset.level;
    levelButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    filterArchive();
  }));
  archiveSearch?.addEventListener('input', () => filterArchive());
  archiveSort?.addEventListener('change', () => filterArchive());
  categoryFilter?.addEventListener('change', () => filterArchive());
  $('#reset-filters')?.addEventListener('click', () => {
    activeLevel = 'All';
    if (archiveSearch) archiveSearch.value = '';
    if (archiveSort) archiveSort.value = 'default';
    if (categoryFilter) categoryFilter.value = 'All';
    levelButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.level === 'All')));
    filterArchive();
  });
  $('#archive-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const query = (archiveSearch?.value || '').trim();
    const visible = filterArchive();
    if (query && visible.length === 1) $('a', visible[0])?.click();
  });
}

// Project links (/projects/#slug) open the matching notes in place.
const openLinkedProject = () => {
  if (!location.hash) return;
  const project = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!project?.matches('details.case')) return;
  project.open = true;
  requestAnimationFrame(() => project.scrollIntoView({ block: 'start' }));
};
addEventListener('hashchange', openLinkedProject);
openLinkedProject();
$$('[data-close-project]').forEach(button => button.addEventListener('click', () => {
  const project = button.closest('details');
  project.open = false;
  $('summary', project).focus();
  project.scrollIntoView({ block: 'nearest' });
}));

$$('[data-copy-email]').forEach((button) => button.addEventListener('click', () => copyText(EMAIL, 'email copied')));
$$('.share-post').forEach((button) => button.addEventListener('click', () => copyText(location.href, 'link copied')));

/* ===== Domain expansion page transition ======================================
   Leaving: a void bursts from the click point and the destination's name is
   written in kanji. Arriving: the inline <head> script keeps the same void on
   screen, and CSS tears it open from the centre. Works in every modern browser;
   modifier clicks, downloads, external links and reduced motion skip it. */
const motionOK = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const domains = [
  [/^\/blog\/?$/, '呪物録', 'cursed object registry'],
  [/^\/projects\/?$/, '術式', 'cursed techniques'],
  [/^\/challenge\//, '呪物', null],
  [/^\/$/, '領域展開', 'domain expansion'],
];
const domainFor = (url, link) => {
  const match = domains.find(([pattern]) => pattern.test(url.pathname)) || [null, '領域展開', 'domain expansion'];
  const label = match[2] || link.querySelector('.row-title, strong')?.textContent || link.textContent;
  return { kanji: match[1], label: label.trim().slice(0, 48) };
};
let leaving = false;
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!motionOK || leaving || !link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = new URL(link.href, location.href);
  if (target.origin !== location.origin || link.hasAttribute('download') || link.target === '_blank') return;
  if (target.pathname === location.pathname || /\.(pdf|xml|json|svg|png|webp)$/i.test(target.pathname)) return;
  event.preventDefault();
  leaving = true;
  if (dialog?.open) dialog.close();
  const { kanji, label } = domainFor(target, link);
  const x = event.clientX || innerWidth / 2;
  const y = event.clientY || innerHeight / 2;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 2 + 40;
  const overlay = document.createElement('div');
  overlay.className = 'domain-out';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.cssText = `--x:${x}px;--y:${y}px;--reach:${reach}px`;
  overlay.innerHTML = `<i class="domain-echo"></i><i class="domain-echo"></i><i class="domain-void"></i><div class="domain-word"><b lang="ja">${[...kanji].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</b><small>${escapeHtml(label)}</small></div>`;
  document.body.appendChild(overlay);
  try { sessionStorage.setItem('r3t0x-domain', JSON.stringify({ k: kanji, en: label, t: Date.now() })); } catch { /* storage disabled */ }
  setTimeout(() => location.assign(target.href), 520);
});
// Back/forward restores pages from cache: clear any overlay that was mid-flight.
addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  leaving = false;
  $$('.domain-out').forEach((el) => el.remove());
  document.documentElement.classList.remove('domain-in');
});
if (document.documentElement.classList.contains('domain-in')) {
  try { sessionStorage.removeItem('r3t0x-domain'); } catch { /* ignore */ }
  setTimeout(() => document.documentElement.classList.remove('domain-in'), 1100);
}

// Seals are stamped, dividers are inked, as they scroll into view.
const inkTargets = $$('.seal, .sh, .writeup-head, .code-block-tools:has(.flag-output), .log li');
if (motionOK && 'IntersectionObserver' in window) {
  const inkObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('inked');
      inkObserver.unobserve(entry.target);
    });
  }, { threshold: 0.1 });
  inkTargets.forEach((el, i) => {
    el.style.setProperty('--ink-delay', `${(i % 8) * 45}ms`);
    inkObserver.observe(el);
  });
} else {
  inkTargets.forEach((el) => el.classList.add('inked'));
}

// Black Flash: a split-second distortion when a primary action is pressed.
$$('.btn-primary, .brand').forEach((el) => el.addEventListener('pointerdown', () => {
  if (!motionOK) return;
  el.classList.remove('black-flash');
  void el.offsetWidth;
  el.classList.add('black-flash');
}));
