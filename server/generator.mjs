/**
 * Deterministic shell-to-argv rewriter for JS/TS (execFile/execFileSync) and Python (subprocess.run(..., shell=False)).
 */
function splitTemplateTokens(tpl) {
  const tokens = [];
  let i = 0;
  let cur = "";
  let inVar = false;
  const pushCur = () => { if (cur.length > 0) { tokens.push({ raw: cur, isExpr: inVar }); cur = ""; } inVar = false; };

  while (i < tpl.length) {
    if (tpl[i] === "$" && tpl[i + 1] === "{") {
      const end = tpl.indexOf("}", i + 2);
      if (end !== -1) {
        if (cur && !/\s$/.test(cur)) {
          // Attached prefix like -i${x}; flush whitespace if any
        }
        pushCur();
        tokens.push({ raw: tpl.slice(i + 2, end).trim(), isExpr: true });
        i = end + 1;
        continue;
      }
    }
    if (/\s/.test(tpl[i])) {
      pushCur();
      i += 1;
      continue;
    }
    cur += tpl[i];
    i += 1;
  }
  pushCur();
  return tokens;
}

function splitPyFStringTokens(tpl) {
  const tokens = [];
  let i = 0;
  let cur = "";
  const flush = () => { if (cur.length > 0) { tokens.push({ raw: cur, isExpr: false }); cur = ""; } };
  while (i < tpl.length) {
    if (tpl[i] === "{") {
      const end = tpl.indexOf("}", i + 1);
      if (end !== -1) {
        flush();
        tokens.push({ raw: tpl.slice(i + 1, end).trim(), isExpr: true });
        i = end + 1;
        continue;
      }
    }
    if (/\s/.test(tpl[i])) {
      flush();
      i += 1;
      continue;
    }
    cur += tpl[i];
    i += 1;
  }
  flush();
  return tokens;
}

export function generate({ input = "" } = {}) {
  const src = String(input || "");
  if (!src.trim()) {
    return { ok: false, error: "Provide a JS/TS `exec(...)` or Python `subprocess`/`os.system` snippet to rewrite safely." };
  }

  let out = src;
  let replacements = 0;

  // JS/TS: execSync(`cmd ...`) or exec(`cmd ...`) -> execFileSync/execFile("cmd", [...])
  out = out.replace(/\b(execSync|exec)\s*\(\s*`([^`]+)`\s*\)/g, (full, fn, body) => {
    const toks = splitTemplateTokens(body);
    if (toks.length === 0 || toks[0].isExpr) return full;
    replacements += 1;
    const targetFn = fn === "execSync" ? "execFileSync" : "execFile";
    const bin = JSON.stringify(toks[0].raw);
    const args = toks.slice(1).map((t) => (t.isExpr ? `String(${t.raw})` : JSON.stringify(t.raw))).join(", ");
    return `${targetFn}(${bin}, [${args}], { shell: false })`;
  });

  // Python: os.system(f"...") or subprocess.run(f"...", shell=True) -> subprocess.run([...], check=True, shell=False)
  out = out.replace(/\bos\.system\s*\(\s*f(["'])([^"']+)\1\s*\)/g, (full, _q, body) => {
    const toks = splitPyFStringTokens(body);
    if (toks.length === 0 || toks[0].isExpr) return full;
    replacements += 1;
    const items = toks.map((t) => (t.isExpr ? `str(${t.raw})` : JSON.stringify(t.raw))).join(", ");
    return `subprocess.run([${items}], check=True, shell=False)`;
  });

  out = out.replace(/\bsubprocess\.(run|call|check_output|Popen)\s*\(\s*f(["'])([^"']+)\2\s*,\s*shell\s*=\s*True\s*\)/g, (full, fn, _q, body) => {
    const toks = splitPyFStringTokens(body);
    if (toks.length === 0 || toks[0].isExpr) return full;
    replacements += 1;
    const items = toks.map((t) => (t.isExpr ? `str(${t.raw})` : JSON.stringify(t.raw))).join(", ");
    return `subprocess.${fn}([${items}], shell=False)`;
  });

  return { ok: true, replacements, rewritten: out, code: out };
}
