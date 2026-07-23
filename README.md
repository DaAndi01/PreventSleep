# Prevent Sleep

A tiny [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) plugin for
the Steam Deck. From the quick-access menu it keeps the Deck **awake**:

- no automatic **sleep / suspend**
- no screen **dimming**
- no screen **turning off** on idle

Similar to the "Prevent sleep" switch in the Bazzite (KDE) desktop battery menu,
but available directly in Gaming Mode.

## Two ways to stay awake

- **Keep Awake** — a manual toggle. While on, the Deck never dims, blanks or
  suspends. *Not* persisted: after a reboot or plugin reload it starts **off**.
- **Auto: keep awake for apps** — while on, the Deck stays awake automatically
  whenever a video app asks it to (VLC, Chrome/Chromium, mpv, wiliwili, …), and
  returns to normal power behaviour once the app stops asking. This toggle *is*
  persisted across reboots.

## How it works

Prevent Sleep does **not** hold a systemd inhibitor. In Gaming Mode the idle
chain (dim → screen-off → suspend) is driven by Steam itself, so the plugin keeps
the Deck awake by temporarily setting **Steam's own idle/suspend timeouts to
"never"** and restoring the defaults afterwards. This is the same technique used
by [xfangfang/DeckyInhibitScreenSaver](https://github.com/xfangfang/DeckyInhibitScreenSaver),
which this plugin's frontend is ported from.

- **Frontend (`src/index.tsx`)** protobuf-encodes the power settings and applies
  them through `SteamClient.System.UpdateSettings`: idle/suspend → `0` (never)
  while keep-awake is wanted, back to `300 s / 600 s` when it is not. It handles
  both SteamClient API generations (older `UpdateSettings`, newer
  `Settings.SetSetting`).
- **Auto-mode backend (`main.py`)** registers D-Bus *session* services that
  impersonate the standard screensaver/power interfaces —
  `org.freedesktop.ScreenSaver`, `org.freedesktop.PowerManagement.Inhibit` and
  `org.gnome.SessionManager` — so ordinary video apps' "inhibit screensaver"
  calls land on us. Each `Inhibit`/`UnInhibit` becomes an event; the frontend
  polls it once a second and forces or releases the timeout override. Steam's own
  constant inhibits are ignored, and apps that crash without releasing are
  detected by checking whether their bus connection still exists.
- **Never stuck awake:** after an app releases in auto mode, a watchdog suspends
  the Deck if there is no controller input for a while; on plugin unload the
  default timeouts are always restored.

Because everything runs as the normal Deck user over the session bus, the plugin
needs **no root** (`flags: []`). `dbus-next` (and its vendored `x` = renamed
stdlib `xml`) are bundled under `py_modules/`, which decky-loader adds to
`sys.path` automatically.

## Building

Requires Node + pnpm.

```bash
pnpm install
pnpm run build   # produces dist/index.js
```

## Install on the Deck

`dist/index.js` is committed, so no build step is needed on the Deck. The plugin
folder must contain `plugin.json`, `main.py`, `dist/` and `py_modules/`.

**Option A — download the ZIP** (no git needed):

<https://github.com/DaAndi01/PreventSleep/archive/refs/heads/main.zip>

Extract it and copy the folder to `~/homebrew/plugins/Prevent Sleep` on the Deck
(the extracted folder is named `PreventSleep-main` — rename it), then restart the
loader:

```bash
sudo systemctl restart plugin_loader
```

**Option B — git clone:**

```bash
cd ~/homebrew/plugins
sudo git clone https://github.com/DaAndi01/PreventSleep.git "Prevent Sleep"
sudo systemctl restart plugin_loader
```
