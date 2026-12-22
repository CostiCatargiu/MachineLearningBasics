import type { ReactNode } from "react";

const KEYWORDS = new Set([
  "import",
  "from",
  "as",
  "def",
  "class",
  "return",
  "for",
  "in",
  "with",
  "if",
  "else",
  "not",
  "and",
  "or",
  "None",
  "True",
  "False",
  "lambda",
  "self",
]);

const TOKEN = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\d[\d_]*(?:\.\d*)?(?:e-?\d+)?)|([A-Za-z_]\w*)|(\s+|.)/g;

/** Light syntax coloring for one line of Python: comments, strings, numbers, keywords and calls. */
export function highlightPython(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = new RegExp(TOKEN.source, "g");
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(code))) {
    const t = m[0];
    let cls = "";
    if (m[1]) cls = "italic text-foreground/45";
    else if (m[2]) cls = "text-emerald-300";
    else if (m[3]) cls = "text-amber-300";
    else if (m[4]) {
      if (KEYWORDS.has(t)) cls = "text-violet-300";
      else if (code[re.lastIndex] === "(") cls = "text-sky-300";
    }
    out.push(
      cls ? (
        <span key={i} className={cls}>
          {t}
        </span>
      ) : (
        t
      ),
    );
    i++;
  }
  return out;
}
