// Shadow pane header: the shipped `pane` header plus a manga portrait for named agents.
// Layout use: "header": { "content": { "mod": "shadow-pane" }, "height": 40 }
// Portraits: AVATARS maps a pane name (pane.rename) to an image under ~/.config/herdr-app.
// To use your own picture, point the path at a .png/.jpg/.svg file (e.g. "mods/shadow-pane/avatars/monarch.png").

import { View, div, svg, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { panes, props, run, theme, layout } from "herdr";

// --- Shadow motion (same block in shadow-agents, shadow-tabs, shadow-pane: keep in sync) ---
// Motion means "look here": blocked = fast red pulse, working = still (no aura, no dot),
// done = one "arise" (portrait springs up, glow fades). Idle: still.
const ARISE_MS = 1600;
const SHADOW = "#9000d0"; // the shadow purple (now unused: working has no glow and no dot)
// Solid header fill (SYS.fill). theme().background is transparent for window_blur, which showed grey.
const HEAD_FILL = "#0e0420";
const lastStatus = new Map();
const doneAt = new Map();
function arisePhase(key, status, cx) {
  const prev = lastStatus.get(key);
  lastStatus.set(key, status);
  const now = Date.now();
  if (status === "done" && prev !== undefined && prev !== "done") {
    doneAt.set(key, now);
    cx.timer.after(120, (c) => c.notify());
    cx.timer.after(ARISE_MS, (c) => c.notify());
  }
  const at = doneAt.get(key);
  if (at == null) return null;
  if (now - at < 120) return "start";
  if (now - at < ARISE_MS) return "rise";
  doneAt.delete(key);
  return null;
}
function aura(img, size, radius, status, color, key, t, cx) {
  const phase = arisePhase(key, status, cx);
  const pad = size >= 24 ? 6 : 4;
  const glow = (c, p = pad) => div().absolute().top(-p).left(-p).w(size + p * 2).h(size + p * 2).rounded(radius + p).bg(c);
  let el = div().relative().w(size).h(size).flex_none();
  if (status === "blocked") el = el
    .child(glow(t.blocked + "66", pad * 2).loop("opacity", { from: 0, to: 1, period: 700 }))
    .child(glow(t.blocked).loop("opacity", { from: 0.4, to: 1, period: 700 }));
  if (phase) el = el.child(glow(t.done ?? color).id(`arise-g-${key}`).opacity(phase === "start" ? 1 : 0)
    .transition("opacity", { duration: ARISE_MS - 150, easing: "ease-out" }));
  let pic = div().id(`arise-p-${key}`).absolute().left(0).top(phase === "start" ? 5 : 0).w(size).h(size)
    .child(image(img).w(size).h(size).rounded(radius));
  if (phase) pic = pic.spring("top", { response: 450, damping: 0.4 });
  return el.child(pic);
}
// --- end shadow motion ---

const AVATARS = {
  monarch: { img: "mods/shadow-pane/avatars/monarch.svg", rank: "SOVEREIGN · LEAD",   color: "#3fb8ff" },
  igris:   { img: "mods/shadow-pane/avatars/igris.svg",   rank: "KNIGHT · BUILDER", color: "#ff4d5e" },
  beru:    { img: "mods/shadow-pane/avatars/beru.svg",    rank: "MARSHAL · REVIEW", color: "#3dffb0" },
  bellion: { img: "mods/shadow-pane/avatars/bellion.svg", rank: "GRAND MARSHAL · CHIEF", color: "#c79bff" },
tusk:    { img: "mods/shadow-pane/avatars/tusk.svg",    rank: "MAGE · RESEARCH",  color: "#ff9a3d" },  iron:    { img: "mods/shadow-pane/avatars/iron.svg",    rank: "KNIGHT · GUARD",   color: "#ffd23d" },  tank:    { img: "mods/shadow-pane/avatars/tank.svg",    rank: "BEAST · TESTS",    color: "#a6ff4d" },  kaisel:  { img: "mods/shadow-pane/avatars/kaisel.svg",  rank: "WYVERN · SCOUT",   color: "#ff5fd2" },
};

function paneFrame(node) {
  if (!node || node.hidden) return null;
  if (node.content?.tab && node.content.pane) return node.content.pane;
  let children = node.children ?? [];
  if (node.type === "stack") {
    const visible = children.filter(child => !child.hidden);
    children = [visible.find(child => child.id === node.active) ?? visible[0]];
  }
  for (const child of children) {
    const frame = paneFrame(child);
    if (frame) return frame;
  }
  return null;
}

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

export default class ShadowPane extends View {
  init() { this.hovered = false; }

  me() {
    return panes().find((p) => p.pane === props()?.pane);
  }

  button(t, id, icon, command, args) {
    return div()
      .id(id)
      .p(3)
      .rounded(4)
      .text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click((_e, cx) => {
        cx.stop_propagation();
        run(command, args);
      })
      .child(svg(`mods/shadow-pane/${icon}.svg`).size(14));
  }

  render(cx) {
    const t = theme();
    const p = this.me();
    if (!p) return div();
    const name = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || p.title || p.program?.name || "shell";
    const av = AVATARS[String(p.name || "").toLowerCase()];
    const pic = icon(p.program, 14, t.dim);
    const st = p.status;
    const pane = p.pane;
    const bottom = paneFrame(layout())?.header?.position === "bottom";

    const title = av
      ? v_flex()
          .flex_none()
          .max_w(260)
          .child(div().truncate().font_semibold().text_size(12.5).text_color(av.color).child(name.toUpperCase()))
          .child(div().truncate().text_size(9.5).text_color(t.dim).child(av.rank))
      : div().flex_none().truncate().max_w(260).font_medium().text_color(t.foreground).child(name);

    return h_flex()
      .id(`shadow-head-${pane}`)
      .size_full()
      .px(av ? 6 : 10)
      .gap(8)
      .items_center()
      .bg(HEAD_FILL)
      .when(bottom, el => el.border_t(1))
      .when(!bottom, el => el.border_b(1))
      .border_color(av ? av.color + "66" : t.border)
      .text_size(12)
      .on_hover((hovered, cx) => { this.hovered = hovered; cx.notify(); })
      .on_click(() => run("pane.focus", { pane }))
      .when(Boolean(av), el => el.child(aura(av.img, 30, 6, st, av.color, `head-${pane}`, t, cx)))
      .when(!av && Boolean(pic), el => el.child(pic))
      .child(title)
      .child(div().flex_1()) // spacer: folder path removed (the Spaces tab shows the location)
      .when(st === "blocked", el => el.child(div().flex_none().px(6).h(18).flex().items_center().rounded(5).bg(t.blocked + "26").text_size(10.5).font_semibold().text_color(t.blocked).child("Needs you")))
      .when(st === "done", el => el.child(div().size(7).flex_none().rounded(4).bg(t.done)))
      .when(this.hovered, el => el
        .child(this.button(t, `sh-r-${pane}`, "split-right", "pane.split", { direction: "right", pane }))
        .child(this.button(t, `sh-d-${pane}`, "split-down", "pane.split", { direction: "down", pane }))
        .child(this.button(t, `sh-z-${pane}`, p.zoomed ? "unzoom" : "zoom", "pane.zoom", { pane }))
        .child(this.button(t, `sh-x-${pane}`, "close", "pane.close", { pane })));
  }
}
