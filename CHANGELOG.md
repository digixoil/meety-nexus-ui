# Changelog

Versions follow [Semantic Versioning](https://semver.org). Before 1.0.0 a minor version may change
the public API; every such change is listed here. Changes of tokens or of the look count as changes
of the API, also when the types stay the same.

## [Unreleased]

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
