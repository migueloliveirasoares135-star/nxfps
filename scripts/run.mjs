import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

// Define NODE_ENV e roda o comando sem depender do shell POSIX (pnpm dev funciona no Windows).
const [nodeEnv, command, ...args] = process.argv.slice(2);
if (!nodeEnv || !command) {
  console.error("uso: node scripts/run.mjs <development|production> <comando> [...args]");
  process.exit(1);
}

const bin = command === "tsx"
  ? fileURLToPath(new URL("../node_modules/tsx/dist/cli.mjs", import.meta.url))
  : command;

const child = spawn(process.execPath, [bin, ...args], {
  stdio: "inherit",
  env: { ...process.env, NODE_ENV: nodeEnv },
});

child.on("exit", (code) => process.exit(code ?? 0));
