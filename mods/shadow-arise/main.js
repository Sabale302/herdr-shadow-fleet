// Shadow arise: a short "[ ARISE ]" System window when a shadow (agent tab) is summoned.
// Opened by shadow-new-menu after run("tab.new") with props { name }; closes itself after 1.8 s.
// AVATARS: keep in sync with shadow-pane, shadow-agents, shadow-tabs, shadow-toast.
// SYS palette: keep in sync with shadow-toast / shadow-menu / shadow-status / shadow-chrome.

import { View, div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, closeOverlay } from "herdr";

const AVATARS = {
  monarch: { img: "mods/shadow-pane/avatars/monarch.svg", color: "#3fb8ff" },
  igris:   { img: "mods/shadow-pane/avatars/igris.svg",   color: "#ff4d5e" },
  beru:    { img: "mods/shadow-pane/avatars/beru.svg",    color: "#3dffb0" },
  bellion: { img: "mods/shadow-pane/avatars/bellion.svg", color: "#c79bff" },
tusk:    { img: "mods/shadow-pane/avatars/tusk.svg",    color: "#ff9a3d" },  iron:    { img: "mods/shadow-pane/avatars/iron.svg",    color: "#ffd23d" },  tank:    { img: "mods/shadow-pane/avatars/tank.svg",    color: "#a6ff4d" },  kaisel:  { img: "mods/shadow-pane/avatars/kaisel.svg",  color: "#ff5fd2" },
};
const SYS = { frame: "#b040ff", glow: "#9000d0", fill: "#0e0420", text: "#e6dcff", soft: "#b9a6e0", dim: "#7a6a9e" };

export default class ShadowArise extends View {
  init(_props, cx) {
    // One-shot close; animation itself is native (.loop), no timers.
    cx.timer.every(1800, () => closeOverlay(props()?.overlay));
  }
  render() {
    const p = props() ?? {};
    const key = String(p.name ?? "shadow").toLowerCase();
    const av = AVATARS[key];
    const color = av?.color ?? SYS.frame;
    const corner = (top, left) => div().absolute().size(10).border_color(SYS.frame)
      .when(top, (e) => e.top(-1).border_t(2)).when(!top, (e) => e.bottom(-1).border_b(2))
      .when(left, (e) => e.left(-1).border_l(2)).when(!left, (e) => e.right(-1).border_r(2));
    // Two rings around the portrait, out of phase: the summon pulse.
    const ring = (inset, period) => div().absolute().top(-inset).left(-inset).size(48 + inset * 2).border(1.5).border_color(color)
      .loop("opacity", { from: 0.1, to: 1, period });

    return div().id("shadow-arise").relative().size_full().bg(SYS.fill).border(1).border_color(SYS.frame + "aa")
      .on_click(() => closeOverlay(p.overlay))
      .child(corner(true, true)).child(corner(true, false)).child(corner(false, true)).child(corner(false, false))
      .child(h_flex().size_full().px(22).gap(20).items_center()
        .child(div().relative().size(48).flex_none()
          .child(ring(6, 900)).child(ring(12, 1400))
          .child(av ? image(av.img).absolute().top(0).left(0).size(48) : div().absolute().top(14).left(14).size(20).bg(color).loop("opacity", { from: 0.4, to: 1, period: 700 })))
        .child(v_flex().flex_1().gap(4).overflow_hidden()
          .child(div().text_size(20).font_bold().text_color(SYS.text).child("[ ARISE ]").loop("opacity", { from: 0.6, to: 1, period: 900 }))
          .child(div().truncate().text_size(13).font_semibold().text_color(color).child(`${key.toUpperCase()} has been summoned.`))
          .child(div().h(1).w_full().bg(SYS.glow).loop("opacity", { from: 0.3, to: 1, period: 1200 }))));
  }
}
