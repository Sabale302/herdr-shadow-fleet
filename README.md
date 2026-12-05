# Shadow Fleet — a Herdr layout

A dark violet "System" layout for [Herdr](https://herdr.dev): every AI agent is a named
shadow with a portrait, summoned with an "[ ARISE ]" window.

![Shadow Fleet](preview.png)

## Screenshots

**Summon a shadow.** A new agent tab opens with an "[ ARISE ]" window.

![BERU has been summoned](screenshots/arise.png)

**Quest complete.** A toast with the shadow's portrait when an agent finishes.

![Quest complete toast](screenshots/toast-done.png)

**Alert.** A red toast when an agent needs you. Click it to go to that agent.

![Alert toast](screenshots/toast-alert.png)

**Skill absorbed.** When you merge one agent skill into another, an "[ ABSORBED ]" window
shows the old skill move into the new one. Run `bin/shadow-absorb.ps1 -From /wiki -Into sage`.

![/WIKI has been absorbed into SAGE](screenshots/absorb.png)

**Summon menu.** The `+` button: a terminal, an agent, a new space or a worktree.

![Summon menu](screenshots/summon-menu.png)

**Pane menu.** Right-click a pane to rename, split, zoom or close it.

![Pane menu](screenshots/pane-menu.png)

## Install

Ask your agent in Herdr to add this layout from its GitHub URL, or copy by hand:

1. Copy `layouts/`, `mods/`, `themes/`, `backgrounds/` and `bin/` into `~/.config/herdr-app/`.
   Do not overwrite files that you already have.
2. Run `herdr-app check ~/.config/herdr-app/mods/<name>` for each `shadow-*` mod.
3. Switch to the layout: `layout.switch {"name": "shadow-fleet"}`, or press `ctrl-shift-l`.

On Windows, `shadow-toast` runs PowerShell (`bin/shadow-popup.ps1`) to show a popup when
Herdr is not the active window. See **Watch out** in [RECIPE.md](RECIPE.md) for the one-time
link setup. `shadow-vitals` also runs PowerShell (`mods/shadow-vitals/vitals.ps1`) every 5
seconds for the sidebar's CPU, memory, GPU and network panel. On macOS and Linux that panel
shows "Windows only". `shadow-vitals` also watches `~/.config/herdr-app/events/`:
`bin/shadow-absorb.ps1` writes an event there, and `shadow-vitals` opens `shadow-absorb` once.

The full build brief is in [RECIPE.md](RECIPE.md).
