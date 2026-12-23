# Recording a real terminal

These run commands in a real terminal on a hidden display, so nothing on the
desktop is touched and no account name shows up. Linux only: `mutter`,
`Xwayland`, `gnome-terminal`, `wine`, `jq`, `ffmpeg`.

1. Make a work folder with a `demo/` folder in it, holding the files to show.
2. Write a plan next to these scripts, such as `pe.json`:
   `[{"cmd": "xxd -l 64 hello.exe", "wait": 1.4}, {"cmd": "wine hello.exe", "wait": 12}]`
3. `S=<work folder> ./session.sh bash "$PWD/clips.sh" pe` gives `<work folder>/pe.mkv`.
4. Crop to the terminal window and convert to mp4 in `public/videos/<slug>/art/`:
   `world.tsx`'s `Screen` expects 1726x950.

- `typist.py` presses keys in a real shell at a human pace and logs when each
  one happened. Use the log to line the clip up with the voice.
- `bin/ls` hides the account name in listings. Check every clip for it anyway,
  as well as the prompt and any paths.
- The first `wine` run is slow. `clips.sh` warms it up; don't skip that.
- Typing into a hex editor for a whole build is a bigger setup. The working
  version is `typing.sh`, `typist2.py`, `hexed.py` and `gen_typing.py` in
  `projects/handmade-exe/rec/`, time-mapped by `projects/handmade-exe/typing.tsx`.
