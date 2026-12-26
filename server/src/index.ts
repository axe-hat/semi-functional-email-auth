import "dotenv/config";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { listen, shutdown } from "./lifecycle.js";

try {
  const config = loadConfig();
  const server = await listen(createApp({ config }), config.port);
  console.log(`Email auth server listening on http://localhost:${config.port}`);
  if (!process.env.JWT_SECRET) {
    console.warn(
      "JWT_SECRET not set: using a random development secret (sessions reset on restart).",
    );
  }

  // Containers are stopped with SIGTERM. As PID 1, Node ignores it unless handled.
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, () => {
      void shutdown(server).then((clean) => process.exit(clean ? 0 : 1));
    });
  }
} catch (err) {
  // Bad configuration or a port in use: one clear line instead of a stack trace.
  console.error(`Could not start: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
