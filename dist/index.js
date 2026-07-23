const manifest = {"name":"Prevent Sleep"};
const API_VERSION = 2;
const internalAPIConnection = window.__DECKY_SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED_deckyLoaderAPIInit;
if (!internalAPIConnection) {
    throw new Error('[@decky/api]: Failed to connect to the loader as as the loader API was not initialized. This is likely a bug in Decky Loader.');
}
let api;
try {
    api = internalAPIConnection.connect(API_VERSION, manifest.name);
}
catch {
    api = internalAPIConnection.connect(1, manifest.name);
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version 1. Some features may not work.`);
}
if (api._version != API_VERSION) {
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version ${api._version}. Some features may not work.`);
}
const callable = api.callable;
const toaster = api.toaster;
const definePlugin = (fn) => {
    return (...args) => {
        return fn(...args);
    };
};

var DefaultContext = {
  color: undefined,
  size: undefined,
  className: undefined,
  style: undefined,
  attr: undefined
};
var IconContext = SP_REACT.createContext && /*#__PURE__*/SP_REACT.createContext(DefaultContext);

var _excluded = ["attr", "size", "title"];
function _objectWithoutProperties(e, t) { if (null == e) return {}; var o, r, i = _objectWithoutPropertiesLoose(e, t); if (Object.getOwnPropertySymbols) { var n = Object.getOwnPropertySymbols(e); for (r = 0; r < n.length; r++) o = n[r], -1 === t.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i[o] = e[o]); } return i; }
function _objectWithoutPropertiesLoose(r, e) { if (null == r) return {}; var t = {}; for (var n in r) if ({}.hasOwnProperty.call(r, n)) { if (-1 !== e.indexOf(n)) continue; t[n] = r[n]; } return t; }
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), true).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
function Tree2Element(tree) {
  return tree && tree.map((node, i) => /*#__PURE__*/SP_REACT.createElement(node.tag, _objectSpread({
    key: i
  }, node.attr), Tree2Element(node.child)));
}
function GenIcon(data) {
  return props => /*#__PURE__*/SP_REACT.createElement(IconBase, _extends({
    attr: _objectSpread({}, data.attr)
  }, props), Tree2Element(data.child));
}
function IconBase(props) {
  var elem = conf => {
    var attr = props.attr,
      size = props.size,
      title = props.title,
      svgProps = _objectWithoutProperties(props, _excluded);
    var computedSize = size || conf.size || "1em";
    var className;
    if (conf.className) className = conf.className;
    if (props.className) className = (className ? className + " " : "") + props.className;
    return /*#__PURE__*/SP_REACT.createElement("svg", _extends({
      stroke: "currentColor",
      fill: "currentColor",
      strokeWidth: "0"
    }, conf.attr, attr, svgProps, {
      className: className,
      style: _objectSpread(_objectSpread({
        color: props.color || conf.color
      }, conf.style), props.style),
      height: computedSize,
      width: computedSize,
      xmlns: "http://www.w3.org/2000/svg"
    }), title && /*#__PURE__*/SP_REACT.createElement("title", null, title), props.children);
  };
  return IconContext !== undefined ? /*#__PURE__*/SP_REACT.createElement(IconContext.Consumer, null, conf => elem(conf)) : elem(DefaultContext);
}

// THIS FILE IS AUTO GENERATED
function GiNightSleep (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M294.8 26.57L238 60.37l7.8 13.17L281 52.59 270.8 118l6.3 10.6L336 93.53l-7.8-13.17-37.3 22.14L301 37.12l-6.2-10.55zM147.1 60.55A224 224 0 0 0 32 256a224 224 0 0 0 224 224 224 224 0 0 0 214.9-161.2A208 208 0 0 1 320 384a208 208 0 0 1-208-208 208 208 0 0 1 35.1-115.45zm244.5 52.05l-6.9 16.5 44.1 18.4-68.3 35.9-5.5 13.2 73.7 30.8 6.9-16.5-46.7-19.5 68.3-35.9 5.5-13.2-71.1-29.7zm-115 64l-97.8 35 8.1 22.7 60.6-21.7-35.4 97.9 6.5 18.1L320 292.4l-8.1-22.7-64.2 23 35.4-97.9-6.5-18.2z"},"child":[]}]})(props);
}

