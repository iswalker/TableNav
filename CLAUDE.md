# TableNav

## Rebuild workflow

`TableNav.exe` is built from `TableNav.cs` + `AssemblyInfo.cs` (+ `Logo.ico`, `build.bat`) and serves
`TableNav.html` from disk on every page load.

After finishing a change, classify it and say which it is in the reply:

- **Core build change** — anything in `TableNav.cs`, `AssemblyInfo.cs`, `Logo.ico` or `build.bat`.
  Run `powershell -ExecutionPolicy Bypass -File rebuild.ps1`. It builds first, then (if TableNav is open)
  saves all tabs, closes, swaps the exe and reopens the same tabs.
- **HTML-only change** (`TableNav.html`, docs, scripts) — do **not** run `rebuild.ps1` and do not
  restart the app. Tell the user to reload the page (or use the in-app Restart) to pick it up.

If a change touches both, it is a core build change. Don't pass `-Force` unless the user asks.
Never commit `TableNav.new.exe` / `TableNav.session` (git-ignored temp files).

## Commits

Commit after every edit, without waiting to be asked (standing instruction from the owner).
Keep commits small and focused — one logical change each; if the working tree holds the
owner's unrelated in-progress edits, stage only your own hunks. Do not push unless asked.
