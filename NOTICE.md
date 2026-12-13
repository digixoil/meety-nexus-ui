# Third-party notices

The package has no runtime dependencies besides React (a peer dependency).

| Part                                          | Where it ends up                                                                                    | Licence |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------- |
| [Tailwind CSS](https://tailwindcss.com) 4.3.5 | Generates `dist/styles.css` at build time; the file keeps Tailwind's licence comment                | MIT     |
| Colours, sizes and component shapes           | Taken from the Meety Nexus web client ([meety-nexus](https://github.com/russlank/meety-nexus), MIT) | MIT     |

Used only for development (tests, playground, checks), never shipped in the package:
[Lucide](https://lucide.dev) icons (ISC), Vite, Vitest, Testing Library, Playwright,
[axe-core](https://github.com/dequelabs/axe-core) (MPL-2.0), ESLint, Prettier, TypeScript.
