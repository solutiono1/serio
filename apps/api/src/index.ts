import { serve } from "@hono/node-server";
import { migrate } from "@serio/db";
import { app } from "./app";
import { config } from "./config";
import { startIndexer } from "./indexer";

await migrate();
const stopIndexer = startIndexer();

const server = serve(
  { fetch: app.fetch, port: config.port },
  (info) => {
    console.log(`serio api listening on http://127.0.0.1:${info.port}`);
  },
);

function shutdown() {
  stopIndexer();
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
