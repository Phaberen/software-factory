// A short-lived message (e.g. "Not in word list.") that survives re-renders
// and disappears by itself. Timer functions are injected so it can be tested
// without a browser.
export const NOTICE_MS = 2000;

export function createNotice(onChange, setTimer = setTimeout, clearTimer = clearTimeout, ms = NOTICE_MS) {
  let text = '';
  let timer = null;
  function clear() {
    if (timer !== null) clearTimer(timer);
    timer = null;
    if (text === '') return;
    text = '';
    onChange();
  }
  return {
    show(next) {
      if (timer !== null) clearTimer(timer);
      text = next;
      timer = setTimer(() => { timer = null; text = ''; onChange(); }, ms);
      onChange();
    },
    clear,
    get text() { return text; },
  };
}
