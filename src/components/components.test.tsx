import { createRef, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  AppShell,
  Avatar,
  Button,
  ButtonLink,
  EmptyState,
  ErrorMessage,
  IconButton,
  NavItem,
  NavRail,
  PersonList,
  PersonRow,
  SearchField,
  SplitView,
  TopBar,
  initials,
  toneOf,
  version,
} from '../index.ts';

describe('Button', () => {
  it('is a plain button that sends no form, and forwards props and ref', async () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    render(
      <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <Button ref={ref} variant="primary" icon={<svg data-testid="icon" />} onClick={onClick}>
          Call
        </Button>
      </form>,
    );
    const button = screen.getByRole('button', { name: 'Call' });
    expect(button).toHaveAttribute('type', 'button');
    expect(ref.current).toBe(button);
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('does not react while disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Call
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Call' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('IconButton', () => {
  it('has its label as name and tooltip, and can be a toggle', () => {
    render(<IconButton label="Save" icon={<svg />} aria-pressed tone="favourite" />);
    const button = screen.getByRole('button', { name: 'Save', pressed: true });
    expect(button).toHaveAttribute('title', 'Save');
  });

  it('keeps a title of its own', () => {
    render(<IconButton label="Audio call to Ann" title="Audio call" icon={<svg />} />);
    expect(screen.getByRole('button', { name: 'Audio call to Ann' })).toHaveAttribute(
      'title',
      'Audio call',
    );
  });
});

describe('Avatar', () => {
  it('tells people, conversations and programs apart by their corners', () => {
    const corners = (shape?: 'round' | 'rounded' | 'square') =>
      render(<Avatar name="Ann Berg" shape={shape} />).container.firstElementChild?.className;
    expect(corners('round')).toContain('mn:rounded-full');
    expect(corners()).toContain('mn:rounded-xl');
    expect(corners('square')).toContain('mn:rounded-xs');
  });

  it('shows initials from the style sheet and stays out of the accessible text', () => {
    const { container } = render(<Avatar name="Ann Berg" toneKey="id-1" />);
    const tile = container.firstElementChild;
    expect(tile).toHaveAttribute('aria-hidden', 'true');
    expect(tile).toHaveAttribute('data-initials', 'AB');
    expect(tile).toHaveTextContent('');
    expect(tile).not.toHaveAttribute('style');
  });

  it('shows a picture, and the initials if it does not load', () => {
    const { container, rerender } = render(<Avatar name="Ann Berg" picture="/a.jpg" />);
    const tile = container.firstElementChild;
    expect(tile).not.toHaveAttribute('data-initials');
    const picture = container.querySelector('img') as HTMLImageElement;
    expect(picture).toHaveAttribute('src', '/a.jpg');
    expect(picture).toHaveAttribute('alt', '');
    fireEvent.error(picture);
    expect(container.querySelector('img')).toBeNull();
    expect(tile).toHaveAttribute('data-initials', 'AB');

    rerender(<Avatar name="Ann Berg" picture="/b.jpg" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/b.jpg');
    rerender(<Avatar name="Ann Berg" />);
    expect(tile).toHaveAttribute('data-initials', 'AB');
  });

  it('has a dot only for somebody who is connected', () => {
    const { container, rerender } = render(<Avatar name="Ann Berg" online />);
    expect(container.querySelector('[data-online]')).toBeInTheDocument();
    expect(container).toHaveTextContent('');
    rerender(<Avatar name="Ann Berg" />);
    expect(container.querySelector('[data-online]')).toBeNull();
  });

  it('takes letters only, and gives every key the same tone', () => {
    expect(initials('Ann (2)')).toBe('A');
    expect(initials('élodie roux')).toBe('ÉR');
    expect(initials('42')).toBe('?');
    expect(toneOf('same')).toBe(toneOf('same'));
    expect(new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(toneOf)).size).toBeGreaterThan(1);
  });
});

describe('SearchField', () => {
  it('is a controlled search box with a label and a ref', async () => {
    const ref = createRef<HTMLInputElement>();
    function Field() {
      const [text, setText] = useState('');
      return (
        <>
          <SearchField
            ref={ref}
            label="Find people"
            shortcut="Ctrl K"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <output>{text}</output>
        </>
      );
    }
    render(<Field />);
    const field = screen.getByRole('searchbox', { name: 'Find people' });
    expect(ref.current).toBe(field);
    await userEvent.type(field, 'bo');
    expect(screen.getByRole('status')).toHaveTextContent('bo');
    expect(screen.getByText('Ctrl K').tagName).toBe('KBD');
  });
});

describe('feedback', () => {
  it('keeps the alert in place while it is empty', () => {
    const { rerender } = render(<ErrorMessage />);
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    rerender(<ErrorMessage>Not connected</ErrorMessage>);
    expect(screen.getByRole('alert')).toHaveTextContent('Not connected');
  });

  it('says why a list is empty', () => {
    render(<EmptyState>Nobody found</EmptyState>);
    expect(screen.getByText('Nobody found')).toBeVisible();
  });
});

describe('PersonRow', () => {
  it('selects with its own button and keeps the actions apart', async () => {
    const onSelect = vi.fn();
    const onCall = vi.fn();
    render(
      <PersonList label="People">
        <PersonRow
          title="Ann Berg"
          subtitle="@ann"
          selected
          onSelect={onSelect}
          actions={<IconButton label="Audio call to Ann Berg" icon={<svg />} onClick={onCall} />}
        />
      </PersonList>,
    );
    const pick = screen.getByRole('button', { name: 'Ann Berg' });
    expect(pick).toHaveAttribute('aria-current', 'true');
    await userEvent.click(pick);
    expect(onSelect).toHaveBeenCalledOnce();
    expect(onCall).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Audio call to Ann Berg' }));
    expect(onCall).toHaveBeenCalledOnce();
    expect(screen.getByRole('list', { name: 'People' })).toBeInTheDocument();
  });
});

describe('AppShell', () => {
  it('has a banner, navigation with the current page, and one main region', async () => {
    const go = vi.fn();
    render(
      <AppShell
        header={<TopBar brand={<strong>Brand</strong>}>Online</TopBar>}
        navigation={
          <NavRail label="Pages" footer={<span>Me</span>}>
            <NavItem icon={<svg />} label="Contacts" current />
            <NavItem
              icon={<svg />}
              label="History"
              badge={2}
              aria-label="History, 2 missed"
              onClick={go}
            />
            <NavItem icon={<svg />} label="Messages" live aria-label="Messages, huddle now" />
          </NavRail>
        }
      >
        <SplitView
          showDetail={false}
          list={<h2 id="list">Contacts</h2>}
          listLabelledBy="list"
          detailLabel="Contact details"
          detail="Choose a person"
        />
      </AppShell>,
    );
    expect(screen.getByRole('banner')).toHaveTextContent('Online');
    expect(screen.getByRole('navigation', { name: 'Pages' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Contacts' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await userEvent.click(screen.getByRole('button', { name: 'History, 2 missed' }));
    expect(go).toHaveBeenCalledOnce();
    const messages = screen.getByRole('button', { name: 'Messages, huddle now' });
    expect(messages.querySelector('.mn-nav-live')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'Contacts' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Contact details' })).toBeInTheDocument();
  });
});

describe('ButtonLink', () => {
  it('is a link with the look of a button', () => {
    render(
      <ButtonLink href="https://example.test/" variant="primary" target="_blank" rel="noopener">
        Open
      </ButtonLink>,
    );
    const link = screen.getByRole('link', { name: 'Open' });
    expect(link).toHaveAttribute('href', 'https://example.test/');
    expect(link).toHaveAttribute('target', '_blank');
  });
});

describe('version', () => {
  it('is the version of the package', async () => {
    const { default: pkg } = await import('../../package.json', { with: { type: 'json' } });
    expect(version).toBe(pkg.version);
  });
});
