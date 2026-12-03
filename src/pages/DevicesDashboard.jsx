import { useState, useCallback, useRef, useEffect } from "react";
import { toast } from "sonner";
import { AnimatePresence } from "framer-motion";
import { Plus, Wifi, AlertTriangle, ChevronRight, X, CheckCircle2, SlidersHorizontal } from "lucide-react";

import ControlDevicesPanel from "@/components/ControlDevicesPanel";
import { EmptyState, ErrorBanner, Sheet, SkeletonCards } from "@/components/Feedback";
import { KindPicker } from "@/components/KindPicker";
import { PullIndicator, usePullToRefresh } from "@/components/PullToRefresh";
import { createFrontendDevice, deviceIdFromName, sensorApi, timeAgoShort } from "@/lib/telemetry";
import { useFleet } from "@/lib/useFleet";

const TabButton = ({ active, onClick, children, testid }) => (
  <button onClick={onClick} role="tab" aria-selected={active} className="flex-1 pb-3 min-h-[44px] text-sm font-medium transition-colors relative justify-center" style={{ color: active ? "#fff" : "rgba(255,255,255,0.6)" }} data-testid={testid}><span className="flex items-center gap-2 justify-center">{children}</span>{active && <div className="absolute -bottom-px left-0 right-0 h-[2px] bg-[#39B54A] rounded-full" />}</button>
);

