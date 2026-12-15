# TableNav

## Rebuild workflow

`TableNav.exe` is built from `TableNav.cs` + `AssemblyInfo.cs` (+ `Logo.ico`, `build.bat`) and serves
`TableNav.html` from disk on every page load.

After finishing a change, classify it and say which it is in the reply:

- **Core build change** — anything in `TableNav.cs`, `AssemblyInfo.cs`, `Logo.ico` or `build.bat`.
  Run `powershell -ExecutionPolicy Bypass -File rebuild.ps1`. It builds first, then (if TableNav is open)
  saves all tabs, closes, swaps the exe and reopens the same tabs.
- **HTML-only change** (`TableNav.html`, docs, scripts) — do **not** run `rebuild.ps1` and do not
  restart the app. Tell the user to use the in-app Restart (Ctrl+R) to pick it up. Do NOT say
  "reload the page" / F5: the page's `pagehide` handler POSTs /api/shutdown, so a browser reload
  quits the whole app without any unsaved-changes prompt.

If a change touches both, it is a core build change. Don't pass `-Force` unless the user asks.
Never commit `TableNav.new.exe` / `TableNav.session` (git-ignored temp files).

## Commits and pushes

Commit after every edit, without waiting to be asked (standing instruction from the owner).
Keep commits small and focused — one logical change each; if the working tree holds the
owner's unrelated in-progress edits, stage only your own hunks. Push to origin after every
commit, also without being asked (standing instruction from the owner).

## Testing

Never let a test window appear in the foreground — it interrupts the owner while they work.

**HTML/JS-layer changes (`TableNav.html`) — test headless, no exe at all.** Use `tests/harness.mjs`:
it serves `TableNav.html` from a stub server standing in for the `/api/*` endpoints and drives it in
a *headless* Edge/Chrome over DevTools (no window can ever appear). Write a throwaway script (see
`tests/smoke.mjs` for the pattern: `start({csv})`, `t.ev(js)`, `t.key(...)`, `t.paste(text)`,
`t.stop()`), run it with `node`, and always `stop()` in a `finally`. Add regression checks to
`tests/smoke.mjs` when they are worth keeping. Synthetic clipboard events only — never the real clipboard.

**Core build changes (`TableNav.cs` etc.) — only these need the real exe.** Build/copy the app into
a scratch folder and launch it with `TABLENAV_BACKGROUND=1` (window is shown without activation,
off-screen, no taskbar entry; it also ignores activate/open raises). Drive it over WebView2's
DevTools port (`WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=<port>`) and stop the
scratch process when done. The scratch exe must be built from the current `TableNav.cs` for the
flag to exist. Things the stub can't cover (real file dialogs, save-as, rebuild/restart) belong here.
