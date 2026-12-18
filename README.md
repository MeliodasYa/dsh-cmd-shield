# dsh-cmd-shield

Zero-token command & shell injection auditor for JS/TS, Python, Ruby, PHP and Shell: flags child_process exec/execSync with interpolation, spawn({ shell:true }), os.system/os.popen, subprocess shell=True, PHP shell_exec/passthru, and unquoted shell vars, plus an argv-array execFile/subprocess rewriter.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `cmd_shield_scan`: Scan JS/TS, Python, Ruby, PHP and Shell files for command/shell injection: interpolated exec/execSync, shell:true spawn, os.system/popen, subprocess shell=True, PHP/Ruby shell execution, and unquoted rm -rf or eval variables.
- `cmd_shield_rewrite_argv`: Rewrite interpolated exec(`...`) or subprocess(..., shell=True) / os.system(...) calls into safe argv-array execFile / subprocess.run(..., shell=False).

## Develop

```bash
npm run check
```

## License

MIT
