import { isValidElement, type ComponentProps, type ReactNode } from "react";
import { FoldFrame } from "./FoldFrame";

function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/**
 * A plain (not runnable) code block from MDX, such as code that runs in Google Colab.
 * The label and line count are worked out here, on the server, so the browser renders the same text.
 */
export function CodeBlock(props: ComponentProps<"pre">) {
  const code = textOf(props.children).replace(/\s+$/, "");
  const lines = code.split("\n").length;
  const lang = isValidElement<{ className?: string }>(props.children)
    ? (props.children.props.className ?? "").replace("language-", "")
    : "";
  const firstComment = code.match(/^#\s*(.+)$/m)?.[1];
  const label = firstComment && firstComment.length < 70 ? firstComment : lang || "code";
  return (
    <FoldFrame label={label} lines={lines}>
      <pre {...props} className={`fold-body m-0 overflow-x-auto rounded-none bg-transparent p-4 text-[13px] leading-relaxed text-[#e6e9f2] ${props.className ?? ""}`} />
    </FoldFrame>
  );
}
