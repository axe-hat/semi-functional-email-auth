import type { AddressInfo } from "node:net";
import express from "express";
import { listen, shutdown } from "../src/lifecycle.js";

const urlOf = (server: { address(): unknown }) =>
  `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

/** An app whose `/slow` answers only when `release()` is called. */
function slowApp() {
  let release = () => {};
  let started = () => {};
  const running = new Promise<void>((resolve) => (started = resolve));
  const app = express();
  app.get("/slow", (_req, res) => {
    release = () => res.send("done");
    started();
  });
  return { app, running, release: () => release() };
}

describe("listen", () => {
  it("rejects when the port is already in use", async () => {
    const first = await listen(express(), 0);
    const { port } = first.address() as AddressInfo;
    await expect(listen(express(), port)).rejects.toThrow(/EADDRINUSE/);
    await shutdown(first);
  });
});

describe("shutdown", () => {
  it("lets a running request finish and refuses new ones", async () => {
    const { app, running, release } = slowApp();
    const server = await listen(app, 0);
    const url = urlOf(server);
    const response = fetch(`${url}/slow`);
    await running;

    const stopped = shutdown(server);
    await expect(fetch(`${url}/slow`)).rejects.toThrow();
    release();
    expect(await (await response).text()).toBe("done");
    expect(await stopped).toBe(true);
  });

  it("drops requests that are still running after the timeout", async () => {
    const { app, running } = slowApp();
    const server = await listen(app, 0);
    const response = fetch(`${urlOf(server)}/slow`).catch(() => "dropped");
    await running;
    expect(await shutdown(server, 50)).toBe(false);
    expect(await response).toBe("dropped");
  });
});
