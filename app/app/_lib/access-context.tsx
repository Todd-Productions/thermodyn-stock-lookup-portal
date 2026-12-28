"use client";

import { createContext, useContext } from "react";

interface AccessContextValue {
  adminEmail: string | null;
  unreadCount: number;
  signOut: () => void | Promise<void>;
}

const AccessContext = createContext<AccessContextValue>({
  adminEmail: null,
  unreadCount: 0,
  signOut: () => {},
});

export const AccessContextProvider = AccessContext.Provider;

export function useAccessContext() {
  return useContext(AccessContext);
}
