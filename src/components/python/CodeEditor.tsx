"use client";

import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { oneDark } from "@codemirror/theme-one-dark";

const extensions = [python()];

export default function CodeEditor({
  value,
  onChange,
  onRun,
}: {
  value: string;
  onChange: (v: string) => void;
  onRun: () => void;
}) {
  return (
    <div
      // Capture phase, so Shift+Enter runs the cell instead of inserting a new line.
      onKeyDownCapture={(e) => {
        if (e.key === "Enter" && e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          onRun();
        }
      }}
    >
      <CodeMirror
        value={value}
        onChange={onChange}
        theme={oneDark}
        extensions={extensions}
        basicSetup={{ foldGutter: false, highlightActiveLine: false }}
        className="text-[13.5px] [&_.cm-editor]:bg-transparent [&_.cm-gutters]:bg-transparent"
      />
    </div>
  );
}
