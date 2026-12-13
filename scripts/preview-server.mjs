// Shared by the perf and OG scripts: reuse a running `vite preview` on 4173
// (Vite allows only one preview per project), or start one and stop it after.
import { spawn } from "node:child_process";

const PORT = 4173;
const ok = async () => {
  try { return (await fetch(`http://localhost:${PORT}/`)).ok; } catch { return false; }
};

export async function previewServer(root) {
  if (await ok()) return { url: `http://localhost:${PORT}`, stop: () => {} };
  const proc = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { cwd: root, stdio: "ignore" });
  for (let i = 0; i < 80; i++) {
    if (await ok()) return { url: `http://localhost:${PORT}`, stop: () => proc.kill() };
    await new Promise((r) => setTimeout(r, 250));
  }
  proc.kill();
  throw new Error("vite preview did not start");
}
