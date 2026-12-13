import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, ConfirmDialog } from '../index.ts';

// jsdom has no modal dialogs; these stand in for the browser's. The real behaviour (focus trap, top
// layer, inert page, CSP) is checked in a browser by scripts/browser-check.mjs.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
});

function Example({ onConfirm }: { onConfirm: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Clear history</Button>
      <ConfirmDialog
        open={open}
        title="Clear the history?"
        confirmLabel="Clear"
        tone="danger"
        onConfirm={() => {
          onConfirm();
          setOpen(false);
        }}
        onCancel={() => setOpen(false)}
      >
        Calls are removed on all your devices.
      </ConfirmDialog>
    </>
  );
}

describe('ConfirmDialog', () => {
  it('is named by its title, starts on Cancel when dangerous, and gives the focus back', async () => {
    const onConfirm = vi.fn();
    render(<Example onConfirm={onConfirm} />);
    const opener = screen.getByRole('button', { name: 'Clear history' });
    await userEvent.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Clear the history?' });
    expect(dialog).toHaveAccessibleDescription('Calls are removed on all your devices.');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(opener).toHaveFocus();
  });

  it('confirms inside the click', async () => {
    const onConfirm = vi.fn();
    render(<Example onConfirm={onConfirm} />);
    await userEvent.click(screen.getByRole('button', { name: 'Clear history' }));
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('closes with Escape unless busy', async () => {
    const onCancel = vi.fn();
    const { rerender } = render(
      <ConfirmDialog
        open
        title="Sure?"
        confirmLabel="Yes"
        onConfirm={vi.fn()}
        onCancel={onCancel}
        busy
      />,
    );
    const dialog = screen.getByRole('dialog', { name: 'Sure?' });
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(onCancel).not.toHaveBeenCalled();
    rerender(
      <ConfirmDialog
        open
        title="Sure?"
        confirmLabel="Yes"
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
