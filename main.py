import subprocess
import os

# The decky plugin module is provided by decky-loader at runtime.
import decky

logger = decky.logger

# A distinctive, space-free tag so we can find/kill our own inhibitor process
# with pgrep/pkill -f, even across a plugin reload.
WHO = "PreventSleepDecky"

# Hold a logind inhibitor lock. As long as this process lives the lock is held:
#   idle              -> stops the idle chain (screen dim / screen-off)
#   sleep             -> stops automatic suspend
#   handle-lid-switch -> stops lid-triggered actions (harmless on the Deck)
INHIBIT_CMD = [
    "systemd-inhibit",
    "--what=idle:sleep:handle-lid-switch",
    "--who=" + WHO,
    "--why=User requested keep-awake",
    "--mode=block",
    "sleep", "infinity",
]


def _clean_env():
    """Environment for child processes with Decky's PyInstaller library path removed.

    Decky's backend is a PyInstaller bundle that sets LD_LIBRARY_PATH to its own
    (older) bundled libraries. System binaries like `systemd-inhibit` inherit it
    and then fail to load system libs (e.g. "OPENSSL_3.4.0 not found"). PyInstaller
    saves the pre-bundle value in LD_LIBRARY_PATH_ORIG; restore it (or drop the var)
    so children use the system libraries.
    """
    env = dict(os.environ)
    orig = env.get("LD_LIBRARY_PATH_ORIG")
    if orig is not None:
        env["LD_LIBRARY_PATH"] = orig
    else:
        env.pop("LD_LIBRARY_PATH", None)
    return env


def _whoami():
    try:
        return subprocess.run(["id", "-un"], capture_output=True, text=True,
                              env=_clean_env()).stdout.strip()
    except Exception:
        return "?"


def _stray_inhibitor_running():
    """True if a PreventSleep inhibitor process exists (e.g. leaked before reload)."""
    try:
        return subprocess.run(["pgrep", "-f", WHO], capture_output=True,
                              env=_clean_env()).returncode == 0
    except Exception as err:
        logger.error("pgrep check failed: %s", err)
        return False


def _kill_stray_inhibitors():
    try:
        subprocess.run(["pkill", "-f", WHO], capture_output=True, env=_clean_env())
    except Exception as err:
        logger.error("pkill cleanup failed: %s", err)


class Plugin:
    _proc = None       # subprocess.Popen holding the inhibitor, or None.
    _last_error = ""   # DIAGNOSTIC: reason the last enable() failed, if any.

    # region lifecycle
    async def _main(self):
        self._proc = None
        self._last_error = ""
        _kill_stray_inhibitors()
        logger.info("Prevent Sleep loaded (disabled). euid=%s user=%s", os.geteuid(), _whoami())

    async def _unload(self):
        logger.info("Prevent Sleep unloading - releasing inhibitor.")
        await self.disable()

    async def _uninstall(self):
        logger.info("Prevent Sleep uninstalling - releasing inhibitor.")
        await self.disable()

    # endregion

    # region public API
    async def is_enabled(self):
        alive = self._proc is not None and self._proc.poll() is None
        return alive or _stray_inhibitor_running()

    # DIAGNOSTIC status: state + why the last enable failed + runtime identity.
    async def status(self):
        return {
            "enabled": await self.is_enabled(),
            "error": self._last_error,
            "euid": os.geteuid(),
            "user": _whoami(),
        }

    async def enable(self):
        if await self.is_enabled():
            logger.info("enable() called but inhibitor already active.")
            return True

        self._last_error = ""
        try:
            self._proc = subprocess.Popen(
                INHIBIT_CMD,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.PIPE,
                text=True,
                env=_clean_env(),
            )
        except FileNotFoundError as err:
            self._last_error = f"binary not found: {err}"
            logger.error(self._last_error)
            self._proc = None
            return False
        except Exception as err:
            self._last_error = f"spawn failed: {err!r}"
            logger.error(self._last_error)
            self._proc = None
            return False

        # If it survives ~0.7s the lock is held. If it exits, capture WHY.
        try:
            rc = self._proc.wait(timeout=0.7)
        except subprocess.TimeoutExpired:
            logger.info("Prevent Sleep ENABLED (euid=%s user=%s).", os.geteuid(), _whoami())
            return True

        stderr_out = ""
        try:
            stderr_out = (self._proc.stderr.read() or "").strip() if self._proc.stderr else ""
        except Exception:
            pass
        self._last_error = f"exited rc={rc} euid={os.geteuid()} user={_whoami()} stderr={stderr_out}"
        logger.error("Inhibitor exited early: %s", self._last_error)
        self._proc = None
        return False

    async def disable(self):
        if self._proc is not None and self._proc.poll() is None:
            try:
                self._proc.terminate()
                try:
                    self._proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    self._proc.kill()
            except Exception as err:
                logger.error("Failed to terminate inhibitor: %s", err)
        self._proc = None

        if _stray_inhibitor_running():
            _kill_stray_inhibitors()

        logger.info("Prevent Sleep DISABLED (inhibitor released).")
        return True

    async def toggle(self):
        if await self.is_enabled():
            await self.disable()
            return False
        return await self.enable()

    # endregion
