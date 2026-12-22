import { isValidElement, type ReactElement, type ReactNode } from "react";
import { Children } from "react";
import ExerciseClient from "./ExerciseClient";

/* Marker components: they only label the parts of an <Exercise> and never render themselves. */
type PartProps = { children: ReactNode };
export const Starter = (() => null) as (props: PartProps) => null;
export const Tests = (() => null) as (props: PartProps) => null;
export const Hint = (() => null) as (props: PartProps) => null;
export const Solution = (() => null) as (props: PartProps) => null;

function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

const clean = (s: string) => s.replace(/^\n+/, "").replace(/\s+$/, "");

/**
 * A graded coding exercise. In MDX:
 *
 * <Exercise id="sigmoid" title="Write the sigmoid">
 * Instructions in **markdown**.
 * <Starter>```python ... ```</Starter>
 * <Tests>```python check(lambda: close(sigmoid(0), 0.5), "sigmoid(0) is 0.5") ```</Tests>
 * <Hint>First hint</Hint>
 * <Hint>Second hint</Hint>
 * <Solution>```python ... ```</Solution>
 * </Exercise>
 *
 * Tests run in the student's browser after their code; check() takes a condition or a lambda and a message.
 * close(a, b) compares numbers or arrays with a tolerance.
 */
export function Exercise({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  let starter = "";
  let tests = "";
  let solution = "";
  const hints: ReactNode[] = [];
  const instructions: ReactNode[] = [];

  Children.forEach(children, (child) => {
    if (isValidElement(child)) {
      const el = child as ReactElement<{ children: ReactNode }>;
      if (el.type === Starter) return void (starter = clean(textOf(el.props.children)));
      if (el.type === Tests) return void (tests = clean(textOf(el.props.children)));
      if (el.type === Solution) return void (solution = clean(textOf(el.props.children)));
      if (el.type === Hint) return void hints.push(el.props.children);
    }
    instructions.push(child);
  });

  return (
    <ExerciseClient id={id} title={title} starter={starter} tests={tests} solution={solution} hints={hints}>
      {instructions}
    </ExerciseClient>
  );
}
