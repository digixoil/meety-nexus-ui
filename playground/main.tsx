import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  History,
  Info,
  MessageSquare,
  Phone,
  Search,
  Settings,
  Star,
  Users,
  Video,
} from 'lucide-react';
import {
  AppShell,
  AttachmentCard,
  LinkPreview,
  AttachmentList,
  Composer,
  ImageAttachment,
  Avatar,
  Banner,
  Button,
  ConfirmDialog,
  FileViewer,
  EmptyState,
  ErrorMessage,
  FilterChip,
  Hint,
  IconButton,
  InlineConfirm,
  ItemRow,
  ListHeader,
  NavItem,
  NavRail,
  PersonList,
  PersonRow,
  Page,
  SearchField,
  SectionHeading,
  Select,
  SplitView,
  Status,
  Switch,
  Tag,
  TextField,
  ThemeScope,
  TopBar,
  themes,
  useShownTheme,
  type Theme,
} from '../src/index.ts';
import { ChatPage } from './ChatPage.tsx';
import './playground.css';

// Synthetic people only.
const people = [
  { id: 'p1', name: 'Ann Example', login: 'ann' },
  { id: 'p2', name: 'Bo Sample', login: 'bo' },
  { id: 'p3', name: 'Zoë Ångström-Øvergaard de la Fuente Martínez', login: 'zoe' },
  { id: 'p4', name: 'Kim Test (2)', login: 'kim' },
];

/** A small picture that needs no file. */
const samplePicture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path fill="#7a5" d="M0 0h8v8H0z"/><circle cx="4" cy="4" r="2" fill="#fff"/></svg>',
)}`;

/** Larger than any window, one way or the other; and one smaller than every window. */
const sized = (width: number, height: number, fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><path fill="${fill}" d="M0 0h${width}v${height}H0z"/></svg>`,
  )}`;
const tallPicture = sized(1200, 5000, '#a75');
const widePicture = sized(5000, 1200, '#5a7');
const smallPicture = sized(40, 40, '#75a');

const secondPicture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path fill="#57a" d="M0 0h8v8H0z"/></svg>',
)}`;

