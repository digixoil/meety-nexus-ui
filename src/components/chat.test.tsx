import { fireEvent, render, screen } from '@testing-library/react';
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
  sidebarWidths,
  ThreadSummary,
  TypingIndicator,
  useSidebarFold,
  type SidebarSize,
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

describe('MessageRow on a touch screen', () => {
  function message(onEdit = vi.fn()) {
    render(
      <>
        <MessageRow
          author="Ann"
          time="10:02"
          dateTime="2026-12-22T10:02:00Z"
          actions={<MessageAction label="Edit" icon="✎" onClick={onEdit} />}
          footer={<a href="https://example.org">example.org</a>}
        >
          شو رأيك؟
        </MessageRow>
        <p>Elsewhere</p>
      </>,
    );
    return screen.getByRole('article', { name: 'Ann, 10:02' });
  }

  it('is chosen by a tap on it, until another tap, a tap elsewhere or Escape', async () => {
    const row = message();
    await userEvent.click(screen.getByText('شو رأيك؟'));
    expect(row).toHaveClass('mn-message-chosen');
    await userEvent.click(screen.getByText('شو رأيك؟'));
    expect(row).not.toHaveClass('mn-message-chosen');

    await userEvent.click(row);
    await userEvent.click(screen.getByText('Elsewhere'));
    expect(row).not.toHaveClass('mn-message-chosen');

    await userEvent.click(row);
    await userEvent.keyboard('{Escape}');
    expect(row).not.toHaveClass('mn-message-chosen');
  });

  it('is not chosen by a tap on a link, and no longer once a button is used', async () => {
    const onEdit = vi.fn();
    const row = message(onEdit);
    const link = screen.getByRole('link', { name: 'example.org' });
    link.addEventListener('click', (event) => event.preventDefault());
    await userEvent.click(link);
    expect(row).not.toHaveClass('mn-message-chosen');

    await userEvent.click(row);
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(onEdit).toHaveBeenCalledOnce();
    expect(row).not.toHaveClass('mn-message-chosen');
  });

  it('lets the text choose its direction', () => {
    message();
    expect(screen.getByText('شو رأيك؟')).toHaveAttribute('dir', 'auto');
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

  it('resizes the sidebar by keys, folds it to the pictures and keeps the size', () => {
    const sizes: SidebarSize[] = [];
    function Top() {
      const { folded, foldable, toggle } = useSidebarFold();
      return (
        <button type="button" onClick={toggle} disabled={!foldable}>
          {folded ? 'Unfold' : 'Fold'}
        </button>
      );
    }
    render(
      <ChatLayout
        sidebar={
          <>
            <Top />
            <ConversationItem title="Bob" unread={2} onSelect={() => undefined} />
          </>
        }
        sidebarLabel="Conversations"
        shown="main"
        main={<p>Main</p>}
        sidebarSize={{ width: 300, folded: false }}
        onSidebarSize={(size) => sizes.push(size)}
      />,
    );
    const divider = screen.getByRole('separator', { name: 'Resize the list' });
    const layout = divider.parentElement;
    expect(layout?.style.getPropertyValue('--mn-chat-sidebar')).toBe('300px');

    fireEvent.keyDown(divider, { key: 'ArrowRight' });
    expect(divider).toHaveAttribute('aria-valuenow', '324');
    fireEvent.keyDown(divider, { key: 'Enter' });
    expect(divider).toHaveAttribute('aria-valuetext', 'Folded');
    expect(layout).toHaveClass('mn-chat-folded');
    expect(layout?.style.getPropertyValue('--mn-chat-sidebar')).toBe(`${sidebarWidths.folded}px`);
    expect(screen.getByRole('button', { name: 'Bob, 2 unread' })).toHaveAttribute('title', 'Bob');

    fireEvent.click(screen.getByRole('button', { name: 'Unfold' }));
    expect(divider).toHaveAttribute('aria-valuenow', '324'); // The width from before.
    expect(screen.getByRole('button', { name: 'Bob, 2 unread' })).not.toHaveAttribute('title');
    expect(sizes).toEqual([
      { width: 324, folded: false },
      { width: 324, folded: true },
      { width: 324, folded: false },
    ]);
  });

  it('cannot fold where the list is the whole page, as on phones', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(max-width: 640px)',
      addEventListener() {},
      removeEventListener() {},
    }));
    function Top() {
      return <span>{useSidebarFold().foldable ? 'Foldable' : 'Fixed'}</span>;
    }
    render(
      <ChatLayout
        sidebar={<Top />}
        sidebarLabel="Conversations"
        shown="sidebar"
        main={<p>Main</p>}
      />,
    );
    expect(screen.getByText('Fixed')).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it('folds when dragged narrow and unfolds when dragged out', () => {
    render(
      <ChatLayout
        sidebar={<p>List</p>}
        sidebarLabel="Conversations"
        shown="main"
        main={<p>Main</p>}
      />,
    );
    const divider = screen.getByRole('separator', { name: 'Resize the list' });
    expect(divider).toHaveAttribute('aria-valuenow', String(sidebarWidths.initial));
    fireEvent.pointerDown(divider, { button: 0, clientX: 300 });
    fireEvent.pointerMove(divider, { clientX: 100 });
    fireEvent.pointerUp(divider, { clientX: 100 });
    expect(divider).toHaveAttribute('aria-valuetext', 'Folded');
    fireEvent.pointerDown(divider, { button: 0, clientX: 76 });
    fireEvent.pointerUp(divider, { clientX: 76 + 300 });
    expect(divider).toHaveAttribute('aria-valuenow', '376');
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

  it('marks something going on now and names it', () => {
    const { container } = render(
      <ConversationItem
        title="#general"
        preview="Huddle now · 2 people"
        live={{ icon: <svg data-testid="huddle" />, label: 'Huddle now' }}
        unread={1}
        onSelect={() => undefined}
      />,
    );
    const item = screen.getByRole('button', { name: '#general, Huddle now, 1 unread' });
    expect(item).toHaveClass('mn-conversation-live');
    expect(screen.getByTestId('huddle').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.mn-conversation-live-mark')).not.toBeNull();
  });
});
