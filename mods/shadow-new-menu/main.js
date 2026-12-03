// Shadow new-menu: the tab bar's + menu as a "System" window (original art, inspired by
// the glowing status windows of hunter manhwa). Same items and keys as the shipped `new-menu`.
// Opened by shadow-tabs. SYS palette: keep in sync with shadow-toast and shadow-menu.

import { View, div, svg, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, panes, knownAgents, run, openOverlay, closeOverlay, props, window, keys, shared, setShared } from "herdr";

const SYS = { frame: "#b040ff", glow: "#9000d0", fill: "#0e0420", hover: "#1a0836", sel: "#2a0d52", text: "#e6dcff", soft: "#b9a6e0", dim: "#7a6a9e", alert: "#ff3b6b" };

// The last agents each machine reported, shown at once while knownAgents() checks again.
// Same key as the shipped new-menu, so both share one cache.
const KNOWN = "new-menu.agents";

// The shadow name shadow-tabs will give the new agent pane (it names unnamed agent panes in
// SHADOW_NAMES order). Agent panes still unnamed now take the first free names before this one.
// SHADOW_NAMES: keep in sync with shadow-tabs.
const SHADOW_NAMES = ["IGRIS", "BERU", "BELLION", "TUSK", "IRON", "TANK", "KAISEL", "MONARCH"];
function nextShadow() {
  const all = panes();
  const used = new Set(all.map(p => String(p.name || "").toUpperCase()));
  const waiting = all.filter(p => p.terminal && p.program?.agent && !p.name).length;
  return SHADOW_NAMES.filter(n => !used.has(n))[waiting] ?? null;
}

// Open the agent's tab, then the short "[ ARISE ]" window (mods/shadow-arise) with its shadow name.
function summon(agent, space) {
  const shadow = nextShadow();
  run("tab.new", { name: agent.name, space: space?.id, argv: agent.run });
  openOverlay({ mod: "shadow-arise", kind: "dialog", frame: "none", width: 360, height: 150, props: { name: shadow ?? agent.name } });
}

function shortcut(name) {
  const k = keys().find(b => b.section === "global" && b.action === name);
  if (!k?.keys.trim()) return "";
  const mac = window()?.platform === "macos";
  const names = mac ? { ctrl: "⌃", alt: "⌥", shift: "⇧", cmd: "⌘", fn: "fn" } : { ctrl: "Ctrl", alt: "Alt", shift: "Shift", cmd: "Super", fn: "Fn" };
  const alias = { secondary: mac ? "cmd" : "ctrl", super: "cmd", win: "cmd" };
  return k.keys.trim().split(/\s+/).map(stroke => {
    const parts = stroke.split("-");
    let key = parts.pop();
    if (key === "") { key = "-"; parts.pop(); }
    const held = new Set(parts.map(m => alias[m.toLowerCase()] ?? m.toLowerCase()));
    if (/^[A-Z]$/.test(key)) held.add("shift");
    const label = key.length === 1 ? key.toUpperCase() : key[0].toUpperCase() + key.slice(1).toLowerCase();
    return [...Object.keys(names).filter(m => held.has(m)).map(m => names[m]), label].join(mac ? "" : "+");
  }).join(" ");
}

// Corner brackets of the System window.
function corner(top, left) {
  return div().absolute().size(8).border_color(SYS.frame)
    .when(top, (e) => e.top(-1).border_t(2)).when(!top, (e) => e.bottom(-1).border_b(2))
    .when(left, (e) => e.left(-1).border_l(2)).when(!left, (e) => e.right(-1).border_r(2));
}

const label = (text) => div().px(9).pt(7).pb(3).text_size(10).font_semibold().text_color(SYS.frame).child(`[ ${text} ]`);

