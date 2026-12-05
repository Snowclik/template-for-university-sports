/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly CONVEX_URL?: string;
  readonly CLERK_PUBLISHABLE_KEY?: string;
  readonly ADMIN_EMAIL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
