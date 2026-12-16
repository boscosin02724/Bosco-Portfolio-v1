import type { MouseEvent } from "react";

export function navigateToPortfolio(url: string, source?: HTMLElement) {
  window.dispatchEvent(new CustomEvent("portfolio:select", { detail: { url, source } }));
}

export function openProject(event: MouseEvent<HTMLAnchorElement>) {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigateToPortfolio(event.currentTarget.pathname, event.currentTarget);
}
