import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  chooseMention,
  Composer,
  fenceAt,
  LinkPreview,
  mentionAt,
  splitCode,
  typedMarker,
  withCode,
  type MentionSuggestion,
} from '../index.ts';

/** The text after an edit, with [ and ] around the selection. */
function apply(text: string, edit: ReturnType<typeof typedMarker>) {
  if (!edit) return null;
  const value = text.slice(0, edit.from) + edit.insert + text.slice(edit.to);
  const [start, end] = edit.selection;
  return `${value.slice(0, start)}[${value.slice(start, end)}]${value.slice(end)}`;
}

/** Text with [ and ] marking the selection, as [text, start, end]. */
function selected(marked: string): [string, number, number] {
  const start = marked.indexOf('[');
  const end = marked.indexOf(']') - 1;
  return [marked.replace('[', '').replace(']', ''), start, end];
}

describe('typedMarker', () => {
  it.each([
    ['say *[]', '*', 'say **[]**'],
    ['*[]', '*', '**[]**'],
    ['say _[]', '_', 'say __[]__'],
    ['say ~[]', '~', 'say ~~[]~~'],
    ['**bold[]**', '*', '**bold*[]*'],
    ['**bold*[]*', '*', '**bold**[]'],
    ['say [hello] now', '*', 'say *[hello]* now'],
    ['say [hello] now', '`', 'say `[hello]` now'],
  ] as const)('%s typing %s gives %s', (marked, key, expected) => {
    const [text, start, end] = selected(marked);
    expect(apply(text, typedMarker(text, start, end, key))).toBe(expected);
  });

  it.each([
    ['say []', '*'],
    ['snake_[]', '_'],
    ['2*[]', '*'],
    ['say []', '`'],
    ['say [hello]', 'a'],
  ] as const)('leaves %s typing %s alone', (marked, key) => {
    const [text, start, end] = selected(marked);
    expect(typedMarker(text, start, end, key)).toBeNull();
  });
});

describe('mentions while typing', () => {
  it('finds a name that begins a word, from the first letter', () => {
    expect(mentionAt('hi @a', 5)).toEqual({ from: 3, query: 'a' });
    expect(mentionAt('@bo', 3)).toEqual({ from: 0, query: 'bo' });
    expect(mentionAt('line\n@carla.r', 13)).toEqual({ from: 5, query: 'carla.r' });
  });

  it('needs a space or the start before @, a letter after it, and no code around it', () => {
    expect(mentionAt('mail@bo', 7)).toBeNull();
    expect(mentionAt('hi @', 4)).toBeNull();
    expect(mentionAt('hi @bo now', 10)).toBeNull();
    expect(mentionAt('`@bo', 4)).toBeNull();
  });

  it('puts the chosen name in place, with a space after it', () => {
    const at = { from: 3, query: 'bo' };
    expect(apply('hi @bo', chooseMention('hi @bo', 6, at, 'bob'))).toBe('hi @bob []');
    expect(apply('hi @bo there', chooseMention('hi @bo there', 6, at, 'bob'))).toBe(
      'hi @bob []there',
    );
  });
});

describe('code fences', () => {
  it('sees a fence alone on the line before the caret, outside code', () => {
    expect(fenceAt('```', 3)).toEqual({ from: 0, language: '' });
    expect(fenceAt('look\n```ts', 10)).toEqual({ from: 5, language: 'ts' });
    expect(fenceAt('a ```', 5)).toBeNull();
    expect(fenceAt('```\ncode\n```', 3)).toEqual({ from: 0, language: '' });
    expect(fenceAt('```\ncode\n```', 12)).toBeNull();
  });

  it('joins text and code, and takes them apart again', () => {
    expect(withCode('Look:', 'a = 1\n', 'py')).toBe('Look:\n```py\na = 1\n```');
    expect(withCode('', 'x', '')).toBe('```\nx\n```');
    expect(withCode('Text', '   ', 'ts')).toBe('Text');
    expect(withCode('', '```\ninner\n```', 'md')).toBe('~~~md\n```\ninner\n```\n~~~');
    expect(splitCode('Look:\n```py\na = 1\nb = 2\n```')).toEqual({
      text: 'Look:',
      code: 'a = 1\nb = 2',
      language: 'py',
    });
    expect(splitCode('No code')).toBeNull();
  });
});

