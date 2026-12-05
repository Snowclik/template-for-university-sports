import { ClerkProvider } from "@clerk/react";
import type { ReactNode } from "react";

const CLERK_PUBLISHABLE_KEY = (import.meta.env.PUBLIC_CLERK_PUBLISHABLE_KEY || "").trim();

export function hasClerkConfigured(): boolean {
  return Boolean(CLERK_PUBLISHABLE_KEY);
}

export function ClerkShell({ children }: { children: ReactNode }) {
  if (!CLERK_PUBLISHABLE_KEY) {
    return <>{children}</>;
  }
  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} afterSignOutUrl="/">
      {children}
    </ClerkProvider>
  );
}
