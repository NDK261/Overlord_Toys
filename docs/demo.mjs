import { spawn } from "node:child_process";

// Explicitly override the cloud environment, even when a legacy .env exists.
const environment = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
  NEXT_PUBLIC_OL_PAYMENT_MODE: "sandbox",
  OL_EMAIL_ENABLED: "0",
};
const args = process.argv.slice(2);
const command = args.includes("--build")
  ? ["build"]
  : [args.includes("--start") ? "start" : "dev", "-H", "127.0.0.1", ...args.filter((arg) => arg !== "--start")];
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", ...command], {
  env: environment,
  stdio: "inherit",
});
child.on("exit", (code) => { process.exitCode = code ?? 1; });
