export const EMPTY_DOCUMENT = {
  pages: [],
  annotations: {},
};

export const initialHistory = {
  past: [],
  present: EMPTY_DOCUMENT,
  future: [],
  coalesce: null,
};

const HISTORY_LIMIT = 60;

export function replaceAnnotation(state, pageId, id, patch) {
  const list = state.annotations[pageId] || [];
  let changed = false;
  const nextList = list.map((item) => {
    if (item.id !== id) return item;
    changed = true;
    const value = typeof patch === 'function' ? patch(item) : patch;
    return { ...item, ...value };
  });
  if (!changed) return state;
  return {
    ...state,
    annotations: { ...state.annotations, [pageId]: nextList },
  };
}

export function removeAnnotation(state, pageId, id) {
  const list = state.annotations[pageId] || [];
  if (!list.some((item) => item.id === id)) return state;
  return {
    ...state,
    annotations: {
      ...state.annotations,
      [pageId]: list.filter((item) => item.id !== id),
    },
  };
}

export function editorReducer(state, action) {
  switch (action.type) {
    case 'init':
      return { past: [], present: action.present, future: [], coalesce: null };
    case 'checkpoint':
      return {
        ...state,
        past: [...state.past.slice(-(HISTORY_LIMIT - 1)), state.present],
        future: [],
        coalesce: null,
      };
    case 'set': {
      const next = typeof action.updater === 'function'
        ? action.updater(state.present)
        : action.updater;
      if (!next || next === state.present) return state;
      if (action.history === false) {
        return { ...state, present: next, future: [] };
      }
      const now = action.now ?? Date.now();
      const canCoalesce = Boolean(
        action.coalesceKey &&
        state.coalesce &&
        state.coalesce.key === action.coalesceKey &&
        now - state.coalesce.time < 900 &&
        state.future.length === 0,
      );
      return {
        ...state,
        past: canCoalesce
          ? state.past
          : [...state.past.slice(-(HISTORY_LIMIT - 1)), state.present],
        present: next,
        future: [],
        coalesce: action.coalesceKey ? { key: action.coalesceKey, time: now } : null,
      };
    }
    case 'undo': {
      if (!state.past.length) return state;
      return {
        past: state.past.slice(0, -1),
        present: state.past[state.past.length - 1],
        future: [state.present, ...state.future],
        coalesce: null,
      };
    }
    case 'redo': {
      if (!state.future.length) return state;
      return {
        past: [...state.past, state.present],
        present: state.future[0],
        future: state.future.slice(1),
        coalesce: null,
      };
    }
    default:
      return state;
  }
}
