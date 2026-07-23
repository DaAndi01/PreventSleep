import {
  PanelSection,
  PanelSectionRow,
  ToggleField,
  Field,
  staticClasses,
  findModuleChild,
  Module,
} from "@decky/ui";
import { callable, definePlugin, toaster } from "@decky/api";
import { useEffect, useState } from "react";
import { GiNightSleep } from "react-icons/gi";

// SteamClient is a global provided by the gamescope/Steam frontend.
declare const SteamClient: any;

// ---- backend bindings ----
const startBackend = callable<[], boolean>("start_backend");
const stopBackend = callable<[], boolean>("stop_backend");
const getEvent = callable<[], { type: string }[]>("get_event");
const activeCount = callable<[], number>("active_count");
const getSetting = callable<[key: string, defaults: any], any>("get_settings");
const setSetting = callable<[key: string, value: any], boolean>("set_settings");

const AUTO_ON = "auto_on";

// ---- shared state (module scope so it survives re-renders) ----
let manualOn = false; // manual toggle, never persisted (off after reboot)
let autoOn = false; // auto/app mode, persisted
let appActive = false; // at least one app currently requesting inhibit
let inhibited = false; // whether Steam timeouts are currently forced to "never"

// ---- Steam power-setting manipulation (ported from xfangfang/DeckyInhibitScreenSaver) ----
const findModule = (property: string) => {
  return findModuleChild((m: Module) => {
    if (typeof m !== "object") return undefined;
    for (const prop in m) {
      try {
        if (m[prop][property]) return m[prop];
      } catch (e) {
        return undefined;
      }
    }
  });
};
const SystemSleep: any = findModule("InitiateSleep");

const SettingDef = {
  battery_idle: { field: 1, wireType: 5 },
  ac_idle: { field: 2, wireType: 5 },
  battery_suspend: { field: 3, wireType: 5 },
  ac_suspend: { field: 4, wireType: 5 },
};

const _updateSettings = async (data: string) => {
  await SteamClient.System.UpdateSettings(window.btoa(data));
};
let updateIdleSetting = _updateSettings;
let updateSuspendSetting = _updateSettings;

// Protobuf-encode one setting field. wireType 0 = int32, 5 = float. value 0 = disabled.
function genSettings(field: { field: number; wireType: number }, value: number) {
  const buf: number[] = [];
  let key = (field.field << 3) | field.wireType;
  do {
    let b = key & 0x7f;
    key >>>= 7;
    if (key) b |= 0x80;
    buf.push(b);
  } while (key);

  if (field.wireType === 0) {
    do {
      let b = value & 0x7f;
      value >>>= 7;
      if (value) b |= 0x80;
      buf.push(b);
    } while (value);
    return String.fromCharCode(...buf);
  } else if (field.wireType === 5) {
    const valueBytes = new Uint8Array(new Float32Array([value]).buffer);
    return String.fromCharCode(...buf, ...valueBytes);
  } else {
    throw new Error("Unsupported wire type");
  }
}

async function updateSetting(
  battery_idle: number,
  ac_idle: number,
  battery_suspend: number,
  ac_suspend: number,
) {
  const _battery_idle = genSettings(SettingDef.battery_idle, battery_idle);
  const _ac_idle = genSettings(SettingDef.ac_idle, ac_idle);
  const _battery_suspend = genSettings(SettingDef.battery_suspend, battery_suspend);
  const _ac_suspend = genSettings(SettingDef.ac_suspend, ac_suspend);
  await updateIdleSetting(_battery_idle + _ac_idle);
  await updateSuspendSetting(_battery_suspend + _ac_suspend);
}

// forced-suspend workaround (see xfangfang): after an app releases, the system can
// stay awake forever; a timer suspends it if there is no controller input.
let forcedSuspend: any;
let forcedSuspendTip: any;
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
      } catch (e) {
        console.error("PreventSleep - InitiateSleep failed", e);
      }
    }, 5_000);
    toaster.toast({
      title: "Prevent Sleep",
      body: "No input detected — suspending shortly.",
      duration: 5_000,
      icon: <GiNightSleep />,
    });
  }, 450_000);
}

// Bring Steam settings in line with the desired state.
async function applyInhibit(want: boolean, appDriven: boolean) {
  if (want === inhibited) return;
  inhibited = want;
  clearSuspendTimeout();
  try {
    if (want) {
      await updateSetting(0, 0, 0, 0); // never dim / never suspend
    } else {
      await updateSetting(300, 300, 600, 600); // restore defaults (5 min / 10 min)
      if (appDriven) armForcedSuspend();
    }
  } catch (e) {
    console.error("PreventSleep - updateSetting failed", e);
    inhibited = !want; // let a later refresh retry
  }
}

