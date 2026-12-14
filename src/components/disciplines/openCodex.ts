/** Opening the codex at a discipline, from anywhere on the page. */

export const OPEN_EVENT = "codex-open";

export interface OpenCodexDetail {
  /** the discipline (domain) id to open at */
  id: string;
  /** veil and jump instead of scrolling there (for far-off parts of the page) */
  jump?: boolean;
}

export function openCodex(id: string, jump = false) {
  window.dispatchEvent(new CustomEvent<OpenCodexDetail>(OPEN_EVENT, { detail: { id, jump } }));
}
