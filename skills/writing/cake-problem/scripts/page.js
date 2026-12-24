// DOM layer for a cake-problem page. MODEL, initialState, press, view and unseen
// are defined above this script in the built page.
(function () {
  const $ = (id) => document.getElementById(id);
  const trailEl = $('trail');
  const pool = $('pool');
  const gotchaEls = MODEL.gotchas.map((id) => $(id));
  const cardEl = (id) => $('card-' + id);
  const endSections = [...document.querySelectorAll('[data-end]')];
  let state = initialState();

  document.body.classList.add('js');
  for (const c of MODEL.cards) pool.appendChild(cardEl(c.id));

  function deadEndToggle(node) {
    if (node.querySelector(':scope > .card-toggle')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card-toggle';
    b.textContent = 'Dead end: ' + node.dataset.title;
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => {
      const open = node.classList.toggle('open');
      b.setAttribute('aria-expanded', String(open));
    });
    node.prepend(b);
  }

  function render() {
    const ended = state.ended;
    gotchaEls.forEach((el, i) => { el.hidden = !ended && i >= state.gotchasShown; });
    $('sec-gotchas').hidden = !ended && state.gotchasShown === 0;

    // Breakdown trail, in the order the reader saw it; a card seen twice sits at its last place.
    const last = new Map();
    state.trail.forEach((t, i) => last.set(t.id, { i, abandoned: t.abandoned }));
    const order = [...last.entries()].sort((a, b) => a[1].i - b[1].i);
    const placed = new Set();
    for (const [id, info] of order) {
      const node = cardEl(id);
      trailEl.appendChild(node);
      node.classList.toggle('abandoned', info.abandoned);
      node.classList.toggle('current', id === state.current && !ended);
      if (info.abandoned) deadEndToggle(node); else node.classList.remove('open');
      placed.add(id);
    }
    const rest = unseen(MODEL, state);
    for (const c of MODEL.cards) {
      if (placed.has(c.id)) continue;
      const node = cardEl(c.id);
      node.classList.remove('abandoned', 'current', 'open');
      if (ended && !c.deadEnd) $('rest').appendChild(node);
      else if (ended && c.deadEnd) $('paths').appendChild(node);
      else pool.appendChild(node);
    }
    $('sec-breakdown').hidden = !ended && state.trail.length === 0;
    $('sec-rest').hidden = !ended || rest.mainLine.length === 0;
    $('sec-paths').hidden = !ended || rest.deadEnds.length === 0;
    for (const s of endSections) if (s.id !== 'sec-rest' && s.id !== 'sec-paths') s.hidden = !ended;

    const v = view(MODEL, state);
    $('prompt').textContent = v.prompt;
    $('prompt').hidden = !v.prompt;
    const buttons = $('buttons');
    buttons.replaceChildren();
    for (const b of v.buttons) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'btn btn-' + (b.kind || 'reset') + (b.tried ? ' tried' : '');
      el.textContent = b.label + (b.tried ? ' (tried)' : '');
      el.addEventListener('click', () => act(b.action));
      buttons.appendChild(el);
    }
    $('controls').hidden = false;
    $('reset').hidden = state.gotchasShown === 0 && state.trail.length === 0 && !ended;
  }

  function reveal(node) {
    if (!node) return;
    node.classList.remove('flash');
    void node.offsetWidth;
    node.classList.add('flash');
    node.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function act(action) {
    const before = state;
    state = press(MODEL, state, action);
    render();
    if (state.ended && !before.ended) reveal($('sec-rest').hidden ? $('sec-solution') : $('sec-rest'));
    else if (state.gotchasShown > before.gotchasShown) reveal(gotchaEls[state.gotchasShown - 1]);
    else if (state.current && state.current !== before.current) reveal(cardEl(state.current));
    else if (action.type === 'reset') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  $('reset').addEventListener('click', () => act({ type: 'reset' }));

  // Concept chips open an explainer under the block they sit in.
  document.addEventListener('click', (e) => {
    const chip = e.target.closest('.concept');
    if (!chip) return;
    const open = chip._body;
    if (open) {
      open.remove();
      chip._body = null;
      chip.setAttribute('aria-expanded', 'false');
      return;
    }
    const tpl = $('concept-' + chip.dataset.concept);
    if (!tpl) return;
    const body = tpl.content.firstElementChild.cloneNode(true);
    const block = chip.closest('li, p, h3, h4, blockquote') || chip.parentElement;
    if (block.tagName === 'LI') block.appendChild(body); else block.after(body);
    chip._body = body;
    chip.setAttribute('aria-expanded', 'true');
  });

  render();
})();
