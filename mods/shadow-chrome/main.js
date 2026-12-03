import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { theme, run, props, window, shared, setShared, updates, layout } from "herdr";

// Shadow chrome: the "SYSTEM" brand mark and a System-styled footer.
// SYS palette: keep in sync with shadow-toast / shadow-menu / shadow-status.
const SYS = { frame: "#b040ff", glow: "#9000d0", fill: "#0e0420", hover: "#1a0836", text: "#e6dcff", soft: "#b9a6e0", dim: "#7a6a9e", alert: "#ff3b6b" };

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// The sidebar's rail goes by its width, not a flag: dragging its edge narrows it too.
const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

// To the rail (on macOS wide enough for the traffic lights), or back to the width it had.
function toggleSidebar() {
  const width = find(layout(), "sidebar")?.size?.px;
  if (!narrow()) setShared("sidebar.width", width);
  // Mods edited before the rail went by width still read the flag.
  setShared("sidebar.collapsed", !narrow());
  run("layout.resize", { id: "sidebar", px: narrow() ? (shared("sidebar.width") ?? 268) : window()?.platform === "macos" ? 76 : 44 });
}

export default class WorkspaceChrome extends View {
  button(id, label, action) {
    const t = theme();
    return div().id(id).size(26).flex_none().flex().items_center().justify_center().text_color(SYS.dim).hover(s => s.bg(SYS.hover).text_color(SYS.text))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action).child(label);
  }
  render() {
    const t = theme();
    const collapsed = narrow();
    if (props()?.footer) {
      const row = (id, icon, label, dim, action) => h_flex().id(id).h(28).px(8).gap(9).items_center()
        .when(collapsed, el => el.relative().w(32).px(0).justify_center().tooltip(label))
        .text_color(dim ? SYS.dim : SYS.soft).hover(s => s.bg(SYS.hover).text_color(SYS.text)).cursor_pointer()
        .on_click(action).child(svg(`mods/shadow-chrome/${icon}.svg`).size(14))
        .when(!collapsed, el => el.child(label));
      const ready = div().size(6).bg(SYS.frame).loop("opacity", { from: 0.3, to: 1, period: 1600 });
      // One line: Settings on the left, Add machine on the right. The rail stacks the two icons.
      return (collapsed ? v_flex() : h_flex()).size_full().bg(SYS.fill + "cc").border_t(1).border_color(SYS.frame + "55").px(8).gap(4).items_center().text_size(13)
        .when(collapsed, el => el.px(0).justify_center())
        .child(row("settings", "settings", "Settings", false, () => run("app.settings"))
          .when(Boolean(updates().app.ready), el => el.child(collapsed ? ready.absolute().top(5).right(6) : ready)))
        .when(!collapsed, el => el.child(div().flex_1()))
        .child(row("machine", "plus", "Add machine", true, () => run("mod.open", { name: "machine-add" })));
    }
    // The System mark: a framed square with a glowing core, "SYSTEM" over "SHADOW FLEET".
    const mark = div().relative().size(20).flex_none().border(1).border_color(SYS.frame)
      .child(div().absolute().top(5).left(5).size(8).bg(SYS.frame).loop("opacity", { from: 0.35, to: 1, period: 2400 }));
    const brand = h_flex().flex_1().gap(9).items_center().child(mark)
      .child(v_flex().gap(0)
        .child(div().font_bold().text_size(13).text_color(SYS.text).child("SYSTEM"))
        .child(div().text_size(9.5).text_color(SYS.dim).child("SHADOW FLEET")));
    return h_flex().relative().size_full().bg(SYS.fill + "cc").pl(collapsed ? 6 : 14).pr(10).gap(4).items_center().text_size(13.5)
      .child(div().absolute().bottom(0).left(0).w_full().h(1).bg(SYS.glow).loop("opacity", { from: 0.35, to: 1, period: 2400 }))
      .when(window()?.platform === "macos" && !window()?.fullscreen && !collapsed, el => el.pl(76))
      .when(!collapsed, el => el.child(brand))
      .when(!collapsed, el => el.child(this.button("search", svg("mods/shadow-chrome/search.svg").size(15), () => run("mod.open", { name: "picker" }))))
      // On the macOS rail the traffic lights fill the row; the agents list's » unfolds it.
      .when(!(collapsed && window()?.platform === "macos"), el => el.child(this.button("sidebar-toggle", svg("mods/shadow-chrome/sidebar.svg").size(15), toggleSidebar)));
  }
}
