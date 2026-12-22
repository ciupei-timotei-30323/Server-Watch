import { VERSION } from "@dashboard/shared";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

export async function startAgent(): Promise<void> {
  console.info(
    JSON.stringify({
      level: "info",
      message: "agent_started",
      version: VERSION,
    }),
  );

  const keepAlive = setInterval(() => {}, 60_000);
  await new Promise<void>((resolveSignal) => {
    const shutdown = () => {
      process.off("SIGTERM", handleSigterm);
      process.off("SIGINT", handleSigint);
      resolveSignal();
    };
    const handleSigterm = () => shutdown();
    const handleSigint = () => shutdown();
    process.once("SIGTERM", handleSigterm);
    process.once("SIGINT", handleSigint);
  });
  clearInterval(keepAlive);
}

const entryPoint = process.argv[1];
if (entryPoint && pathToFileURL(resolve(entryPoint)).href === import.meta.url) {
  await startAgent();
}
