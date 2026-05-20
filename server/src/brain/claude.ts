import { spawn } from "node:child_process";
import type { DjResponse } from "../types.js";

export async function askClaudeCLI(
  systemPrompt: string,
  userMessage: string,
): Promise<DjResponse> {
  const prompt = `${systemPrompt}\n\nUser: ${userMessage}`;

  return new Promise((resolve, reject) => {
    const child = spawn("claude", ["-p", "--output-format", "json"], {
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (d) => {
      stdout += d.toString();
    });
    child.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    child.on("error", (err) => reject(err));
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(stderr || `claude exited ${code}`));
        return;
      }
      try {
        const parsed = JSON.parse(stdout) as DjResponse & { result?: string };
        if (parsed.say) {
          resolve(parsed);
          return;
        }
        const text = parsed.result ?? stdout;
        resolve(JSON.parse(text) as DjResponse);
      } catch {
        reject(new Error(`Failed to parse claude output: ${stdout.slice(0, 200)}`));
      }
    });

    child.stdin.write(prompt);
    child.stdin.end();
  });
}
