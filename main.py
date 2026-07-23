import os
import json
import queue
from os import path

# The decky plugin module is provided by decky-loader at runtime.
import decky

logger = decky.logger

# --- small JSON settings helper (decky's recommended settings dir) ---
SETTINGS_PATH = path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "preventsleep.json")


def _read_settings():
    try:
        with open(SETTINGS_PATH) as fh:
            return json.load(fh)
    except (FileNotFoundError, ValueError):
        return {}
    except Exception as err:
        logger.error("Failed reading settings: %s", err)
        return {}


def _get_setting(key, default=None):
    return _read_settings().get(key, default)


def _set_setting(key, value):
    data = _read_settings()
    data[key] = value
    os.makedirs(decky.DECKY_PLUGIN_SETTINGS_DIR, exist_ok=True)
    with open(SETTINGS_PATH, "w") as fh:
        json.dump(data, fh)


# --- session bus environment (dbus_next needs to find the user session bus) ---
def _setup_environ():
    uid = os.getuid()
    os.environ.setdefault("XDG_RUNTIME_DIR", f"/run/user/{uid}")
    os.environ.setdefault("DBUS_SESSION_BUS_ADDRESS", f"unix:path=/run/user/{uid}/bus")


_setup_environ()

# dbus_next (and its vendored `x` = renamed stdlib xml) are bundled in py_modules,
# which decky-loader adds to sys.path automatically.
from dbus_next.aio import MessageBus
from dbus_next import Message, MessageType
from dbus_next.service import ServiceInterface, method

bus = None
event_queue = queue.Queue()


class AppRequest:
    def __init__(self, sender, cookie, application, reason):
        self.sender = sender
        self.cookie = cookie
        self.application = application
        self.reason = reason

    async def is_connected(self):
        global bus
        message = Message(
            destination="org.freedesktop.DBus",
            path="/org/freedesktop/DBus",
            interface="org.freedesktop.DBus",
            member="GetConnectionUnixProcessID",
            signature="s",
            body=[self.sender],
        )
        reply = await bus.call(message)
        return reply.message_type != MessageType.ERROR


class BaseInterface(ServiceInterface):
    # Steam itself constantly inhibits; ignore it or we would never suspend.
    ignore_application = ["Steam", "./steamwebhelper"]
    request_map = {}
    cookie = 0

    def __init__(self, service):
        super().__init__(service)

    async def _inhibit_impl(self, application, reason):
        if application in BaseInterface.ignore_application:
            return 0
        logger.info("Inhibit from application=%s reason=%s", application, reason)
        event_queue.put({"type": "Inhibit"})
        sender = ServiceInterface.last_msg.sender
        BaseInterface.cookie += 1
        BaseInterface.request_map[BaseInterface.cookie] = AppRequest(
            sender, BaseInterface.cookie, application, reason
        )
        return BaseInterface.cookie

    async def _un_inhibit_impl(self, cookie):
        if cookie == 0:
            return
        logger.info("UnInhibit cookie=%s", cookie)
        if BaseInterface.request_map.pop(cookie, None) is None:
            logger.info("cannot find cookie=%s", cookie)
        if len(BaseInterface.request_map) == 0:
            event_queue.put({"type": "UnInhibit"})


class InhibitInterface(BaseInterface):
    def __init__(self):
        super().__init__("org.freedesktop.ScreenSaver")

    @method()
    async def Inhibit(self, application: "s", reason: "s") -> "u":
        return await self._inhibit_impl(application, reason)

    @method()
    async def UnInhibit(self, cookie: "u"):
        return await self._un_inhibit_impl(cookie)


class PMInhibitInterface(BaseInterface):
    def __init__(self):
        super().__init__("org.freedesktop.PowerManagement.Inhibit")

    @method()
    async def Inhibit(self, application: "s", reason: "s") -> "u":
        return await self._inhibit_impl(application, reason)

    @method()
    async def UnInhibit(self, cookie: "u"):
        return await self._un_inhibit_impl(cookie)


class GnomeInterface(BaseInterface):
    def __init__(self):
        super().__init__("org.gnome.SessionManager")

    @method()
    async def Inhibit(self, application: "s", xid: "u", reason: "s", flags: "u") -> "u":
        return await self._inhibit_impl(application, reason)

    @method()
    async def Uninhibit(self, cookie: "u"):
        return await self._un_inhibit_impl(cookie)


async def stop_dbus():
    global bus
    try:
        if bus is not None:
            bus.disconnect()
        bus = None
    except Exception as e:
        logger.info("stop_dbus error: %s", e)


async def start_dbus():
    global bus
    await stop_dbus()
    try:
        bus = await MessageBus().connect()
        interface = InhibitInterface()
        pm_interface = PMInhibitInterface()
        gnome_interface = GnomeInterface()
        bus.export("/ScreenSaver", interface)  # vlc
        bus.export("/org/freedesktop/ScreenSaver", interface)  # chrome
        bus.export("/org/freedesktop/PowerManagement/Inhibit", pm_interface)  # wiliwili
        bus.export("/org/gnome/SessionManager", gnome_interface)  # mpv + mpv_inhibit_gnome
        await bus.request_name("org.freedesktop.PowerManagement")
        await bus.request_name("org.freedesktop.ScreenSaver")
        await bus.request_name("org.gnome.SessionManager")
        logger.info("D-Bus screensaver services registered.")
    except Exception as e:
        logger.error("start_dbus error: %s", e)
        bus = None


class Plugin:
    async def start_backend(self):
        logger.info("Start backend (D-Bus screensaver services)")
        await start_dbus()
        return bus is not None

    async def stop_backend(self):
        logger.info("Stop backend")
        await stop_dbus()
        BaseInterface.request_map.clear()
        with event_queue.mutex:
            event_queue.queue.clear()
        return True

    async def is_running(self):
        return bus is not None

    async def get_event(self):
        global bus
        if bus is None:
            return []
        res = []
        while not event_queue.empty():
            try:
                res.append(event_queue.get_nowait())
            except queue.Empty:
                continue
        if len(res) > 0:
            return res
        # Detect apps that vanished without calling UnInhibit (crash / closed).
        cookies = list(BaseInterface.request_map.keys())
        clear = False
        for c in cookies:
            try:
                connected = await BaseInterface.request_map[c].is_connected()
            except Exception:
                connected = False
            if not connected:
                BaseInterface.request_map.pop(c, None)
                clear = True
        if clear and len(BaseInterface.request_map) == 0:
            return [{"type": "UnInhibit"}]
        return []

    async def active_count(self):
        return len(BaseInterface.request_map)

    async def get_settings(self, key, defaults):
        return _get_setting(key, defaults)

    async def set_settings(self, key, value):
        _set_setting(key, value)
        return True

    async def _main(self):
        logger.info("Prevent Sleep loaded. euid=%s", os.geteuid())
        # Auto-start the D-Bus services if the user left auto mode enabled.
        if _get_setting("auto_on", False):
            await start_dbus()

    async def _unload(self):
        logger.info("Prevent Sleep unloading.")
        await stop_dbus()

    async def _uninstall(self):
        await stop_dbus()
