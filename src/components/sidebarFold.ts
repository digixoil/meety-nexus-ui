import { createContext, useContext } from 'react';

/** Whether the list beside a chat is folded to its pictures, and what folds or unfolds it. */
export interface SidebarFold {
  folded: boolean;
  toggle: () => void;
}

export const SidebarFoldContext = createContext<SidebarFold>({ folded: false, toggle: () => {} });

/** In the sidebar of a `ChatLayout`: whether it is folded. Outside one: never folded. */
export const useSidebarFold = () => useContext(SidebarFoldContext);
