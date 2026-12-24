// State machine for a cake-problem page. Pure functions, no DOM: the page
// script renders whatever view() returns, and the tests walk it in Node.
// The builder inlines this file into the page with the `export` keywords removed.

export function initialState() {
  return { gotchasShown: 0, mode: 'start', trail: [], current: null, tried: {}, ended: false, endReason: null };
}

function cardById(model, id) {
  return model.cards.find((c) => c.id === id);
}

function showCard(state, id) {
  return { ...state, mode: 'hint', current: id, trail: [...state.trail, { id, abandoned: false }] };
}

function end(state, reason) {
  return { ...state, ended: true, endReason: reason };
}

// action: { type: 'answer' } | { type: 'hint' } | { type: 'choose', target } | { type: 'back' } | { type: 'reset' }
export function press(model, state, action) {
  if (action.type === 'reset') return initialState();
  if (state.ended) return state;

  if (action.type === 'answer') {
    if (state.gotchasShown < model.gotchas.length) {
      return { ...state, mode: 'gotcha', gotchasShown: state.gotchasShown + 1 };
    }
    return end(state, 'checked');
  }

  const current = state.current ? cardById(model, state.current) : null;

  if (action.type === 'hint') {
    if (!current) {
      if (!model.cards.length) return end(state, 'gave-up');
      return showCard(state, model.cards[0].id);
    }
    // A fork or a dead end waits for its own buttons; a hint press only returns to the hint track.
    if (current.choices.length || current.back) return { ...state, mode: 'hint' };
    if (current.next) return showCard(state, current.next);
    return end(state, 'gave-up');
  }

  if (action.type === 'choose') {
    if (!current || !current.choices.some((c) => c.target === action.target)) return state;
    const tried = { ...state.tried, [current.id]: [...(state.tried[current.id] || []), action.target] };
    return showCard({ ...state, tried }, action.target);
  }

  if (action.type === 'back') {
    if (!current || !current.back) return state;
    const forkId = current.back.target;
    // Abandon every card shown since the last visit to the fork.
    let forkIndex = -1;
    state.trail.forEach((t, i) => { if (t.id === forkId && !t.abandoned) forkIndex = i; });
    const trail = state.trail.map((t, i) => (i > forkIndex ? { ...t, abandoned: true } : t));
    return { ...state, mode: 'hint', current: forkId, trail };
  }

  return state;
}

const PROMPTS = {
  start: 'Do you have an answer?',
  gotcha: 'Still happy with your answer?',
  hint: 'Think you have it now?',
};

// What the page shows for a state: the prompt and the buttons, each with the action it sends.
export function view(model, state) {
  if (state.ended) return { prompt: '', buttons: [{ label: 'Start over', action: { type: 'reset' } }] };

  const buttons = [];
  const gotchasLeft = state.gotchasShown < model.gotchas.length;
  let answerLabel = 'Check my answer';
  if (gotchasLeft) answerLabel = state.mode === 'gotcha' ? 'Yes' : 'I have an answer';
  buttons.push({ label: answerLabel, action: { type: 'answer' }, kind: 'answer' });

  const current = state.current ? cardById(model, state.current) : null;
  const atFork = current && current.choices.length && state.mode === 'hint';
  const atDeadEnd = current && current.back && state.mode === 'hint';

  if (atFork) {
    const tried = state.tried[current.id] || [];
    for (const c of current.choices) {
      buttons.push({ label: c.label, action: { type: 'choose', target: c.target }, kind: 'choice', tried: tried.includes(c.target) });
    }
  } else if (atDeadEnd) {
    buttons.push({ label: current.back.label, action: { type: 'back' }, kind: 'back' });
  } else if (current && !current.next && !current.choices.length && !current.back) {
    buttons.push({ label: 'Show the solution', action: { type: 'hint' }, kind: 'hint' });
  } else {
    buttons.push({ label: state.mode === 'hint' ? 'Another hint' : 'I need a hint', action: { type: 'hint' }, kind: 'hint' });
  }

  let prompt = PROMPTS[state.mode];
  if (atFork) prompt = 'Which way do you try?';
  if (atDeadEnd) prompt = 'Dead end. Back up and try another way.';
  return { prompt, buttons };
}

// After the end: which cards the reader never saw, split into the main line and the dead ends.
export function unseen(model, state) {
  const seen = new Set(state.trail.map((t) => t.id));
  const rest = model.cards.filter((c) => !seen.has(c.id));
  return { mainLine: rest.filter((c) => !c.deadEnd), deadEnds: rest.filter((c) => c.deadEnd) };
}
