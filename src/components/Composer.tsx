import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cx } from '../classes.ts';
import { AttachButtons } from './AttachButtons.tsx';
import { IconButton } from './IconButton.tsx';
import {
  applyEdit,
  chooseMention,
  editingKeyDown,
  editingPaste,
  fenceAt,
  mentionAt,
  splitCode,
  typedMarker,
  withCode,
  type MentionQuery,
} from './textEditing.ts';

/** Somebody who can be mentioned: `name` is what follows the `@`. */
export interface MentionSuggestion {
  name: string;
  /** Such as the full name; shown beside `name`. */
  label?: string;
  /** Such as an Avatar. */
  picture?: ReactNode;
}

export interface ComposerProps {
  /** The accessible name of the field. */
  label: string;
  placeholder?: string;
  /**
   * Called with the text; the field is emptied. Text of spaces only is not sent, unless something
   * is `attached`: then the text may be empty.
   */
  onSend: (text: string) => void;
  /** While the user types, on every change that leaves text. */
  onTyping?: () => void;
  maxLength?: number;
  sendLabel?: string;
  sendIcon?: ReactNode;
  disabled?: boolean;
  /**
   * Changing it starts the field again with `initialText`, for example for another conversation.
   * Pass it whenever one composer serves several conversations, or text goes to the wrong one.
   */
  resetKey?: string;
  /** The text at the start and after `resetKey` changes, such as a draft kept for the conversation. */
  initialText?: string;
  /** Every change of the text, also emptying after sending: for keeping a draft. */
  onTextChange?: (text: string) => void;
  /**
   * Files chosen with the button, dropped on the composer or pasted into it. Without it there is no
   * button, and dropped or pasted files are left to the browser.
   */
  onAttach?: (files: File[]) => void;
  attachLabel?: string;
  /** On a touch screen: the button for the photo library, and the one for any file. */
  mediaLabel?: string;
  filesLabel?: string;
  /** The files to be sent, such as AttachmentCards in an AttachmentList; shown above the field. */
  files?: ReactNode;
  /** Something besides text will be sent, such as files: sending works without text. */
  attached?: boolean;
  /** Sending waits, for example until the files are uploaded. */
  waiting?: boolean;
  /**
   * Who can be mentioned, for the letters typed after an `@` that begins a word: shown as a list to
   * choose from with the arrow keys and Enter or Tab. At most the first 8 are shown.
   */
  suggestMentions?: (query: string) => readonly MentionSuggestion[];
  /** The name of the list of suggestions. */
  suggestionsLabel?: string;
  /** The name of the box for code, opened by a code fence (```` ``` ```` and a language) and Enter. */
  codeLabel?: string;
  languageLabel?: string;
  removeCodeLabel?: string;
}

/** The height up to which the field grows with its text, in pixels. */
const tallest = 200;
/** The height up to which the box for code grows. */
const tallestCode = 320;
const shownSuggestions = 8;

const sendArrow = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M22 2 11 13" />
    <path d="m22 2-7 20-4-9-9-4z" />
  </svg>
);

const removeIcon = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

const filesOf = (list: FileList | null | undefined) => [...(list ?? [])];

interface Code {
  language: string;
  text: string;
}

/** The text and the code box of a message kept as one text, such as a draft. */
function taken(message: string): { text: string; code: Code | null } {
  const split = splitCode(message);
  return split && split.code.includes('\n')
    ? { text: split.text, code: { language: split.language, text: split.code } }
    : { text: message, code: null };
}

