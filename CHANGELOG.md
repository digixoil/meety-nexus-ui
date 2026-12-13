# Changelog

Versions follow [Semantic Versioning](https://semver.org). Before 1.0.0 a minor version may change
the public API; every such change is listed here. Changes of tokens or of the look count as changes
of the API, also when the types stay the same.

## Unreleased (0.1.0)

### Added

- Tokens for colours (light and dark), type, spacing and radii, prefixed `--mn-`.
- `ThemeScope` and `useShownTheme`: light, dark, or as the system, also for a part of a page.
- `Button`, `IconButton`, `Avatar` (with `initials` and `toneOf`), `SearchField`, `ErrorMessage`,
  `EmptyState`, `Hint`, `ListHeader`, `PersonList`, `PersonRow`.
- `AppShell`, `TopBar`, `NavRail`, `NavItem`, `SplitView`: the frame of an application.
- `ConfirmDialog`, a native modal dialog; `InlineConfirm`, a question in place.
- `Page`, `SectionHeading`, `ItemRow`, `TextField`, `Select`, `Switch`, `FilterChip`, `Tag`,
  `Status`, `Banner`: pages, settings and lists.
- A compiled style sheet: applications need no Tailwind; nothing outside the components is styled.
