// Shadow vitals: a "System" window of this machine's activity in the sidebar.
// CPU load, memory, GPU load and network traffic as bars, plus uptime, process count and the
// process that holds the most memory. Shown only here: no other mod repeats it.
// Layout: block { mod: "shadow-vitals" } in the sidebar, above the footer.
// Data: vitals.ps1 (Windows CIM queries, about 3 s) every POLL_MS; a slow read is never doubled.
// Also the ONE watcher of skill-merge events: bin/shadow-absorb.ps1 writes events/absorb.json
// { id, from, into, at }; this copy opens shadow-absorb once per id (last id in shared
// "shadow.absorb") and skips events older than EVENT_MAX_AGE_MS (written while Herdr was closed).
// SYS palette: keep in sync with shadow-toast / shadow-menu / shadow-status / shadow-chrome.

import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { exec, appHome, layout, checking, window, readTextFile, watchFolder, shared, setShared, openOverlay } from "herdr";

const SYS = { frame: "#b040ff", glow: "#9000d0", fill: "#0e0420", hover: "#1a0836", text: "#e6dcff", soft: "#b9a6e0", dim: "#7a6a9e", alert: "#ff3b6b", work: "#c77dff" };
const POLL_MS = 5000;
const HOT = 85; // percent: a bar turns to the alert colour above this
const ABSORB_KEY = "shadow.absorb";
const EVENT_MAX_AGE_MS = 60000;
const EVENT_RETRY_MS = 5000; // no events folder yet: look again after this
// The event file comes from outside the app: keep only short, plain names.
const clip = (v) => String(v ?? "").replace(/[^\w\/.\- ]/g, "").slice(0, 24);

// Opens shadow-absorb for a new events/absorb.json; each id plays once.
async function checkAbsorb() {
  const text = await readTextFile(`${appHome()}/events/absorb.json`);
  if (!text) return;
  let e;
  try { e = JSON.parse(text); } catch { return; } // half-written: the next change reads it again
  const id = clip(e?.id);
  if (!id || id === shared(ABSORB_KEY)?.last) return;
  setShared(ABSORB_KEY, { last: id });
  if (!(Date.now() - Number(e.at) < EVENT_MAX_AGE_MS)) return;
  openOverlay({ mod: "shadow-absorb", kind: "dialog", frame: "none", width: 420, height: 150, props: { from: clip(e.from), into: clip(e.into) } });
}

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}
const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

