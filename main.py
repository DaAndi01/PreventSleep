import subprocess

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


def _stray_inhibitor_running():
    """True if a PreventSleep inhibitor process exists (e.g. leaked before reload)."""
    try:
        return subprocess.run(["pgrep", "-f", WHO], capture_output=True).returncode == 0
    except Exception as err:
        logger.error("pgrep check failed: %s", err)
        return False


def _kill_stray_inhibitors():
    try:
        subprocess.run(["pkill", "-f", WHO], capture_output=True)
    except Exception as err:
        logger.error("pkill cleanup failed: %s", err)


class Plugin:
    _proc = None  # subprocess.Popen holding the inhibitor, or None.

    # region lifecycle
    async def _main(self):
        # Always start disabled after a (re)load / reboot. Clean up anything stray.
        self._proc = None
        _kill_stray_inhibitors()
        logger.info("Prevent Sleep loaded (disabled).")

    async def _unload(self):
        logger.info("Prevent Sleep unloading - releasing inhibitor.")
        await self.disable()

    async def _uninstall(self):
        logger.info("Prevent Sleep uninstalling - releasing inhibitor.")
        await self.disable()

    # endregion

    # region public API
    # Whether the keep-awake lock is currently held.
    async def is_enabled(self):
        alive = self._proc is not None and self._proc.poll() is None
        return alive or _stray_inhibitor_running()

    # Acquire the keep-awake lock. Idempotent.
    async def enable(self):
        if await self.is_enabled():
            logger.info("enable() called but inhibitor already active.")
            return True
        try:
            self._proc = subprocess.Popen(
                INHIBIT_CMD,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        except FileNotFoundError:
            logger.error("systemd-inhibit not found - cannot prevent sleep.")
            self._proc = None
            return False
        except Exception as err:
            logger.error("Failed to start inhibitor: %s", err)
            self._proc = None
            return False

        # Give it a moment; if it died immediately, report failure.
        try:
            self._proc.wait(timeout=0.5)
            logger.error("Inhibitor process exited immediately (rc=%s).", self._proc.returncode)
            self._proc = None
            return False
        except subprocess.TimeoutExpired:
            pass  # Still running - good.

        logger.info("Prevent Sleep ENABLED (inhibitor held).")
        return True

    # Release the keep-awake lock. Idempotent.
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

        # Belt and suspenders: remove any leaked inhibitor from an earlier run.
        if _stray_inhibitor_running():
            _kill_stray_inhibitors()

        logger.info("Prevent Sleep DISABLED (inhibitor released).")
        return True

    # Toggle and return the new state (True = keep-awake active).
    async def toggle(self):
        if await self.is_enabled():
            await self.disable()
            return False
        return await self.enable()

    # endregion
