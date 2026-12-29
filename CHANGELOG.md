# Changelog

Versions follow [Semantic Versioning](https://semver.org). Before 1.0.0 a minor version may change
the public API; every such change is listed here. Changes of tokens or of the look count as changes
of the API, also when the types stay the same.

## [Unreleased]

## [0.14.2] - 2026-12-29

Scroll bars in the colours of the theme, and a divider of the list that is easier to take hold of.

### Changed

- Scroll bars follow the theme: in its colours, without arrows, inside `mn-root` and a theme scope (also the page's,
  with the theme on the html element); thin on the elements of the components.
- `ChatLayout`: the divider is 14 pixels to take hold of instead of 9, most of them beside the sidebar, so that its
  scroll bar stays free.

## [0.14.1] - 2026-12-29

Code follows the theme: in the viewer, and in messages a shade apart from the text.

### Changed

- `CodeViewer` follows the theme, its frame and bar too: light in the light theme, dark in the dark one
  (`--mn-viewer-code`, `--mn-on-viewer-code` now change with the theme). Pictures and videos stay dark.
- Code blocks in messages are a shade apart from the message: a light grey in the light theme, lighter than the
  message in the dark one (`--mn-code`, `--mn-code-border`).

## [0.14.0] - 2026-12-28

Writing messages gets help: names to mention, a box for code and closing markers. Links can show a preview, files more
kinds, and text files open as code. Code blocks follow the theme.

### Added

- `Composer`: `suggestMentions` lists people to mention after an `@` that begins a word and one letter or more: the
  arrow keys choose, Enter or Tab inserts the name with a space after it, Escape closes the list. The field is then a
  combobox with the list as its popup.
- `Composer`: a code fence alone on its line (` ``` ` or ` ``` ` with a language) and Enter open a box for
  code below the text, with the language as a field of its own: Enter starts a new line there, Tab indents, Ctrl or ⌘
  with Enter sends, Escape goes back to the text, Backspace in the empty box removes it. It is sent as a fenced code
  block after the text; a draft ending in one opens with the box again. `codeLabel`, `languageLabel`,
  `removeCodeLabel`.
- `Composer`: typing `**`, `__` or `~~` adds the closing pair after the caret, and typing over a closing marker steps
  past it; with a selection, `*`, `_`, `~` or a backtick wraps it. The rules are `typedMarker`, `mentionAt`,
  `chooseMention`, `fenceAt`, `withCode` and `splitCode`, for other fields too.
- `LinkPreview`: the site, title, description and picture of a linked page under a message, as text, with an optional
  button to remove it.
- `AttachmentKind`: `text`, `code`, `pdf`, `spreadsheet` and `presentation`, each with its own icon.
- `CodeViewer`: `ViewedCode` takes `name` and `downloadHref`, so a text file opens as code under its own name and
  downloads as the file itself.
- Tokens `--mn-viewer-code` and `--mn-on-viewer-code` for the code viewer.
- Playground and browser check: the suggestions (with an accessibility scan), the box for code, a link preview, the new
  file kinds, and the colour of code blocks in both themes.

### Changed

- Code blocks in messages follow the theme: white in the light theme, black in the dark one (`--mn-code`,
  `--mn-on-code`, `--mn-code-border`); the code viewer stays dark in both, as the file viewer around it.
- `editingKeyDown` also pairs and wraps markers (`typedMarker`), so every message field, such as an edit, does what the
  composer does.
- The CI and release workflows tell a Nexus channel how they ended, with the secret `NEXUS_NOTIFICATION_URL`.

## [0.13.0] - 2026-12-27

### Added

- `CodeViewer`: shows a code block above the page as `FileViewer` shows pictures: dark, with line numbers that are not
  copied, the language by its usual name, and buttons to copy (`onCopy`, required), wrap long lines (from the start
  where one pane fits, as on phones) and download it as a file named after its language.
- `MessageText`: `onOpenCode` opens a code block by a click on it or the button in its corner; with it a block longer
  than `codeLinesShown` (12) shows its first lines, fading out under **Show all N lines**, and blocks do not scroll in
  the conversation: the viewer shows all of them. Without it, blocks are as before.
- `useSidebarFold`: `foldable`, false where the list is the whole page (one pane, as on phones): hide a fold button then.
- Playground: the long code block opens in the viewer; the browser check opens it on a computer and a phone.

## [0.12.0] - 2026-12-27

### Added

- Tokens `--mn-code`, `--mn-on-code` and `--mn-code-border` for code blocks, dark in both themes, so that the
  application's own code blocks can look the same.

### Changed

- `MessageText`: code blocks are dark in both themes (with dark scroll bars), and have room above and below them,
  though not at the edges of the message.

## [0.11.0] - 2026-12-27

### Added

- `Avatar`: `shape="square"`, with sharper corners, for programs such as apps and bots; `round` stays for people and
  `rounded` (the default) for conversations.
- `ConversationItem`: `live` (`icon`, `label`) for something going on now, such as a huddle: a mark on the corner of the
  pictures, the preview in green (readable in both themes), and the label in the item's name. The mark pulses gently,
  not where less motion is asked for.
- `NavItem`: `live`, a green dot for something going on now; name it with `aria-label`.
- Playground: a channel with a huddle under way; the browser check finds its mark on the pictures.

## [0.10.0] - 2026-12-27

### Added

- `ChatLayout`: a divider resizes the sidebar by pointer or arrow keys (220 to 560 pixels, the open conversation
  keeps 360). Dragged narrow, double-clicked, with Enter or by `useSidebarFold().toggle` it folds to the pictures,
  with unread counts on them and section names as lines. `sidebarSize` begins with a kept size,
  `onSidebarSize` tells each change to keep; `resizeLabel` names the divider. The default width is 300 pixels
  instead of 220 to 280.
- `useSidebarFold`: in the sidebar, whether it is folded and what folds it. `ConversationItem` shows its name as a
  tooltip while folded.
- Playground: a Messages page with the layout, a long code block and the reaction picker; the browser check
  covers them.

### Changed

- `NavRail`: as wide as its longest label needs, at least as before; labels no longer run out of their item.
- `ListHeader` has the class `mn-list-header`.

### Fixed

- `MessageText`: a long code block scrolls inside the message, both ways, at most 20 lines high, so its scroll bar,
  the message's buttons and its reactions stay in view. It takes the focus, to scroll by keys.
- `MessageRow`: a picker that opens upwards where the buttons are below the text (touch screens) opens just above
  the buttons, no longer above the whole message, out of sight for a long one.

## [0.9.1] - 2026-12-26

### Fixed

- `MessageText`, `parseMessage`, `plainMessage`: code fences as Markdown reads them. Four or more backticks
  (or `~~~`) open a block that only a fence at least as long closes, and one word after the opening fence is
  the language (` ```cs `), no longer part of the code. Inline code of several backticks
  (``` ``a `b` c`` ```) and inline code that continues on the next lines of a paragraph show as code.

### Added

- A code block of `parseMessage` has `language` when the opening fence names one.

## [0.9.0] - 2026-12-25

### Added

- `MessageText`: the text of a message with a subset of Markdown, in Markdown's meanings (CommonMark, and
  strike-through as GitHub writes it): `**bold**` or `__bold__`, `*italic*` or `_italic_`, `~~strike~~` (also
  `~strike~`), `` `code` ``, fenced code blocks, `>` quotes, bulleted and numbered lists, `[text](address)` and bare web
  addresses. Markers count only at the edges of words; links accept `https`, `http` and `mailto` only, open in a tab of
  their own and show their address on hover. Built as elements, never as HTML: typed markup stays text. Headings,
  images, tables and HTML are not read.
- `plainMessage` (the words without markers, for previews) and `parseMessage` (the parsed blocks).
- `MessageText` marks mentions (`@name` outside code), with `me` the own ones more, and with `channel` also
  `@channel` and `@here`; classes `mn-format-mention` and `mn-format-mention-mine`. `splitMentions` for other places.
- Token `--mn-font-mono` for code.
- `Composer`: Ctrl or ⌘ with B (`**`), I (`_`), E (`` ` ``) and Shift+X (`~~`) wraps the selection in Markdown's
  marker, or unwraps it; a web address pasted over selected text makes it a link; Shift+Enter in a list item starts the next
  item, and in an empty item ends the list. The browser's undo keeps working.
- `Composer`: `initialText` and `onTextChange`, with `resetKey`, keep a draft for each conversation.
- `editingKeyDown`, `editingPaste` and the rules behind them (`toggleFormat`, `linkSelection`, `continueList`,
  `shortcutFormat`, `applyEdit`) for an application's own fields.

## [0.8.0] - 2026-12-24

### Added

- `AttachButtons`: on a touch screen two buttons, one for photos and videos and one for any file; with a mouse one
  button. `Composer` uses it and takes `mediaLabel` and `filesLabel`.
- `ImageAttachment`, `VideoAttachment` and `FileViewer`: a picture or video that cannot be loaded offers Retry (`retryLabel`), which loads
  it again from the same address.

### Fixed

- `FileViewer`: a picture much taller or wider than the window is shown whole, also on phones; a small one is not
  enlarged.

## [0.7.0] - 2026-12-22

### Added

- `FileViewer`: shows pictures and plays video and sound over the whole window, dark in every theme, one at a time;
  buttons and the arrow keys go to the others, buttons open the file in a tab and download it, Escape closes it and the
  focus returns. A file that cannot be shown says so and can still be downloaded.
- `VideoAttachment`: the preview of a video, its first picture with a play sign; it loads only the start of the video.
- `FileActions`: the buttons to open a file in a tab and to download it.
- `--mn-message-scale` enlarges the text of messages and of the composer only.
- `AttachmentCard`: `preview` shows a small picture in place of the icon, such as of a picture chosen to send.
- `ImageAttachment` and `VideoAttachment`: `onOpen` opens a viewer (a click with a modifier key still opens a tab),
  `downloadHref` adds a download button; the buttons show on hover and focus, and always on touch screens.
- `AttachmentCard`: `onOpen` opens the file in a viewer, and `viewHref` adds a button to open it in a tab; the card then
  has a download button of its own. `downloadLabel` and `openLabel` name the buttons.

### Changed

- `ImageAttachment`: the preview is a link inside a frame (`mn-media-attachment`), so that it can have buttons.

## [0.6.0] - 2026-12-22

### Added

- `AttachmentCard`, `ImageAttachment` and `AttachmentList`: files in messages and in the composer. A card shows the kind,
  name and size and downloads the file; while uploading it shows the progress, a failed one says why, and a lost one stays
  in its place, greyed, and cannot be opened. An image preview falls back to a card when it cannot load.
- `Composer`: `onAttach` adds a button for files and takes files that are dropped on it or pasted into it; `files` shows
  them above the field; with `attached` it sends without text, and `waiting` holds sending back.

### Changed

- The chat components are in modules of their own; imports from the package stay the same.

## [0.5.1] - 2026-12-22

### Fixed

- `EmojiPicker`: up and down keep the column as shown, also in groups whose last row is short, and closing
  gives the focus back to where it was.
- `Composer` grows with its text before the browser paints, so the field no longer jumps.

## [0.5.0] - 2026-12-22

### Added

- Larger or smaller text: every text size is multiplied by `--mn-font-scale`, set on the `html` element.
- `ZoomScope` enlarges or shrinks everything inside, as the display size of a phone; an `AppShell` inside
  fills it.
- `data-mn-message-actions="always"` keeps the buttons of every message visible, below its text.

### Changed

- On touch screens the buttons of a message no longer stay below every message: a tap on the message
  shows them in a row below its text, until something else is tapped or one of them is used. They are
  larger where a finger points.
- The text of a message, the composer and the preview of a conversation take their direction from the
  text, so Arabic or Hebrew reads from the right.
- `ConfirmDialog` measures its width and height against the window with percentages instead of viewport units.

## [0.4.0] - 2026-12-21

### Added

- `ReactionBar` (the emoji on a message with their counts, the own ones pressed, and a button for another one),
  `EmojiPicker` (a small panel of frequent emoji, with arrows and Escape) with `defaultEmoji`, and
  `AddReactionIcon`.
- `MessageRow` takes an `overlay`, such as an `EmojiPicker`: below the actions, or above them where the messages
  have no room below.
- Links in the text of a `MessageRow` have the accent colour.

## [0.3.0] - 2026-12-21

### Added

- Controls for chats: `ChatLayout` (list, conversation and thread side by side, one pane at a time on
  phones), `ChatPane` (messages that scroll above a footer, the newest at the bottom; `start` for a
  thread), `MessageRow` with `MessageAction` buttons on hover, `ThreadSummary`, `DayDivider`,
  `TypingIndicator`, `Composer` (grows with the text; Enter sends, Shift+Enter breaks the line),
  `AvatarStack` and `ConversationItem`.

## [0.2.0] - 2026-12-16

### Added

- `Avatar` shows a `picture`, with the initials as fallback, and a dot for somebody who is connected (`online`).

## [0.1.1] - 2026-12-16

### Changed

- `SearchField` shows the focus with the same ring as every other control, instead of a coloured
  border.
- Releases carry a build-provenance attestation of the tarball (`gh attestation verify`).

### Fixed

- `ConfirmDialog` no longer cancels on a click inside its own box, on the padding or between the
  text and the buttons.
- The build and its gates also run on a Windows checkout.

## [0.1.0] - 2026-12-13

The first release.

### Added

- Tokens for colours (light and dark), type, spacing and radii, prefixed `--mn-`.
- `ThemeScope` and `useShownTheme`: light, dark, or as the system, also for a part of a page.
- `Button`, `ButtonLink`, `IconButton`, `Avatar` (with `initials` and `toneOf`), `SearchField`, `ErrorMessage`,
  `EmptyState`, `Hint`, `ListHeader`, `PersonList`, `PersonRow`.
- `AppShell`, `TopBar`, `NavRail`, `NavItem`, `SplitView`: the frame of an application.
- `ConfirmDialog`, a native modal dialog; `InlineConfirm`, a question in place.
- `Page`, `SectionHeading`, `ItemRow`, `TextField`, `Select`, `Switch`, `FilterChip`, `Tag`,
  `Status`, `Banner`: pages, settings and lists.
- A compiled style sheet: applications need no Tailwind; nothing outside the components is styled.
- `version`: the version of the package, for an application's About.

### Known limitations

- Checked in Chromium (unit tests in jsdom); Firefox and Safari are not part of the checks yet.
- The accessibility scan (axe, WCAG A and AA) covers the gallery, not every combination; it does
  not replace a check by people.
