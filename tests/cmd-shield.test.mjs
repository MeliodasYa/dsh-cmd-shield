import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("Catches command & shell injection patterns across JS, Python, PHP, Ruby and Shell", () => {
  const js = `
execSync(\`git log -n 5 \${branch}\`);
spawn("sh", ["-c", "echo " + userArg]);
spawn("convert", [infile], { shell: true });
execFile("git", ["status"], { shell: false });
`;
  const jsRules = new Set(scanText(js, "src/git.ts").map((f) => f.ruleId));
  assert.ok(jsRules.has("JS_CHILD_PROCESS_SHELL_EXEC"));
  assert.ok(jsRules.has("UNSAFE_SH_DASH_C_INTERPOLATION"));

  const py = `
os.system(f"convert {infile} out.png")
subprocess.run(f"tar -xf {archive}", shell=True)
subprocess.run(["git", "status"], check=True, shell=False)
`;
  assert.equal(scanText(py, "app/run.py").filter((f) => f.ruleId === "PY_SUBPROCESS_SHELL_INJECTION").length, 2);
  assert.equal(scanText('shell_exec("ls " . $dir);', "run.php")[0].ruleId, "PHP_RUBY_SHELL_EXEC");
  assert.equal(scanText('system("ls #{dir}")', "run.rb")[0].ruleId, "PHP_RUBY_SHELL_EXEC");
  assert.equal(scanText("rm -rf $TMP_DIR\neval $CMD\n", "clean.sh").filter((f) => f.ruleId === "SH_EVAL_OR_UNQUOTED_RM").length, 2);
});

test("Argv rewriter converts interpolated shell calls and passes self-audit cleanly", () => {
  const jsSample = "const out = execSync(`git log -n 5 ${branch}`);";
  const jsRes = generate({ input: jsSample });
  assert.equal(jsRes.ok, true);
  assert.ok(jsRes.code.includes('execFileSync("git", ["log", "-n", "5", String(branch)], { shell: false })'));
  assert.equal(scanText(jsRes.code, "safe.ts").length, 0);

  const pySample = 'os.system(f"convert {infile} out.png")\nsubprocess.run(f"tar -xf {archive}", shell=True)';
  const pyRes = generate({ input: pySample });
  assert.equal(pyRes.ok, true);
  assert.equal(pyRes.replacements, 2);
  assert.ok(pyRes.code.includes('subprocess.run(["convert", str(infile), "out.png"], check=True, shell=False)'));
  assert.ok(pyRes.code.includes('subprocess.run(["tar", "-xf", str(archive)], shell=False)'));
  assert.equal(scanText(pyRes.code, "safe.py").length, 0);
  assert.equal(generate({ input: "  " }).ok, false);
});

test("Cordis plugin registration enforces ownerAdmission 403/200", async () => {
  const routes = []; const tools = [];
  applyPlugin({
    inject(deps, fn) {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.push(t) } });
      if (deps.includes("webServer")) fn({ connection: { admit: () => ({ peer: { principal: { kind: "owner" } } }) }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  assert.equal(tools.length, 2);
  let status = 0;
  const res = { headersSent: false, writeHead(s) { status = s; }, end() {} };
  await routes[0].handler({ url: "/dsh-cmd-shield/api/state", method: "GET" }, res, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ url: "/dsh-cmd-shield/api/state", method: "GET" }, res, { principal: { kind: "owner" } });
  assert.equal(status, 200);
});
