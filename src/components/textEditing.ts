import type { ClipboardEvent, KeyboardEvent } from 'react';

/**
 * Editing help for fields where people write messages: shortcuts that format the selection, a
 * pasted web address that turns the selection into a link, and lists that continue on a new line.
 * The rules are pure functions on the text and the selection; `applyEdit` puts their result into a
 * field so that the browser's undo still works.
 */

/** A change of a text: `insert` replaces `from` to `to`; afterwards `selection` is selected. */
export interface TextEdit {
  from: number;
  to: number;
  insert: string;
  selection: readonly [number, number];
}

/** The markers of the shortcuts: Markdown's, as `MessageText` reads them. */
export const formatMarkers = { bold: '**', italic: '_', strike: '~~', code: '`' } as const;
export type FormatKind = keyof typeof formatMarkers;

/**
 * Wraps the selection in the marker of `kind`, or unwraps it if it is wrapped already. Without a
 * selection the markers are inserted with the caret between them. Spaces at the edges of the
 * selection stay outside, since a marker before a space would not count.
 */
export function toggleFormat(text: string, start: number, end: number, kind: FormatKind): TextEdit {
  const marker = formatMarkers[kind];
  const chosen = text.slice(start, end);
  const lead = chosen.length - chosen.trimStart().length;
  const tail = chosen.length - chosen.trimEnd().length;
  const from = start + lead;
  const to = Math.max(from, end - tail);
  const inner = text.slice(from, to);
  const m = marker.length;

  // The selection with its markers, or the markers right outside it.
  if (inner.length >= 2 * m && inner.startsWith(marker) && inner.endsWith(marker)) {
    const bare = inner.slice(m, -m);
    return { from, to, insert: bare, selection: [from, from + bare.length] };
  }
  if (from >= m && text.slice(from - m, from) === marker && text.slice(to, to + m) === marker) {
    return { from: from - m, to: to + m, insert: inner, selection: [from - m, to - m] };
  }
  return {
    from,
    to,
    insert: `${marker}${inner}${marker}`,
    selection: inner ? [from + m, to + m] : [from + m, from + m],
  };
}

/** A pasted web address over selected text that is no address: the selection becomes a link. */
export function linkSelection(
  text: string,
  start: number,
  end: number,
  pasted: string,
): TextEdit | null {
  const address = pasted.trim();
  const chosen = text.slice(start, end);
  if (!chosen.trim() || chosen.includes('\n') || /[[\]]/u.test(chosen)) return null;
  if (!/^(?:https?:\/\/|mailto:)\S+$/iu.test(address) || isAddress(chosen.trim())) return null;
  const insert = `[${chosen}](${address})`;
  return {
    from: start,
    to: end,
    insert,
    selection: [start + insert.length, start + insert.length],
  };
}

const isAddress = (text: string) => /^(?:https?:\/\/|www\.|mailto:)/iu.test(text);

const listItem = /^(\s*)(?:([-*•])|(\d{1,9})([.)]))(\s+)(.*)$/u;

/**
 * A new line in a list item (Shift+Enter): the next item, numbered one higher. In an empty item the
 * marker goes away instead, which ends the list. Elsewhere `null`: an ordinary line break.
 */
export function continueList(text: string, start: number, end: number): TextEdit | null {
  if (start !== end) return null;
  const lineStart = text.lastIndexOf('\n', start - 1) + 1;
  const lineEnd = text.indexOf('\n', start);
  const line = text.slice(lineStart, lineEnd === -1 ? text.length : lineEnd);
  const match = listItem.exec(line);
  if (!match || start - lineStart < line.length - (match[6] ?? '').length) return null;
  const [, indent = '', bullet, number, close, gap = ' ', rest = ''] = match;
  if (rest.trim() === '' && start === lineStart + line.length) {
    return { from: lineStart, to: start, insert: '', selection: [lineStart, lineStart] };
  }
  const next = bullet ?? `${Number(number) + 1}${close ?? '.'}`;
  const insert = `\n${indent}${next}${gap}`;
  return {
    from: start,
    to: end,
    insert,
    selection: [start + insert.length, start + insert.length],
  };
}

