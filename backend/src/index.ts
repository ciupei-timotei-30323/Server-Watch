import { createServer as createHttpServer, type Server } from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { VERSION } from "@dashboard/shared";

export function createServer(): Server {
  return createHttpServer((request, response) => {
    if (request.method === "GET" && request.url === "/healthz") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ status: "ok" }));
      return;
    }

    response.writeHead(404, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "not_found" }));
  });
}

export function startServer(port = Number(process.env.PORT ?? 3000)): Server {
  const server = createServer();
  server.listen(port, () => {
    console.info(
      JSON.stringify({
        level: "info",
        message: "server_listening",
        port,
        version: VERSION,
      }),
    );
  });
  server.once("error", (error: Error) => {
    console.error(
      JSON.stringify({
        level: "error",
        message: "server_error",
        error: error.message,
      }),
    );
    process.exitCode = 1;
  });

  const handleSignal = (signal: NodeJS.Signals) => {
    process.off("SIGTERM", handleSigterm);
    process.off("SIGINT", handleSigint);
    console.info(
      JSON.stringify({ level: "info", message: "server_stopping", signal }),
    );
    server.close((error) => {
      if (error) {
        console.error(
          JSON.stringify({
            level: "error",
            message: "server_shutdown_error",
            error: error.message,
          }),
        );
        process.exitCode = 1;
      }
    });
  };
  const handleSigterm = () => handleSignal("SIGTERM");
  const handleSigint = () => handleSignal("SIGINT");
  process.once("SIGTERM", handleSigterm);
  process.once("SIGINT", handleSigint);

  return server;
}

const entryPoint = process.argv[1];
if (entryPoint && pathToFileURL(resolve(entryPoint)).href === import.meta.url) {
  startServer();
}
