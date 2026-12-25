// Runs before the page is drawn, so nothing jumps: there is script, whether to go
// easy on this device, and on the first page of a visit the shutters open.
(() => {
  const root = document.documentElement;
  root.classList.add("js");
  // Where Tidelet cannot be installed. An iPad says it is a Mac.
  const { userAgent, maxTouchPoints } = navigator;
  if (/android|iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && maxTouchPoints > 1)) root.classList.add("hand");
  // Phones and tablets, weak computers, and those who save data or want no glass.
  const { deviceMemory = 8, hardwareConcurrency = 8, connection } = navigator;
  const wants = (what) => matchMedia(`(${what})`).matches;
  if (wants("pointer: coarse") || wants("prefers-reduced-transparency: reduce") || deviceMemory < 4 || hardwareConcurrency < 4 || connection?.saveData) root.classList.add("lean");
  try {
    if (!sessionStorage.been && !matchMedia("(prefers-reduced-motion: reduce)").matches) root.classList.add("first");
    sessionStorage.been = 1;
  } catch {
    // No storage, no shutters.
  }
})();