/**
 * Puts an edit into the field. `insertText` keeps the browser's undo and raises the change event as
 * typing does; where it is missing, `setText` receives the whole new text.
 */
export function applyEdit(
  field: HTMLTextAreaElement,
  edit: TextEdit,
  setText: (text: string) => void,
) {
  field.focus();
  field.setSelectionRange(edit.from, edit.to);
  const inserted =
    typeof document.execCommand === 'function' &&
    document.execCommand('insertText', false, edit.insert);
  if (!inserted || field.value.slice(edit.from, edit.from + edit.insert.length) !== edit.insert) {
    const value = field.value;
    setText(value.slice(0, edit.from) + edit.insert + value.slice(edit.to));
  }
  // After React has written the text when it came through setText.
  queueMicrotask(() => field.setSelectionRange(...edit.selection));
}

const shortcuts: Record<string, FormatKind> = { b: 'bold', i: 'italic', e: 'code' };

/** The format of a shortcut: Ctrl or ⌘ with B, I or E; with Shift and X, strike-through. */
export function shortcutFormat(event: {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}): FormatKind | null {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (event.shiftKey) return key === 'x' ? 'strike' : null;
  return shortcuts[key] ?? null;
}

/**
 * The keys of a message field: formatting shortcuts, Shift+Enter in a list, and markers that pair or
 * wrap the selection (see `typedMarker`). @returns whether it
 * handled the key; then the caller does nothing more with it.
 */
export function editingKeyDown(
  event: KeyboardEvent<HTMLTextAreaElement>,
  setText: (text: string) => void,
): boolean {
  const field = event.currentTarget;
  if (event.nativeEvent.isComposing) return false;
  const { value, selectionStart: start, selectionEnd: end } = field;
  const kind = shortcutFormat(event);
  const plainKey = !event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1;
  const edit = kind
    ? toggleFormat(value, start, end, kind)
    : event.key === 'Enter' && event.shiftKey && !event.ctrlKey && !event.metaKey
      ? continueList(value, start, end)
      : plainKey
        ? typedMarker(value, start, end, event.key)
        : null;
  if (!edit) return false;
  event.preventDefault();
  applyEdit(field, edit, setText);
  return true;
}

/** A pasted web address over selected text makes it a link. @returns whether it handled the paste. */
export function editingPaste(
  event: ClipboardEvent<HTMLTextAreaElement>,
  setText: (text: string) => void,
): boolean {
  const field = event.currentTarget;
  const pasted = event.clipboardData.getData('text/plain');
  const edit = linkSelection(field.value, field.selectionStart, field.selectionEnd, pasted);
  if (!edit) return false;
  event.preventDefault();
  applyEdit(field, edit, setText);
  return true;
}

/** The markers that close by themselves when typed twice, and wrap a selection when typed once. */
const pairs = ['*', '_', '~'] as const;
const wrappers = ['*', '_', '~', '`'] as const;

/**
 * A marker typed into a message field. With a selection, `*`, `_`, `~` or a backtick wraps it. Without
 * one, the second `*`, `_` or `~` of a pair adds the closing pair after the caret (`**|**`), and a
 * marker typed right before the same marker steps over it, so typing the closing pair by hand gives
 * no extra one. @returns `null` where the key is typed as usual.
 */