function MonitorDevicesPanel({ onOpenDevice, pollResumeKey }) {
  const [devices, setDevices] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      setDevices(await sensorApi.listMonitorDevices());
      setError(null);
    } catch (requestError) {
      console.error("Failed to load monitor devices:", requestError);
      setError(requestError.message || "Failed to load monitor devices.");
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload, pollResumeKey]);

  if (!loaded && !devices.length) return <SkeletonCards />;
  return (
    <div className="space-y-3">
      {error && <ErrorBanner message={error} onRetry={reload} note={devices.length ? "Showing the last received device list." : null} />}
      {!error && devices.length === 0 ? (
        <EmptyState
          icon={<Wifi className="h-5 w-5" />}
          title="No monitor devices"
          body="Registered sensor devices with Monitor operation type will appear here."
          testid="monitor-devices-empty"
        />
      ) : devices.map((device) => (
        <button
          key={device.device_id}
          type="button"
          onClick={() => onOpenDevice(device.device_id, "MONITOR")}
          className="surface surface-hover w-full p-4 text-left flex items-center gap-4"
          data-testid={`monitor-device-${device.device_id}`}
        >
          <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-[#39B54A]/15">
            <Wifi className="h-4 w-4 text-[#39B54A]" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-white truncate">{device.device_name}</div>
            <div className="mt-1 text-xs text-white/60 truncate">{device.location || "Unassigned location"}</div>
            <div className="mt-1 text-xs text-white/60">Monitor · {device.type}</div>
          </div>
          <ChevronRight className="h-5 w-5 text-white/40 flex-shrink-0" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

const alarmStyles = (severity) => {
  const isCritical = severity === "MAX" || severity === "MIN";
  return isCritical
    ? {
        pill: { color: "#E36361", background: "rgba(227,99,97,0.12)" },
        iconBg: { background: "rgba(227,99,97,0.18)" },
        iconColor: "#E36361",
        surface: {
          borderColor: "rgba(227,99,97,0.3)",
          background: "linear-gradient(180deg, rgba(227,99,97,0.10), rgba(227,99,97,0.02))",
        },
        label: "Critical",
      }
    : {
        pill: { color: "#E5B23B", background: "rgba(229,178,59,0.12)" },
        iconBg: { background: "rgba(229,178,59,0.18)" },
        iconColor: "#E5B23B",
        surface: {
          borderColor: "rgba(229,178,59,0.25)",
          background: "linear-gradient(180deg, rgba(229,178,59,0.08), rgba(229,178,59,0.02))",
        },
        label: "Warning",
      };
};

// onOpen is set when the alarm's device is in the list; tapping the alarm
// then opens that device's readings.
const AlarmItem = ({ alarm, onDismiss, onOpen }) => {
  const s = alarmStyles(alarm.level);
  const Body = onOpen ? "button" : "div";
  return (
    <div className="surface p-4 flex items-start gap-3" style={s.surface} data-testid={`alarm-${alarm.id}`}>
      <div className="h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0" style={s.iconBg}>
        <AlertTriangle className="h-4 w-4" style={{ color: s.iconColor }} aria-hidden="true" />
      </div>
      <Body onClick={onOpen} className="flex-1 min-w-0 text-left" data-testid={onOpen ? `open-alarm-${alarm.id}` : undefined}>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="pill" style={s.pill}>{s.label}</span>
          <span className="text-white font-semibold text-sm">{alarm.device_name}</span>
        </div>
        <div className="text-sm text-white mt-2">
          <span className="text-white/60">{alarm.parameter}:</span> {alarm.value}
        </div>
        <div className="text-xs text-white/70 mt-1 leading-relaxed">{alarm.message}</div>
        <div className="text-xs text-white/65 mt-2">
          {timeAgoShort(alarm.at)}
          {onOpen && <span className="text-[#39B54A] font-semibold"> · View readings</span>}
        </div>
      </Body>
      <button onClick={() => onDismiss(alarm.id)} className="h-10 w-10 -mr-2 -mt-2 rounded-full flex items-center justify-center text-white/60 hover:text-white active:bg-white/[0.06] transition-colors" aria-label={`Dismiss alarm for ${alarm.device_name || "device"}`} data-testid={`dismiss-${alarm.id}`}>
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

const Field = ({ label, htmlFor, children, error }) => (
  <div>
    <label htmlFor={htmlFor} className="block text-xs uppercase tracking-[0.2em] text-white/60">{label}</label>
    <div className="mt-1">{children}</div>
    {error && <div className="text-xs text-[#E36361] mt-1.5" role="alert" data-testid="field-error">{error}</div>}
  </div>
);

const AddDeviceSheet = ({ onClose, onSubmit, submitting, existingIds }) => {
  const [form, setForm] = useState({ name: "", zone: "", kind: "Soil", operationType: "" });
  const zoneRef = useRef(null);
  const duplicate = form.name.trim() && existingIds.includes(deviceIdFromName(form.name));
  const canSubmit = form.name.trim() && form.zone.trim() && form.operationType && !duplicate;
  const submit = () => { if (canSubmit && !submitting) onSubmit(form); };
  return (
    <Sheet onClose={onClose} labelledBy="add-device-title" testid="add-device-sheet">
      <div className="flex items-start justify-between">
        <div>
          <div id="add-device-title" className="text-white font-display font-bold text-lg">Add New Device</div>
          <div className="text-xs text-white/60 mt-1">Register a hardware unit on your farm</div>
        </div>
        <button onClick={onClose} className="h-10 w-10 -mr-2 -mt-2 rounded-full flex items-center justify-center text-white/60 hover:text-white active:bg-white/[0.06]" aria-label="Close" data-testid="btn-close-add"><X className="h-5 w-5" /></button>
      </div>
      <div className="mt-6 space-y-5">
        <Field label="Device Name" htmlFor="device-name" error={duplicate ? "You already have a device with this name. Choose a different name." : null}>
          <input id="device-name" autoFocus enterKeyHint="next" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); zoneRef.current?.focus(); } }} className="input-clean w-full" placeholder="Greenhouse Delta" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="input-device-name" />
        </Field>
        <Field label="Location / Zone" htmlFor="device-zone">
          <input id="device-zone" ref={zoneRef} enterKeyHint="done" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } }} className="input-clean w-full" placeholder="Sector · Row 3" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} data-testid="input-device-zone" />
        </Field>
        <Field label="Device Operation Type" htmlFor="device-operation-type">
          <select
            id="device-operation-type"
            className="input-clean w-full"
            required
            value={form.operationType}
            onChange={(e) => setForm({ ...form, operationType: e.target.value })}
            data-testid="select-device-operation-type"
          >
            <option value="" disabled>Select device operation type</option>
            <option value="MONITOR">Monitor Device — sensors only</option>
            <option value="CONTROL">Control Device — ON/OFF commands</option>
          </select>
        </Field>
        <Field label="Device type"><KindPicker value={form.kind} onChange={(kind) => setForm({ ...form, kind })} /></Field>
      </div>
      <button onClick={submit} disabled={!canSubmit || submitting} className="mt-8 w-full h-12 rounded-full bg-[#39B54A] hover:bg-[#43C755] disabled:bg-white/10 disabled:text-white/40 text-[#0B2214] font-semibold transition-colors" data-testid="btn-provision-device">{submitting ? "Adding..." : "Add Device"}</button>
    </Sheet>
  );
};

