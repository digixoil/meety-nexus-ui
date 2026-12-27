import type { ReactNode } from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';
import { viewerIcons } from './Attachments.tsx';
import type { ViewedCode } from './CodeViewer.tsx';
import { parseMessage, type Block, type Inline } from './messageMarkup.ts';
import { splitMentions } from './messageMentions.ts';

export interface MessageTextProps {
  /** What the person typed, unchanged. */
  text: string;
  /** The own login name: mentions of it stand out from other mentions. */
  me?: string;
  /** In a channel `@channel` and `@here` mention the own user too. */
  channel?: boolean;
  /** Opens a code block larger, such as in `CodeViewer`: a click on it or the button in its corner. */
  onOpenCode?: (code: ViewedCode) => void;
  /** The button in the corner of a code block. */
  openCodeLabel?: string;
  /** Below a code block longer than `codeLinesShown`: "Show all 60 lines". */
  showAllCodeLabel?: (lines: number) => string;
}

/**
 * With a viewer, a message shows so many lines of a code block and no more of long lines, without
 * scrolling; the viewer shows all of it. Without one, a long block scrolls within a larger height.
 */
export const codeLinesShown = 12;

interface Mentions {
  me?: string;
  channel: boolean;
}

interface Opening {
  open: (code: ViewedCode) => void;
  label: string;
  showAll: (lines: number) => string;
}

/**
 * The text of a message with its Markdown formatting: bold, italic, strike-through, code, code
 * blocks, quotes, lists and links (see `parseMessage`). Built as elements, never as HTML, so nothing typed
 * can become markup. Links open in a tab of their own, which learns nothing about this page, and
 * show their address on hover. Mentions (`@name`) outside code are marked, those of the own user more.
 */
export function MessageText({
  text,
  me,
  channel = false,
  onOpenCode,
  openCodeLabel = 'Open the code',
  showAllCodeLabel = (lines) => `Show all ${lines} lines`,
}: MessageTextProps) {
  const mentions: Mentions = { me, channel };
  const opening = onOpenCode && {
    open: onOpenCode,
    label: openCodeLabel,
    showAll: showAllCodeLabel,
  };
  return <>{parseMessage(text).map((part, key) => block(part, key, mentions, opening))}</>;
}

function block(part: Block, key: number, mentions: Mentions, opening?: Opening): ReactNode {
  switch (part.kind) {
    case 'paragraph':
      return (
        <p key={key} className="mn-format-block">
          {lines(part.lines, mentions)}
        </p>
      );
    case 'quote':
      return (
        <blockquote key={key} className="mn-format-block mn-format-quote">
          {lines(part.lines, mentions)}
        </blockquote>
      );
    case 'code': {
      // Without a viewer, focusable: a long block scrolls, also by keys. With one it does not scroll: the
      // viewer shows all of it, and its button is what the keyboard reaches.
      const pre = (
        <pre
          key={key}
          className={cx('mn-format-codeblock', !opening && 'mn-format-block')}
          tabIndex={opening ? undefined : 0}
          onClick={
            opening &&
            // Not when text was selected in it: that is for copying a part.
            (() => !document.getSelection()?.toString() && opening.open(code(part)))
          }
        >
          <code>{part.text}</code>
        </pre>
      );
      const count = part.text.split('\n').length;
      const long = count > codeLinesShown;
      return opening ? (
        <div
          key={key}
          className={cx('mn-format-block mn-format-codeframe', long && 'mn-format-codeframe-long')}
        >
          {pre}
          {long && (
            <button
              type="button"
              className={cx(bareButton, focusRing, 'mn-format-codemore')}
              onClick={() => opening.open(code(part))}
            >
              {opening.showAll(count)}
            </button>
          )}
          <button
            type="button"
            className={cx(bareButton, focusRing, 'mn-format-codeopen')}
            aria-label={opening.label}
            title={opening.label}
            onClick={() => opening.open(code(part))}
          >
            {viewerIcons.expand}
          </button>
        </div>
      ) : (
        pre
      );
    }
    case 'list': {
      const items = part.items.map((item, n) => <li key={n}>{inline(item, mentions)}</li>);
      return part.ordered ? (
        <ol
          key={key}
          className="mn-format-block mn-format-list mn-format-list-ordered"
          start={part.start === 1 ? undefined : part.start}
        >
          {items}
        </ol>
      ) : (
        <ul key={key} className="mn-format-block mn-format-list">
          {items}
        </ul>
      );
    }
  }
}

const code = (part: { text: string; language?: string }): ViewedCode =>
  part.language ? { text: part.text, language: part.language } : { text: part.text };

/** Lines of one block, with the line breaks the person typed. */
const lines = (parts: Inline[][], mentions: Mentions) =>
  parts.map((line, n) => (
    <span key={n}>
      {n > 0 ? '\n' : null}
      {inline(line, mentions)}
    </span>
  ));

const inline = (parts: Inline[], mentions: Mentions) =>
  parts.map((part, key) => element(part, key, mentions));

/** Text with its mentions marked; links keep theirs as text. */
function marked(text: string, key: number, { me, channel }: Mentions): ReactNode {
  const parts = splitMentions(text, me, channel);
  if (parts.every((part) => 'text' in part)) return text;
  return (
    <span key={key}>
      {parts.map((part, n) =>
        'text' in part ? (
          part.text
        ) : (
          <span
            key={n}
            className={part.mine ? 'mn-format-mention mn-format-mention-mine' : 'mn-format-mention'}
          >
            @{part.name}
          </span>
        ),
      )}
    </span>
  );
}

function element(part: Inline, key: number, mentions: Mentions): ReactNode {
  switch (part.kind) {
    case 'text':
      return marked(part.text, key, mentions);
    case 'code':
      return (
        <code key={key} className="mn-format-code">
          {part.text}
        </code>
      );
    case 'strong':
      return (
        <strong key={key} className="mn-format-strong">
          {inline(part.children, mentions)}
        </strong>
      );
    case 'em':
      return <em key={key}>{inline(part.children, mentions)}</em>;
    case 'strike':
      return <s key={key}>{inline(part.children, mentions)}</s>;
    case 'link':
      return (
        <a key={key} href={part.href} title={part.href} target="_blank" rel="noopener noreferrer">
          {inline(part.children, mentions)}
        </a>
      );
  }
}
