import {
  PanelSection,
  PanelSectionRow,
  ToggleField,
  Field,
  staticClasses,
} from "@decky/ui";
import { callable, definePlugin } from "@decky/api";
import { useEffect, useState } from "react";
import { FaMugHot } from "react-icons/fa";

// Backend bindings (@decky/api). Each returns its value directly, throws on error.
const isEnabled = callable<[], boolean>("is_enabled");
const enable = callable<[], boolean>("enable");
const disable = callable<[], boolean>("disable");

function Content() {
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    isEnabled()
      .then((v) => setActive(v))
      .catch((e) => console.error("PreventSleep - is_enabled failed", e))
      .finally(() => setLoaded(true));
  }, []);

  const onToggle = async (value: boolean) => {
    setBusy(true);
    setActive(value); // optimistic
    try {
      const result = value ? await enable() : await disable();
      // Sync to the real backend state (enable() can fail, e.g. no systemd-inhibit).
      setActive(value ? result : false);
    } catch (e) {
      console.error("PreventSleep - toggle failed", e);
      // Re-read the true state on error.
      try {
        setActive(await isEnabled());
      } catch {
        setActive(false);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <PanelSection title="Prevent Sleep">
      <PanelSectionRow>
        <ToggleField
          bottomSeparator="standard"
          checked={active}
          disabled={!loaded || busy}
          label="Keep Awake"
          description="Blocks auto-sleep, screen dimming and screen-off while enabled."
          onChange={onToggle}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="Status" focusable={true}>
          {!loaded ? "…" : active ? "Awake (sleep blocked)" : "Normal (sleep allowed)"}
        </Field>
      </PanelSectionRow>
    </PanelSection>
  );
}

export default definePlugin(() => {
  return {
    name: "Prevent Sleep",
    titleView: <div className={staticClasses.Title}>Prevent Sleep</div>,
    content: <Content />,
    icon: <FaMugHot />,
  };
});
