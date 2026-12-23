# Run inside session.sh. Records each clip named on the command line: <name>.json is the plan, <name>.mkv the result.
K=$(dirname "$(readlink -f "$0")")
export GDK_BACKEND=x11 WINEPREFIX=$S/prefix WINEDEBUG=-all WINEDLLOVERRIDES='mscoree,mshtml='
dbus-update-activation-environment DISPLAY GDK_BACKEND HOME XDG_CONFIG_HOME WINEPREFIX WINEDEBUG WINEDLLOVERRIDES 2>/dev/null
gsettings set org.gnome.desktop.interface color-scheme prefer-dark; gsettings set org.gnome.desktop.interface monospace-font-name 'JetBrains Mono 31'
[ -d $S/prefix ] || { wineboot -i >/dev/null 2>&1; wineserver -w; }
wine reg add 'HKCU\Software\Wine\X11 Driver' /v Managed /d N /f >/dev/null; wine reg add 'HKCU\Software\Wine\X11 Driver' /v Decorated /d N /f >/dev/null
for n in ActiveTitle GradientActiveTitle InactiveTitle GradientInactiveTitle; do wine reg add 'HKCU\Control Panel\Colors' /v $n /d '0 84 166' /f >/dev/null; done; wine reg add 'HKCU\Control Panel\Colors' /v InactiveTitleText /d '255 255 255' /f >/dev/null
wine reg add 'HKCU\Control Panel\Desktop' /v LogPixels /t REG_DWORD /d 400 /f >/dev/null; wineserver -w
ln -sfn $S/demo $S/prefix/dosdevices/e:
for c in "$@"; do
  wineserver -p; wine cmd /c exit >/dev/null 2>&1; rm -f $S/$c.log
  jq -c 'map(del(.debug))' $K/$c.json > $S/$c.plan.json
  ( cd $S/demo; WINEDEBUG=${DBG:--all} gnome-terminal --wait --hide-menubar --geometry=68x16 -- env WINEDEBUG=$(jq -r '.[0].debug // "-all"' $K/$c.json 2>/dev/null || echo -all) python3 $K/typist.py $S/$c.plan.json $S/$c.log >/dev/null 2>&1 ) &
  for i in $(seq 100); do [ -e $S/$c.log ] && break; sleep .05; done; python3 $K/focus.py
  secs=$(jq '([.[].wait]|add) + ([.[].cmd|length]|add)*0.09 + 4' $K/$c.json)
  ffmpeg -y -loglevel error -f x11grab -draw_mouse 0 -framerate 60 -video_size 1920x1080 -i :77 -t $secs -c:v libx264 -qp 0 -preset ultrafast $S/$c.mkv; echo "$c rec=$? ${secs}s"; wineserver -k; sleep .5
done
