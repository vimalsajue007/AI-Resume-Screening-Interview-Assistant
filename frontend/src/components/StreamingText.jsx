import React from "react";

/**
 * Renders the "## Heading" / "1. item" plain-text format produced by the
 * streaming AI endpoints. Deliberately not a full markdown parser — the
 * backend only ever emits headings, numbered lists, and paragraphs.
 */
export default function StreamingText({ text, streaming }) {
  const lines = text.split("\n");

  return (
    <div className="space-y-2">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        const isLast = i === lines.length - 1;

        if (trimmed.startsWith("## ")) {
          return (
            <p key={i} className="text-xs font-semibold text-primary-dark uppercase tracking-wide mt-4 first:mt-0">
              {trimmed.replace("## ", "")}
            </p>
          );
        }
        if (/^\d+\.\s/.test(trimmed)) {
          return (
            <p key={i} className="text-sm text-ink pl-4 -indent-4">
              {trimmed}
            </p>
          );
        }
        if (trimmed === "") {
          return <div key={i} className="h-1" />;
        }
        return (
          <p key={i} className={`text-sm text-ink ${streaming && isLast ? "stream-cursor" : ""}`}>
            {trimmed}
          </p>
        );
      })}
      {streaming && lines[lines.length - 1].trim() === "" && <span className="stream-cursor" />}
    </div>
  );
}
