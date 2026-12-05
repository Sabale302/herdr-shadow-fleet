# Shadow Fleet

A dark violet "System" layout for Herdr, in the style of the glowing status windows of
hunter manhwa. Each AI agent is a "shadow" with a name and a portrait: the sidebar, the
tab bar and the pane header show the portrait, a new agent appears with an "[ ARISE ]"
window, and notifications are System windows. Menus, toasts and the brand mark share one
framed, corner-bracketed violet style.

![Shadow Fleet](preview.png)

## What you see

Left to right, over the `backgrounds/shadow-royal.png` image (`fit: cover`):

- **Sidebar, 280px** (min 44, max 480, not resizable), background `#12061f73`:
  - **Brand, 46px** (`shadow-chrome`, window drag area): a 20px framed square with a
    pulsing 8px core, "SYSTEM" (13px bold, `#e6dcff`) over "SHADOW FLEET" (9.5px,
    `#7a6a9e`), a search button (opens `picker`) and a sidebar-fold button. A 1px
    `#9000d0` line at the bottom pulses.
  - **Agents** (`shadow-agents`, weight 3, min 120): every agent, grouped or by priority.
    Named agents show their portrait in place of the program icon.
  - **Spaces** (`shadow-spaces`, weight 2, min 90): spaces with stable colored
    avatars, worktrees under their checkout, and the branch / ahead-behind only where
    unusual.
  - **Vitals, 178px** (`shadow-vitals`): a "VITALS" System window with uptime in the
    head, then four rows with a 4px bar each: CPU load, MEM (used / total GB), GPU (load
    of the busiest engine, short name, GPU memory) and NET (download / upload per second,
    bar against the link speed). A last line shows the process count and the process
    with the most memory. A bar above 85% turns `#ff3b6b` and pulses. On the 44px rail it
    shows only the CPU, MEM and GPU numbers. Refresh every 5s; Windows only.
  - **Footer, 40px** (`shadow-chrome` with `props.footer`): one line, "Settings" on the
    left and "Add machine" on the right. On the rail the two icons stack.
- **Work column**, padding 8, gap 8:
  - **Tabs, 42px** (`shadow-tabs`, window drag area): a tab with a named agent shows its
    portrait. The "+" opens `shadow-new-menu`.
  - **Main**: the active tab's panes. Each pane has a 40px `shadow-pane` header at the top
    (always shown): portrait, name, rank line (for example "KNIGHT · BUILDER") in the
    shadow's color. Pane border 1px `border`, focus 2px `accent`, veil 0.3, gap 8.
  - **Right panel, 368px** (min 280, max 900, hidden at start): the shipped `files` and
    `changes` mods in a stack.

Colors: theme `shadow-violet` (background `#08020f`, foreground `#e6dcff`, cursor
`#b040ff`), accent `#9000d0`, border `#3a1466`, transparent canvas, terminal opacity 0.35,
window blur on, no title bar. Fonts: JetBrains Mono 14 in terminals, Bahnschrift for UI.
System palette in every mod: frame `#b040ff`, glow `#9000d0`, fill `#0e0420`, hover
`#1a0836`, text `#e6dcff`, soft `#b9a6e0`, dim `#7a6a9e`, alert `#ff3b6b`.

The shadows and their colors: MONARCH `#3fb8ff`, IGRIS `#ff4d5e`, BERU `#3dffb0`,
BELLION `#c79bff`, TUSK `#ff9a3d`, IRON `#ffd23d`, TANK `#a6ff4d`, KAISEL `#ff5fd2`.

## How it behaves

- **Names:** a new agent pane with no name gets the next free shadow name (IGRIS, BERU,
  BELLION, TUSK, IRON, TANK, KAISEL, MONARCH) through `pane.rename`. A name the person
  gives the tab wins over the shadow name.
- **Agent status:**
  - **working:** still. No glow and no dot.
  - **blocked:** a fast red pulse (700ms) around the portrait; the agents list shows
    "Needs you" (or "!" where a header already says it).
  - **done:** one "arise": the portrait springs up 5px and a glow in the done color fades
    over 1.6s. The agents list shows a dot.
  - **idle:** a 7px ring, still.
- **New agent:** the "+" menu ("SUMMON A SHADOW") lists the installed agents (keys 1–9),
  Terminal, New space, New worktree and Open worktree. A pick opens the tab and a 360×150
  "[ ARISE ]" window: the portrait inside two pulsing rings and "<NAME> has been
  summoned." It closes after 1.8s or on a click.
- **Menus:** right-click on a terminal, tab or space opens `shadow-menu`, with the same
  items and keys as the shipped `menu`, in the System style.
- **Notifications** (`shadow-toast`): an agent's done / needs-you toast shows its banner
  ("QUEST COMPLETE" or "ALERT"). Other notifications use the heads WARNING, ALERT,
  QUEST COMPLETE and NOTIFICATION. While Herdr is the active window, the toast shows in
  the app. While it is not, on Windows, the banner shows as a small popup over other apps
  at the bottom right (`bin/shadow-popup.ps1`): left click raises Herdr and focuses the
  agent, right click closes, the mouse over it keeps it open, up to 4 stack upward.