export default class ShadowNewMenu extends View {
  init(_props, cx) {
    const machine = spaces().find(s => s.active)?.machine;
    const where = machine ?? "";
    this.agents = shared(KNOWN)?.[where] ?? [];
    this.handle = cx.focus_handle();
    this.handle.focus();
    cx.spawn(async cx => {
      try {
        this.agents = await knownAgents({ on: machine });
        setShared(KNOWN, { ...shared(KNOWN), [where]: this.agents });
      }
      catch { this.failed = true; }
      cx.notify();
    });
  }
  row(id, icon, name, action, hint = "", enabled = true) {
    return h_flex().id(id).h(30).px(9).gap(10).items_center().flex_none()
      .text_color(enabled ? SYS.text : SYS.dim).when(enabled, el => el.hover(s => s.bg(SYS.sel)))
      .on_click(() => { if (enabled) { closeOverlay(props().overlay); action(); } })
      .child(icon).child(div().flex_1().child(name)).child(div().text_size(11).text_color(SYS.dim).child(hint));
  }
  render() {
    const space = spaces().find(s => s.active);
    const installed = this.agents.filter(a => a.installed);
    const choices = this.failed ? installed : [...installed, ...this.agents.filter(a => !a.installed).slice(0, 2)];
    return div().id("new-menu").track_focus(this.handle).relative().w_full()
      .h(Math.min(521, 172 + Math.max(1, choices.length + (this.failed ? 1 : 0)) * 30))
      .bg(SYS.fill).border(1).border_color(SYS.frame + "aa")
      .on_key_down((e) => {
        if (e.modifiers.control || e.modifiers.platform || e.modifiers.alt) return;
        if (e.key === "escape") { closeOverlay(props().overlay); return; }
        const agent = /^[1-9]$/.test(e.key) ? installed[Number(e.key) - 1] : null;
        if (!agent) return;
        closeOverlay(props().overlay);
        summon(agent, space);
      })
      .child(corner(true, true)).child(corner(true, false)).child(corner(false, true)).child(corner(false, false))
      .child(v_flex().size_full().min_h(0).p(5).text_size(12.8)
        .child(this.row("terminal", svg("icons/shell.svg").size(14).text_color(SYS.soft), "Terminal", () => run("tab.new", { space: space?.id }), shortcut("tab.new")))
        .child(label("SUMMON A SHADOW"))
        .child(div().mx(6).mb(2).h(1).bg(SYS.glow).loop("opacity", { from: 0.35, to: 1, period: 2400 }))
        .child(v_flex().flex_1().min_h(0).overflow_y_scrollbar()
          .children(choices.map((a, i) => this.row(a.key, a.tint ? svg(a.icon).size(14).text_color(SYS.text) : image(a.icon).size(14), a.name,
            () => summon(a, space), a.installed ? (i < 9 ? String(i + 1) : "") : "not installed", a.installed)))
          .when(this.failed || this.agents.length === 0, el => el.child(div().px(9).py(6).text_color(SYS.dim).child(this.failed ? "Could not check installed agents" : "Scanning for shadows…"))))
        .child(div().h(1).mx(6).my(4).bg(SYS.frame + "44"))
        .child(this.row("space", div().w(14).text_color(SYS.soft).child("+"), "New space", () => run("space.new"), shortcut("space.new")))
        .child(this.row("worktree", svg("mods/workspace-chrome/branch.svg").size(14).text_color(SYS.soft), "New worktree…", () => openOverlay({ mod: "worktree", kind: "dialog", width: 460, height: 280, props: { space: space?.id, folder: panes().find(p => p.focused)?.cwd, action: "new" } }), "", Boolean(space)))
        .child(this.row("worktree-open", svg("mods/workspace-chrome/branch.svg").size(14).text_color(SYS.soft), "Open worktree…", () => openOverlay({ mod: "worktree", kind: "dialog", width: 560, height: 480, props: { space: space?.id, folder: panes().find(p => p.focused)?.cwd, action: "open" } }), "", Boolean(space))));
  }
}
