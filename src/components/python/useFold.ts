"use client";

import { useState } from "react";
import { useCodePref, type CodePref } from "@/lib/codefold";

/**
 * Fold state of one code block. The page-wide choice decides, unless the reader opened or closed
 * this block by hand since that choice was made. Returns the attributes the CSS uses to hide the body.
 */
export function useFold() {
  const pref = useCodePref();
  const [local, setLocal] = useState<{ folded: boolean; under: CodePref } | null>(null);
  const own = local && local.under === pref ? local.folded : null;
  const folded = own ?? pref === "folded";
  return {
    folded,
    toggle: () => setLocal({ folded: !folded, under: pref }),
    attrs: {
      "data-fold": "",
      "data-fold-local": own === null ? undefined : own ? "closed" : "open",
    },
  };
}
