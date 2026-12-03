// Shadow toast: every notification as a "System" window (original art, inspired by
// the glowing status windows of hunter manhwa). Layout root: "toast": "shadow-toast".
// Herdr's own agent toasts (done / needs you) show the agent's portrait and a System line;
// errors, warnings and any other notify() keep their text in the same window.
// AVATARS: keep in sync with shadow-pane, shadow-agents, shadow-tabs.

import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { props, closeOverlay, run, theme, panes, agents, exec, window, appHome } from "herdr";

// When Herdr is not the active window, the notification goes to Windows (top of the screen,
// over other apps) in place of the in-app window: each notification shows in one place only.
// The Herdr app ID Windows knows (HKCU\Software\Classes\AppUserModelId\Herdr.Desktop);
// the exe path as an ID is accepted but Windows drops the toast.
const APP_ID = "Herdr.Desktop";
const xml = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ps = (s) => String(s).replace(/'/g, "''");
// PowerShell -EncodedCommand takes base64 of UTF-16LE.
function b64utf16(s) {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bytes = [];
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); bytes.push(c & 255, c >> 8); }
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += A[(n >> 18) & 63] + A[(n >> 12) & 63] + (i + 1 < bytes.length ? A[(n >> 6) & 63] : "=") + (i + 2 < bytes.length ? A[n & 63] : "=");
  }
  return out;
}
// The System banner (header, portrait, rank) on top of the toast: banners/make.sh draws them.
// The header is in the banner, so the text lines carry only the message (shown once).
function bannerOf(p, ag, alarm) {
  const file = ag
    ? `${AVATARS[ag.key] ? ag.key : "shadow"}-${alarm ? "blocked" : "done"}`
    : `level-${HEAD[p.level] ? p.level : "info"}`;
  return encodeURI("file:///" + `${appHome()}/mods/shadow-toast/banners/${file}.png`.replace(/\\/g, "/"));
}
// A click on the toast opens herdr-shadow://… (bin/shadow-open.ps1): raise Herdr, focus the agent.
function linkOf(p) {
  const term = p.action?.name === "agent.focus" ? String(p.action.args?.terminal ?? "") : "";
  return /^[A-Za-z0-9_-]{1,64}$/.test(term) ? `herdr-shadow://focus/${term}` : "herdr-shadow://open";
}
// Agent notifications: the banner alone in a small popup (bin/shadow-popup.ps1), not a Windows
// toast: Windows always adds its own frame and an empty text area under the image.
// Start-Process detaches it, so it lives on after this overlay closes.
function popup(p, ag, alarm) {
  const png = `${appHome()}/mods/shadow-toast/banners/${AVATARS[ag.key] ? ag.key : "shadow"}-${alarm ? "blocked" : "done"}.png`.replace(/\//g, "\\");
  const script = `${appHome()}/bin/shadow-popup.ps1`.replace(/\//g, "\\");
  const args = ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", script,
    "-Image", png, "-Link", linkOf(p), "-Seconds", alarm ? "12" : "6", ...(alarm ? ["-Alarm"] : [])];
  const list = args.map((a) => `'${ps(`"${a}"`)}'`).join(",");
  const cmd = `Start-Process powershell.exe -WindowStyle Hidden -ArgumentList @(${list})`;
  return exec("powershell.exe", ["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-EncodedCommand", b64utf16(cmd)], { timeout: 15000 });
}
function osToast(p, ag, line1, line2, alarm) {
  if (ag) return popup(p, ag, alarm);
  // Plain notify(): a Windows toast with the level banner and the message text.
  const texts = [line1, line2].filter(Boolean).map((t) => `<text>${xml(String(t).split("\n", 1)[0])}</text>`).join("");
  const hero = `<image placement="hero" src="${xml(bannerOf(p, ag, alarm))}"/>`;
  const toast = `<toast activationType="protocol" launch="${xml(linkOf(p))}"><visual><binding template="ToastGeneric">${texts}${hero}</binding></visual>${alarm ? '<audio src="ms-winsoundevent:Notification.Reminder"/>' : ""}</toast>`;
  const script = [
    "[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null",
    "[Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null",
    "$x = New-Object Windows.Data.Xml.Dom.XmlDocument",
    `$x.LoadXml('${ps(toast)}')`,
    `[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('${ps(APP_ID)}').Show([Windows.UI.Notifications.ToastNotification]::new($x))`,
  ].join("\n");
  return exec("powershell.exe", ["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-EncodedCommand", b64utf16(script)], { timeout: 15000 });
}

// The System window's text, shared by the in-app window and the Windows toast.
function texts(p, ag) {
  const alarm = p.level === "error" || p.level === "warning" || ag?.state === "blocked";
  const NAME = String(ag?.name ?? "").toUpperCase();
  const head = ag ? (alarm ? "ALERT" : "QUEST COMPLETE") : (HEAD[p.level] ?? "NOTIFICATION");
  const line1 = ag ? (alarm ? `${NAME} awaits your command.` : `${NAME} completed the quest.`) : (p.title ?? "");
  const where = ag ? [ag.space, ag.program].filter(Boolean).join(" · ") : "";
  const line2 = ag ? (alarm ? `${where} · needs you` : `${where} · quest cleared`).replace(/^ · /, "") : p.body;
  return { alarm, NAME, head, line1, line2 };
}

const AVATARS = {
  monarch: { img: "mods/shadow-pane/avatars/monarch.svg", color: "#3fb8ff" },
  igris:   { img: "mods/shadow-pane/avatars/igris.svg",   color: "#ff4d5e" },
  beru:    { img: "mods/shadow-pane/avatars/beru.svg",    color: "#3dffb0" },
  bellion: { img: "mods/shadow-pane/avatars/bellion.svg", color: "#c79bff" },
tusk:    { img: "mods/shadow-pane/avatars/tusk.svg",    color: "#ff9a3d" },  iron:    { img: "mods/shadow-pane/avatars/iron.svg",    color: "#ffd23d" },  tank:    { img: "mods/shadow-pane/avatars/tank.svg",    color: "#a6ff4d" },  kaisel:  { img: "mods/shadow-pane/avatars/kaisel.svg",  color: "#ff5fd2" },
};
// System window palette (violet).
const SYS = { frame: "#b040ff", glow: "#9000d0", fill: "#0e0420", hover: "#1a0836", text: "#e6dcff", soft: "#b9a6e0", alert: "#ff3b6b" };
const HEAD = { error: "WARNING", warning: "ALERT", success: "QUEST COMPLETE", info: "NOTIFICATION" };

// Herdr's own agent toast (seen live, data/shadow-toast):
//   { title: "Claude Code finished" | "Claude Code needs you", body: "<space> / <tab>",
//     level: "info", action: { name: "agent.focus", args: { terminal: "t1p" } } }
// The state comes from the title; the shadow's name from the pane name (portrait), else the tab.
function agentOf(p) {
  if (p.action?.name !== "agent.focus") return null;
  const term = p.action.args?.terminal;
  const title = String(p.title ?? "");
  const state = /needs you\s*$/i.test(title) ? "blocked" : /finished\s*$/i.test(title) ? "done" : null;
  if (!state) return null;
  const pane = panes().find((x) => term && x.terminal === term) ?? null;
  const ag = agents().find((x) => x.address === term) ?? null;
  const [space, tab] = String(p.body ?? "").split(" / ");
  const program = title.replace(/\s+(needs you|finished)\s*$/i, "");
  const key = String(pane?.name || ag?.pane_name || "").toLowerCase();
  const name = pane?.name || ag?.pane_name || ag?.tab_name || tab || program || "Shadow";
  return { state, key, name, program, space: ag?.space_name || space || "" };
}

export default class ShadowToast extends View {
  init() {
    const p = props() ?? {};
    // Herdr is in the background: show the notification over other apps, not in the app.
    if (window()?.active === false) {
      const ag = agentOf(p);
      const { line1, line2, alarm } = texts(p, ag);
      this.os = true;
      // Keep the last result: a failed toast is otherwise silent.
      const keep = (r) => { try { localStorage.setItem("last-os", JSON.stringify({ line1, code: r?.code, err: String(r?.stderr ?? r ?? "").slice(0, 300) })); } catch {} };
      osToast(p, ag, line1, line2, alarm).then(keep, keep);
      closeOverlay(p.overlay);
    }
  }

  render(cx) {
    if (this.os) return div();
    const t = theme();
    const p = props() ?? {};
    const ag = agentOf(p);
    // Keep the last props of each kind: the "needs you" toast has not been seen live yet.
    try { localStorage.setItem(`last-${ag?.state ?? p.level ?? "other"}`, JSON.stringify({ title: p.title, body: p.body, level: p.level, action: p.action })); } catch {}
    const av = ag ? AVATARS[ag.key] : null;
    const { alarm, NAME, head, line1, line2 } = texts(p, ag);
    const frame = alarm ? SYS.alert : SYS.frame;
    const agent = Boolean(ag);
    const one = (v) => div().truncate().child(String(v ?? "").split("\n", 1)[0]);
    // Corner brackets of the System window.
    const corner = (top, left) => div().absolute().size(8).border_color(frame)
      .when(top, (e) => e.top(-1).border_t(2)).when(!top, (e) => e.bottom(-1).border_b(2))
      .when(left, (e) => e.left(-1).border_l(2)).when(!left, (e) => e.right(-1).border_r(2));

    return div().id("shadow-toast").relative().size_full().bg(SYS.fill).border(1).border_color(frame + "aa")
      .cursor_pointer().hover((s) => s.bg(SYS.hover))
      .on_click(() => { if (p.action?.name) run(p.action.name, p.action.args ?? {}); closeOverlay(p.overlay); })
      .child(corner(true, true)).child(corner(true, false)).child(corner(false, true)).child(corner(false, false))
      .child(h_flex().size_full().px(14).gap(12).items_center()
        .child(av
          ? div().relative().size(36).flex_none()
              .child(div().absolute().top(-4).left(-4).size(44).rounded(4).bg(frame).loop("opacity", { from: 0.3, to: 1, period: alarm ? 700 : 2400 }))
              .child(image(av.img).absolute().top(0).left(0).w(36).h(36).rounded(2))
          : agent
            // A shadow with no portrait: its initial in a pulsing System square.
            ? div().relative().size(32).flex_none()
                .child(div().absolute().top(-3).left(-3).size(38).rounded(3).bg(frame).loop("opacity", { from: 0.25, to: 0.8, period: alarm ? 700 : 2400 }))
                .child(div().absolute().top(0).left(0).size(32).rounded(2).bg(SYS.fill).border(1).border_color(frame)
                  .flex().items_center().justify_center().text_size(15).font_bold().text_color(SYS.text).child(NAME.slice(0, 1) || "S"))
          : div().size(22).flex_none().rounded(11).border(1.5).border_color(frame).flex().items_center().justify_center()
              .text_size(12).font_bold().text_color(frame).child(alarm ? "!" : "i"))
        .child(v_flex().flex_1().overflow_hidden()
          .child(div().text_size(10).font_semibold().text_color(frame).child(`[ ${head} ]`))
          .child(one(line1).font_semibold().text_size(13).text_color(av ? av.color : SYS.text))
          .when(Boolean(line2), (el) => el.child(one(line2).text_size(11.5).text_color(SYS.soft)))));
  }
}
