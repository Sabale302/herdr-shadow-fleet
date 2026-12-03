// Shadow menu: Herdr's context menus as a "System" window (original art, inspired by
// the glowing status windows of hunter manhwa). Same items and keys as the shipped `menu`.
// Opened as a popup with props { tab: "pane" | "tab" | "space" | "global", target }.
// Layout root: "terminal_menu": "shadow-menu"; shadow-tabs and shadow-spaces open it too.
// SYS palette: keep in sync with shadow-toast and shadow-new-menu.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { run, props, closeOverlay, openOverlay, keys, terminals, spaces, panes, exec } from "herdr";

const SYS = { frame: "#b040ff", glow: "#9000d0", fill: "#0e0420", hover: "#1a0836", sel: "#2a0d52", text: "#e6dcff", soft: "#b9a6e0", dim: "#7a6a9e", alert: "#ff3b6b" };
const HEAD = { pane: "PANE", tab: "TAB", space: "SPACE" };

// Where a space is now: its first terminal's live folder, else where it was made.
function place(s) {
  const tabs = new Set((s.tabs ?? []).map((c) => c.id));
  return panes().find((p) => tabs.has(p.tab) && p.cwd)?.cwd || s.folder;
}

// A space's checkout: "main" (a repo's own), "linked" (a worktree), or null.
async function checkout(folder, on) {
  const top = await exec("git", ["rev-parse", "--show-toplevel"], { cwd: folder, on });
  const common = await exec("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: folder, on });
  if (top.code !== 0 || common.code !== 0) return null;
  return common.stdout.trim() === `${top.stdout.trim()}/.git` ? "main" : "linked";
}

function items(p, git) {
  p = p ?? {};
  const tg = p.target ?? {};
  switch (p.tab) {
    case "pane": {
      const all = terminals();
      const term = all.find((t) => t.address === tg.terminal);
      const parent = term?.parent && all.find((t) => t.address === term.parent);
      const toProgram = term?.labels?.["herdr.right-click"] === "program";
      const inTab = panes().some((pane) => pane.pane === tg.pane);
      return [
        ...(inTab
          ? [
              ["Rename", "pane.rename", { pane: tg.pane }],
              ["Split right", "pane.split", { direction: "right", pane: tg.pane }],
              ["Split down", "pane.split", { direction: "down", pane: tg.pane }],
              ["Zoom", "pane.zoom", { pane: tg.pane }],
            ]
          : []),
        ...(term
          ? [
              toProgram
                ? ["Use Herdr right-click menu", "terminal.right_click", { terminal: term.address, to: "menu" }]
                : ["Send right-clicks to pane", "terminal.right_click", { terminal: term.address, to: "program" }],
            ]
          : []),
        ...(parent ? [[`Send back to ${parent.name || parent.address}`, "terminal.park", { terminal: term.address }]] : []),
        ...(inTab ? [["Close pane", "pane.close", { pane: tg.pane }]] : []),
      ];
    }
    case "tab":
      return [
        ["Rename", "tab.rename", { id: tg.id }],
        ["New tab", "tab.new", { space: tg.space }],
        ["Close", "tab.close", { id: tg.id }],
      ];
    case "space":
      return [
        ["Rename", "space.rename", { id: tg.id }],
        ...(git ? [["New worktree", "worktree", { space: tg.id, action: "new" }], ["Open worktree", "worktree", { space: tg.id, action: "open" }]] : []),
        ...(git === "linked" ? [["Remove worktree", "worktree", { space: tg.id, action: "remove" }]] : []),
        ["Close", "space.close", { id: tg.id }],
      ];
    default:
      return [
        ["New space", "space.new", {}],
        ["Keybinds", "app.help", {}],
        ["Theme: shadow violet", "app.theme", { name: "shadow-violet" }],
        ["Theme: graphite", "app.theme", { name: "graphite" }],
        ["Theme: ink", "app.theme", { name: "ink" }],
      ];
  }
}

function menuIcon(command, args) {
  const name = command.endsWith(".close") ? "x" : command.endsWith(".rename") ? "square-pen" : command.endsWith(".new") ? "plus" : command === "worktree" ? "git-branch" : command === "app.help" ? "terminal" : command === "app.theme" ? "settings" : command === "pane.split" ? (args?.direction === "down" ? "panel-bottom" : "panel-right") : command === "pane.zoom" ? "square" : "terminal";
  return `mods/workspace-chrome/${name}.svg`;
}

// The key bound to a command, for the hint on the right.
function shortcut(name, args) {
  const value = args && Object.values(args)[0];
  const k = keys().find((b) => b.section === "global" && (b.action === name || b.action === `${name}:${value}`));
  return k ? k.keys : "";
}

// Corner brackets of the System window.
function corner(top, left, color) {
  return div().absolute().size(8).border_color(color)
    .when(top, (e) => e.top(-1).border_t(2)).when(!top, (e) => e.bottom(-1).border_b(2))
    .when(left, (e) => e.left(-1).border_l(2)).when(!left, (e) => e.right(-1).border_r(2));
}

export default class ShadowMenu extends View {
  init(_props, cx) {
    this.at = 0;
    this.git = null;
    this.handle = cx.focus_handle();
    this.handle.focus();
    const p = props();
    const space = p?.tab === "space" && spaces().find((s) => s.id === p.target?.id);
    const folder = space && place(space);
    if (folder)
      cx.spawn(async (cx) => {
        this.git = await checkout(folder, space.machine).catch(() => null);
        cx.notify();
      });
  }

  choose(i) {
    const it = items(props(), this.git)[i];
    if (!it) return;
    closeOverlay(props()?.overlay);
    if (it[1] === "worktree") openOverlay({ mod: "worktree", kind: "dialog", ...(it[2].action === "open" ? { width: 560, height: 480 } : { width: 440, height: 260 }), props: it[2] });
    else run(it[1], it[2]);
  }

  render() {
    const p = props() ?? {};
    const list = items(p, this.git);
    const head = HEAD[p.tab] ? `SYSTEM · ${HEAD[p.tab]}` : "SYSTEM";
    return div()
      .id("shadow-menu")
      .track_focus(this.handle)
      .relative()
      .size_full()
      .bg(SYS.fill)
      .border(1)
      .border_color(SYS.frame + "aa")
      .on_key_down((e, cx) => {
        if (e.key === "down") this.at = (this.at + 1) % list.length;
        else if (e.key === "up") this.at = (this.at + list.length - 1) % list.length;
        else if (e.key === "enter") this.choose(this.at);
        else if (e.key === "escape") closeOverlay(p.overlay);
        else return;
        cx.notify();
      })
      .child(corner(true, true, SYS.frame)).child(corner(true, false, SYS.frame))
      .child(corner(false, true, SYS.frame)).child(corner(false, false, SYS.frame))
      .child(v_flex().size_full().min_h(0).p(5).text_size(12.8)
        .child(h_flex().h(20).px(8).items_center().justify_center()
          .text_size(10).font_semibold().text_color(SYS.frame).child(`[ ${head} ]`))
        .child(div().mx(6).mb(3).h(1).bg(SYS.glow).loop("opacity", { from: 0.35, to: 1, period: 2400 }))
        .children(list.map((it, i) => {
          const danger = it[1].endsWith(".close");
          const color = danger ? SYS.alert : SYS.text;
          const on = i === this.at;
          return v_flex()
            .when(i > 0 && (danger || it[1] === "app.help" || (it[1] === "app.theme" && list[i - 1][1] !== "app.theme")), (el) => el.child(div().mx(7).my(3).h(1).bg(SYS.frame + "44")))
            .child(h_flex()
              .id(`mi-${i}`)
              .relative()
              .h(29)
              .px(9)
              .gap(9)
              .items_center()
              .justify_between()
              .text_color(color)
              .when(on, (el) => el.bg(SYS.sel))
              .hover((s) => s.bg(SYS.hover))
              .on_click(() => this.choose(i))
              .when(on, (el) => el.child(div().absolute().left(0).top(5).w(2).h(19).bg(danger ? SYS.alert : SYS.frame)))
              .child(svg(menuIcon(it[1], it[2])).size(14).flex_none().text_color(danger ? SYS.alert : SYS.soft))
              .child(div().flex_1().child(it[0]))
              .child(div().text_size(11).text_color(SYS.dim).child(shortcut(it[1], it[2]))));
        })));
  }
}
