import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });
config();

// Migrations should use the DIRECT (non-pooled) Neon connection when available.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "postgres://placeholder";

export default defineConfig({
  schema: "./db/schema/index.ts",
  out: "./db/migrations",
  dialect: "postgresql",
  dbCredentials: { url },
  strict: true,
  verbose: true,
});
