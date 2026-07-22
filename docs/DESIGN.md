# Prevent Sleep — Design

Date: 2026-07-22

## Goal

A Decky plugin with a single toggle that keeps the Steam Deck awake in Gaming
Mode: no auto sleep/suspend, no screen dimming, no screen-off. Equivalent to the
Bazzite (KDE) desktop "Prevent sleep" switch.

## Decisions

- **Simple on/off toggle** (no auto-timeout).
- **Scope:** sleep + dimming + screen-off.
- **Persistence:** always OFF after reboot/reload (state not saved).

## Mechanism

Hold a logind inhibitor lock via a backend subprocess:

```
systemd-inhibit --what=idle:sleep:handle-lid-switch --who=PreventSleepDecky \
  --why=User requested keep-awake --mode=block sleep infinity
```

- Enable = spawn the process (the child `sleep infinity` holds the lock).
- Disable = terminate the process (releases the lock).
- `is_enabled` = process alive OR a stray `PreventSleepDecky` process exists.
- `_main` starts disabled and kills any stray inhibitor; `_unload`/`_uninstall`
  release the lock. No state is persisted → always off after reboot.

The `--who` tag is space-free so `pgrep -f` / `pkill -f` can find/clean our own
process across reloads.

## Known caveat

In Gaming Mode the screen dim/off is partly gamescope/Steam driven. The `idle`
inhibitor should suppress it (same mechanism the desktop uses), but this can only
be confirmed on real hardware. Fallback if needed: a periodic keep-alive that
resets the idle timer.

## Stack

Same as the modernised TunnelDeck fork: `@decky/api` + `@decky/ui`,
`@decky/rollup`, React 19, TypeScript 5. Flag `["root"]` (the loader matches the
exact string `"root"`; the template's `"_root"` is a disabled marker and runs
unprivileged) so the process runs as root and logind grants the block inhibitor
without a PolicyKit prompt. `@types/react-router@5.1.20` is a required
devDependency or `@rollup/plugin-typescript` fails with a misleading TS6053.

## Verification

- Build (`pnpm run build`) + typecheck on the build host.
- `python -m py_compile main.py` (syntax).
- Runtime (does the Deck actually stay awake / not dim) verified on-device by the
  maintainer — cannot be exercised on the build host.
