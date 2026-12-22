import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { EmojiPicker, ReactionBar } from './Reactions.tsx';

test('reactions: each one with its count; the own one pressed; another one through the picker', () => {
  const onToggle = vi.fn();
  const onAdd = vi.fn();
  render(
    <ReactionBar
      reactions={[
        { emoji: '👍', count: 2, mine: true, label: '👍 You and Ann' },
        { emoji: '🎉', count: 1, mine: false, label: '🎉 Ben' },
      ]}
      onToggle={onToggle}
      onAdd={onAdd}
    />,
  );
  const group = screen.getByRole('group', { name: 'Reactions' });
  expect(group).toHaveTextContent('👍2🎉1');
  expect(screen.getByRole('button', { name: '👍 You and Ann' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(screen.getByRole('button', { name: '🎉 Ben' })).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(screen.getByRole('button', { name: '🎉 Ben' }));
  expect(onToggle).toHaveBeenCalledWith('🎉');
  fireEvent.click(screen.getByRole('button', { name: 'Add reaction' }));
  expect(onAdd).toHaveBeenCalled();
});

test('reactions: none, nothing shown', () => {
  const { container } = render(<ReactionBar reactions={[]} onToggle={() => undefined} />);
  expect(container).toBeEmptyDOMElement();
});

test('emoji picker: takes the focus, moves with arrows, picks, and closes on Escape or outside', () => {
  const onPick = vi.fn();
  const onClose = vi.fn();
  render(
    <>
      <button type="button">Elsewhere</button>
      <EmojiPicker onPick={onPick} onClose={onClose} />
    </>,
  );
  const picker = screen.getByRole('dialog', { name: 'Choose an emoji' });
  expect(screen.getByRole('button', { name: '👍' })).toHaveFocus();
  fireEvent.keyDown(picker, { key: 'ArrowRight' });
  expect(screen.getByRole('button', { name: '❤️' })).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: '🎉' }));
  expect(onPick).toHaveBeenCalledWith('🎉');

  fireEvent.keyDown(picker, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(1);
  fireEvent.pointerDown(screen.getByRole('button', { name: 'Elsewhere' }));
  expect(onClose).toHaveBeenCalledTimes(2);
  fireEvent.pointerDown(screen.getByRole('button', { name: '🔥' }));
  expect(onClose).toHaveBeenCalledTimes(2);
});

test('emoji picker: up and down keep the column as shown, also across groups of any size', () => {
  render(<EmojiPicker onPick={() => undefined} onClose={() => undefined} />);
  const picker = screen.getByRole('dialog', { name: 'Choose an emoji' });
  screen.getByRole('button', { name: '🔥' }).focus();
  const down = () => fireEvent.keyDown(picker, { key: 'ArrowDown' });
  down();
  expect(screen.getByRole('button', { name: '😎' })).toHaveFocus();
  down();
  down();
  expect(screen.getByRole('button', { name: '💪' })).toHaveFocus();
  down(); // The last row of the hands has two: the last of them.
  expect(screen.getByRole('button', { name: '☝️' })).toHaveFocus();
  down();
  expect(screen.getByRole('button', { name: '⭐' })).toHaveFocus();
  fireEvent.keyDown(picker, { key: 'ArrowUp' });
  expect(screen.getByRole('button', { name: '☝️' })).toHaveFocus();
});

test('emoji picker: gives the focus back to the button that opened it', () => {
  function Opener() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          React
        </button>
        {open && <EmojiPicker onPick={() => setOpen(false)} onClose={() => setOpen(false)} />}
      </>
    );
  }
  render(<Opener />);
  const opener = screen.getByRole('button', { name: 'React' });
  opener.focus();
  fireEvent.click(opener);
  expect(screen.getByRole('button', { name: '👍' })).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: '👍' }));
  expect(opener).toHaveFocus();
});