## Built from

- `layouts/shadow-fleet.json`: the node tree above (`root` row → `sidebar` column
  [brand, sidebar-lists column (agents, spaces), vitals, sidebar-footer] and `work` column [tabs,
  work-body row (main-wrap row → main, panel stack (files, changes))]). Root keys:
  `theme`, `toast: "shadow-toast"`, `terminal_menu: "shadow-menu"`, `titlebar: "none"`,
  `window_blur: true`.
- Mods: `shadow-chrome` (brand and footer), `shadow-agents` (copy of the shipped `agents`),
  `shadow-spaces`, `shadow-tabs` (copy of the shipped `tabs`, plus auto-naming),
  `shadow-pane` (copy of the shipped `pane` header, holds `avatars/*.svg`),
  `shadow-new-menu`, `shadow-arise`, `shadow-menu`, `shadow-toast` (banners in
  `banners/*.png`, made by `banners/make.sh`), `shadow-vitals` (system activity, reads
  `vitals.ps1`; also the one watcher of `events/absorb.json`), `shadow-absorb` (the
  "[ ABSORBED ]" window for a skill merge, written by `bin/shadow-absorb.ps1`; the last
  event id is kept in shared `shadow.absorb` so each event plays once).
- Shipped mods it uses: `files`, `changes`, `picker`, `machine-add`, `worktree`, and the
  `workspace-chrome` branch icon.
- `herdr` calls: `agents`, `panes`, `spaces`, `run("tab.new" | "pane.rename" |
  "agent.focus" | "space.new" | "mod.open")`, `openOverlay`, `shared`, `setShared`, `exec`,
  `readTextFile`, `watchFolder`.
- Programs it runs: `git` (`shadow-spaces`, read-only: branch and ahead/behind),
  `powershell.exe` (`shadow-toast`, Windows only, for the popup; `shadow-vitals`, Windows
  only, every 5s: `vitals.ps1` reads CIM classes `Win32_Processor`,
  `Win32_OperatingSystem`, `Win32_VideoController`, the GPU engine / adapter memory and
  network interface performance counters, and `Get-Process`; read-only).
- Art: 8 portrait SVGs, 22 banner PNGs, one background PNG.

## Watch out

- **Windows popup and link:** `shadow-toast` runs `powershell.exe` with
  `bin/shadow-popup.ps1` from the Herdr home. A popup click opens a
  `herdr-shadow://focus/<terminal>` link. Windows needs that scheme registered once, to run
  `bin/shadow-open.ps1`:

  ```powershell
  $ps  = "$env:USERPROFILE\.config\herdr-app\bin\shadow-open.ps1"
  $key = "HKCU:\Software\Classes\herdr-shadow"
  New-Item -Path "$key\shell\open\command" -Force | Out-Null
  Set-ItemProperty -Path $key -Name "(default)" -Value "URL:Herdr shadow toast"
  Set-ItemProperty -Path $key -Name "URL Protocol" -Value ""
  Set-ItemProperty -Path "$key\shell\open\command" -Name "(default)" -Value `
    "`"$env:WINDIR\System32\conhost.exe`" --headless powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$ps`" `"%1`""
  ```

  `conhost --headless` keeps a console window from flashing on each click.

  `shadow-open.ps1` expects Herdr at `%LOCALAPPDATA%\Programs\herdr-app\herdr-app.exe`.
  It accepts only plain terminal ids from the link. On macOS and Linux, toasts stay in the
  app.
- **Keep in sync:** the AVATARS table is in `shadow-pane`, `shadow-agents`, `shadow-tabs`,
  `shadow-toast` and `shadow-arise`; the shadow-motion block is in `shadow-agents`,
  `shadow-tabs` and `shadow-pane`; `SHADOW_NAMES` is in `shadow-tabs` and
  `shadow-new-menu`. Change all copies together.
- **Vitals on macOS and Linux:** `shadow-vitals` shows "Windows only" and runs nothing.
  Each read starts PowerShell and takes about 3s; a read never starts while one runs.
- **Limits:** 8 shadow names. A 9th agent keeps its program name and icon.
- **Own portraits:** point an AVATARS entry at any `.png`, `.jpg` or `.svg` under the
  Herdr home.

## Done when

1. `herdr-app check` passes for each of the 10 `mods/shadow-*` folders.
2. `layout.switch {"name": "shadow-fleet"}` shows the violet sidebar with "SYSTEM /
   SHADOW FLEET", the agents and spaces lists, and the tab bar.
3. A new Claude Code tab from "+" gets the name IGRIS, the "[ ARISE ]" window opens and
   closes after about 2s, and the tab and pane header show the IGRIS portrait.
4. While IGRIS works, nothing moves. When it asks for input, a red pulse shows around the
   portrait and the agents list says "Needs you". When it finishes, the portrait springs
   once.
5. A right-click on a terminal opens the violet System menu.
6. On Windows, the VITALS window fills with CPU, MEM, GPU and NET values within about 5s,
   and the footer shows Settings and Add machine on one line.