const grow = (element: HTMLTextAreaElement | null, limit: number) => {
  if (element) {
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, limit)}px`;
  }
};

/**
 * A field to write a message: Enter sends, Shift+Enter starts a new line (the next item in a list),
 * and it grows with the text. Ctrl or ⌘ with B, I, E or Shift+X formats the selection, and a web
 * address pasted over selected text links it (see `editingKeyDown`). Typing `**`, `__` or `~~` adds
 * the closing pair; `*`, `_`, `~` or a backtick wraps a selection (see `typedMarker`). With
 * `suggestMentions`, an `@` and a letter list people to mention. A code fence and Enter open a box
 * for code, where Enter starts a new line and Tab indents; it is sent as a code block after the
 * text. With `onAttach`, files come in through a button, by dropping or by pasting.
 */
export function Composer({
  label,
  placeholder,
  onSend,
  onTyping,
  maxLength,
  sendLabel = 'Send',
  sendIcon = sendArrow,
  disabled = false,
  resetKey,
  initialText = '',
  onTextChange,
  onAttach,
  attachLabel = 'Attach files',
  mediaLabel,
  filesLabel,
  files,
  attached = false,
  waiting = false,
  suggestMentions,
  suggestionsLabel = 'People to mention',
  codeLabel = 'Code',
  languageLabel = 'Language',
  removeCodeLabel = 'Remove code',
}: ComposerProps) {
  const [start] = useState(() => taken(initialText));
  const [text, setTextState] = useState(start.text);
  const [code, setCodeState] = useState<Code | null>(start.code);
  const [key, setKey] = useState(resetKey);
  const [dropping, setDropping] = useState(false);
  const [mention, setMention] = useState<MentionQuery | null>(null);
  const [active, setActive] = useState(0);
  const field = useRef<HTMLTextAreaElement>(null);
  const codeField = useRef<HTMLTextAreaElement>(null);
  const listId = useId();
  if (key !== resetKey) {
    const next = taken(initialText);
    setKey(resetKey);
    setTextState(next.text);
    setCodeState(next.code);
    setMention(null);
  }
  const message = (t: string, c: Code | null) => (c ? withCode(t, c.text, c.language) : t);
  const setText = (next: string) => {
    setTextState(next);
    onTextChange?.(message(next, code));
  };
  const setCode = (next: Code | null) => {
    setCodeState(next);
    onTextChange?.(message(text, next));
  };

  // Before the browser paints, so that the fields do not jump.
  useLayoutEffect(() => grow(field.current, tallest), [text]);
  useLayoutEffect(() => grow(codeField.current, tallestCode), [code]);

  const suggestions =
    mention && suggestMentions ? suggestMentions(mention.query).slice(0, shownSuggestions) : [];
  const listed = suggestions.length > 0;
  const shownActive = Math.min(active, Math.max(0, suggestions.length - 1));

  const whole = message(text, code);
  const sendable = !disabled && !waiting && (attached || whole.trim() !== '');
  const send = (event?: { preventDefault: () => void }) => {
    event?.preventDefault();
    if (sendable) {
      onSend(attached ? whole.trim() : whole);
      setTextState('');
      setCodeState(null);
      setMention(null);
      onTextChange?.('');
      field.current?.focus();
    }
  };
  const follow = (element: HTMLTextAreaElement) => {
    const found =
      element.selectionStart === element.selectionEnd
        ? mentionAt(element.value, element.selectionStart)
        : null;
    setMention((was) => (was?.from === found?.from && was?.query === found?.query ? was : found));
    if (found?.query !== mention?.query) setActive(0);
  };
  const change = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setText(event.target.value);
    follow(event.target);
    if (event.target.value.trim()) onTyping?.();
  };
  const choose = (suggestion: MentionSuggestion) => {
    const element = field.current;
    if (!element || !mention) return;
    applyEdit(
      element,
      chooseMention(element.value, element.selectionStart, mention, suggestion.name),
      setText,
    );
    setMention(null);
  };
  const openCode = (element: HTMLTextAreaElement, fence: { from: number; language: string }) => {
    const value = element.value;
    const caret = element.selectionStart;
    const from = fence.from > 0 && value[fence.from - 1] === '\n' ? fence.from - 1 : fence.from;
    const rest = value.slice(0, from) + value.slice(caret);
    setTextState(rest);
    const opened = { language: code?.language || fence.language, text: code?.text ?? '' };
    setCodeState(opened);
    onTextChange?.(message(rest, opened));
    requestAnimationFrame(() => codeField.current?.focus());
  };
  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const element = event.currentTarget;
    if (event.nativeEvent.isComposing) return;
    if (listed) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        setActive((shownActive + step + suggestions.length) % suggestions.length);
        return;
      }
      if ((event.key === 'Enter' && !event.shiftKey) || event.key === 'Tab') {
        event.preventDefault();
        const chosen = suggestions[shownActive];
        if (chosen) choose(chosen);
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        setMention(null);
        return;
      }
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
      const fence = fenceAt(element.value, element.selectionStart);
      if (fence && element.selectionStart === element.selectionEnd) {
        event.preventDefault();
        openCode(element, fence);
        return;
      }
    }
    if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1) {
      const edit = typedMarker(
        element.value,
        element.selectionStart,
        element.selectionEnd,
        event.key,
      );
      if (edit) {
        event.preventDefault();
        applyEdit(element, edit, setText);
        return;
      }
    }
    if (editingKeyDown(event, setText)) return;
    if (event.key === 'Enter' && !event.shiftKey) send(event);
  };
  const codeKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const element = event.currentTarget;
    if (event.nativeEvent.isComposing || !code) return;
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      send(event);
      return;
    }
    if (event.key === 'Tab' && !event.shiftKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      applyEdit(
        element,
        {
          from: element.selectionStart,
          to: element.selectionEnd,
          insert: '  ',
          selection: [element.selectionStart + 2, element.selectionStart + 2],
        },
        (next) => setCode({ ...code, text: next }),
      );
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      field.current?.focus();
      return;
    }
    if (event.key === 'Backspace' && element.value === '') {
      event.preventDefault();
      setCode(null);
      field.current?.focus();
    }
  };

  const attach = (chosen: File[]) => {
    if (onAttach && !disabled && chosen.length > 0) onAttach(chosen);
  };
  const carriesFiles = (event: DragEvent) => event.dataTransfer.types.includes('Files');
  const drag = onAttach && {
    onDragOver: (event: DragEvent<HTMLFormElement>) => {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      setDropping(true);
    },
    onDragLeave: (event: DragEvent<HTMLFormElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false);
    },
    onDrop: (event: DragEvent<HTMLFormElement>) => {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      setDropping(false);
      attach(filesOf(event.dataTransfer.files));
    },
  };
  const paste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = filesOf(event.clipboardData.files);
    if (pasted.length > 0) {
      // Files, not their names as text; without onAttach they stay the browser's.
      if (onAttach) {
        event.preventDefault();
        attach(pasted);
      }
      return;
    }
    editingPaste(event, setText);
  };
  const optionId = (n: number) => `${listId}-${n}`;
  const room =
    maxLength === undefined ? undefined : Math.max(0, maxLength - (whole.length - text.length));

  return (
    <form
      className={cx(
        'mn-composer',
        dropping && 'mn-composer-dropping',
        code && 'mn-composer-coding',
      )}
      onSubmit={send}
      {...drag}
    >
      {files && <div className="mn-composer-files">{files}</div>}
      {listed && (
        <ul
          className="mn-composer-suggestions"
          id={listId}
          role="listbox"
          aria-label={suggestionsLabel}
        >
          {suggestions.map((suggestion, n) => (
            <li
              key={suggestion.name}
              id={optionId(n)}
              role="option"
              aria-selected={n === shownActive}
              className={cx(
                'mn-composer-suggestion',
                n === shownActive && 'mn-composer-suggestion-active',
              )}
              onMouseDown={(event) => {
                event.preventDefault();
                choose(suggestion);
              }}
              onMouseEnter={() => setActive(n)}
            >
              {suggestion.picture}
              <span className="mn-composer-suggestion-name">@{suggestion.name}</span>
              {suggestion.label && (
                <span className="mn-composer-suggestion-label">{suggestion.label}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {onAttach && (
        <AttachButtons
          onAttach={attach}
          disabled={disabled}
          attachLabel={attachLabel}
          {...(mediaLabel ? { mediaLabel } : {})}
          {...(filesLabel ? { filesLabel } : {})}
        />
      )}
      <div className="mn-composer-fields">
        <textarea
          ref={field}
          aria-label={label}
          placeholder={placeholder}
          rows={1}
          dir="auto"
          value={text}
          maxLength={room}
          disabled={disabled}
          onChange={change}
          onKeyDown={keyDown}
          onPaste={paste}
          onSelect={(event) => follow(event.currentTarget)}
          onBlur={() => setMention(null)}
          {...(suggestMentions
            ? {
                role: 'combobox',
                'aria-autocomplete': 'list' as const,
                'aria-expanded': listed,
                'aria-controls': listId,
                ...(listed ? { 'aria-activedescendant': optionId(shownActive) } : {}),
              }
            : {})}
        />
        {code && (
          <div className="mn-composer-code" role="group" aria-label={codeLabel}>
            <div className="mn-composer-code-bar">
              <input
                className="mn-composer-code-language"
                aria-label={languageLabel}
                placeholder={languageLabel}
                value={code.language}
                maxLength={20}
                spellCheck={false}
                onChange={(event) =>
                  setCode({
                    ...code,
                    language: event.target.value.replace(/[^\p{L}\p{N}_+#.-]/gu, ''),
                  })
                }
              />
              <IconButton
                label={removeCodeLabel}
                icon={removeIcon}
                size="compact"
                onClick={() => {
                  setCode(null);
                  field.current?.focus();
                }}
              />
            </div>
            <textarea
              ref={codeField}
              className="mn-composer-code-text"
              aria-label={codeLabel}
              rows={3}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              value={code.text}
              {...(maxLength === undefined
                ? {}
                : { maxLength: Math.max(0, maxLength - (whole.length - code.text.length)) })}
              disabled={disabled}
              onChange={(event) => setCode({ ...code, text: event.target.value })}
              onKeyDown={codeKeyDown}
            />
          </div>
        )}
      </div>
      <IconButton
        type="submit"
        label={sendLabel}
        icon={sendIcon}
        size="compact"
        disabled={!sendable}
      />
    </form>
  );
}