export function typedMarker(
  text: string,
  start: number,
  end: number,
  key: string,
): TextEdit | null {
  if (start !== end) {
    if (!(wrappers as readonly string[]).includes(key)) return null;
    const chosen = text.slice(start, end);
    return {
      from: start,
      to: end,
      insert: `${key}${chosen}${key}`,
      selection: [start + 1, end + 1],
    };
  }
  if (!(pairs as readonly string[]).includes(key)) return null;
  const before = text[start - 1];
  const after = text[start];
  if (after === key && before !== undefined && before !== key && !/\s/u.test(before)) {
    return { from: start, to: start, insert: '', selection: [start + 1, start + 1] };
  }
  if (after === key && before === key) {
    return { from: start, to: start, insert: '', selection: [start + 1, start + 1] };
  }
  const twoBefore = text[start - 2];
  const opens = twoBefore === undefined || /\s/u.test(twoBefore);
  if (before === key && opens && text.slice(start, start + 2) !== `${key}${key}`) {
    return {
      from: start,
      to: start,
      insert: `${key}${key}${key}`,
      selection: [start + 1, start + 1],
    };
  }
  return null;
}

/** The name being typed after `@`: one that begins a word, with at least one letter. */
export interface MentionQuery {
  /** Where the `@` is. */
  from: number;
  /** What follows it up to the caret. */
  query: string;
}

const mentionTyped = /(?:^|\s)@([A-Za-z0-9][A-Za-z0-9._-]{0,31})$/u;

/** The mention being typed at the caret, for suggestions; `null` if none, or inside code. */
export function mentionAt(text: string, caret: number): MentionQuery | null {
  const lineStart = text.lastIndexOf('\n', caret - 1) + 1;
  const line = text.slice(lineStart, caret);
  const match = mentionTyped.exec(line);
  if (!match) return null;
  const query = match[1] ?? '';
  if ((line.match(/`/gu)?.length ?? 0) % 2 === 1) return null;
  return { from: caret - query.length - 1, query };
}

/** Puts a chosen name in place of the typed one, with a space after it. */
export function chooseMention(
  text: string,
  caret: number,
  at: MentionQuery,
  name: string,
): TextEdit {
  const following = text[caret];
  const insert = following === undefined || !/\s/u.test(following) ? `@${name} ` : `@${name}`;
  const after = at.from + insert.length + (insert.endsWith(' ') ? 0 : 1);
  return { from: at.from, to: caret, insert, selection: [after, after] };
}

const fenceTyped = /^\s*(`{3,}|~{3,})([\p{L}\p{N}_+#.-]*)$/u;

/**
 * A code fence that the line before the caret holds alone, such as ```` ```ts ````: Enter there opens
 * a box for code. @returns where the fence begins and its language, or `null`.
 */
export function fenceAt(text: string, caret: number): { from: number; language: string } | null {
  const lineStart = text.lastIndexOf('\n', caret - 1) + 1;
  const lineEnd = text.indexOf('\n', caret);
  if (text.slice(caret, lineEnd === -1 ? text.length : lineEnd).trim() !== '') return null;
  const match = fenceTyped.exec(text.slice(lineStart, caret));
  if (!match) return null;
  const opened = text
    .slice(0, lineStart)
    .split('\n')
    .filter((l) => /^\s*(`{3,}|~{3,})/u.test(l)).length;
  if (opened % 2 === 1) return null;
  return { from: lineStart, language: match[2] ?? '' };
}

/** A message of a text and a code block after it, as `MessageText` reads it. */
export function withCode(text: string, code: string, language: string): string {
  const body = code.replace(/\s+$/u, '');
  if (body === '') return text;
  const fence = /^\s*```/mu.test(body) ? '~~~' : '```';
  const head = text.replace(/\s+$/u, '');
  return `${head}${head ? '\n' : ''}${fence}${language}\n${body}\n${fence}`;
}

/** The opposite of `withCode`: a message whose last block is a fenced code block, taken apart. */
export function splitCode(
  message: string,
): { text: string; code: string; language: string } | null {
  const match = /(?:^|\n)(`{3}|~{3})([\p{L}\p{N}_+#.-]*)\n([\s\S]*?)\n\1$/u.exec(message);
  if (!match) return null;
  const text = message.slice(0, match.index);
  if ((text.match(/^\s*(`{3,}|~{3,})/gmu)?.length ?? 0) % 2 === 1) return null;
  return { text, code: match[3] ?? '', language: match[2] ?? '' };
}
