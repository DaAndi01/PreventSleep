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

interface Status {
  enabled: boolean;
  error: string;
  euid: number;
  user: string;
}

// Backend bindings (@decky/api). Each returns its value directly, throws on error.
const getStatus = callable<[], Status>("status");
const enable = callable<[], boolean>("enable");
const disable = callable<[], boolean>("disable");

function Content() {
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ident, setIdent] = useState("");

  const refresh = async () => {
    try {
      const s = await getStatus();
      setActive(s.enabled);
      setError(s.error || "");
      setIdent(`euid=${s.euid} user=${s.user}`);
    } catch (e) {
      console.error("PreventSleep - status failed", e);
      setError(String(e));
    }
  };

  useEffect(() => {
    refresh().finally(() => setLoaded(true));
  }, []);

  const onToggle = async (value: boolean) => {
    setBusy(true);
    setActive(value); // optimistic
    try {
      if (value) await enable();
      else await disable();
    } catch (e) {
      console.error("PreventSleep - toggle failed", e);
      setError(String(e));
    } finally {
      await refresh(); // sync to the real backend state (+ show any diagnostic error)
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
      {error !== "" && (
        <PanelSectionRow>
          <Field label="Debug error" focusable={true} padding="none">
            {error}
          </Field>
        </PanelSectionRow>
      )}
      {ident !== "" && (
        <PanelSectionRow>
          <Field label="Runs as" focusable={true} padding="none">
            {ident}
          </Field>
        </PanelSectionRow>
      )}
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
