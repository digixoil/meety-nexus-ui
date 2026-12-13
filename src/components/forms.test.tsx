import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Banner,
  FilterChip,
  InlineConfirm,
  ItemRow,
  Page,
  Select,
  Status,
  Switch,
  Tag,
  TextField,
} from '../index.ts';

describe('Page', () => {
  it('is a region named by its heading', () => {
    render(<Page title="Settings">content</Page>);
    expect(screen.getByRole('region', { name: 'Settings' })).toHaveTextContent('content');
    expect(screen.getByRole('heading', { level: 2, name: 'Settings' })).toBeInTheDocument();
  });
});

describe('fields', () => {
  it('are controlled native controls with accessible names', async () => {
    function Form() {
      const [text, setText] = useState('Phone');
      const [on, setOn] = useState(false);
      const [tone, setTone] = useState('a');
      return (
        <>
          <TextField label="Name" value={text} onChange={(event) => setText(event.target.value)} />
          <ItemRow
            title="Sound"
            labelFor="sound"
            trailing={
              <Switch id="sound" checked={on} onChange={(event) => setOn(event.target.checked)} />
            }
          />
          <Select aria-label="Tone" value={tone} onChange={(event) => setTone(event.target.value)}>
            <option value="a">A</option>
            <option value="b">B</option>
          </Select>
        </>
      );
    }
    render(<Form />);
    const name = screen.getByRole('textbox', { name: 'Name' });
    await userEvent.clear(name);
    await userEvent.type(name, 'Laptop');
    expect(name).toHaveValue('Laptop');

    const sound = screen.getByRole('switch', { name: 'Sound' });
    await userEvent.click(screen.getByText('Sound'));
    expect(sound).toBeChecked();

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Tone' }), 'b');
    expect(screen.getByRole('combobox', { name: 'Tone' })).toHaveValue('b');
  });
});

describe('indicators', () => {
  it('show a pressed filter with its count, a tag, a state and a banner', async () => {
    const onClick = vi.fn();
    render(
      <>
        <FilterChip pressed count={3} onClick={onClick}>
          Missed
        </FilterChip>
        <FilterChip pressed={false} count={0}>
          All
        </FilterChip>
        <Tag>This device</Tag>
        <Status tone="danger">Not connected</Status>
        <Banner tone="info" label="Code">
          <p>Signed in already.</p>
        </Banner>
      </>,
    );
    const missed = screen.getByRole('button', { name: 'Missed 3' });
    expect(missed).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(missed);
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole('status')).toHaveTextContent('Not connected');
    expect(screen.getByRole('group', { name: 'Code' })).toHaveTextContent('Signed in already.');
    expect(screen.getByText('This device')).toBeInTheDocument();
  });
});

describe('InlineConfirm', () => {
  function Asking({ onConfirm }: { onConfirm: () => void }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button hidden={open} onClick={() => setOpen(true)}>
          Clear
        </button>
        {open && (
          <InlineConfirm
            label="Clear history"
            tone="danger"
            confirmLabel="Clear"
            cancelLabel="Keep"
            onConfirm={() => {
              setOpen(false);
              onConfirm();
            }}
            onCancel={() => setOpen(false)}
          >
            Clear all?
          </InlineConfirm>
        )}
      </>
    );
  }

  it('starts on the safe answer and gives the focus back', async () => {
    const onConfirm = vi.fn();
    render(<Asking onConfirm={onConfirm} />);
    const trigger = screen.getByRole('button', { name: 'Clear' });
    await userEvent.click(trigger);
    const group = screen.getByRole('group', { name: 'Clear history' });
    expect(group).toHaveTextContent('Clear all?');
    expect(screen.getByRole('button', { name: 'Keep' })).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(onConfirm).not.toHaveBeenCalled();

    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
