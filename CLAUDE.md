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

## Testing in a scratch instance

Never let a test window appear in the foreground — it interrupts the owner while they work.
Build/copy the app into a scratch folder and launch it with `TABLENAV_BACKGROUND=1` (window is
shown without activation, off-screen, no taskbar entry; it also ignores activate/open raises).
Drive and inspect it over WebView2's DevTools port (`WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=
--remote-debugging-port=<port>`), use synthetic clipboard events with their own `DataTransfer`
rather than the real clipboard, and stop the scratch process when done. Note the scratch exe
must be built from the current `TableNav.cs` for the flag to exist.
