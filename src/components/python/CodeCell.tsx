import { isValidElement, type ReactNode } from "react";
import CodeCellClient from "./CodeCellClient";

// Pulls the plain text out of the MDX tree of a ```python fenced block.
function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/**
 * A runnable Python cell. Use it in MDX either with a fenced code block:
 *
 *   <CodeCell title="Hello">
 *   ```python
 *   print("hi")
 *   ```
 *   </CodeCell>
 *
 * or with a code prop: <CodeCell code={String.raw`print("hi")`} />
 */
export function CodeCell({
  code,
  title,
  autoRun,
  children,
}: {
  code?: string;
  title?: string;
  autoRun?: boolean;
  children?: ReactNode;
}) {
  const source = (code ?? textOf(children)).replace(/\s+$/, "");
  return <CodeCellClient code={source} title={title} autoRun={autoRun} />;
}
