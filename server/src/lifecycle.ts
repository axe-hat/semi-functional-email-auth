import type { Server } from "node:http";
import type { Express } from "express";

/** Starts listening. Rejects if the port can't be used (Express 5 hands that to the callback). */
export function listen(app: Express, port: number): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, (err?: Error) => (err ? reject(err) : resolve(server)));
  });
}

/**
 * Stops accepting connections and waits for running requests, so a deploy
 * doesn't cut off someone in the middle of signing in. Connections still open
 * after `timeoutMs` are dropped. Resolves whether everything finished in time.
 */
export function shutdown(server: Server, timeoutMs = 8000): Promise<boolean> {
  return new Promise((resolve) => {
    let clean = true;
    const timer = setTimeout(() => {
      clean = false;
      server.closeAllConnections();
    }, timeoutMs);
    server.close(() => {
      clearTimeout(timer);
      resolve(clean);
    });
  });
}
