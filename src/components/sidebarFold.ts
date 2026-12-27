import { createContext, useContext } from 'react';

/** Whether the list beside a chat is folded to its pictures, and what folds or unfolds it. */
export interface SidebarFold {
  folded: boolean;
  /** Whether it can fold: not where the list is the whole page, as on phones. Hide a fold button then. */
  foldable: boolean;
  toggle: () => void;
}

export const SidebarFoldContext = createContext<SidebarFold>({
  folded: false,
  foldable: false,
  toggle: () => {},
});

/** In the sidebar of a `ChatLayout`: whether it is folded, and whether it can be. Outside one: never. */
export const useSidebarFold = () => useContext(SidebarFoldContext);
