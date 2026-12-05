// Shadow absorb: a short "[ ABSORBED ]" System window when one skill is merged into another.
// Props { from: "/wiki", into: "sage" }. The old sigil slides into the new one and fades, then the
// new sigil flashes. Closes itself after 2.6 s (or on a click).
// Opened by shadow-vitals when bin/shadow-absorb.ps1 writes events/absorb.json.
// SYS palette: keep in sync with shadow-arise / shadow-toast / shadow-menu / shadow-status / shadow-chrome.

import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, closeOverlay } from "herdr";

const SYS = { frame: "#b040ff", glow: "#9000d0", fill: "#0e0420", text: "#e6dcff", soft: "#b9a6e0", dim: "#7a6a9e" };
const OLD = "#c79bff"; // the absorbed skill
const NEW = "#3fb8ff"; // the skill that absorbs it
const S = 44;          // sigil size
const GAP = 84;        // left of the new sigil
const MOVE_AT = 250, FLASH_AT = 1000, CLOSE_AT = 2600;

export default class ShadowAbsorb extends View {
  init(_props, cx) {
    this.phase = 0;
    cx.timer.after(MOVE_AT, (c) => { this.phase = 1; c.notify(); });
    cx.timer.after(FLASH_AT, (c) => { this.phase = 2; c.notify(); });
    cx.timer.after(CLOSE_AT, () => closeOverlay(props()?.overlay));
  }

  render() {
    const p = props() ?? {};
    const from = String(p.from ?? "/old");
    const into = String(p.into ?? "new");
    const ph = this.phase ?? 0;
    const corner = (top, left, color = SYS.frame, n = 10) => div().absolute().size(n).border_color(color)
      .when(top, (e) => e.top(-1).border_t(2)).when(!top, (e) => e.bottom(-1).border_b(2))
      .when(left, (e) => e.left(-1).border_l(2)).when(!left, (e) => e.right(-1).border_r(2));
    const sigil = (label, color) => div().relative().size(S).bg(SYS.fill).border(1).border_color(color + "88")
      .child(corner(true, true, color, 7)).child(corner(true, false, color, 7))
      .child(corner(false, true, color, 7)).child(corner(false, false, color, 7))
      .child(div().size_full().flex().items_center().justify_center()
        .child(div().text_size(label.length > 4 ? 10 : 11).font_bold().text_color(color).child(label)));

    // Old sigil: slides from the left into the new one and fades.
    const oldSigil = div().absolute().top(6).left(ph >= 1 ? GAP : 0).opacity(ph >= 1 ? 0 : 1)
      .transition("left", { duration: 650, easing: "ease-in" })
      .transition("opacity", { duration: 650, easing: "ease-in" })
      .child(sigil(from.toUpperCase(), OLD));
    // Energy trail between the two, gone once absorbed.
    const trail = div().absolute().top(6 + S / 2).left(S + 4).h(1).w(GAP - S - 8).bg(OLD)
      .loop("opacity", { from: 0.2, to: 1, period: 500 });
    // Flash ring: grows out of the new sigil and fades after the absorb.
    const fr = ph >= 2 ? 14 : 0;
    const flash = div().absolute().top(6 - fr).left(GAP - fr).size(S + fr * 2).border(2).border_color(NEW)
      .opacity(ph >= 2 ? 0 : 0.9)
      .transition("left", { duration: 700, easing: "ease-out" }).transition("top", { duration: 700, easing: "ease-out" })
      .transition("width", { duration: 700, easing: "ease-out" }).transition("height", { duration: 700, easing: "ease-out" })
      .transition("opacity", { duration: 900, delay: 200 });
    const ring = div().absolute().top(0).left(GAP - 6).size(S + 12).border(1.5).border_color(NEW)
      .loop("opacity", { from: 0.1, to: ph >= 2 ? 1 : 0.5, period: ph >= 2 ? 500 : 1200 });

    const stage = div().relative().w(GAP + S + 20).h(S + 12).flex_none()
      .when(ph < 1, (e) => e.child(trail)).child(ring).child(flash)
      .child(div().absolute().top(6).left(GAP).child(sigil(into.toUpperCase(), NEW)))
      .child(oldSigil);

    const line = ph >= 2
      ? `${from.toUpperCase()} has been absorbed into ${into.toUpperCase()}.`
      : `${into.toUpperCase()} is absorbing ${from.toUpperCase()}...`;

    return div().id("shadow-absorb").relative().size_full().bg(SYS.fill).border(1).border_color(SYS.frame + "aa")
      .on_click(() => closeOverlay(p.overlay))
      .child(corner(true, true)).child(corner(true, false)).child(corner(false, true)).child(corner(false, false))
      .child(h_flex().size_full().px(20).gap(16).items_center()
        .child(stage)
        .child(v_flex().flex_1().gap(4).overflow_hidden()
          .child(div().text_size(20).font_bold().text_color(SYS.text).child("[ ABSORBED ]").loop("opacity", { from: 0.6, to: 1, period: 900 }))
          .child(div().truncate().text_size(13).font_semibold().text_color(ph >= 2 ? NEW : OLD).child(line))
          .child(div().h(1).w_full().bg(SYS.glow).loop("opacity", { from: 0.3, to: 1, period: 1200 }))
          .child(div().truncate().text_size(11).text_color(SYS.dim).child("skill merge · the old skill is gone"))));
  }
}
