// Which download is the right one, as far as a browser tells.

/** "windows", "mac", "linux", or "" on a phone and where it cannot be known. */
export function systemOf({ userAgent = "", platform = "", touch = 0 } = {}) {
  if (/android|iphone|ipad|ipod/i.test(userAgent)) return "";
  // An iPad says it is a Mac, but no Mac has a touch screen.
  if (/mac/i.test(platform || userAgent)) return touch > 1 ? "" : "mac";
  if (/win/i.test(platform || userAgent)) return "windows";
  if (/linux|x11/i.test(platform || userAgent)) return "linux";
  return "";
}

const FILES = "https://github.com/me-sayanghosh/tidelet-releases/releases/latest/download/";
export const DOWNLOADS = {
  windows: ["Download for Windows", FILES + "Tidelet-setup.exe"],
  mac: ["Download for macOS", FILES + "Tidelet.dmg"],
  linux: ["Get it for Linux", "#linux"],
};
