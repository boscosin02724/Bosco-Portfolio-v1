// iPad may request a desktop site while a trackpad is connected.
export const touchDevice = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 0 && (matchMedia("(any-pointer: coarse)").matches || navigator.userAgent.includes("Macintosh")));
export const liteMode = new URLSearchParams(location.search).get("lite") === "1";
