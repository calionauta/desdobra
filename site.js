import { SITE_GAMES, SITE_DECKS, MODE_LABELS } from './catalog-data.js';

const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function modeLabel(mode) {
  return MODE_LABELS[mode] || mode;
}

function modeChip(mode) {
  const kind = mode === 'practical-group' ? 'is-practical' : 'is-therapeutic';
  return `<span class="mode-chip ${kind}">${esc(modeLabel(mode))}</span>`;
}

function icon(id) {
  return `<svg class="icon" aria-hidden="true"><use href="#i-${esc(id)}"/></svg>`;
}

function shortDuration(value) {
  return String(value || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
}

function renderGames() {
  const grid = document.getElementById('gamesGrid');
  if (!grid) return;
  grid.innerHTML = SITE_GAMES.map((game) => `<article class="game-card reveal" data-modes="${esc(game.modes.join(' '))}">
    <div class="game-head">
      <span class="game-icon">${icon(game.icon)}</span>
      <span class="game-category">${esc(game.category)}</span>
    </div>
    <p class="game-duration">${esc(shortDuration(game.duration))}</p>
    <h3>${esc(game.title)}</h3>
    <p class="game-desc">${esc(game.description)}</p>
    <div class="mode-chips">${game.modes.map(modeChip).join('')}</div>
    <details class="game-more">
      <summary>Quando faz sentido</summary>
      <p><strong>Quando:</strong> ${esc(game.when)}</p>
      ${game.takeHome ? `<p><strong>O que fica:</strong> ${esc(game.takeHome)}</p>` : ''}
    </details>
  </article>`).join('');
  const allCount = document.getElementById('gameCountAll');
  if (allCount) allCount.textContent = String(SITE_GAMES.length);
  const status = document.getElementById('catalogStatus');
  if (status) status.textContent = `${SITE_GAMES.length} jogos disponíveis · escolha com Cali o que faz sentido para o momento.`;
}

function renderDecks() {
  const grid = document.getElementById('decksGrid');
  if (!grid) return;
  grid.innerHTML = SITE_DECKS.map((deck) => {
    const badges = [];
    if (deck.role === 'default') badges.push('<span class="deck-badge">Base · sempre ativo</span>');
    if (deck.required.includes('therapeutic-group')) badges.push('<span class="deck-badge is-required">Obrigatório no grupo terapêutico</span>');
    return `<article class="deck-card reveal${deck.role === 'default' ? ' is-base' : ''}">
      <span class="deck-icon">${icon(deck.icon)}</span>
      <div class="deck-body">
        <div class="deck-title-row"><h4>${esc(deck.title)}</h4>${badges.join('')}</div>
        <p>${esc(deck.subtitle)}</p>
        <div class="deck-modes">${deck.modes.map(modeChip).join('')}</div>
      </div>
    </article>`;
  }).join('');
}

function initFilters() {
  const buttons = [...document.querySelectorAll('.filter-btn[data-filter]')];
  const cards = [...document.querySelectorAll('.game-card')];
  const status = document.getElementById('catalogStatus');
  if (!buttons.length) return;
  function apply(filter) {
    let visible = 0;
    for (const button of buttons) {
      const active = button.dataset.filter === filter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    for (const card of cards) {
      const modes = (card.dataset.modes || '').split(/\s+/).filter(Boolean);
      const show = filter === 'all' || modes.includes(filter);
      card.hidden = !show;
      if (show) visible += 1;
    }
    if (status) {
      status.textContent = filter === 'all'
        ? `${SITE_GAMES.length} jogos disponíveis · escolha com Cali o que faz sentido para o momento.`
        : `${visible} ${visible === 1 ? 'jogo' : 'jogos'} para ${modeLabel(filter).toLowerCase()} · escolha com Cali o que faz sentido para o momento.`;
    }
  }
  for (const button of buttons) {
    button.addEventListener('click', () => apply(button.dataset.filter || 'all'));
  }
  apply('all');
}

function initNav() {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('siteNav');
  if (!toggle || !nav) return;
  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  }
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!nav.classList.contains('is-open')) return;
    if (nav.contains(event.target) || toggle.contains(event.target)) return;
    setOpen(false);
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1180) setOpen(false);
  });
}

function initReveal() {
  root.classList.add('js');
  const items = [...document.querySelectorAll('.reveal')];
  if (reducedMotion || !('IntersectionObserver' in window)) {
    for (const item of items) item.classList.add('is-visible');
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  for (const item of items) observer.observe(item);
}

function initTallyModal() {
  const dialog = document.getElementById('tallyModal');
  const frame = document.getElementById('tallyFrame');
  if (!dialog || !frame || typeof dialog.showModal !== 'function') return;
  let loaded = false;
  let lastTrigger = null;
  function openDialog(trigger) {
    lastTrigger = trigger || null;
    if (!loaded) {
      frame.src = frame.dataset.src || '';
      loaded = true;
    }
    if (!dialog.open) dialog.showModal();
    root.classList.add('tally-open');
  }
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const trigger = event.target.closest('a[data-tally-modal]');
    if (trigger) {
      event.preventDefault();
      openDialog(trigger);
      return;
    }
    if (event.target.closest('[data-tally-close]')) dialog.close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    root.classList.remove('tally-open');
    if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
    lastTrigger = null;
  });
}

function initMotes() {
  const container = document.getElementById('motes');
  if (!container || reducedMotion) return;
  let seed = 17;
  const random = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let index = 0; index < 14; index += 1) {
    const mote = document.createElement('span');
    mote.className = 'mote';
    mote.style.setProperty('--x', `${Math.round(random() * 100)}%`);
    mote.style.setProperty('--size', `${(2 + random() * 4).toFixed(1)}px`);
    mote.style.setProperty('--dur', `${(22 + random() * 24).toFixed(1)}s`);
    mote.style.setProperty('--delay', `${(-random() * 30).toFixed(1)}s`);
    container.appendChild(mote);
  }
}

renderGames();
renderDecks();
initFilters();
initNav();
initTallyModal();
initMotes();
initReveal();
