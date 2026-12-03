# Shadow Fleet — a Herdr layout

A dark violet "System" layout for [Herdr](https://herdr.dev): every AI agent is a named
shadow with a portrait, summoned with an "[ ARISE ]" window.

![Shadow Fleet](preview.png)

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
shows "Windows only".

The full build brief is in [RECIPE.md](RECIPE.md).
