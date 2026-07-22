# Prevent Sleep

A tiny [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) plugin for
the Steam Deck. One toggle in the quick-access menu keeps the Deck **awake**:

- no automatic **sleep / suspend**
- no screen **dimming**
- no screen **turning off** on idle

Similar to the "Prevent sleep" switch in the Bazzite (KDE) desktop battery menu,
but available directly in Gaming Mode.

## How it works

While the toggle is on, the backend holds a **systemd-inhibit** lock:

```
systemd-inhibit --what=idle:sleep:handle-lid-switch --mode=block sleep infinity
```

- `sleep` blocks automatic suspend
- `idle` blocks the idle chain (screen dim / screen-off)
- `handle-lid-switch` is harmless on the Deck (no lid)

Turning the toggle off releases the lock. The state is **not** persisted: after a
reboot or a plugin reload, Prevent Sleep always starts **off**, and the backend
cleans up any lock on unload/uninstall so nothing leaks.

> Note: In Gaming Mode the screen dim/off can also be driven by gamescope/Steam.
> The `idle` inhibitor should cover it; if a future SteamOS build dims anyway, a
> periodic keep-alive fallback can be added.

## Building

Requires Node + pnpm.

```bash
pnpm install
pnpm run build   # produces dist/index.js
```

Then copy the plugin folder to `~/homebrew/plugins/Prevent Sleep` on the Deck
(the folder must contain `plugin.json`, `main.py`, and `dist/`).

## Install on the Deck

```bash
cd ~/homebrew/plugins
sudo git clone https://github.com/DaAndi01/PreventSleep.git "Prevent Sleep"
sudo systemctl restart plugin_loader
```

`dist/index.js` is committed, so no build step is needed on the Deck.