const gb = (b) => (b / 1024 ** 3).toFixed(1);
// Bytes per second, short: "820 B", "14 KB", "2.3 MB".
function rate(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 ** 2) return `${Math.round(b / 1024)} KB`;
  return `${(b / 1024 ** 2).toFixed(1)} MB`;
}
// "Intel(R) Iris(R) Xe Graphics" -> "Iris Xe"; "NVIDIA GeForce RTX 4060" -> "RTX 4060".
const gpuShort = (n) => (n ?? "").replace(/\((R|TM)\)/gi, "").replace(/\b(Intel|NVIDIA|GeForce|AMD|Radeon\(?TM\)?|Graphics|Laptop GPU)\b/gi, "").replace(/\s+/g, " ").trim() || "GPU";
function uptime(iso) {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (!Number.isFinite(s) || s < 0) return "";
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

export default class ShadowVitals extends View {
  init(_props, cx) {
    this.v = null;
    this.error = "";
    if (checking()) return; // no process calls during `herdr-app check`
    this.read(cx);
    cx.timer.every(POLL_MS, (cx) => this.read(cx));
    // cx.sleep each turn: a reloaded build's loop ends there, and a burst of writes settles.
    cx.spawn(async (cx) => {
      const dir = `${appHome()}/events`;
      for (;;) {
        await cx.sleep(100);
        await checkAbsorb().catch(() => {});
        try { await watchFolder(dir); } catch { await cx.sleep(EVENT_RETRY_MS); }
      }
    });
  }

  read(cx) {
    if (this.loading) return;
    // vitals.ps1 uses Windows CIM classes: other systems show a note and run nothing.
    if (window()?.platform && window().platform !== "windows") { this.error = "Windows only"; cx.notify(); return; }
    this.loading = true;
    cx.spawn(async (cx) => {
      try {
        const script = `${appHome()}/mods/shadow-vitals/vitals.ps1`;
        const r = await exec("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", script], { timeout: 20000 });
        if (r.code !== 0) throw new Error(r.stderr.trim() || `exit ${r.code}`);
        this.v = JSON.parse(r.stdout.trim());
        this.error = "";
      } catch (e) {
        this.error = String(e?.message ?? e).split("\n")[0];
      }
      this.loading = false;
      cx.notify();
    });
  }

  // `right`: the text at the row's end (defaults to the percentage).
  bar(id, label, pct, value, right) {
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    const hot = p > HOT;
    return v_flex().id(id).gap(3)
      .child(h_flex().items_center().text_size(11)
        .child(div().w(38).flex_none().text_color(SYS.dim).child(label))
        .child(div().flex_1().text_color(SYS.soft).child(value))
        .child(div().flex_none().text_color(hot ? SYS.alert : SYS.text).child(right ?? `${p}%`)))
      .child(div().relative().w_full().h(4).bg(SYS.frame + "22").border(1).border_color(SYS.frame + "33")
        .child(div().absolute().top(0).left(0).h_full().w(`${Math.max(p, pct > 0 ? 1 : 0)}%`).bg(hot ? SYS.alert : SYS.frame)
          .when(hot, (el) => el.loop("opacity", { from: 0.5, to: 1, period: 900 }))));
  }

  render() {
    const v = this.v;
    const memPct = v ? 100 * (1 - v.memFree / v.memTotal) : 0;
    // Network fill: traffic against the fastest link's speed (bits per second).
    const netPct = v?.link ? (100 * 8 * (v.rx + v.tx)) / v.link : 0;
    const shell = v_flex().size_full().bg(SYS.fill + "cc").border_t(1).border_color(SYS.frame + "55");
    if (narrow()) {
      // The rail: short numbers, the full rows return when the sidebar opens.
      const mini = (id, label, pct) => div().id(id).text_size(10).text_color(pct > HOT ? SYS.alert : SYS.soft).tooltip(label).child(v ? `${Math.round(pct)}` : "·");
      return shell.items_center().justify_center().gap(4)
        .child(mini("cpu", "CPU %", v?.cpu ?? 0))
        .child(mini("mem", "Memory %", memPct))
        .child(mini("gpu", "GPU %", v?.gpu ?? 0));
    }
    const head = h_flex().items_center().gap(6).text_size(10).text_color(SYS.dim)
      .child(div().size(5).bg(this.error ? SYS.alert : SYS.frame).loop("opacity", { from: 0.3, to: 1, period: 1600 }))
      .child(div().font_bold().text_color(SYS.soft).child("VITALS"))
      .child(div().flex_1())
      .child(div().child(v ? `UP ${uptime(v.boot)}` : ""));
    shell.px(12).pt(8).pb(8).gap(7).child(head);
    if (!v) return shell.child(div().text_size(11).text_color(this.error ? SYS.alert : SYS.dim).child(this.error || "reading the system…"));
    const gpuMem = v.gpuDed || v.gpuShr;
    return shell
      .child(this.bar("cpu", "CPU", v.cpu, ""))
      .child(this.bar("mem", "MEM", memPct, `${gb(v.memTotal - v.memFree)} / ${gb(v.memTotal)} GB`))
      .child(this.bar("gpu", "GPU", v.gpu, `${gpuShort(v.gpuName)}${gpuMem ? ` · ${gb(gpuMem)} GB` : ""}`))
      .child(this.bar("net", "NET", netPct, `↓ ${rate(v.rx)}/s`, `↑ ${rate(v.tx)}/s`))
      .child(h_flex().text_size(10).text_color(SYS.dim).gap(6)
        .child(div().child(`${v.procs} procs`))
        .child(div().flex_1())
        .child(div().text_color(this.error ? SYS.alert : SYS.dim).child(this.error ? "stale" : v.topName ? `${v.topName} ${gb(v.topMem)} GB` : "")));
  }
}
