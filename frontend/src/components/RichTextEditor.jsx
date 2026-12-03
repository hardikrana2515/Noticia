import React, { useRef, useState } from "react";
import MarkdownRenderer from "./MarkdownRenderer";

const HEADING_LEVELS = [1, 2, 3, 4, 5, 6];

const RichTextEditor = ({
  id = "discription",
  value = "",
  onChange,
  placeholder = "Write your article, use headings (H1-H6), bold, italic, lists...",
  rows = 8,
}) => {
  const textareaRef = useRef(null);
  const [mode, setMode] = useState("write"); // "write" | "preview"

  const updateValue = (nextValue, selectionStart, selectionEnd) => {
    onChange({ target: { id, value: nextValue } });
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(selectionStart, selectionEnd);
      }
    });
  };

  /** Wraps selected text with prefix/suffix (e.g. **bold**, *italic*, ~~strike~~) */
  const wrapSelection = (prefix, suffix = prefix, fallbackText = "text") => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end);

    if (selected) {
      const next = value.slice(0, start) + prefix + selected + suffix + value.slice(end);
      updateValue(next, start + prefix.length, end + prefix.length);
    } else {
      const next = value.slice(0, start) + prefix + fallbackText + suffix + value.slice(end);
      updateValue(next, start + prefix.length, start + prefix.length + fallbackText.length);
    }
  };

  /** Applies or replaces a line prefix (e.g. # .. ###### , > , - , 1. ) */
  const applyLinePrefix = (prefix, clearHeading = false) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const lineEndIdx = value.indexOf("\n", start);
    const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx;

    const currentLine = value.slice(lineStart, lineEnd);
    let cleanedLine = currentLine;

    if (clearHeading) {
      cleanedLine = currentLine.replace(/^#{1,6}\s+/, "");
    } else if (currentLine.startsWith(prefix)) {
      // Toggle off if already applied
      const next = value.slice(0, lineStart) + currentLine.slice(prefix.length) + value.slice(lineEnd);
      const cursor = Math.max(lineStart, start - prefix.length);
      updateValue(next, cursor, cursor);
      return;
    }

    const nextLine = prefix + cleanedLine;
    const next = value.slice(0, lineStart) + nextLine + value.slice(lineEnd);
    const delta = nextLine.length - currentLine.length;
    const cursor = Math.max(lineStart, start + delta);
    updateValue(next, cursor, cursor);
  };

  const insertBlock = (snippet) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const needsLeadingNewline = start > 0 && value[start - 1] !== "\n" ? "\n" : "";
    const insertion = needsLeadingNewline + snippet;
    const next = value.slice(0, start) + insertion + value.slice(end);
    const cursor = start + insertion.length;
    updateValue(next, cursor, cursor);
  };

  const insertLink = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || "link text";
    const snippet = `[${selected}](https://example.com)`;
    const next = value.slice(0, start) + snippet + value.slice(end);
    const urlStart = start + selected.length + 3;
    updateValue(next, urlStart, urlStart + "https://example.com".length);
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
      e.preventDefault();
      wrapSelection("**", "**", "bold text");
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "i") {
      e.preventDefault();
      wrapSelection("*", "*", "italic text");
    }
  };

  const toolbarBtnClass =
    "px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-blue-100/80 dark:hover:bg-slate-700 hover:text-blue-700 dark:hover:text-blue-300 transition cursor-pointer flex items-center justify-center";

  return (
    <div className="border border-blue-200 dark:border-slate-700 rounded-2xl overflow-hidden bg-blue-50/30 dark:bg-slate-800/60 focus-within:ring-2 focus-within:ring-blue-400 transition">
      {/* Top Bar: Write / Preview Tabs + Formatting Toolbar */}
      <div className="bg-slate-50/90 dark:bg-slate-800 border-b border-blue-100 dark:border-slate-700 px-3 py-2 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Mode Switcher */}
          <div className="inline-flex bg-slate-200/70 dark:bg-slate-900 p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setMode("write")}
              className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                mode === "write"
                  ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <i className="fa-solid fa-pen mr-1.5 text-[10px]"></i>
              Write
            </button>
            <button
              type="button"
              onClick={() => setMode("preview")}
              className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                mode === "preview"
                  ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <i className="fa-solid fa-eye mr-1.5 text-[10px]"></i>
              Preview
            </button>
          </div>

          <span className="text-[11px] text-slate-400 dark:text-slate-500 hidden sm:inline">
            Supports Headings (H1–H6), Bold, Italic, Strike &amp; Lists
          </span>
        </div>

        {/* Formatting Buttons (visible in Write mode) */}
        {mode === "write" && (
          <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
            {/* Heading Buttons H1 - H6 */}
            <div className="flex items-center gap-0.5 pr-1.5 mr-1 border-r border-slate-200 dark:border-slate-700">
              {HEADING_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  title={`Heading ${lvl}`}
                  onClick={() => applyLinePrefix(`${"#".repeat(lvl)} `, true)}
                  className={toolbarBtnClass}
                >
                  H{lvl}
                </button>
              ))}
            </div>

            {/* Text Styles: Bold, Italic, Strike, Underline */}
            <div className="flex items-center gap-0.5 pr-1.5 mr-1 border-r border-slate-200 dark:border-slate-700">
              <button
                type="button"
                title="Bold (Ctrl+B)"
                onClick={() => wrapSelection("**", "**", "bold text")}
                className={toolbarBtnClass}
              >
                <i className="fa-solid fa-bold"></i>
              </button>
              <button
                type="button"
                title="Italic (Ctrl+I)"
                onClick={() => wrapSelection("*", "*", "italic text")}
                className={toolbarBtnClass}
              >
                <i className="fa-solid fa-italic"></i>
              </button>
              <button
                type="button"
                title="Strikethrough"
                onClick={() => wrapSelection("~~", "~~", "strikethrough")}
                className={toolbarBtnClass}
              >
                <i className="fa-solid fa-strikethrough"></i>
              </button>
              <button
                type="button"
                title="Underline"
                onClick={() => wrapSelection("<u>", "</u>", "underlined")}
                className={toolbarBtnClass}
              >
                <i className="fa-solid fa-underline"></i>
              </button>
            </div>

            {/* Structure: Lists, Quote, Code, Divider, Link */}
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                title="Bullet List"
                onClick={() => applyLinePrefix("- ")}
                className={toolbarBtnClass}
              >
                <i className="fa-solid fa-list-ul"></i>
              </button>
              <button
                type="button"
                title="Numbered List"
                onClick={() => applyLinePrefix("1. ")}
                className={toolbarBtnClass}
              >
                <i className="fa-solid fa-list-ol"></i>
              </button>
              <button
                type="button"
                title="Blockquote"
                onClick={() => applyLinePrefix("> ")}
                className={toolbarBtnClass}
              >
                <i className="fa-solid fa-quote-left"></i>
              </button>
              <button
                type="button"
                title="Inline Code"
                onClick={() => wrapSelection("`", "`", "code")}
                className={toolbarBtnClass}
              >
                <i className="fa-solid fa-code"></i>
              </button>
              <button
                type="button"
                title="Code Block"
                onClick={() => insertBlock("```\n// your code here\n```\n")}
                className={toolbarBtnClass}
              >
                <i className="fa-solid fa-file-code"></i>
              </button>
              <button
                type="button"
                title="Horizontal Divider"
                onClick={() => insertBlock("\n---\n")}
                className={toolbarBtnClass}
              >
                <i className="fa-solid fa-minus"></i>
              </button>
              <button
                type="button"
                title="Insert Link"
                onClick={insertLink}
                className={toolbarBtnClass}
              >
                <i className="fa-solid fa-link"></i>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Editor Area or Live Preview */}
      {mode === "write" ? (
        <textarea
          ref={textareaRef}
          id={id}
          value={value}
          rows={rows}
          onChange={onChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full px-4 py-3 bg-transparent dark:text-white text-slate-800 text-sm focus:outline-none resize-y font-sans leading-relaxed"
        />
      ) : (
        <div className="min-h-[190px] max-h-[380px] overflow-y-auto px-4 py-3 bg-white dark:bg-slate-900">
          {value.trim() ? (
            <MarkdownRenderer content={value} />
          ) : (
            <p className="text-sm text-slate-400 italic">Nothing to preview yet...</p>
          )}
        </div>
      )}
    </div>
  );
};

export default RichTextEditor;
