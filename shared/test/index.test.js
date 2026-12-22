import assert from "node:assert/strict";
import { test } from "node:test";
import { VERSION } from "../dist/index.js";

test("shared package exposes a version from compiled output", () => {
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
});
