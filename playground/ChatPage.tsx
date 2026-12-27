import { useState } from 'react';
import {
  AddReactionIcon,
  Avatar,
  ChatLayout,
  ChatPane,
  ConversationItem,
  EmojiPicker,
  IconButton,
  ListHeader,
  MessageAction,
  MessageRow,
  MessageText,
  CodeViewer,
  type ViewedCode,
  useSidebarFold,
} from '../src/index.ts';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';

// Synthetic conversations only.
const conversations = [
  { id: 'c1', title: '#general', preview: 'Huddle now · 2 people', unread: 0 },
  { id: 'c2', title: '#builds-and-releases', preview: 'Ann: the pipeline is green', unread: 3 },
  { id: 'c3', title: 'Bo Sample', preview: 'See you tomorrow', unread: 0 },
];

/** Headphones: the playground's stand-in for the application's huddle icon. */
function HuddleMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="M3 14v-2a9 9 0 0 1 18 0v2" />
      <path d="M3 14h4v6H3zM17 14h4v6h-4z" />
    </svg>
  );
}

/** Long lines and many of them: the block scrolls both ways inside the message. */
const longCode = `\`\`\`ts\n${Array.from(
  { length: 60 },
  (_, line) =>
    `const line${line} = '${'a long line of code that goes far beyond the width of the conversation pane '.repeat(3)}${line}';`,
).join('\n')}\n\`\`\``;

function ListTop() {
  const { folded, foldable, toggle } = useSidebarFold();
  return (
    <div style={{ display: 'flex', justifyContent: folded ? 'center' : 'space-between' }}>
      {!folded && <ListHeader>Messages</ListHeader>}
      {foldable && (
        <IconButton
          label={folded ? 'Unfold the list' : 'Fold the list'}
          icon={folded ? <PanelLeftOpen /> : <PanelLeftClose />}
          onClick={toggle}
        />
      )}
    </div>
  );
}

/** A conversation list beside a conversation with a long code block and a reaction picker. */
export function ChatPage({ onNote }: { onNote: (line: string) => void }) {
  const [open, setOpen] = useState('c2');
  const [picking, setPicking] = useState<string | null>(null);
  const [code, setCode] = useState<ViewedCode | null>(null);
  const row = (id: string, text: string) => (
    <MessageRow
      key={id}
      author="Ann Example"
      avatar={<Avatar name="Ann Example" toneKey="p1" shape="round" size="small" />}
      time="10:00"
      dateTime="2026-12-27T10:00:00Z"
      actions={
        <MessageAction
          label="Add reaction"
          icon={<AddReactionIcon />}
          onClick={() => setPicking(id)}
        />
      }
      overlay={
        picking === id && (
          <EmojiPicker
            onPick={(emoji) => {
              onNote(`reacted ${emoji}`);
              setPicking(null);
            }}
            onClose={() => setPicking(null)}
          />
        )
      }
    >
      <MessageText text={text} onOpenCode={setCode} />
    </MessageRow>
  );
  return (
    <>
      <CodeViewer
        code={code}
        onClose={() => setCode(null)}
        onCopy={(copied) => {
          onNote(`copied ${copied.split('\n').length} lines`);
          return Promise.resolve();
        }}
      />
      <ChatLayout
        sidebarLabel="Conversations"
        shown="main"
        sidebar={
          <>
            <ListTop />
            <ListHeader>Channels</ListHeader>
            {conversations.map((item) => (
              <ConversationItem
                key={item.id}
                title={item.title}
                preview={item.preview}
                time="10:00"
                unread={item.unread}
                live={item.id === 'c1' ? { icon: <HuddleMark />, label: 'Huddle now' } : undefined}
                selected={item.id === open}
                avatars={<Avatar name={item.title} toneKey={item.id} size="small" />}
                onSelect={() => setOpen(item.id)}
              />
            ))}
          </>
        }
        main={
          <ChatPane label="Conversation" header={<h2>#builds-and-releases</h2>} endKey="m2">
            {row('m1', 'The configuration:')}
            {row('m2', `The build:\n${longCode}`)}
          </ChatPane>
        }
      />
    </>
  );
}
