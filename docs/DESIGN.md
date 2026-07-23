# Prevent Sleep — Design

Date: 2026-07-23 (v2.0.0)

## Goal

A Decky plugin that keeps the Steam Deck awake in Gaming Mode — no auto
sleep/suspend, no screen dimming, no screen-off — both on demand and
automatically while a media app is playing. Equivalent to the Bazzite (KDE)
desktop "Prevent sleep" switch, plus the "don't sleep during video" behaviour of
desktop screensaver inhibition.

## Decisions

- **Two controls:**
  - *Keep Awake* — manual on/off, **not** persisted (always off after reboot).
  - *Auto: keep awake for apps* — persisted; keeps the Deck awake only while a
    video app requests it.
- **Scope:** sleep + dimming + screen-off.
- **No root** (`flags: []`) — everything runs as the Deck user over the session
  bus and through the Steam frontend.

## Why not systemd-inhibit

v1.0.0 held a `systemd-inhibit --what=idle:sleep …` lock. On real hardware that
does **not** reliably stop Gaming-Mode dimming/screen-off, because in Gaming Mode
the idle chain is driven by Steam/gamescope, not purely by logind. v2.0.0 instead
drives Steam's own power settings, which is what actually controls the behaviour
in Gaming Mode.

## Mechanism

Ported from
[xfangfang/DeckyInhibitScreenSaver](https://github.com/xfangfang/DeckyInhibitScreenSaver).

### Keeping awake (frontend, `src/index.tsx`)

- Steam stores idle/suspend timeouts as protobuf fields. The frontend encodes
  them by hand (`genSettings`) and pushes them via
  `SteamClient.System.UpdateSettings` (older API) / `SteamClient.Settings.SetSetting`
  (newer "SteamClient023" API — detected at runtime).
- Wanted awake → idle/suspend set to `0` (never). Not wanted → restored to
  `300 s` idle / `600 s` suspend (Steam defaults).
- `refresh()` computes `want = manualOn || (autoOn && appActive)` and only writes
  when the desired state changes (`applyInhibit` guards on the current state).
- **Forced-suspend watchdog:** after an app releases (auto mode), the system can
  otherwise stay awake forever. A ~7.5 min timer fires; if no controller input
  arrived meanwhile it warns and then `InitiateSleep()`s. Controller-state and
  suspend-request handlers cancel/reset it.
- On dismount the default timeouts are always restored, so unloading the plugin
  can never leave the Deck permanently awake.

### App detection (backend, `main.py`)

- Registers D-Bus **session** services impersonating the standard inhibit
  interfaces so unmodified media apps talk to us:
  - `org.freedesktop.ScreenSaver` at `/ScreenSaver` (VLC) and
    `/org/freedesktop/ScreenSaver` (Chrome/Chromium)
  - `org.freedesktop.PowerManagement.Inhibit` (wiliwili)
  - `org.gnome.SessionManager` (mpv + `mpv_inhibit_gnome`)
- Each `Inhibit`/`UnInhibit` pushes a `{"type": …}` event onto a queue; the
  frontend polls `get_event()` every second and refreshes. `active_count()` backs
  the "Apps requesting" readout.
- **Steam self-inhibit ignored:** `Steam` / `./steamwebhelper` senders are
  dropped, otherwise the Deck would never sleep.
- **Crash safety:** apps that exit without `UnInhibit` are reaped in `get_event`
  by asking the bus for each requester's PID; if gone, the cookie is dropped and
  an `UnInhibit` is synthesised once the map empties.
- Auto mode is persisted in `preventsleep.json` (`DECKY_PLUGIN_SETTINGS_DIR`);
  `_main` restarts the D-Bus services if it was left on. `_unload`/`_uninstall`
  disconnect the bus.

## Stack

`@decky/api` + `@decky/ui`, `@decky/rollup`, React 19, TypeScript 5 — same as the
modernised [[tunneldeck-fork]]. `@types/react-router@5.1.20` is a required
devDependency or `@rollup/plugin-typescript` fails with a misleading TS6053.
`dbus-next` and its vendored `x` (renamed stdlib `xml`) ship under `py_modules/`.

## Verification

- Build (`pnpm run build`) + typecheck on the build host — clean.
- `python -m py_compile main.py` — clean.
- **On-device only:** whether the Deck actually stays awake, whether each media
  app's inhibit is caught, and whether the forced-suspend watchdog behaves.
  Cannot be exercised on the build host.