async function refresh(reason: "manual" | "auto" | "event") {
  const want = manualOn || (autoOn && appActive);
  await applyInhibit(want, reason !== "manual");
}

function Content() {
  const [loaded, setLoaded] = useState(false);
  const [manual, setManual] = useState(manualOn);
  const [auto, setAuto] = useState(autoOn);
  const [apps, setApps] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        setApps(await activeCount());
      } catch {
        /* ignore */
      }
      setLoaded(true);
    })();
  }, []);

  const onManual = async (checked: boolean) => {
    manualOn = checked;
    setManual(checked);
    await refresh("manual");
  };

  const onAuto = async (checked: boolean) => {
    autoOn = checked;
    setAuto(checked);
    try {
      await setSetting(AUTO_ON, checked);
      if (checked) await startBackend();
      else await stopBackend();
    } catch (e) {
      console.error("PreventSleep - toggle auto failed", e);
    }
    if (!checked) appActive = false;
    await refresh("auto");
  };

  return (
    <PanelSection title="Prevent Sleep">
      <PanelSectionRow>
        <ToggleField
          bottomSeparator="standard"
          checked={manual}
          disabled={!loaded}
          label="Keep Awake"
          description="Manually block dimming, screen-off and suspend until turned off."
          onChange={onManual}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField
          bottomSeparator="standard"
          checked={auto}
          disabled={!loaded}
          label="Auto: keep awake for apps"
          description="Stay awake automatically while a video app (VLC, Chrome, mpv…) requests it."
          onChange={onAuto}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="Status" focusable={true}>
          {!loaded
            ? "…"
            : inhibited
            ? "Awake (dim/sleep blocked)"
            : "Normal (sleep allowed)"}
        </Field>
      </PanelSectionRow>
      {auto && (
        <PanelSectionRow>
          <Field label="Apps requesting" focusable={true} padding="none">
            {String(apps)}
          </Field>
        </PanelSectionRow>
      )}
    </PanelSection>
  );
}

export default definePlugin(() => {
  // ---- SteamClient version detection (ported from xfangfang) ----
  let controllerHandle: any = null;
  controllerHandle =
    SteamClient.Input.RegisterForControllerStateChanges &&
    SteamClient.Input.RegisterForControllerStateChanges((changes: any[]) => {
      if (inputChanged) return;
      for (const inputs of changes) {
        const { ulButtons, sLeftStickX, sLeftStickY, sRightStickX, sRightStickY } = inputs;
        if (ulButtons != 0) inputChanged = true;
        if (
          Math.abs(sLeftStickX) > 5000 ||
          Math.abs(sLeftStickY) > 5000 ||
          Math.abs(sRightStickX) > 5000 ||
          Math.abs(sRightStickY) > 5000
        ) {
          inputChanged = true;
        }
      }
      if (inputChanged) clearSuspendTimeout();
    });
  if (!controllerHandle) {
    controllerHandle = SteamClient.Input.RegisterForControllerInputMessages(() => {
      if (inputChanged) return;
      inputChanged = true;
      clearSuspendTimeout();
    });
  }

  let suspendHandle: any = null;
  suspendHandle =
    SteamClient.System.RegisterForOnSuspendRequest &&
    SteamClient.System.RegisterForOnSuspendRequest(clearSuspendTimeout);
  if (!suspendHandle) {
    suspendHandle = SteamClient.User.RegisterForPrepareForSystemSuspendProgress(clearSuspendTimeout);
    // SteamClient023 uses new suspend settings
    SettingDef.battery_suspend = { field: 24003, wireType: 0 };
    SettingDef.ac_suspend = { field: 24004, wireType: 0 };
    updateSuspendSetting = async (data: string) => {
      await SteamClient.Settings.SetSetting(window.btoa(data));
    };
  }

  // ---- poll the backend for app inhibit/uninhibit events ----
  const interval = setInterval(async () => {
    let event: { type: string }[] = [];
    try {
      event = await getEvent();
    } catch {
      return;
    }
    if (!event || event.length === 0) return;
    for (const e of event) {
      if (e.type === "Inhibit") {
        appActive = true;
      } else if (e.type === "UnInhibit") {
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
    } catch (e) {
      console.error("PreventSleep - init failed", e);
    }
  }, 0);

  return {
    name: "Prevent Sleep",
    titleView: <div className={staticClasses.Title}>Prevent Sleep</div>,
    content: <Content />,
    icon: <GiNightSleep />,
    onDismount() {
      if (interval) clearInterval(interval);
      try {
        controllerHandle?.unregister();
        suspendHandle?.unregister();
      } catch (e) {
        /* ignore */
      }
      // Never leave the Deck permanently awake if the plugin unloads.
      setTimeout(async () => {
        try {
          await updateSetting(300, 300, 600, 600);
        } catch (e) {
          /* ignore */
        }
      }, 0);
    },
  };
});
