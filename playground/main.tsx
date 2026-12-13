import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { History, Info, Phone, Search, Settings, Star, Users, Video } from 'lucide-react';
import {
  AppShell,
  Avatar,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorMessage,
  Hint,
  IconButton,
  ListHeader,
  NavItem,
  NavRail,
  PersonList,
  PersonRow,
  SearchField,
  SplitView,
  ThemeScope,
  TopBar,
  themes,
  useShownTheme,
  type Theme,
} from '../src/index.ts';
import './playground.css';

// Synthetic people only.
const people = [
  { id: 'p1', name: 'Ann Example', login: 'ann' },
  { id: 'p2', name: 'Bo Sample', login: 'bo' },
  { id: 'p3', name: 'Zoë Ångström-Øvergaard de la Fuente Martínez', login: 'zoe' },
  { id: 'p4', name: 'Kim Test (2)', login: 'kim' },
];

function Gallery() {
  const [theme, setTheme] = useState<Theme>('system');
  const shown = useShownTheme(theme);
  const [selected, setSelected] = useState('p1');
  const [detail, setDetail] = useState(false);
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(false);
  const [nativeOpen, setNativeOpen] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const note = (line: string) => setLog((lines) => [...lines, line]);
  const person = people.find(({ id }) => id === selected) ?? people[0];
  const visible = people.filter(({ name }) => name.toLowerCase().includes(text.toLowerCase()));

  return (
    <ThemeScope theme={theme}>
      <AppShell
        header={
          <TopBar brand={<strong data-testid="brand">Playground · {shown}</strong>}>
            <select
              aria-label="Theme"
              value={theme}
              onChange={(event) => setTheme(event.target.value as Theme)}
            >
              {themes.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </TopBar>
        }
        navigation={
          <NavRail
            label="Pages"
            footer={<Avatar name="Ann Example" toneKey="accent" shape="round" size="small" />}
          >
            <NavItem icon={<Users />} label="Contacts" current />
            <NavItem icon={<History />} label="History" badge={2} aria-label="History, 2 missed" />
            <NavItem icon={<Settings />} label="Settings" end />
          </NavRail>
        }
      >
        <SplitView
          showDetail={detail}
          listLabelledBy="list-title"
          top={<ErrorMessage />}
          list={
            <>
              <h2 id="list-title">Contacts</h2>
              <SearchField
                label="Find people"
                icon={<Search />}
                shortcut="Ctrl K"
                placeholder="Find people…"
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
              <ListHeader count={`${visible.length} people`}>Saved contacts</ListHeader>
              {visible.length === 0 && <EmptyState>Nobody found</EmptyState>}
              <PersonList>
                {visible.map(({ id, name, login }) => (
                  <PersonRow
                    key={id}
                    title={name}
                    subtitle={`@${login}`}
                    avatar={<Avatar name={name} toneKey={id} />}
                    selected={id === selected}
                    onSelect={() => {
                      setSelected(id);
                      setDetail(true);
                    }}
                    actions={
                      <>
                        <IconButton
                          size="compact"
                          label={`Audio call to ${name}`}
                          title="Audio call"
                          icon={<Phone />}
                          onClick={() => note(`audio ${id}`)}
                        />
                        <IconButton
                          size="compact"
                          label={`Video call to ${name}`}
                          title="Video call"
                          icon={<Video />}
                          onClick={() => note(`video ${id}`)}
                        />
                      </>
                    }
                  />
                ))}
              </PersonList>
              <Hint icon={<Info />}>Search by name or login name.</Hint>
              <div className="host-sample">
                <p data-testid="host-paragraph">A paragraph of the host.</p>
                <button data-testid="host-button">Host button</button>
              </div>
            </>
          }
          detailLabel="Contact details"
          detail={
            person && (
              <>
                <IconButton
                  label={`${person.name} in my list`}
                  tone="favourite"
                  aria-pressed={saved}
                  icon={<Star />}
                  onClick={() => setSaved(!saved)}
                />
                <Avatar name={person.name} toneKey={person.id} size="large" />
                <h2>{person.name}</h2>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button grow icon={<Phone />} onClick={() => note('audio detail')}>
                    Audio call
                  </Button>
                  <Button
                    grow
                    variant="primary"
                    icon={<Video />}
                    onClick={() => note('video detail')}
                  >
                    Video call
                  </Button>
                </div>
                <h3>Dialogs</h3>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Button variant="danger" onClick={() => setNativeOpen(true)}>
                    Native dialog
                  </Button>
                  <AlertDialog.Root>
                    <AlertDialog.Trigger asChild>
                      <Button variant="danger">Radix dialog</Button>
                    </AlertDialog.Trigger>
                    <AlertDialog.Portal>
                      <AlertDialog.Overlay className="mn:fixed mn:inset-0 mn:bg-backdrop" />
                      <AlertDialog.Content className="mn-root mn:fixed mn:top-1/2 mn:left-1/2 mn:w-[min(420px,calc(100vw-32px))] mn:-translate-1/2 mn:rounded-2xl mn:border mn:border-solid mn:border-border mn:bg-surface mn:p-22 mn:text-text">
                        <AlertDialog.Title className="mn:m-0 mn:text-lg">
                          Clear the history? (Radix)
                        </AlertDialog.Title>
                        <AlertDialog.Description>
                          Calls are removed on all your devices.
                        </AlertDialog.Description>
                        <div className="mn:mt-20 mn:flex mn:justify-end mn:gap-8">
                          <AlertDialog.Cancel asChild>
                            <Button>Cancel</Button>
                          </AlertDialog.Cancel>
                          <AlertDialog.Action asChild>
                            <Button variant="danger" onClick={() => note('radix confirmed')}>
                              Clear
                            </Button>
                          </AlertDialog.Action>
                        </div>
                      </AlertDialog.Content>
                    </AlertDialog.Portal>
                  </AlertDialog.Root>
                </div>
                <ConfirmDialog
                  open={nativeOpen}
                  title="Clear the history?"
                  confirmLabel="Clear"
                  tone="danger"
                  onConfirm={() => {
                    note('native confirmed');
                    setNativeOpen(false);
                  }}
                  onCancel={() => setNativeOpen(false)}
                >
                  Calls are removed on all your devices.
                </ConfirmDialog>
                <Button onClick={() => setDetail(false)}>Back</Button>
                <output data-testid="log">{log.join(', ')}</output>
                <div style={{ height: 900 }} aria-hidden="true" />
              </>
            )
          }
        />
      </AppShell>
    </ThemeScope>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Gallery />
    </StrictMode>,
  );
}
