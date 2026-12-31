// Runs in <head> before the page paints: puts the closed page guides on <html>, for the rules in GUIDE_CSS.
export const guideScript = `try{document.documentElement.dataset.guidesClosed=(localStorage.getItem("guides-closed")||"").replace(/[^a-z ]/g,"")}catch(e){}`;

const IDS = ["course", "lesson", "test", "paths", "overview", "applications", "history", "glossary"];

/** Closed guides show only their button. One pair of rules per guide, because CSS cannot compare two attributes. */
export const GUIDE_CSS =
  `.pg-closed{display:none}` +
  IDS.map((id) => `html[data-guides-closed~="${id}"] [data-page-guide="${id}"] .pg-open{display:none}html[data-guides-closed~="${id}"] [data-page-guide="${id}"] .pg-closed{display:flex}`).join("");
