"use client";

import { createContext, useContext } from "react";

interface AccessContextValue {
  adminEmail: string | null;
}

const AccessContext = createContext<AccessContextValue>({ adminEmail: null });

export const AccessContextProvider = AccessContext.Provider;

export function useAccessContext() {
  return useContext(AccessContext);
}
