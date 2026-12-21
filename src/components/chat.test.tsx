import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  AvatarStack,
  ConversationItem,
  ChatLayout,
  ChatPane,
  Composer,
  DayDivider,
  MessageAction,
  MessageRow,
  ThreadSummary,
  TypingIndicator,
} from '../index.ts';

describe('Composer', () => {
  it('sends with Enter, keeps Shift+Enter as a new line, and sends no empty text', async () => {
    const onSend = vi.fn();
    const onTyping = vi.fn();
    render(<Composer label="Message Bob" onSend={onSend} onTyping={onTyping} />);
    const field = screen.getByRole('textbox', { name: 'Message Bob' });
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toBeDisabled();

    await userEvent.type(field, '   {Enter}');
    expect(onSend).not.toHaveBeenCalled();
    expect(onTyping).not.toHaveBeenCalled(); // Spaces are no typing.

    await userEvent.clear(field);
    await userEvent.type(field, 'Hello{Shift>}{Enter}{/Shift}there{Enter}');
    expect(onSend).toHaveBeenCalledExactlyOnceWith('Hello\nthere');
    expect(onTyping).toHaveBeenCalled();
    expect(field).toHaveValue('');

    await userEvent.type(field, 'Again');
    await userEvent.click(send);
    expect(onSend).toHaveBeenLastCalledWith('Again');
  });

  it('starts empty for another conversation', async () => {
    const { rerender } = render(<Composer label="Message" onSend={() => undefined} resetKey="a" />);
    await userEvent.type(screen.getByRole('textbox'), 'Draft');
    rerender(<Composer label="Message" onSend={() => undefined} resetKey="b" />);
    expect(screen.getByRole('textbox')).toHaveValue('');
  });
});

describe('MessageRow', () => {
  it('names the author and time, and offers its actions as a toolbar', async () => {
    const onEdit = vi.fn();
    render(
      <MessageRow
        author="Bob"
        avatar={<span data-testid="avatar" />}
        time="10:03"
        dateTime="2026-12-21T10:03:00Z"
        note="(edited)"
        actions={
          <>
            <MessageAction label="Edit" icon={<svg />} onClick={onEdit} />
            <MessageAction label="Delete" icon={<svg />} tone="danger" onClick={() => undefined} />
          </>
        }
      >
        Lunch?
      </MessageRow>,
    );
    const row = screen.getByRole('article', { name: 'Bob, 10:03' });
    expect(row).toHaveTextContent('Bob10:03(edited)Lunch?');
    expect(screen.getByTestId('avatar')).toBeInTheDocument();
    const toolbar = screen.getByRole('toolbar', { name: 'Message actions' });
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(onEdit).toHaveBeenCalledOnce();
    expect(toolbar.querySelectorAll('button')).toHaveLength(2);
  });

  it('continues the one before without picture and name', () => {
    render(
      <MessageRow
        author="Bob"
        avatar={<span data-testid="avatar" />}
        time="10:04"
        dateTime="x"
        continued
      >
        And then?
      </MessageRow>,
    );
    expect(screen.queryByTestId('avatar')).toBeNull();
    expect(screen.getByRole('article', { name: 'Bob, 10:04' })).toHaveTextContent('10:04And then?');
  });
});

describe('Threads, days and typing', () => {
  it('opens a thread from its summary', async () => {
    const onOpen = vi.fn();
    render(<ThreadSummary replies="3 replies" last="Last reply 10:03" onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: '3 replies, Last reply 10:03' }));
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('marks a day, and says who is typing without a jump when nobody is', () => {
    const { rerender } = render(
      <>
        <DayDivider>Today</DayDivider>
        <TypingIndicator />
      </>,
    );
    expect(screen.getByRole('separator')).toHaveTextContent('Today');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    rerender(
      <>
        <DayDivider>Today</DayDivider>
        <TypingIndicator>Bob is typing…</TypingIndicator>
      </>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Bob is typing…');
  });
});

describe('ChatLayout and ChatPane', () => {
  it('names its panes and keeps the composer below the messages', () => {
    render(
      <ChatLayout
        sidebar={<p>List</p>}
        sidebarLabel="Conversations"
        shown="main"
        main={
          <ChatPane label="Bob" header={<h2>Bob</h2>} footer={<p>Composer</p>} endKey="m1">
            <p>Message</p>
          </ChatPane>
        }
        side={<p>Replies</p>}
        sideLabel="Thread"
      />,
    );
    expect(screen.getByRole('navigation', { name: 'Conversations' })).toHaveTextContent('List');
    expect(screen.getByRole('complementary', { name: 'Thread' })).toHaveTextContent('Replies');
    const pane = screen.getByRole('region', { name: 'Bob' });
    expect(pane.textContent).toBe('BobMessageComposer');
  });
});

describe('ConversationItem', () => {
  it('shows the people, the newest message and what is unread', async () => {
    const onSelect = vi.fn();
    render(
      <ConversationItem
        title="Bob, Carol +2"
        preview="Bob: Lunch?"
        avatars={
          <AvatarStack more={2}>
            <span data-testid="bob" />
            <span data-testid="carol" />
          </AvatarStack>
        }
        time="10:03"
        unread={120}
        selected
        onSelect={onSelect}
      />,
    );
    const item = screen.getByRole('button', { name: 'Bob, Carol +2, 120 unread' });
    expect(item).toHaveAttribute('aria-current', 'true');
    expect(item).toHaveTextContent('+2Bob, Carol +2Bob: Lunch?10:0399+');
    await userEvent.click(item);
    expect(onSelect).toHaveBeenCalledOnce();
  });
});
