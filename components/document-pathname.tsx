"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";

const DocumentPath = createContext<string | null>(null);
const subscribe = () => () => {};

export function DocumentPathProvider({ pathname, children }: { pathname: string; children: ReactNode }) {
  return <DocumentPath.Provider value={pathname}>{children}</DocumentPath.Provider>;
}

export function useDocumentPathname() {
  const routerPath = usePathname() || "/";
  const initialPath = useContext(DocumentPath);
  // A browser can move to the next history entry before it finishes hydrating
  // the previous document. Its first render must match that document's HTML.
  return useSyncExternalStore(subscribe, () => routerPath, () => initialPath ?? routerPath);
}
