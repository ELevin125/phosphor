#!/usr/bin/env bash
# Private, headless display: own runtime dir, own HOME, own D-Bus, under $S. Nothing reaches the user's desktop. Usage: S=<workdir> session.sh cmd...
export XDG_RUNTIME_DIR=$S/run HOME=$S/home XDG_CONFIG_HOME=$S/home/.config XDG_CACHE_HOME=$S/home/.cache XDG_DATA_HOME=$S/home/.local/share XDG_SESSION_TYPE=wayland LIBGL_ALWAYS_SOFTWARE=1
unset DISPLAY WAYLAND_DISPLAY XAUTHORITY DBUS_SESSION_BUS_ADDRESS
mkdir -p "$XDG_CONFIG_HOME"; cd "$S"
exec dbus-run-session -- bash -c '
  mutter --headless --wayland --no-x11 --virtual-monitor 1920x1080 --wayland-display wl-rec >mutter.log 2>&1 & m=$!
  for i in $(seq 50); do [ -S "$XDG_RUNTIME_DIR/wl-rec" ] && break; sleep .1; done
  WAYLAND_DISPLAY=wl-rec Xwayland :77 -shm -geometry 1920x1080 -ac -noreset >xw.log 2>&1 & x=$!
  for i in $(seq 50); do [ -S /tmp/.X11-unix/X77 ] && break; sleep .1; done
  export DISPLAY=:77; "$@"; c=$?; kill $x $m; exit $c' _ "$@"
