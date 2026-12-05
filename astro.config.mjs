import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { loadEnv } from "vite";

const env = loadEnv(process.env.NODE_ENV || "", process.cwd(), "");
const getEnv = (key, fallbackKey) =>
  (
    process.env[key] ||
    env[key] ||
    (fallbackKey ? process.env[fallbackKey] || env[fallbackKey] : "") ||
    ""
  ).trim();

export default defineConfig({
  site: getEnv("SITE_URL") || "https://ligautpcrv.vercel.app",
  trailingSlash: "ignore",
  server: {
    port: 4792,
    host: false,
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: "hover",
  },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    define: {
      "import.meta.env.CONVEX_URL": JSON.stringify(getEnv("CONVEX_URL", "PUBLIC_CONVEX_URL")),
      "import.meta.env.CLERK_PUBLISHABLE_KEY": JSON.stringify(
        getEnv("CLERK_PUBLISHABLE_KEY", "PUBLIC_CLERK_PUBLISHABLE_KEY"),
      ),
      "import.meta.env.ADMIN_EMAIL": JSON.stringify(getEnv("ADMIN_EMAIL", "PUBLIC_ADMIN_EMAIL")),
    },
    ssr: {
      noExternal: ["cookie"],
    },
  },
});
