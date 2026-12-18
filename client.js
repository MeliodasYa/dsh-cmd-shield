/**
 * dsh-cmd-shield — Browser UI (Apple HIG Cmd Shield Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-cmd-shield",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-cmd-shield-panel";
    const SIDE_ID = "dsh-cmd-shield-side";
    const API_BASE = "/dsh-cmd-shield/api";
    const STYLE_ID = "dsh-cmd-shield-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "Cmd Shield",
        "subtitle": "exec/spawn shell:true · os.system · subprocess shell=True · PHP/Ruby Shell · Unquoted Vars",
        "auditTab": "Cmd Sinks",
        "guardTab": "Argv Rewriter",
        "hits": "Cmd Sinks",
        "scanBtn": "Audit Shell Calls",
        "genBtn": "Rewrite to Argv Array",
        "noScan": "Click Audit Shell Calls to catch interpolated command strings passed to a subshell.",
        "cleanMsg": "No shell-interpolated command execution or shell=True sinks detected."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "Cmd Shield 命令注入盾",
        "subtitle": "exec 拼接 · spawn shell:true · os.system · subprocess shell=True · 未引号 Shell 变量",
        "auditTab": "注入风险",
        "guardTab": "参数数组改写",
        "hits": "注入风险",
        "scanBtn": "审计命令执行",
        "genBtn": "改写为参数数组",
        "noScan": "点击「审计命令执行」，抓出能被分号/反引号注入任意系统命令的 Shell 调用。",
        "cleanMsg": "未发现经过 Shell 拼接的命令执行或危险 shell=True 调用，命令行稳稳的！"
      }
    };

    const CSS = `
.cs-root { --cs-bg:#f5f5f7; --cs-surface:#ffffff; --cs-glass:rgba(255,255,255,0.78); --cs-fill:rgba(118,118,128,0.12); --cs-border:rgba(60,60,67,0.12); --cs-text:#1d1d1f; --cs-text-2:rgba(29,29,31,0.68); --cs-blue:#0071e3; --cs-green:#248a3d; --cs-red:#d70015; --cs-red-tint:rgba(255,59,48,0.14); --cs-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --cs-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--cs-font); color:var(--cs-text); background:var(--cs-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .cs-root,[data-theme="dark"] .cs-root,[data-color-mode="dark"] .cs-root { --cs-bg:#000000; --cs-surface:#1c1c1e; --cs-glass:rgba(28,28,30,0.78); --cs-fill:rgba(118,118,128,0.24); --cs-border:rgba(255,255,255,0.12); --cs-text:#f5f5f7; --cs-text-2:rgba(245,245,247,0.70); --cs-blue:#0a84ff; --cs-green:#30d158; --cs-red:#ff453a; --cs-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .cs-root { --cs-bg:#000000; --cs-surface:#1c1c1e; --cs-glass:rgba(28,28,30,0.78); --cs-fill:rgba(118,118,128,0.24); --cs-border:rgba(255,255,255,0.12); --cs-text:#f5f5f7; --cs-text-2:rgba(245,245,247,0.70); --cs-blue:#0a84ff; --cs-green:#30d158; --cs-red:#ff453a; --cs-red-tint:rgba(255,69,58,0.18); } }
.cs-num { font-variant-numeric:tabular-nums; }
.cs-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--cs-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--cs-border); flex-wrap:wrap; }
.cs-seg { display:inline-flex; padding:2px; gap:2px; background:var(--cs-fill); border-radius:10px; }
.cs-seg button { border:0; background:transparent; color:var(--cs-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.cs-seg button[aria-selected="true"] { background:var(--cs-surface); color:var(--cs-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.cs-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--cs-fill); color:var(--cs-text); }
.cs-btn-primary { background:var(--cs-blue); color:#fff; }
.cs-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.cs-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.cs-card { background:var(--cs-surface); border:1px solid var(--cs-border); border-radius:14px; padding:13px 15px; }
.cs-kpi-label { font-size:11px; color:var(--cs-text-2); font-weight:500; }
.cs-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.cs-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--cs-border); background:var(--cs-fill); cursor:pointer; }
.cs-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.cs-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--cs-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--cs-text); font-family:var(--cs-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M5 7L10 12L5 17M12 17L19 17" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "cs-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("const out = execSync(`git log -n 5 ${branch}`);\nos.system(f\"convert {infile} out.png\")\nsubprocess.run(f\"tar -xf {archive}\", shell=True)");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "cs-root" },
        h("div", { className: "cs-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--cs-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "cs-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "cs-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "cs-btn cs-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "cs-body" },
          h("div", { className: "cs-bento cs-num" },
            h("div", { className: "cs-card" }, h("div", { className: "cs-kpi-label" }, t.filesScanned), h("div", { className: "cs-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "cs-card" }, h("div", { className: "cs-kpi-label" }, t.hits), h("div", { className: "cs-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--cs-red)" : "var(--cs-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "cs-card" }, h("div", { className: "cs-kpi-label" }, t.critical), h("div", { className: "cs-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--cs-red)" : "var(--cs-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "cs-card" }, h("div", { className: "cs-kpi-label" }, t.liveAlerts), h("div", { className: "cs-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "cs-card", style: { color: "var(--cs-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "cs-card", style: { color: "var(--cs-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "cs-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--cs-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "cs-badge", style: { background: "var(--cs-red-tint)", color: "var(--cs-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--cs-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--cs-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "cs-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "cs-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "cs-btn cs-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--cs-mono)", fontSize: 11.5, background: "var(--cs-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "cs-pill cs-num", onClick, title: "Open Cmd Shield" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `CMD · ${c} sinks` : "CMD · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 79, label: () => "Cmd Shield" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "Cmd Shield",
          guide: [{ id: "csguide", order: 69, title: () => "Cmd Shield", description: () => "Command & Shell Injection Auditor" }],
        }), "dsh-cmd-shield: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-cmd-shield-hdr", order: 51 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
