/**
 * Command & shell injection scanner across JS/TS, Python, PHP, Ruby and Shell (zero dependencies).
 */
import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py", ".php", ".rb", ".sh", ".bash"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js")) return false;
  return EXTS.has(path.extname(norm));
}

function langOf(file) {
  const ext = path.extname(String(file || "").toLowerCase());
  if (ext === ".py") return "py";
  if (ext === ".php") return "php";
  if (ext === ".rb") return "rb";
  if (ext === ".sh" || ext === ".bash") return "sh";
  return "js";
}

function codeLines(text, lang) {
  let src = String(text || "");
  if (lang === "js" || lang === "php") src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => {
    if (lang === "js") return line.replace(/(^|[^:"'`\\])\/\/.*$/, "$1");
    if (lang === "php") return line.replace(/(^|[^:"'`\\])\/\/.*$/, "$1").replace(/(^|\s)#.*$/, "$1");
    if (lang === "sh") return /^\s*#!/.test(line) ? "" : line.replace(/(^|\s)#.*$/, "$1");
    return line.replace(/(^|\s)#(?!\{).*$/, "$1");
  });
}

export function scanText(rawText, fileLabel = "src/exec.ts") {
  const lang = langOf(fileLabel);
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, lang);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };
  const win = (a, b) => lines.slice(Math.max(0, a), Math.min(lines.length, b)).join("\n");

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;

    if (lang === "js") {
      const jsExecM = /\b(?:exec|execSync)\s*\(\s*(?:`[^`]*\$\{[^}]+\}[^`]*`|[^,\n]*\+[^,\n]*)/.exec(code)
        || (/\b(?:spawn|spawnSync|execFile|execFileSync|exec|execSync)\s*\(/.test(code) && /\bshell\s*:\s*true\b/.test(win(i, i + 4))
          ? /\b(?:spawn|spawnSync|execFile|execFileSync|exec|execSync)\s*\(/.exec(code)
          : null);
      if (jsExecM) {
        push("JS_CHILD_PROCESS_SHELL_EXEC", "CRITICAL", i, jsExecM.index,
          "Shell command invokes `/bin/sh` or `cmd.exe` with interpolated input or `shell: true`: `;`, `&&`, or `$(...)` triggers command injection.",
          "Use `execFile(cmd, [arg1, arg2])` or `spawn(cmd, args, { shell: false })` with an explicit argument array.");
      }
    }

    if (lang === "py") {
      const pyM = /\bos\.(?:system|popen)\s*\(/.exec(code)
        || (/\bsubprocess\.(?:run|Popen|call|check_output|check_call)\s*\(/.test(code) && /\bshell\s*=\s*True\b/.test(win(i, i + 4))
          ? /\bsubprocess\.(?:run|Popen|call|check_output|check_call)\s*\(/.exec(code)
          : null);
      if (pyM) {
        push("PY_SUBPROCESS_SHELL_INJECTION", "CRITICAL", i, pyM.index,
          "Python `os.system`/`os.popen`/`subprocess(..., shell=True)` executes commands through the system shell.",
          "Pass an argument list to `subprocess.run([cmd, arg], check=True, shell=False)`.");
      }
    }

    if (lang === "php") {
      const phpM = /\b(?:shell_exec|passthru|system|popen|proc_open)\s*\([^)]*\$/.exec(code) || /`[^`]*\$[A-Za-z_][^`]*`/.exec(code);
      if (phpM) {
        push("PHP_RUBY_SHELL_EXEC", "CRITICAL", i, phpM.index,
          "PHP shell execution incorporates `$variable` directly; shell metacharacters run arbitrary commands.",
          "Use `proc_open(['cmd', $arg], ...)` with array argv (PHP 7.4+) or escape every arg with `escapeshellarg()`.");
      }
    }

    if (lang === "rb") {
      const rbM = /\b(?:system|exec)\s*\([^)]*#\{/.exec(code) || /`[^`]*#\{[^}]+\}[^`]*`/.exec(code);
      if (rbM) {
        push("PHP_RUBY_SHELL_EXEC", "CRITICAL", i, rbM.index,
          "Ruby shell execution interpolates `#{...}` inside a single string, invoking `/bin/sh`.",
          "Pass separate arguments: `system('cmd', arg1, arg2)` or `Open3.capture2('cmd', arg1)`.");
      }
    }

    if (lang === "sh") {
      const shM = /\beval\s+[^#\n]*\$|\brm\s+-[^\n]*r[^\n]*\s+\$(?:\{?[A-Za-z_][A-Za-z0-9_]*\}?)\b(?!")/.exec(code);
      if (shM) {
        push("SH_EVAL_OR_UNQUOTED_RM", "HIGH", i, shM.index,
          "`eval` or unquoted variable expansion in `rm -rf $VAR` causes arbitrary execution or catastrophic word-splitting if empty.",
          'Quote variables `"${VAR:?VAR must be set}"` and avoid `eval`.');
      }
    }

    const dashCM = /\b(?:sh|bash|zsh|cmd(?:\.exe)?)\s+(?:-c|\/c)\s+[^\n]*(?:\$\{|\+\s*[A-Za-z_]|f["']|#\{)/.exec(code)
      || /["'](?:sh|bash|zsh|cmd(?:\.exe)?)["']\s*,\s*\[\s*["'](?:-c|\/c)["']\s*,\s*[^\]\n]*(?:\$\{|["'`]\s*\+|\+\s*[A-Za-z_]|f["']|#\{|\$[A-Za-z_])/.exec(code);
    if (dashCM) {
      push("UNSAFE_SH_DASH_C_INTERPOLATION", "HIGH", i, dashCM.index,
        "Invoking `sh -c` / `cmd /c` with an interpolated command string re-introduces shell injection even inside `spawn`.",
        "Execute the target binary directly with a fixed argv array instead of wrapping it in `sh -c`.");
    }
  }

  return findings;
}
