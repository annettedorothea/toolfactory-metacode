import { existsSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function cliPath() {
  const roots = [
    path.join(os.homedir(), ".cursor", "extensions"),
    path.join(os.homedir(), ".vscode", "extensions"),
  ];
  const candidates = [];
  for (const dir of roots) {
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir)) {
      if (!entry.startsWith("toolfactorydev.vscode-api2ai-")) continue;
      const cli = path.join(dir, entry, "out", "embed-api2ai", "cli.cjs");
      if (existsSync(cli)) candidates.push({ entry, cli });
    }
  }
  candidates.sort((a, b) => a.entry.localeCompare(b.entry));
  const found = candidates.at(-1);
  if (!found) {
    throw new Error("api2ai extension CLI not found. Install the api2ai VSIX in Cursor or VS Code.");
  }
  return found.cli;
}

const result = spawnSync(
  process.execPath,
  [cliPath(), "generate", "todo.api2ai", "generated/api2ai/tools/todo-tools.ts"],
  { cwd: root, stdio: "inherit" },
);
process.exit(result.status ?? 1);