// ---- backend bindings ----
const startBackend = callable("start_backend");
const stopBackend = callable("stop_backend");
const getEvent = callable("get_event");
const activeCount = callable("active_count");
const getSetting = callable("get_settings");
const setSetting = callable("set_settings");
const AUTO_ON = "auto_on";
// ---- shared state (module scope so it survives re-renders) ----
let manualOn = false; // manual toggle, never persisted (off after reboot)
let autoOn = false; // auto/app mode, persisted
let appActive = false; // at least one app currently requesting inhibit
let inhibited = false; // whether Steam timeouts are currently forced to "never"
// ---- Steam power-setting manipulation (ported from xfangfang/DeckyInhibitScreenSaver) ----
const findModule = (property) => {
    return DFL.findModuleChild((m) => {
        if (typeof m !== "object")
            return undefined;
        for (const prop in m) {
            try {
                if (m[prop][property])
                    return m[prop];
            }
            catch (e) {
                return undefined;
            }
        }
    });
};
const SystemSleep = findModule("InitiateSleep");
const SettingDef = {
    battery_idle: { field: 1, wireType: 5 },
    ac_idle: { field: 2, wireType: 5 },
    battery_suspend: { field: 3, wireType: 5 },
    ac_suspend: { field: 4, wireType: 5 },
};
const _updateSettings = async (data) => {
    await SteamClient.System.UpdateSettings(window.btoa(data));
};
let updateIdleSetting = _updateSettings;
let updateSuspendSetting = _updateSettings;
// Protobuf-encode one setting field. wireType 0 = int32, 5 = float. value 0 = disabled.
function genSettings(field, value) {
    const buf = [];
    let key = (field.field << 3) | field.wireType;
    do {
        let b = key & 0x7f;
        key >>>= 7;
        if (key)
            b |= 0x80;
        buf.push(b);
    } while (key);
    if (field.wireType === 0) {
        do {
            let b = value & 0x7f;
            value >>>= 7;
            if (value)
                b |= 0x80;
            buf.push(b);
        } while (value);
        return String.fromCharCode(...buf);
    }
    else if (field.wireType === 5) {
        const valueBytes = new Uint8Array(new Float32Array([value]).buffer);
        return String.fromCharCode(...buf, ...valueBytes);
    }
    else {
        throw new Error("Unsupported wire type");
    }
}
async function updateSetting(battery_idle, ac_idle, battery_suspend, ac_suspend) {
    const _battery_idle = genSettings(SettingDef.battery_idle, battery_idle);
    const _ac_idle = genSettings(SettingDef.ac_idle, ac_idle);
    const _battery_suspend = genSettings(SettingDef.battery_suspend, battery_suspend);
    const _ac_suspend = genSettings(SettingDef.ac_suspend, ac_suspend);
    await updateIdleSetting(_battery_idle + _ac_idle);
    await updateSuspendSetting(_battery_suspend + _ac_suspend);
}
// forced-suspend workaround (see xfangfang): after an app releases, the system can
// stay awake forever; a timer suspends it if there is no controller input.
let forcedSuspend;
let forcedSuspendTip;
let inputChanged = true;
function clearSuspendTimeout() {
    clearTimeout(forcedSuspend);
    clearTimeout(forcedSuspendTip);
}
function armForcedSuspend() {
    clearSuspendTimeout();
    inputChanged = false;
    forcedSuspend = setTimeout(() => {
        forcedSuspendTip = setTimeout(() => {
            try {
                SystemSleep?.InitiateSleep();
            }
            catch (e) {
                console.error("PreventSleep - InitiateSleep failed", e);
            }
        }, 5000);
        toaster.toast({
            title: "Prevent Sleep",
            body: "No input detected — suspending shortly.",
            duration: 5000,
            icon: SP_JSX.jsx(GiNightSleep, {}),
        });
    }, 450000);
}
// Bring Steam settings in line with the desired state.
async function applyInhibit(want, appDriven) {
    if (want === inhibited)
        return;
    inhibited = want;
    clearSuspendTimeout();
    try {
        if (want) {
            await updateSetting(0, 0, 0, 0); // never dim / never suspend
        }
        else {
            await updateSetting(300, 300, 600, 600); // restore defaults (5 min / 10 min)
            if (appDriven)
                armForcedSuspend();
        }
    }
    catch (e) {
        console.error("PreventSleep - updateSetting failed", e);
        inhibited = !want; // let a later refresh retry
    }
}
async function refresh(reason) {
    const want = manualOn || (autoOn && appActive);
    await applyInhibit(want, reason !== "manual");
}
function Content() {
    const [loaded, setLoaded] = SP_REACT.useState(false);
    const [manual, setManual] = SP_REACT.useState(manualOn);
    const [auto, setAuto] = SP_REACT.useState(autoOn);
    const [apps, setApps] = SP_REACT.useState(0);
    SP_REACT.useEffect(() => {
        (async () => {
            try {
                setApps(await activeCount());
            }
            catch {
                /* ignore */
            }
            setLoaded(true);
        })();
    }, []);
    const onManual = async (checked) => {
        manualOn = checked;
        setManual(checked);
        await refresh("manual");
    };
    const onAuto = async (checked) => {
        autoOn = checked;
        setAuto(checked);
        try {
            await setSetting(AUTO_ON, checked);
            if (checked)
                await startBackend();
            else
                await stopBackend();
        }
        catch (e) {
            console.error("PreventSleep - toggle auto failed", e);
        }
        if (!checked)
            appActive = false;
        await refresh("auto");
    };
    return (SP_JSX.jsxs(DFL.PanelSection, { title: "Prevent Sleep", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { bottomSeparator: "standard", checked: manual, disabled: !loaded, label: "Keep Awake", description: "Manually block dimming, screen-off and suspend until turned off.", onChange: onManual }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { bottomSeparator: "standard", checked: auto, disabled: !loaded, label: "Auto: keep awake for apps", description: "Stay awake automatically while a video app (VLC, Chrome, mpv\u2026) requests it.", onChange: onAuto }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Status", focusable: true, children: !loaded
                        ? "…"
                        : inhibited
                            ? "Awake (dim/sleep blocked)"
                            : "Normal (sleep allowed)" }) }), auto && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Apps requesting", focusable: true, padding: "none", children: String(apps) }) }))] }));
}
var index = definePlugin(() => {
    // ---- SteamClient version detection (ported from xfangfang) ----
    let controllerHandle = null;
    controllerHandle =
        SteamClient.Input.RegisterForControllerStateChanges &&
            SteamClient.Input.RegisterForControllerStateChanges((changes) => {
                if (inputChanged)
                    return;
                for (const inputs of changes) {
                    const { ulButtons, sLeftStickX, sLeftStickY, sRightStickX, sRightStickY } = inputs;
                    if (ulButtons != 0)
                        inputChanged = true;
                    if (Math.abs(sLeftStickX) > 5000 ||
                        Math.abs(sLeftStickY) > 5000 ||
                        Math.abs(sRightStickX) > 5000 ||
                        Math.abs(sRightStickY) > 5000) {
                        inputChanged = true;
                    }
                }
                if (inputChanged)
                    clearSuspendTimeout();
            });
    if (!controllerHandle) {
        controllerHandle = SteamClient.Input.RegisterForControllerInputMessages(() => {
            if (inputChanged)
                return;
            inputChanged = true;
            clearSuspendTimeout();
        });
    }
    let suspendHandle = null;
    suspendHandle =
        SteamClient.System.RegisterForOnSuspendRequest &&
            SteamClient.System.RegisterForOnSuspendRequest(clearSuspendTimeout);
    if (!suspendHandle) {
        suspendHandle = SteamClient.User.RegisterForPrepareForSystemSuspendProgress(clearSuspendTimeout);
        // SteamClient023 uses new suspend settings
        SettingDef.battery_suspend = { field: 24003, wireType: 0 };
        SettingDef.ac_suspend = { field: 24004, wireType: 0 };
        updateSuspendSetting = async (data) => {
            await SteamClient.Settings.SetSetting(window.btoa(data));
        };
    }
    // ---- poll the backend for app inhibit/uninhibit events ----
    const interval = setInterval(async () => {
        let event = [];
        try {
            event = await getEvent();
        }
        catch {
            return;
        }
        if (!event || event.length === 0)
            return;
        for (const e of event) {
            if (e.type === "Inhibit") {
                appActive = true;
            }
            else if (e.type === "UnInhibit") {
                appActive = false;
            }
        }
        await refresh("event");
    }, 1000);
    // ---- restore persisted auto mode ----
    setTimeout(async () => {
        try {
            const stored = await getSetting(AUTO_ON, false);
            if (stored) {
                autoOn = true;
                await startBackend();
            }
        }
        catch (e) {
            console.error("PreventSleep - init failed", e);
        }
    }, 0);
    return {
        name: "Prevent Sleep",
        titleView: SP_JSX.jsx("div", { className: DFL.staticClasses.Title, children: "Prevent Sleep" }),
        content: SP_JSX.jsx(Content, {}),
        icon: SP_JSX.jsx(GiNightSleep, {}),
        onDismount() {
            if (interval)
                clearInterval(interval);
            try {
                controllerHandle?.unregister();
                suspendHandle?.unregister();
            }
            catch (e) {
                /* ignore */
            }
            // Never leave the Deck permanently awake if the plugin unloads.
            setTimeout(async () => {
                try {
                    await updateSetting(300, 300, 600, 600);
                }
                catch (e) {
                    /* ignore */
                }
            }, 0);
        },
    };
});

export { index as default };
//# sourceMappingURL=index.js.map
