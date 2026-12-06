// Remembers the sentence while the preference sheet is open; resume() runs it at most once.
const createSearchFlow = (runSearch: (text: string) => void) => {
  let pending: string | null = null;
  return {
    start(text: string, shouldAsk: boolean, openSheet: () => void) {
      if (shouldAsk) {
        pending = text;
        openSheet();
      } else {
        runSearch(text);
      }
    },
    resume() {
      if (pending === null) {
        return;
      }
      const text = pending;
      pending = null;
      runSearch(text);
    },
  };
};

// The server reads member_preference while handling the search, so resume only after save/skip settles (they never throw).
const saveThenResume = async (
  save: () => Promise<unknown>,
  resume: () => void,
) => {
  try {
    await save();
  } finally {
    resume();
  }
};

export {createSearchFlow, saveThenResume};
