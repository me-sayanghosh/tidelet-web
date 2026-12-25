// Runs before the page is drawn, so nothing jumps: there is script, and on the
// first page of a visit the shutters open.
(() => {
  const root = document.documentElement;
  root.classList.add("js");
  try {
    if (!sessionStorage.been && !matchMedia("(prefers-reduced-motion: reduce)").matches) root.classList.add("first");
    sessionStorage.been = 1;
  } catch {
    // No storage, no shutters.
  }
})();
