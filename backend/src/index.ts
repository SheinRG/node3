import { config as loadDotenv } from "dotenv";
import { createApp } from "./app.js";
import { parseConfig, type AppConfig } from "./config.js";
import { createSupabaseVerifier } from "./lib/supabase-auth.js";
import { createGeminiDetector } from "./providers/detect.js";
import { createRenderProvider } from "./providers/render-provider.js";

loadDotenv({ quiet: true });

let config: AppConfig;
try {
  config = parseConfig(process.env);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

const renderProvider = config.render ? createRenderProvider(config.render, config.aiTimeoutMs) : null;
const detector = config.detect ? createGeminiDetector(config.detect) : null;

const app = createApp({
  config,
  verifyToken: config.supabase
    ? createSupabaseVerifier(config.supabase.url, config.supabase.anonKey)
    : null,
  renderProvider,
  detector,
});

// Express 5 passes startup errors (e.g. port already in use) to this callback.
const server = app.listen(config.port, (error) => {
  if (error) {
    console.error(`Could not start the server on port ${config.port}: ${error.message}`);
    process.exit(1);
  }
  console.log(`Facade API listening on http://localhost:${config.port}`);
  console.log(`  CORS origins: ${config.frontendOrigins.join(", ")}`);
  console.log(`  AI render:    ${renderProvider ? `${renderProvider.name} (${renderProvider.model})` : "off"}`);
  console.log(`  Auto-detect:  ${detector ? `gemini (${detector.model})` : "off"}`);
  for (const warning of config.warnings) console.log(`  note: ${warning}`);
});

function shutdown() {
  server.close(() => process.exit(0));
  // Do not wait forever for slow AI requests.
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