const people: MentionSuggestion[] = [
  { name: 'bob', label: 'Bob Lindqvist' },
  { name: 'bodil', label: 'Bodil Ek' },
  { name: 'carla', label: 'Carla Rossi' },
];
const suggest = (query: string) =>
  people.filter(({ name }) => name.startsWith(query.toLowerCase()));

describe('Composer help', () => {
  it('suggests people after @ and a letter, and inserts the chosen one', async () => {
    const onSend = vi.fn();
    render(<Composer label="Message" onSend={onSend} suggestMentions={suggest} />);
    const field = screen.getByRole('combobox', { name: 'Message' });
    await userEvent.type(field, 'Hi @');
    expect(screen.queryByRole('listbox')).toBeNull();
    await userEvent.type(field, 'bo');
    const options = screen.getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      '@bobBob Lindqvist',
      '@bodilBodil Ek',
    ]);
    expect(field).toHaveAttribute('aria-activedescendant', options[0]?.id);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(field).toHaveValue('Hi @bodil ');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onSend).not.toHaveBeenCalled();
    await userEvent.type(field, 'and @ca');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    await userEvent.keyboard('{Enter}');
    expect(onSend).toHaveBeenCalledWith('Hi @bodil and @ca');
  });

  it('closes ** by itself and steps over the closing pair', async () => {
    const onSend = vi.fn();
    render(<Composer label="Message" onSend={onSend} />);
    const field = screen.getByRole('textbox', { name: 'Message' });
    await userEvent.type(field, 'A **bold** word{Enter}');
    expect(onSend).toHaveBeenCalledWith('A **bold** word');
  });

  it('opens a box for code after a fence and Enter, and sends it as a code block', async () => {
    const onSend = vi.fn();
    const onTextChange = vi.fn();
    render(<Composer label="Message" onSend={onSend} onTextChange={onTextChange} />);
    const field = screen.getByRole('textbox', { name: 'Message' });
    await userEvent.type(field, 'Run this:{Shift>}{Enter}{/Shift}```sh{Enter}');
    expect(field).toHaveValue('Run this:');
    const code = screen.getByRole('textbox', { name: 'Code' });
    expect(screen.getByRole('textbox', { name: 'Language' })).toHaveValue('sh');
    await userEvent.type(code, 'npm ci{Enter}npm test');
    expect(code).toHaveValue('npm ci\nnpm test');
    expect(onTextChange).toHaveBeenLastCalledWith('Run this:\n```sh\nnpm ci\nnpm test\n```');
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    expect(onSend).toHaveBeenCalledWith('Run this:\n```sh\nnpm ci\nnpm test\n```');
    expect(screen.queryByRole('textbox', { name: 'Code' })).toBeNull();
    expect(field).toHaveValue('');
  });

  it('opens a draft with code at its end with the box, and removes the box', async () => {
    const onTextChange = vi.fn();
    render(
      <Composer
        label="Message"
        onSend={() => undefined}
        onTextChange={onTextChange}
        initialText={'See\n```js\nlet a;\nlet b;\n```'}
      />,
    );
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('See');
    expect(screen.getByRole('textbox', { name: 'Code' })).toHaveValue('let a;\nlet b;');
    await userEvent.click(screen.getByRole('button', { name: 'Remove code' }));
    expect(screen.queryByRole('textbox', { name: 'Code' })).toBeNull();
    expect(onTextChange).toHaveBeenLastCalledWith('See');
  });
});

describe('LinkPreview', () => {
  it('shows the site, title and description as text, and opens the address', () => {
    render(
      <LinkPreview
        href="https://forgejo.org/"
        title="Forgejo <b>"
        description="Beyond coding."
        image="/preview/1"
        imageWidth={1200}
        imageHeight={630}
      />,
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', 'https://forgejo.org/');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.textContent).toBe('forgejo.orgForgejo <b>Beyond coding.');
    expect(link.querySelector('img')).toHaveAttribute('src', '/preview/1');
  });
});
