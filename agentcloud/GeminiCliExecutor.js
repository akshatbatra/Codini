const { spawn } = require("child_process");

class GeminiCliExecutor {
  constructor(apiKey, cliPath = "gemini") {
    this.apiKey = apiKey;
    this.cliPath = cliPath;
  }

  async executeCommand(prompt, githubToken, workingDir = process.cwd(), options = {}) {
    return new Promise((resolve, reject) => {
      const args = ["-p", prompt, "--yolo", "--skip-trust"];
      const requestId = options.requestId || "unknown";

      console.log(`[${requestId}] Starting Gemini CLI execution`, {
        cliPath: this.cliPath,
        workingDir,
        promptLength: prompt.length,
        hasApiKey: Boolean(this.apiKey),
        hasGithubToken: Boolean(githubToken),
      });

      const cliProcess = spawn(this.cliPath, args, {
        cwd: workingDir,
        env: {
          ...process.env,
          GEMINI_API_KEY: this.apiKey,
          GEMINI_CLI_TRUST_WORKSPACE: "true",
          TERM: process.env.TERM || "xterm-256color",
          CLICOLOR: "1",
          FORCE_COLOR: "1",
          GITHUB_PERSONAL_ACCESS_TOKEN: githubToken,
          GITHUB_TOKEN: githubToken,
        },
        stdio: ["pipe", "pipe", "pipe"],
      });

      let stdout = "";
      let stderr = "";

      cliProcess.stdout.on("data", (data) => {
        const text = data.toString();
        stdout += text;
        console.log(`[${requestId}] Gemini CLI stdout:`, text);
        options.onStdout?.(text);
      });
      cliProcess.stderr.on("data", (data) => {
        const text = data.toString();
        stderr += text;
        console.error(`[${requestId}] Gemini CLI stderr:`, text);
        options.onStderr?.(text);
      });

      cliProcess.on("close", (code, signal) => {
        const logPayload = {
          exitCode: code,
          signal,
          stdoutLength: stdout.length,
          stderrLength: stderr.length,
          stdoutTail: tail(stdout),
          stderrTail: tail(stderr),
        };

        if (code === 0) {
          console.log(`[${requestId}] Gemini CLI execution completed`, logPayload);
        } else {
          console.error(`[${requestId}] Gemini CLI execution failed`, logPayload);
        }

        resolve({
          success: code === 0,
          exitCode: code,
          signal,
          stdout,
          stderr,
        });
      });

      cliProcess.on("error", (error) => {
        console.error(`[${requestId}] Failed to start Gemini CLI process`, {
          cliPath: this.cliPath,
          workingDir,
          message: error.message,
          code: error.code,
          errno: error.errno,
          syscall: error.syscall,
          path: error.path,
          spawnargs: error.spawnargs,
        });
        reject(error);
      });
    });
  }
}

function tail(value, maxLength = 4000) {
  if (!value) {
    return "";
  }

  return value.length > maxLength ? value.slice(-maxLength) : value;
}

module.exports = GeminiCliExecutor;
