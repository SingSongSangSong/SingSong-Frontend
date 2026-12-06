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

export {createSearchFlow};