function Gallery() {
  const [theme, setTheme] = useState<Theme>('system');
  const [page, setPage] = useState<'contacts' | 'messages'>('contacts');
  const shown = useShownTheme(theme);
  const [selected, setSelected] = useState('p1');
  const [detail, setDetail] = useState(false);
  const [text, setText] = useState('');
  const [viewed, setViewed] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [nativeOpen, setNativeOpen] = useState(false);
  const [sound, setSound] = useState(true);
  const [files, setFiles] = useState<string[]>([]);
  const [tone, setTone] = useState('chime');
  const [missedOnly, setMissedOnly] = useState(false);
  const [asking, setAsking] = useState(false);
  const [deviceName, setDeviceName] = useState('Laptop');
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
            <NavItem
              icon={<Users />}
              label="Contacts"
              current={page === 'contacts'}
              onClick={() => setPage('contacts')}
            />
            <NavItem
              icon={<MessageSquare />}
              label="Messages"
              current={page === 'messages'}
              onClick={() => setPage('messages')}
            />
            <NavItem icon={<History />} label="History" badge={2} aria-label="History, 2 missed" />
            <NavItem icon={<Settings />} label="Settings" end />
          </NavRail>
        }
      >
        {page === 'messages' ? (
          <ChatPage onNote={note} />
        ) : (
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
                      avatar={
                        <Avatar
                          name={name}
                          toneKey={id}
                          online={id === people[0]?.id}
                          picture={id === people[1]?.id ? samplePicture : undefined}
                        />
                      }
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
                  <Avatar name={person.name} toneKey={person.id} size="large" online />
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
                  <Page title="Settings sample">
                    <Banner>
                      <p>Not connected.</p>
                    </Banner>
                    <Status tone="positive">Connected</Status>
                    <div className="mn:mt-14 mn:flex mn:gap-7">
                      {[false, true].map((missed) => (
                        <FilterChip
                          key={String(missed)}
                          pressed={missed === missedOnly}
                          count={missed ? 2 : undefined}
                          onClick={() => setMissedOnly(missed)}
                        >
                          {missed ? 'Missed' : 'All calls'}
                        </FilterChip>
                      ))}
                    </div>
                    <SectionHeading>Files</SectionHeading>
                    <AttachmentList>
                      <ImageAttachment
                        src={samplePicture}
                        name="picture.svg"
                        width={8}
                        height={8}
                        downloadHref={samplePicture}
                        onOpen={() => setViewed(0)}
                      />
                      <ImageAttachment
                        src={secondPicture}
                        name="second.svg"
                        width={8}
                        height={8}
                        onOpen={() => setViewed(1)}
                      />
                      <AttachmentCard
                        name="Plan for the year.pdf"
                        detail="2.4 MB"
                        kind="pdf"
                        href={samplePicture}
                      />
                      <AttachmentCard
                        name="settings.json"
                        detail="3 kB"
                        kind="code"
                        href={samplePicture}
                      />
                      <AttachmentCard
                        name="notes.txt"
                        detail="1 kB"
                        kind="text"
                        href={samplePicture}
                      />
                      <AttachmentCard
                        name="Budget.xlsx"
                        detail="20 kB"
                        kind="spreadsheet"
                        href={samplePicture}
                      />
                      <AttachmentCard
                        name="Talk.pptx"
                        detail="3 MB"
                        kind="presentation"
                        href={samplePicture}
                      />
                      <AttachmentCard
                        name="Old notes.zip"
                        detail="1 MB"
                        kind="archive"
                        state="lost"
                      />
                    </AttachmentList>
                    <FileViewer
                      files={[
                        {
                          key: '1',
                          name: 'picture.svg',
                          detail: '1 kB',
                          kind: 'image',
                          src: samplePicture,
                          downloadHref: samplePicture,
                        },
                        { key: '2', name: 'second.svg', kind: 'image', src: secondPicture },
                        { key: '3', name: 'tall.svg', kind: 'image', src: tallPicture },
                        { key: '4', name: 'wide.svg', kind: 'image', src: widePicture },
                        { key: '5', name: 'small.svg', kind: 'image', src: smallPicture },
                      ]}
                      index={viewed}
                      onIndex={setViewed}
                      onClose={() => setViewed(null)}
                    />
                    <LinkPreview
                      href="https://example.org/article"
                      site="Example"
                      title="A page with a preview"
                      description="Its title, description and picture, fetched by the server."
                      image={widePicture}
                      imageWidth={1200}
                      imageHeight={630}
                    />
                    <Composer
                      label="New message"
                      suggestMentions={(query) =>
                        [
                          { name: 'bob', label: 'Bob Lindqvist' },
                          { name: 'carla', label: 'Carla Rossi' },
                        ].filter(({ name }) => name.startsWith(query.toLowerCase()))
                      }
                      onSend={() => setFiles([])}
                      onAttach={(chosen) =>
                        setFiles((was) => [...was, ...chosen.map(({ name }) => name)])
                      }
                      attached={files.length > 0}
                      files={
                        files.length > 0 && (
                          <AttachmentList>
                            {files.map((name, index) => (
                              <AttachmentCard
                                key={`${name}-${index}`}
                                name={name}
                                state="uploading"
                                progress={0.5}
                                onRemove={() =>
                                  setFiles((was) => was.filter((_, at) => at !== index))
                                }
                              />
                            ))}
                          </AttachmentList>
                        )
                      }
                    />
                    <SectionHeading>Ringing</SectionHeading>
                    <ItemRow
                      title="Sound for incoming calls"
                      labelFor="sound"
                      trailing={
                        <Switch
                          id="sound"
                          checked={sound}
                          onChange={(event) => setSound(event.target.checked)}
                        />
                      }
                    />
                    <ItemRow
                      title="Tone"
                      labelFor="tone"
                      trailing={
                        <Select
                          id="tone"
                          value={tone}
                          onChange={(event) => setTone(event.target.value)}
                        >
                          <option value="classic">Classic</option>
                          <option value="chime">Chime</option>
                        </Select>
                      }
                    />
                    <ItemRow
                      title={
                        <>
                          {deviceName} <Tag>This device</Tag>
                        </>
                      }
                      meta="Connected"
                      trailing={
                        <Button variant="danger" hidden={asking} onClick={() => setAsking(true)}>
                          Sign out
                        </Button>
                      }
                      below={
                        <>
                          <TextField
                            label="New name"
                            value={deviceName}
                            onChange={(event) => setDeviceName(event.target.value)}
                          />
                          {asking && (
                            <InlineConfirm
                              label="Sign out"
                              tone="danger"
                              confirmLabel="Sign out"
                              onConfirm={() => {
                                note('signed out');
                                setAsking(false);
                              }}
                              onCancel={() => setAsking(false)}
                            >
                              Sign out this browser?
                            </InlineConfirm>
                          )}
                        </>
                      }
                    />
                  </Page>
                  <Button onClick={() => setDetail(false)}>Back</Button>
                  <output data-testid="log">{log.join(', ')}</output>
                  <div style={{ height: 900 }} aria-hidden="true" />
                </>
              )
            }
          />
        )}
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
