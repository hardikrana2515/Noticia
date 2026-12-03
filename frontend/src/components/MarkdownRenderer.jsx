import React from "react";

/**
 * Strips markdown syntax for clean plain-text card excerpts.
 */
export const stripMarkdown = (text = "") => {
  if (!text) return "";
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*_]{3,}\s*$/gm, "")
    .replace(/^[\s]*[-*+]\s+/gm, "• ")
    .replace(/<u>(.*?)<\/u>/gi, "$1")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\n{2,}/g, "\n")
    .trim();
};

const isSafeUrl = (url = "") => {
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
};

/**
 * Parses inline markdown tokens into React nodes (XSS-safe, no dangerouslySetInnerHTML).
 */
const renderInline = (text, keyPrefix = "in") => {
  if (!text) return null;

  const tokenRegex =
    /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|<u>[\s\S]*?<\/u>|\*[^*\n]+\*|_[^_\n]+_|\[[^\]]+\]\([^)]+\))/gi;

  const nodes = [];
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-blue-300 font-mono text-[0.875em] border border-slate-200 dark:border-slate-700"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (
      (token.startsWith("**") && token.endsWith("**")) ||
      (token.startsWith("__") && token.endsWith("__"))
    ) {
      nodes.push(
        <strong key={key} className="font-bold text-blue-950 dark:text-white">
          {renderInline(token.slice(2, -2), key)}
        </strong>
      );
    } else if (token.startsWith("~~") && token.endsWith("~~")) {
      nodes.push(
        <del key={key} className="line-through text-slate-400 dark:text-slate-500">
          {renderInline(token.slice(2, -2), key)}
        </del>
      );
    } else if (token.toLowerCase().startsWith("<u>") && token.toLowerCase().endsWith("</u>")) {
      nodes.push(
        <u key={key} className="underline decoration-blue-500/70 underline-offset-2">
          {renderInline(token.slice(3, -4), key)}
        </u>
      );
    } else if (
      (token.startsWith("*") && token.endsWith("*")) ||
      (token.startsWith("_") && token.endsWith("_"))
    ) {
      nodes.push(
        <em key={key} className="italic">
          {renderInline(token.slice(1, -1), key)}
        </em>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeUrl(linkMatch[2])) {
        nodes.push(
          <a
            key={key}
            href={linkMatch[2].trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline hover:text-blue-800 dark:hover:text-blue-300 font-medium"
          >
            {renderInline(linkMatch[1], key)}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
};

const HEADING_STYLES = {
  1: "text-2xl sm:text-3xl font-extrabold text-blue-950 dark:text-white mt-5 mb-2.5 pb-1.5 border-b border-slate-200 dark:border-slate-800 font-serif-heading",
  2: "text-xl sm:text-2xl font-bold text-blue-950 dark:text-white mt-4 mb-2 pb-1 border-b border-slate-100 dark:border-slate-800/80 font-serif-heading",
  3: "text-lg sm:text-xl font-bold text-blue-900 dark:text-slate-100 mt-4 mb-1.5",
  4: "text-base sm:text-lg font-semibold text-blue-900 dark:text-slate-100 mt-3 mb-1.5",
  5: "text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-200 mt-3 mb-1",
  6: "text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-3 mb-1",
};

const MarkdownRenderer = ({ content = "", className = "" }) => {
  if (!content) return null;

  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block ```
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      blocks.push(
        <div key={`code-${blocks.length}`} className="my-3 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900 text-slate-100">
          {lang && (
            <div className="px-3 py-1 text-[11px] font-mono uppercase tracking-wider bg-slate-800 text-slate-400 border-b border-slate-700">
              {lang}
            </div>
          )}
          <pre className="p-3.5 overflow-x-auto text-xs sm:text-sm font-mono leading-relaxed">
            <code>{codeLines.join("\n")}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      blocks.push(
        <hr key={`hr-${blocks.length}`} className="my-4 border-slate-200 dark:border-slate-700" />
      );
      i++;
      continue;
    }

    // Headings H1 - H6
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const Tag = `h${level}`;
      blocks.push(
        <Tag key={`h-${blocks.length}`} className={HEADING_STYLES[level]}>
          {renderInline(headingMatch[2], `h-${blocks.length}`)}
        </Tag>
      );
      i++;
      continue;
    }

    // Blockquote
    if (line.trimStart().startsWith(">")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trimStart().startsWith(">")) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote
          key={`bq-${blocks.length}`}
          className="my-3 pl-4 border-l-4 border-blue-500 bg-blue-50/60 dark:bg-slate-800/60 py-2 pr-3 rounded-r-xl text-slate-700 dark:text-slate-300 italic"
        >
          {quoteLines.map((ql, qIdx) => (
            <p key={qIdx} className={qIdx > 0 ? "mt-1" : ""}>
              {renderInline(ql, `bq-${blocks.length}-${qIdx}`)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul
          key={`ul-${blocks.length}`}
          className="my-2.5 pl-6 list-disc space-y-1.5 text-slate-700 dark:text-slate-200 marker:text-blue-500"
        >
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item, `ul-${blocks.length}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol
          key={`ol-${blocks.length}`}
          className="my-2.5 pl-6 list-decimal space-y-1.5 text-slate-700 dark:text-slate-200 marker:text-blue-600 marker:font-semibold"
        >
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item, `ol-${blocks.length}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive non-special lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("```") &&
      !/^\s*([-*_])\1{2,}\s*$/.test(lines[i]) &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !lines[i].trimStart().startsWith(">") &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }

    blocks.push(
      <p
        key={`p-${blocks.length}`}
        className="my-2 text-slate-700 dark:text-slate-200 leading-relaxed break-words"
      >
        {paraLines.map((pl, pIdx) => (
          <React.Fragment key={pIdx}>
            {pIdx > 0 && <br />}
            {renderInline(pl, `p-${blocks.length}-${pIdx}`)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return <div className={`text-base ${className}`}>{blocks}</div>;
};

export default MarkdownRenderer;