export default function DevicesDashboard({ onOpenDevice, intent, section, onSectionChange, pollResumeKey }) {
  const tab = section;
  const [addOpen, setAddOpen] = useState(() => Boolean(intent?.add));
  const [submitting, setSubmitting] = useState(false);
  const { devices, alarms, loading, reloading, reload, dismissAlarm, restoreAlarm, addDevice: addToFleet } = useFleet({ pollResumeKey });
  const touchStartX = useRef(null);

  useEffect(() => {
    if (intent?.add) setAddOpen(true);
  }, [intent]);

  const selectTab = useCallback((nextTab) => {
    onSectionChange?.(nextTab);
  }, [onSectionChange]);

  const addDevice = useCallback(async (payload) => {
    setSubmitting(true);
    try {
      const newDevice = await createFrontendDevice(payload);
      addToFleet(newDevice);
      setAddOpen(false);
      selectTab(payload.operationType === "CONTROL" ? "controls" : "monitor");
      toast.success(`${newDevice.name} added`);
      reload();
    } catch (err) {
      toast.error(err.message || "Failed to add device.", { duration: 6000 });
    } finally {
      setSubmitting(false);
    }
  }, [addToFleet, reload, selectTab]);

  const pullState = usePullToRefresh(reload, reloading && !loading);
  const deviceIdByName = Object.fromEntries(devices.map((d) => [d.name, d.id]));

  const onDismiss = useCallback((id) => {
    dismissAlarm(id);
    toast.success("Alarm dismissed", { action: { label: "Undo", onClick: () => restoreAlarm(id) } });
  }, [dismissAlarm, restoreAlarm]);

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const delta = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 60 || tab === "alarms") return;
    selectTab(delta < 0 ? "controls" : "monitor");
  };

  return (
    <div className="mx-auto max-w-md px-6 pt-2 pb-36">
      <PullIndicator {...pullState} />
      <div className="flex items-center justify-between gap-3 mt-2">
        <div className="min-w-0">
          <div className="text-white font-display text-xl font-bold">{tab === "alarms" ? "Active Alarms" : "My Devices"}</div>
          <div className="text-xs text-white/60 mt-0.5">Monitor sensors and control connected devices</div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => selectTab(tab === "alarms" ? "monitor" : "alarms")} className="min-h-11 px-2 text-xs font-semibold text-[#39B54A]" data-testid="btn-open-alarms">
            {tab === "alarms" ? "Devices" : `Alarms ${alarms.length}`}
          </button>
          <button onClick={() => setAddOpen(true)} className="h-11 rounded-full bg-[#39B54A] hover:bg-[#43C755] text-[#0B2214] font-semibold text-sm px-4 flex items-center gap-1.5 transition-colors flex-shrink-0" data-testid="btn-add-device"><Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" /> Add</button>
        </div>
      </div>
      {tab !== "alarms" && (
        <div className="mt-6 flex border-b border-white/10" role="tablist" aria-label="Device operation types">
          <TabButton active={tab === "monitor"} onClick={() => selectTab("monitor")} testid="tab-monitor">Monitor Devices</TabButton>
          <TabButton active={tab === "controls"} onClick={() => selectTab("controls")} testid="tab-controls"><SlidersHorizontal className="h-4 w-4" /> Control Devices</TabButton>
        </div>
      )}
      <div
        className="mt-5 space-y-3 touch-pan-y"
        data-testid={tab === "monitor" ? "monitor-devices-list" : tab === "controls" ? "control-devices-list" : "alarms-list"}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {tab === "controls" ? (
          <ControlDevicesPanel pollResumeKey={pollResumeKey} selectedDeviceId={intent?.deviceId} />
        ) : tab === "monitor" ? (
          <MonitorDevicesPanel onOpenDevice={onOpenDevice} pollResumeKey={pollResumeKey} />
        ) : alarms.length === 0 ? (
          <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title="All systems normal" body="No active environmental warnings." testid="alarms-empty" />
        ) : (
          alarms.map((alarm) => {
            const deviceId = deviceIdByName[alarm.device_name];
            return <AlarmItem key={alarm.id} alarm={alarm} onDismiss={onDismiss} onOpen={deviceId ? () => onOpenDevice(deviceId) : undefined} />;
          })
        )}
      </div>
      <AnimatePresence>{addOpen && <AddDeviceSheet onClose={() => setAddOpen(false)} onSubmit={addDevice} submitting={submitting} existingIds={devices.map((d) => d.id)} />}</AnimatePresence>
    </div>
  );
}
