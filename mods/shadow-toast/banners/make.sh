#!/usr/bin/env bash
# Makes the System banners that mods/shadow-toast puts on top of Windows toasts
# (hero image, 728x364 = 2:1). Windows draws the toast itself, so the System look
# (violet frame, corner brackets, header, portrait) lives in this picture.
# The toast's text lines carry the message; the banner carries the header and rank only.
# Run again after a portrait or rank changes (and give the files new names if Windows
# keeps showing the old ones). Keep SHADOWS in sync with AVATARS in shadow-pane.
set -euo pipefail
cd "$(dirname "$0")"
HERE="$(pwd -W 2>/dev/null || pwd)"
AV="$HERE/../../shadow-pane/avatars"
EDGE="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
TMP_W="$(cd "$TMP" && (pwd -W 2>/dev/null || pwd))"

# key|rank|color
SHADOWS="monarch|SOVEREIGN · LEAD|#3fb8ff
igris|KNIGHT · BUILDER|#ff4d5e
beru|MARSHAL · REVIEW|#3dffb0
bellion|GRAND MARSHAL · CHIEF|#c79bff
tusk|MAGE · RESEARCH|#ff9a3d
iron|KNIGHT · GUARD|#ffd23d
tank|BEAST · TESTS|#a6ff4d
kaisel|WYVERN · SCOUT|#ff5fd2
shadow|SHADOW SOLDIER|#c79bff"

# $1 out name, $2 header, $3 frame color, $4 portrait html, $5 rank, $6 accent, $7 sub line
page() {
  cat > "$TMP/$1.html" <<EOF
<!doctype html><html><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}
html,body{width:728px;height:364px;overflow:hidden;background:#05010d;font-family:"Segoe UI",sans-serif}
body{background:radial-gradient(ellipse at 50% 120%,#3a0a6a 0,#12032a 45%,#05010d 75%)}
.dots{position:absolute;inset:0;background-image:radial-gradient(#b040ff55 1px,transparent 1px);background-size:22px 22px;opacity:.35}
.win{position:absolute;left:26px;top:26px;right:26px;bottom:26px;background:#0e0420e6;border:2px solid $3;
  box-shadow:0 0 28px ${3}aa,inset 0 0 34px ${3}66}
.c{position:absolute;width:26px;height:26px;border-color:$3;border-style:solid;border-width:0}
.tl{left:-8px;top:-8px;border-left-width:5px;border-top-width:5px}.tr{right:-8px;top:-8px;border-right-width:5px;border-top-width:5px}
.bl{left:-8px;bottom:-8px;border-left-width:5px;border-bottom-width:5px}.br{right:-8px;bottom:-8px;border-right-width:5px;border-bottom-width:5px}
.bar{position:absolute;left:0;right:0;top:0;height:44px;border-bottom:1px solid ${3}66;display:flex;align-items:center;gap:12px;padding:0 20px;
  color:#e6dcff;font-size:17px;letter-spacing:6px;font-weight:600}
.bang{width:24px;height:24px;border:2px solid $3;color:$3;display:flex;align-items:center;justify-content:center;font-size:15px;letter-spacing:0;font-weight:800}
.body{position:absolute;left:0;right:0;top:44px;bottom:0;display:flex;align-items:center;gap:30px;padding:0 34px}
.por{position:relative;width:170px;height:170px;flex:none}
.por .glow{position:absolute;inset:-9px;background:$6;opacity:.55;filter:blur(10px)}
.por img,.por .ini{position:absolute;inset:0;width:170px;height:170px;border:2px solid $6;background:#0e0420}
.ini{display:flex;align-items:center;justify-content:center;color:#e6dcff;font-size:84px;font-weight:800}
.txt{flex:1;display:flex;flex-direction:column;align-items:center;gap:14px}
.head{color:$3;font-size:31px;font-weight:800;letter-spacing:3px;text-shadow:0 0 18px $3;white-space:nowrap}
.rule{width:86%;height:2px;background:linear-gradient(90deg,transparent,$3,transparent)}
.rank{color:$6;font-size:19px;letter-spacing:5px;font-weight:600}
.sub{color:#b9a6e0;font-size:15px;letter-spacing:3px}
</style></head><body><div class="dots"></div>
<div class="win"><i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i>
<div class="bar"><span class="bang">!</span>SYSTEM</div>
<div class="body">$4<div class="txt"><div class="head">$2</div><div class="rule"></div>
<div class="rank">$5</div><div class="sub">$7</div></div></div></div></body></html>
EOF
  "$EDGE" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=728,364 --screenshot="$HERE/$1.png" "file:///$TMP_W/$1.html" >/dev/null 2>&1
}

VIOLET="#b040ff"; RED="#ff3b6b"

while IFS='|' read -r key rank color; do
  if [ "$key" = shadow ]; then por='<div class="por"><div class="glow"></div><div class="ini">S</div></div>'
  else por="<div class=\"por\"><div class=\"glow\"></div><img src=\"file:///$AV/$key.svg\"></div>"; fi
  page "$key-done"    "[ QUEST COMPLETE ]" "$VIOLET" "$por" "$rank" "$color" ""
  page "$key-blocked" "[ ALERT ]"          "$RED"    "$por" "$rank" "$color" ""
done <<< "$SHADOWS"

# Plain notify() levels: a System sign in place of a portrait.
sign() { echo "<div class=\"por\"><div class=\"glow\"></div><div class=\"ini\" style=\"color:$2\">$1</div></div>"; }
page level-error   "[ WARNING ]"        "$RED"    "$(sign '!' "$RED")"    "SYSTEM MESSAGE" "$RED"    ""
page level-warning "[ ALERT ]"          "$RED"    "$(sign '!' "$RED")"    "SYSTEM MESSAGE" "$RED"    ""
page level-success "[ QUEST COMPLETE ]" "$VIOLET" "$(sign '✓' "$VIOLET")" "SYSTEM MESSAGE" "$VIOLET" ""
page level-info    "[ NOTIFICATION ]"   "$VIOLET" "$(sign 'i' "$VIOLET")" "SYSTEM MESSAGE" "$VIOLET" ""
ls "$HERE"/*.png | wc -l
