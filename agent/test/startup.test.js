import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { test } from "node:test";

test("agent prints one structured startup line and exits on SIGTERM", async () => {
  const child = spawn(process.execPath, ["dist/index.js"], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.setEncoding("utf8");

  const startupLine = await new Promise((resolve, reject) => {
    child.stdout.once("data", resolve);
    child.once("error", reject);
  });
  const startup = JSON.parse(startupLine.trim());
  assert.deepEqual(startup, {
    level: "info",
    message: "agent_started",
    version: "0.1.0",
  });

  child.kill("SIGTERM");
  const [exitCode] = await once(child, "exit");
  assert.equal(exitCode, 0);
});
