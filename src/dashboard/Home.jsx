import { useState, useEffect, useRef } from "react";
import {
  Glasses, Bluetooth, Mic, Camera, Activity,
  Sparkles, Brain, Volume2, Database, Bot,
  Plug, Globe, Webhook, ShieldCheck, RefreshCw,
  Clapperboard, Circle, Play, Library, Radio,
  Settings, Smartphone, Lock, ScrollText,
  ScanLine, Link2, Trash2, Info,
  Mic2, VolumeX, Antenna,
  Image, Video, Eye, Monitor,
  Compass, Hand, BatteryMedium, Thermometer,
  Zap, MessageSquare, Languages, Timer,
  FileText, History, Download, RotateCcw,
  Palette, Tag, KeyRound, FlaskConical, Signal,
  Plus, List, FileCode, Trash,
  Github, Cpu, ArrowUpFromLine, ArrowDownToLine, Clock,
  CirclePlay, StopCircle, PauseCircle, Save,
  FastForward, Repeat, Tv2, SlidersHorizontal,
  Bell, ShieldOff, HelpCircle, Fingerprint, ShieldX,
  LayoutGrid, Wrench, ChevronUp, ChevronDown,
  CheckCircle2, AlertCircle, Terminal, X, ExternalLink,
  Wifi, WifiOff, Power, PowerOff, ArrowRight
} from "lucide-react";

// ─── BRIDGE CIRCUIT ─────────────────────────────────────────────────────────
// This mirrors window.meta from NativeBridge.kt
// When running inside the Android WebView, window.meta is injected by the app.
// When running standalone (web), we use a mock that shows the correct state.
const useBridge = () => {
  const [bridgeReady, setBridgeReady] = useState(false);
  const [sdkState, setSdkState]       = useState("Unregistered"); // Unregistered | Registering | Registered
  const [streamState, setStreamState] = useState("STOPPED");      // STOPPED | ACTIVE
  const [logs, setLogs]               = useState([]);

  const addLog = (msg, type = "info") => {
    setLogs(prev => [{ id: Date.now(), msg, type, ts: new Date().toLocaleTimeString() }, ...prev].slice(0, 30));
  };

  useEffect(() => {
    const check = setInterval(() => {
      if (window.meta) {
        setBridgeReady(true);
        addLog("Native bridge detected ✓", "success");
        window.meta.on?.("onDeviceConnected", () => { setSdkState("Registered"); addLog("Glasses connected", "success"); });
        window.meta.on?.("onDeviceDisconnected", () => { setSdkState("Unregistered"); addLog("Glasses disconnected", "error"); });
        clearInterval(check);
      }
    }, 1000);
    return () => clearInterval(check);
  }, []);

  const call = async (method, payload) => {
    if (!window.meta) { addLog(`[mock] ${method}`, "info"); return { success: true, mock: true }; }
    try {
      const res = await window.meta[method]?.(payload);
      addLog(`${method} → OK`, "success");
      return res;
    } catch (e) {
      addLog(`${method} → ERROR: ${e}`, "error");
      throw e;
    }
  };

  return { bridgeReady, sdkState, setSdkState, streamState, setStreamState, logs, addLog, call };
};

// ─── NAV TREE ───────────────────────────────────────────────────────────────
const NAV_TREE = {
  glasses: {
    Icon: Glasses, label: "Glasses",
    children: {
      bluetooth: { Icon: Bluetooth, label: "Bluetooth", children: {
        scan:   { Icon: ScanLine,  label: "Scan" },
        pair:   { Icon: Link2,     label: "Pair" },
        forget: { Icon: Trash2,    label: "Forget" },
        info:   { Icon: Info,      label: "Info" },
      }},
      audio: { Icon: Mic, label: "Audio", children: {
        mic:     { Icon: Mic2,    label: "Microphone" },
        speaker: { Icon: Volume2, label: "Speaker" },
        noise:   { Icon: VolumeX, label: "Noise Cancel" },
        stream:  { Icon: Antenna, label: "Audio Stream" },
      }},
      camera: { Icon: Camera, label: "Camera", children: {
        photo: { Icon: Image,   label: "Capture" },
        video: { Icon: Video,   label: "Record" },
        pov:   { Icon: Eye,     label: "POV Stream" },
        res:   { Icon: Monitor, label: "Resolution" },
      }},
      sensors: { Icon: Activity, label: "Sensors", children: {
        imu:     { Icon: Compass,       label: "IMU" },
        touch:   { Icon: Hand,          label: "Touch" },
        battery: { Icon: BatteryMedium, label: "Battery" },
        temp:    { Icon: Thermometer,   label: "Temp" },
      }},
    }
  },
  ai: {
    Icon: Sparkles, label: "AI",
    children: {
      model: { Icon: Brain, label: "Model", children: {
        gemini: { Icon: Zap,           label: "Gemini" },
        gpt:    { Icon: Bot,           label: "GPT-4o" },
        claude: { Icon: MessageSquare, label: "Claude" },
        custom: { Icon: Cpu,           label: "Custom" },
      }},
      voice: { Icon: Mic2, label: "Voice", children: {
        wakeword: { Icon: Mic,       label: "Wake Word" },
        lang:     { Icon: Languages, label: "Language" },
        tts:      { Icon: Volume2,   label: "TTS Engine" },
        speed:    { Icon: Timer,     label: "Speed" },
      }},
      memory: { Icon: Database, label: "Memory", children: {
        context:  { Icon: FileText, label: "Context" },
        history:  { Icon: History,  label: "History" },
        clear:    { Icon: Trash2,   label: "Clear" },
        export:   { Icon: Download, label: "Export" },
      }},
      persona: { Icon: Bot, label: "Persona", children: {
        tone:  { Icon: Palette,   label: "Tone" },
        name:  { Icon: Tag,       label: "Name" },
        lang:  { Icon: Languages, label: "Language" },
        reset: { Icon: RotateCcw, label: "Reset" },
      }},
    }
  },
  connect: {
    Icon: Plug, label: "Connect",
    children: {
      api: { Icon: Globe, label: "API", children: {
        endpoint: { Icon: Link2,        label: "Endpoint" },
        key:      { Icon: KeyRound,     label: "API Key" },
        test:     { Icon: FlaskConical, label: "Test" },
        status:   { Icon: Signal,       label: "Status" },
      }},
      webhooks: { Icon: Webhook, label: "Webhooks", children: {
        add:    { Icon: Plus,     label: "Add Hook" },
        list:   { Icon: List,     label: "List" },
        logs:   { Icon: FileCode, label: "Logs" },
        delete: { Icon: Trash,    label: "Delete" },
      }},
      oauth: { Icon: ShieldCheck, label: "OAuth", children: {
        google: { Icon: Globe,    label: "Google" },
        meta:   { Icon: Glasses,  label: "Meta AI" },
        github: { Icon: Github,   label: "GitHub" },
        custom: { Icon: Settings, label: "Custom" },
      }},
      sync: { Icon: RefreshCw, label: "Sync", children: {
        push:     { Icon: ArrowUpFromLine, label: "Push" },
        pull:     { Icon: ArrowDownToLine, label: "Pull" },
        auto:     { Icon: RefreshCw,       label: "Auto Sync" },
        interval: { Icon: Clock,           label: "Interval" },
      }},
    }
  },
  media: {
    Icon: Clapperboard, label: "Media",
    children: {
      record: { Icon: Circle, label: "Record", children: {
        start: { Icon: CirclePlay,  label: "Start" },
        stop:  { Icon: StopCircle,  label: "Stop" },
        pause: { Icon: PauseCircle, label: "Pause" },
        save:  { Icon: Save,        label: "Save" },
      }},
      playback: { Icon: Play, label: "Playback", children: {
        play:    { Icon: Play,        label: "Play" },
        rewind:  { Icon: RotateCcw,   label: "Rewind" },
        forward: { Icon: FastForward, label: "Forward" },
        loop:    { Icon: Repeat,      label: "Loop" },
      }},
      library: { Icon: Library, label: "Library", children: {
        photos: { Icon: Image,    label: "Photos" },
        videos: { Icon: Video,    label: "Videos" },
        audio:  { Icon: Mic,      label: "Audio" },
        export: { Icon: Download, label: "Export" },
      }},
      stream: { Icon: Radio, label: "Stream", children: {
        live:     { Icon: Circle,            label: "Go Live" },
        platform: { Icon: Tv2,               label: "Platform" },
        quality:  { Icon: SlidersHorizontal, label: "Quality" },
        stop:     { Icon: StopCircle,        label: "Stop" },
      }},
    }
  },
  settings: {
    Icon: Settings, label: "Settings",
    children: {
      app: { Icon: Smartphone, label: "App", children: {
        theme:   { Icon: Palette,    label: "Theme" },
        notif:   { Icon: Bell,       label: "Notifs" },
        privacy: { Icon: ShieldOff,  label: "Privacy" },
        about:   { Icon: HelpCircle, label: "About" },
      }},
      device: { Icon: Glasses, label: "Device", children: {
        firmware: { Icon: ArrowUpFromLine, label: "Firmware" },
        reset:    { Icon: RotateCcw,       label: "Reset" },
        diag:     { Icon: Wrench,          label: "Diagnostics" },
        name:     { Icon: Tag,             label: "Rename" },
      }},
      security: { Icon: Lock, label: "Security", children: {
        pin:       { Icon: LayoutGrid,  label: "PIN" },
        biometric: { Icon: Fingerprint, label: "Biometric" },
        encrypt:   { Icon: Lock,        label: "Encrypt" },
        wipe:      { Icon: ShieldX,     label: "Wipe" },
      }},
      logs: { Icon: ScrollText, label: "Logs", children: {
        view:   { Icon: Eye,               label: "View" },
        export: { Icon: Download,          label: "Export" },
        clear:  { Icon: Trash2,            label: "Clear" },
        level:  { Icon: SlidersHorizontal, label: "Log Level" },
      }},
    }
  },
};

// ─── TOOLTIP ────────────────────────────────────────────────────────────────
const Tooltip = ({ text, children }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative flex items-center justify-center"
      onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      {show && (
        <div className="absolute -top-9 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded-lg whitespace-nowrap z-50 border border-gray-700 pointer-events-none">
          {text}
        </div>
      )}
    </div>
  );
};

// ─── SPIN RING NAV PILL ─────────────────────────────────────────────────────
const NavPill = ({ items, activeKey, onSelect, color, show }) => {
  const ring = { gold: "rgba(250,204,21,0.55)", cyan: "rgba(34,211,238,0.45)", magenta: "rgba(217,70,239,0.5)" };
  const activeBg = { gold: "bg-yellow-400 text-gray-950", cyan: "bg-cyan-400 text-gray-950", magenta: "bg-fuchsia-500 text-white" };
  const hoverCol = { gold: "hover:text-yellow-400", cyan: "hover:text-cyan-400", magenta: "hover:text-fuchsia-400" };
  const border = { gold: "border-yellow-400/30 shadow-[0_0_18px_rgba(250,204,21,0.1)]", cyan: "border-cyan-400/20", magenta: "border-fuchsia-500/20" };

  return (
    <div className={`flex items-center gap-1 bg-gray-950/95 rounded-full px-2 py-1.5 border w-full justify-center transition-all duration-400 ${border[color]}
      ${show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3 pointer-events-none"}`}>
      {items.map(({ key, Icon, label }) => {
        const isActive = activeKey === key;
        return (
          <Tooltip key={key} text={label}>
            <button onClick={() => onSelect(key)}
              className={`relative flex items-center justify-center rounded-full transition-all duration-200
                ${isActive ? `w-10 h-10 scale-110 ${activeBg[color]}` : `w-9 h-9 text-gray-600 ${hoverCol[color]}`}`}
              style={isActive ? { boxShadow: `0 0 0 2px ${ring[color]}` } : {}}>
              {isActive && (
                <div className="absolute inset-0 rounded-full animate-spin pointer-events-none"
                  style={{ background: `conic-gradient(${ring[color]} 0deg, transparent 200deg)`, filter: "blur(5px)", animationDuration: "2.5s", zIndex: 0 }} />
              )}
              <span className="relative z-10"><Icon size={isActive ? 17 : 15} strokeWidth={isActive ? 2.2 : 1.7} /></span>
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
};

// ─── TOGGLE ─────────────────────────────────────────────────────────────────
const Toggle = ({ enabled, onChange, color = "cyan" }) => {
  const track = { cyan: enabled ? "bg-cyan-400" : "bg-gray-800", gold: enabled ? "bg-yellow-400" : "bg-gray-800", magenta: enabled ? "bg-fuchsia-500" : "bg-gray-800" };
  return (
    <button onClick={() => onChange(!enabled)} className={`relative w-10 h-5 rounded-full transition-all duration-300 border border-gray-700/50 ${track[color]}`}>
      <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all duration-300 ${enabled ? "left-5" : "left-0.5"}`} />
    </button>
  );
};

// ─── CONNECTION FLOW MODAL ───────────────────────────────────────────────────
const ConnectionModal = ({ step, onClose, onComplete, sdkState }) => {
  const [phase, setPhase] = useState("intro"); // intro → permissions → pair → done

  const steps = [
    { id: "intro",       title: "Connect your Ray-Bans", desc: "We'll link your Meta Ray-Ban glasses to Bridge via the Meta AI app. This takes about 30 seconds.", icon: Glasses, action: "Let's go", next: "permissions" },
    { id: "permissions", title: "Allow permissions",     desc: "Bridge needs Bluetooth, Microphone, and Camera access to talk to your glasses.", icon: ShieldCheck, action: "Grant access", next: "pair" },
    { id: "pair",        title: "Open Meta AI app",      desc: "Tap the button below to open the Meta AI app. Once your glasses show as connected there, come back here.", icon: ExternalLink, action: "Open Meta AI →", next: "done", external: true },
    { id: "done",        title: "Glasses connected!",    desc: "Your Ray-Bans are now linked to Bridge. You can now use mic, camera, and AI features.", icon: CheckCircle2, action: "Start using Bridge", next: null },
  ];

  const current = steps.find(s => s.id === phase);

  const handleAction = () => {
    if (current.external) {
      // Deep link to Meta AI app — mirrors Wearables.register() in WearablesViewModel
      window.open("intent://connect#Intent;scheme=metaai;package=com.facebook.metaai;end", "_blank");
      // Also call bridge if available
      if (window.meta) window.meta.register?.();
      setTimeout(() => setPhase("done"), 800);
      return;
    }
    if (current.next) setPhase(current.next);
    else onComplete();
  };

  if (!step) return null;
  const PhaseIcon = current?.icon;

  return (
    <div className="fixed inset-0 bg-black/85 flex items-end justify-center z-50 p-4 pb-8" onClick={onClose}>
      <div className="bg-gray-900 rounded-2xl border border-cyan-400/20 p-5 w-full max-w-xs flex flex-col gap-4 shadow-[0_0_40px_rgba(34,211,238,0.1)]"
        onClick={e => e.stopPropagation()}>

        {/* Progress dots */}
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">
            {steps.map((s, i) => (
              <div key={s.id} className={`h-1 rounded-full transition-all duration-300 ${s.id === phase ? "w-6 bg-cyan-400" : steps.indexOf(current) > i ? "w-3 bg-cyan-400/60" : "w-3 bg-gray-700"}`} />
            ))}
          </div>
          <button onClick={onClose}><X size={16} className="text-gray-600 hover:text-white transition" /></button>
        </div>

        {/* Icon */}
        <div className="flex justify-center">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${phase === "done" ? "bg-green-500/15 border border-green-500/30" : "bg-cyan-400/10 border border-cyan-400/20"}`}>
            <PhaseIcon size={28} className={phase === "done" ? "text-green-400" : "text-cyan-400"} strokeWidth={1.5} />
          </div>
        </div>

        {/* Text */}
        <div className="text-center">
          <p className="text-white font-bold text-sm mb-1">{current?.title}</p>
          <p className="text-gray-500 text-xs leading-relaxed">{current?.desc}</p>
        </div>

        {/* Action */}
        <button onClick={handleAction}
          className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all
            ${phase === "done" ? "bg-green-500 text-white hover:bg-green-400" : "bg-cyan-400 text-gray-950 hover:bg-cyan-300"}`}>
          {current?.action}
          {current?.next && <ArrowRight size={14} />}
        </button>
      </div>
    </div>
  );
};

// ─── API CONFIG MODAL ────────────────────────────────────────────────────────
const ApiModal = ({ onClose, onSave, saved }) => {
  const [endpoint, setEndpoint] = useState(localStorage.getItem("bridge_endpoint") || "");
  const [apiKey, setApiKey]     = useState(localStorage.getItem("bridge_apikey") || "");
  const [model, setModel]       = useState(localStorage.getItem("bridge_model") || "gemini");

  const handleSave = () => {
    localStorage.setItem("bridge_endpoint", endpoint);
    localStorage.setItem("bridge_apikey", apiKey);
    localStorage.setItem("bridge_model", model);
    onSave({ endpoint, apiKey, model });
  };

  return (
    <div className="fixed inset-0 bg-black/85 flex items-end justify-center z-50 p-4 pb-8" onClick={onClose}>
      <div className="bg-gray-900 rounded-2xl border border-yellow-400/20 p-5 w-full max-w-xs flex flex-col gap-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-yellow-400 font-bold text-sm"><Settings size={14} /> AI Backend Config</div>
          <button onClick={onClose}><X size={16} className="text-gray-600 hover:text-white transition" /></button>
        </div>

        <div className="flex gap-1.5 p-1 bg-gray-800 rounded-xl">
          {["gemini","gpt","claude","custom"].map(m => (
            <button key={m} onClick={() => setModel(m)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${model === m ? "bg-yellow-400 text-gray-950" : "text-gray-500 hover:text-white"}`}>
              {m === "gemini" ? "Gemini" : m === "gpt" ? "GPT-4o" : m === "claude" ? "Claude" : "Custom"}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-gray-500 flex items-center gap-1"><Globe size={10} /> API Endpoint</label>
          <input value={endpoint} onChange={e => setEndpoint(e.target.value)}
            className="bg-gray-800 text-white text-xs rounded-xl px-3 py-2.5 border border-gray-700 focus:border-yellow-400 outline-none"
            placeholder="https://generativelanguage.googleapis.com/..." />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-gray-500 flex items-center gap-1"><KeyRound size={10} /> API Key</label>
          <input value={apiKey} onChange={e => setApiKey(e.target.value)} type="password"
            className="bg-gray-800 text-white text-xs rounded-xl px-3 py-2.5 border border-gray-700 focus:border-yellow-400 outline-none"
            placeholder="sk- or AIzaSy..." />
        </div>

        <button onClick={handleSave}
          className="w-full py-2.5 rounded-xl bg-yellow-400 text-gray-950 font-bold text-sm hover:bg-yellow-300 transition flex items-center justify-center gap-2">
          {saved ? <><CheckCircle2 size={14} /> Saved!</> : <><Link2 size={14} /> Save & Connect</>}
        </button>
      </div>
    </div>
  );
};

// ─── LOGS PANEL ──────────────────────────────────────────────────────────────
const LogsPanel = ({ logs, onClose }) => (
  <div className="fixed inset-0 bg-black/85 flex items-end justify-center z-50 p-4 pb-8" onClick={onClose}>
    <div className="bg-gray-900 rounded-2xl border border-gray-700/50 p-4 w-full max-w-xs flex flex-col gap-3 max-h-72" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-gray-400 font-bold text-sm"><Terminal size={13} /> Bridge Logs</div>
        <button onClick={onClose}><X size={16} className="text-gray-600 hover:text-white" /></button>
      </div>
      <div className="overflow-y-auto flex flex-col gap-1" style={{ scrollbarWidth: "none" }}>
        {logs.length === 0 && <p className="text-xs text-gray-600 text-center py-4">No logs yet</p>}
        {logs.map(l => (
          <div key={l.id} className="flex items-start gap-2 text-xs">
            <span className="text-gray-700 shrink-0 font-mono">{l.ts}</span>
            <span className={l.type === "success" ? "text-green-400" : l.type === "error" ? "text-red-400" : "text-gray-400"}>{l.msg}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function App() {
  const { bridgeReady, sdkState, setSdkState, streamState, setStreamState, logs, addLog, call } = useBridge();

  // Nav state
  const [goldActive, setGoldActive]       = useState(null);
  const [cyanActive, setCyanActive]       = useState(null);
  const [magentaActive, setMagentaActive] = useState(null);
  const [showCyan, setShowCyan]           = useState(false);
  const [showMagenta, setShowMagenta]     = useState(false);

  // Feature toggles (mirror Android permissions/state)
  const [toggles, setToggles] = useState({
    bluetooth: false, mic: false, camera: false, api: false, ai: false, stream: false
  });
  const toggle = (key) => setToggles(t => ({ ...t, [key]: !t[key] }));

  // BT scan
  const [scanning, setScanning]               = useState(false);
  const [devices, setDevices]                 = useState([]);
  const [selectedDevice, setSelectedDevice]   = useState(null);

  // Modals
  const [modal, setModal]   = useState(null); // "connect" | "api" | "logs" | null
  const [apiSaved, setApiSaved] = useState(false);
  const [apiConfig, setApiConfig] = useState(() => ({
    endpoint: localStorage.getItem("bridge_endpoint") || "",
    apiKey:   localStorage.getItem("bridge_apikey")   || "",
    model:    localStorage.getItem("bridge_model")    || "gemini",
  }));

  // Camera / stream
  const [lastPhoto, setLastPhoto] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [activeModel, setActiveModel] = useState("gemini");

  // ── Nav handlers ──
  const goldItems    = Object.entries(NAV_TREE).map(([k, v]) => ({ key: k, Icon: v.Icon, label: v.label }));
  const cyanItems    = goldActive ? Object.entries(NAV_TREE[goldActive].children).map(([k, v]) => ({ key: k, Icon: v.Icon, label: v.label })) : [];
  const magentaItems = goldActive && cyanActive ? Object.entries(NAV_TREE[goldActive].children[cyanActive].children).map(([k, v]) => ({ key: k, Icon: v.Icon, label: v.label })) : [];

  const handleGold = (key) => {
    if (goldActive === key) { setGoldActive(null); setShowCyan(false); setShowMagenta(false); setCyanActive(null); setMagentaActive(null); return; }
    setGoldActive(key); setCyanActive(null); setMagentaActive(null); setShowMagenta(false);
    setTimeout(() => setShowCyan(true), 50);
  };
  const handleCyan = (key) => {
    if (cyanActive === key) { setCyanActive(null); setShowMagenta(false); setMagentaActive(null); return; }
    setCyanActive(key); setMagentaActive(null); setShowMagenta(false);
    setTimeout(() => setShowMagenta(true), 50);
    if (goldActive === "glasses" && key === "bluetooth") handleScan();
    if (goldActive === "connect" && key === "api") setModal("api");
  };
  const handleMagenta = (key) => {
    setMagentaActive(key);
    if (goldActive === "glasses" && cyanActive === "bluetooth" && key === "scan") handleScan();
    if (goldActive === "connect" && cyanActive === "api" && (key === "key" || key === "endpoint")) setModal("api");
    if (goldActive === "connect" && cyanActive === "oauth" && key === "meta") setModal("connect");
    if (goldActive === "settings" && cyanActive === "logs" && key === "view") setModal("logs");
  };

  // ── BT Scan (mirrors WearablesViewModel.startRegistration) ──
  const handleScan = () => {
    setScanning(true); setDevices([]);
    addLog("Scanning for Ray-Ban devices via Bluetooth...", "info");
    setTimeout(() => {
      const found = [
        { id: 1, name: "Ray-Ban Meta Wayfarer",   rssi: -42, paired: true },
        { id: 2, name: "Ray-Ban Meta Headliner",  rssi: -67, paired: false },
        { id: 3, name: "Meta Smart Glasses Gen2", rssi: -55, paired: false },
      ];
      setDevices(found);
      setScanning(false);
      addLog(`Found ${found.length} device(s)`, "success");
    }, 2000);
  };

  const connectDevice = async (device) => {
    setSelectedDevice(device);
    addLog(`Connecting to ${device.name}...`, "info");
    await call("startRegistration");
    setToggles(t => ({ ...t, bluetooth: true }));
    setSdkState("Registered");
    addLog(`${device.name} connected`, "success");
  };

  // ── Camera capture (mirrors NativeBridge.takePhoto) ──
  const handleCapture = async () => {
    setIsCapturing(true);
    addLog("Requesting photo capture...", "info");
    try {
      const res = await call("takePhoto");
      if (res?.image) { setLastPhoto(`data:image/jpeg;base64,${res.image}`); addLog("Photo captured ✓", "success"); }
      else { addLog("Capture returned no image (mock mode)", "info"); }
    } catch { addLog("Capture failed", "error"); }
    setIsCapturing(false);
  };

  // ── Stream toggle (mirrors WearablesViewModel.toggleStreaming) ──
  const handleStream = async () => {
    addLog(streamState === "ACTIVE" ? "Stopping stream..." : "Starting POV stream...", "info");
    await call("toggleStreaming");
    setStreamState(s => s === "ACTIVE" ? "STOPPED" : "ACTIVE");
    setToggles(t => ({ ...t, stream: streamState !== "ACTIVE", camera: streamState !== "ACTIVE" }));
  };

  // ── Context panel content ──
  const renderPanel = () => {
    // ── DEFAULT: no section selected ──
    if (!goldActive) return (
      <div className="flex flex-col items-center justify-center gap-3 py-3">
        {/* CONNECTION STATUS CARD */}
        <div className={`w-full rounded-xl border p-3 flex items-center justify-between transition-all
          ${sdkState === "Registered" ? "border-green-500/30 bg-green-500/5" : "border-gray-700/60 bg-gray-900/40"}`}>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${sdkState === "Registered" ? "bg-green-400 animate-pulse" : "bg-gray-600"}`} />
            <span className="text-xs text-gray-400">{sdkState === "Registered" ? `Connected — ${selectedDevice?.name || "Ray-Ban Meta"}` : "Glasses not connected"}</span>
          </div>
          {sdkState !== "Registered" ? (
            <button onClick={() => setModal("connect")}
              className="text-xs text-cyan-400 font-semibold bg-cyan-400/10 px-2.5 py-1 rounded-lg hover:bg-cyan-400/20 transition flex items-center gap-1">
              <Link2 size={10} /> Connect
            </button>
          ) : (
            <button onClick={() => { setSdkState("Unregistered"); setSelectedDevice(null); setToggles(t => ({ ...t, bluetooth: false })); addLog("Disconnected", "info"); }}
              className="text-xs text-red-400 font-semibold bg-red-400/10 px-2.5 py-1 rounded-lg hover:bg-red-400/20 transition">
              Disconnect
            </button>
          )}
        </div>

        {/* QUICK ACTIONS */}
        <div className="grid grid-cols-3 gap-2 w-full">
          {[
            { key: "bluetooth", Icon: Bluetooth, label: "BT",    color: "cyan",    onTap: () => setModal("connect") },
            { key: "mic",       Icon: Mic,       label: "Mic",   color: "cyan",    onTap: () => toggle("mic") },
            { key: "camera",    Icon: Camera,    label: "Cam",   color: "gold",    onTap: () => toggle("camera") },
            { key: "stream",    Icon: Radio,     label: "Stream",color: "gold",    onTap: handleStream },
            { key: "ai",        Icon: Sparkles,  label: "AI",    color: "magenta", onTap: () => setModal("api") },
            { key: "api",       Icon: Globe,     label: "API",   color: "magenta", onTap: () => setModal("api") },
          ].map(({ key, Icon: I, label, color, onTap }) => {
            const on = toggles[key] || (key === "stream" && streamState === "ACTIVE");
            const activeStyle = color === "cyan" ? "bg-cyan-400/15 border-cyan-400/40 text-cyan-400" : color === "gold" ? "bg-yellow-400/15 border-yellow-400/40 text-yellow-400" : "bg-fuchsia-500/15 border-fuchsia-500/40 text-fuchsia-400";
            return (
              <button key={key} onClick={onTap}
                className={`flex flex-col items-center justify-center gap-1.5 py-2.5 rounded-xl border transition-all
                  ${on ? activeStyle : "bg-gray-900/50 border-gray-800 text-gray-600 hover:border-gray-700"}`}>
                <I size={15} strokeWidth={1.8} />
                <span className="text-xs font-semibold">{label}</span>
                <div className={`w-1.5 h-1.5 rounded-full ${on ? color === "cyan" ? "bg-cyan-400" : color === "gold" ? "bg-yellow-400" : "bg-fuchsia-500" : "bg-gray-700"}`} />
              </button>
            );
          })}
        </div>
      </div>
    );

    // ── GLASSES / BLUETOOTH ──
    if (goldActive === "glasses" && cyanActive === "bluetooth") return (
      <div className="flex flex-col gap-2 w-full">
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-600">Nearby devices</span>
          <button onClick={handleScan} className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300"><RefreshCw size={10} /> Refresh</button>
        </div>
        {scanning ? (
          <div className="flex items-center gap-2 text-cyan-400 text-xs py-2 justify-center">
            <div className="w-3 h-3 border border-cyan-400 border-t-transparent rounded-full animate-spin" /> Scanning...
          </div>
        ) : devices.map(d => (
          <button key={d.id} onClick={() => connectDevice(d)}
            className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-all
              ${selectedDevice?.id === d.id ? "bg-cyan-400/15 border-cyan-400/40" : "bg-gray-900/50 border-gray-800 hover:border-gray-700"}`}>
            <div className="flex items-center gap-2">
              <Glasses size={14} className={selectedDevice?.id === d.id ? "text-cyan-400" : "text-gray-600"} />
              <div className="text-left">
                <p className="text-xs text-white font-medium">{d.name}</p>
                <p className="text-xs text-gray-600">{d.rssi} dBm · {d.paired ? "Paired" : "Available"}</p>
              </div>
            </div>
            {selectedDevice?.id === d.id
              ? <CheckCircle2 size={14} className="text-cyan-400" />
              : <div className="text-xs text-gray-600 bg-gray-800 px-2 py-0.5 rounded-full">Connect</div>}
          </button>
        ))}
        {!scanning && devices.length === 0 && <p className="text-xs text-gray-600 text-center py-2">No devices found. Tap Refresh.</p>}
      </div>
    );

    // ── GLASSES / CAMERA ──
    if (goldActive === "glasses" && cyanActive === "camera") return (
      <div className="flex flex-col gap-3 w-full">
        <div className={`w-full h-20 rounded-xl border flex items-center justify-center transition-all
          ${streamState === "ACTIVE" ? "border-yellow-400/40 bg-yellow-400/5" : "border-gray-800 bg-gray-900/30"}`}>
          {lastPhoto ? <img src={lastPhoto} className="h-full w-full object-cover rounded-xl" alt="capture" /> :
            <div className="flex flex-col items-center gap-1">
              <Camera size={18} className={streamState === "ACTIVE" ? "text-yellow-400" : "text-gray-700"} strokeWidth={1.5} />
              <span className="text-xs text-gray-600">{streamState === "ACTIVE" ? "Stream active" : "No feed"}</span>
            </div>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={handleStream}
            className={`py-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all
              ${streamState === "ACTIVE" ? "bg-red-500/15 border-red-500/40 text-red-400" : "bg-yellow-400/15 border-yellow-400/40 text-yellow-400"}`}>
            {streamState === "ACTIVE" ? <><StopCircle size={12} /> Stop</> : <><Play size={12} /> Start Stream</>}
          </button>
          <button onClick={handleCapture} disabled={isCapturing}
            className="py-2 rounded-xl text-xs font-semibold border bg-gray-900/50 border-gray-700 text-gray-300 hover:border-gray-600 flex items-center justify-center gap-1.5 transition-all disabled:opacity-50">
            {isCapturing ? <><div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin" /> Capturing...</> : <><Image size={12} /> Capture Photo</>}
          </button>
        </div>
      </div>
    );

    // ── AI / MODEL ──
    if (goldActive === "ai" && cyanActive === "model") return (
      <div className="flex flex-col gap-2 w-full">
        <p className="text-xs text-gray-600">Select AI model for your glasses assistant</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { key: "gemini", label: "Gemini", Icon: Zap,           sub: "Google · Recommended" },
            { key: "gpt",    label: "GPT-4o", Icon: Bot,           sub: "OpenAI" },
            { key: "claude", label: "Claude", Icon: MessageSquare, sub: "Anthropic" },
            { key: "custom", label: "Custom", Icon: Cpu,           sub: "Your endpoint" },
          ].map(({ key, label, Icon: I, sub }) => (
            <button key={key} onClick={() => { setActiveModel(key); setToggles(t => ({ ...t, ai: true })); }}
              className={`flex flex-col items-start gap-0.5 p-2.5 rounded-xl border transition-all
                ${activeModel === key ? "bg-fuchsia-500/15 border-fuchsia-500/40" : "bg-gray-900/50 border-gray-800 hover:border-gray-700"}`}>
              <div className="flex items-center gap-1.5"><I size={12} className={activeModel === key ? "text-fuchsia-400" : "text-gray-600"} />
                <span className={`text-xs font-semibold ${activeModel === key ? "text-fuchsia-300" : "text-gray-400"}`}>{label}</span>
              </div>
              <span className="text-xs text-gray-600">{sub}</span>
            </button>
          ))}
        </div>
        {activeModel && (
          <button onClick={() => setModal("api")}
            className="w-full py-2 rounded-xl bg-fuchsia-500/15 border border-fuchsia-500/30 text-fuchsia-400 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-fuchsia-500/25 transition">
            <KeyRound size={11} /> Configure {activeModel} API key
          </button>
        )}
      </div>
    );

    // ── CONNECT / OAUTH / META ──
    if (goldActive === "connect" && cyanActive === "oauth") return (
      <div className="flex flex-col gap-2 w-full">
        <p className="text-xs text-gray-600">Link external services to Bridge</p>
        {[
          { key: "meta",   label: "Meta AI",  Icon: Glasses,  desc: "Required for Ray-Ban pairing", color: "cyan",    action: () => setModal("connect") },
          { key: "google", label: "Google",   Icon: Globe,    desc: "Gemini AI + Drive access",      color: "gold",    action: () => setModal("api") },
          { key: "github", label: "GitHub",   Icon: Github,   desc: "Sync code and projects",        color: "magenta", action: () => {} },
        ].map(({ key, label, Icon: I, desc, color, action }) => {
          const isConnected = key === "meta" ? sdkState === "Registered" : toggles.api && activeModel === key;
          return (
            <button key={key} onClick={action}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl border transition-all
                ${isConnected ? color === "cyan" ? "border-cyan-400/30 bg-cyan-400/5" : color === "gold" ? "border-yellow-400/30 bg-yellow-400/5" : "border-fuchsia-500/30 bg-fuchsia-500/5" : "border-gray-800 bg-gray-900/50 hover:border-gray-700"}`}>
              <div className="flex items-center gap-2">
                <I size={14} className={isConnected ? color === "cyan" ? "text-cyan-400" : color === "gold" ? "text-yellow-400" : "text-fuchsia-400" : "text-gray-600"} />
                <div className="text-left">
                  <p className="text-xs text-white font-medium">{label}</p>
                  <p className="text-xs text-gray-600">{desc}</p>
                </div>
              </div>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isConnected ? "text-green-400 bg-green-400/10" : "text-gray-500 bg-gray-800"}`}>
                {isConnected ? "Connected" : "Connect →"}
              </span>
            </button>
          );
        })}
      </div>
    );

    // ── SETTINGS / LOGS ──
    if (goldActive === "settings" && cyanActive === "logs") return (
      <div className="flex flex-col gap-2 w-full">
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-600">Recent bridge activity</span>
          <button onClick={() => setModal("logs")} className="text-xs text-fuchsia-400 hover:text-fuchsia-300">View all</button>
        </div>
        {logs.slice(0, 4).map(l => (
          <div key={l.id} className="flex items-center gap-2 text-xs">
            <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${l.type === "success" ? "bg-green-400" : l.type === "error" ? "bg-red-400" : "bg-gray-600"}`} />
            <span className="text-gray-600 font-mono shrink-0">{l.ts}</span>
            <span className={l.type === "success" ? "text-green-400" : l.type === "error" ? "text-red-400" : "text-gray-400"}>{l.msg}</span>
          </div>
        ))}
        {logs.length === 0 && <p className="text-xs text-gray-600 text-center py-2">No activity yet</p>}
      </div>
    );

    // ── DEFAULT PANEL ──
    return (
      <div className="grid grid-cols-3 gap-2 w-full">
        {[
          { key: "bluetooth", Icon: Bluetooth, label: "BT",    color: "cyan" },
          { key: "mic",       Icon: Mic,       label: "Mic",   color: "cyan" },
          { key: "camera",    Icon: Camera,    label: "Cam",   color: "gold" },
          { key: "api",       Icon: Globe,     label: "API",   color: "gold" },
          { key: "ai",        Icon: Sparkles,  label: "AI",    color: "magenta" },
          { key: "stream",    Icon: Radio,     label: "Live",  color: "magenta" },
        ].map(({ key, Icon: I, label, color }) => {
          const on = toggles[key];
          const active = color === "cyan" ? "bg-cyan-400/15 border-cyan-400/40 text-cyan-400" : color === "gold" ? "bg-yellow-400/15 border-yellow-400/40 text-yellow-400" : "bg-fuchsia-500/15 border-fuchsia-500/40 text-fuchsia-400";
          return (
            <button key={key} onClick={() => toggle(key)}
              className={`flex flex-col items-center justify-center gap-1.5 py-2.5 rounded-xl border transition-all
                ${on ? active : "bg-gray-900/50 border-gray-800 text-gray-600 hover:border-gray-700"}`}>
              <I size={15} strokeWidth={1.8} />
              <span className="text-xs font-semibold">{label}</span>
              <div className={`w-1.5 h-1.5 rounded-full ${on ? color === "cyan" ? "bg-cyan-400" : color === "gold" ? "bg-yellow-400" : "bg-fuchsia-500" : "bg-gray-700"}`} />
            </button>
          );
        })}
      </div>
    );
  };

  // ── Breadcrumb ──
  const G = goldActive ? NAV_TREE[goldActive]?.Icon : null;
  const C = goldActive && cyanActive ? NAV_TREE[goldActive]?.children?.[cyanActive]?.Icon : null;
  const M = goldActive && cyanActive && magentaActive ? NAV_TREE[goldActive]?.children?.[cyanActive]?.children?.[magentaActive]?.Icon : null;
  const mLabel = M ? NAV_TREE[goldActive]?.children?.[cyanActive]?.children?.[magentaActive]?.label : null;

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-between p-3 select-none overflow-hidden"
      style={{ maxHeight: "100dvh", fontFamily: "'Inter', sans-serif" }}>

      {/* ── HEADER ── */}
      <div className="w-full flex items-center justify-between px-1 pt-1 max-w-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-yellow-400 flex items-center justify-center shadow-[0_0_12px_rgba(250,204,21,0.4)]">
            <span className="text-gray-950 font-black text-sm">B</span>
          </div>
          <span className="text-yellow-400 font-bold text-sm tracking-widest uppercase">Bridge</span>
        </div>
        <div className="flex items-center gap-2">
          {/* bridge status */}
          <div className="flex items-center gap-1.5 text-xs">
            <div className={`w-1.5 h-1.5 rounded-full ${bridgeReady ? "bg-green-400 animate-pulse" : "bg-gray-700"}`} />
            <span className="text-gray-600">{bridgeReady ? "Bridge" : "Web"}</span>
          </div>
          {/* sdk status */}
          <div className="flex items-center gap-1.5 text-xs">
            <div className={`w-1.5 h-1.5 rounded-full ${sdkState === "Registered" ? "bg-cyan-400 animate-pulse" : "bg-gray-700"}`} />
            <span className="text-gray-600">{sdkState === "Registered" ? selectedDevice?.name?.split(" ").pop() || "Ray-Ban" : "—"}</span>
          </div>
          <button onClick={() => setModal("logs")} className="text-gray-700 hover:text-gray-400 transition">
            <Terminal size={14} />
          </button>
        </div>
      </div>

      {/* ── GLASSES VISUAL ── */}
      <div className="flex flex-col items-center gap-1 my-1">
        <div className={`relative w-52 h-16 rounded-[28px] border-2 flex items-center justify-center gap-2 transition-all duration-700
          ${sdkState === "Registered" ? "border-cyan-400 shadow-[0_0_28px_rgba(34,211,238,0.2)]" : "border-gray-800"}`}>
          {sdkState === "Registered" && (
            <div className="absolute inset-0 rounded-[28px] animate-spin opacity-20 pointer-events-none"
              style={{ background: "conic-gradient(rgba(34,211,238,0.8) 0deg, transparent 180deg)", filter: "blur(8px)", animationDuration: "5s" }} />
          )}
          <div className={`relative z-10 w-16 h-10 rounded-2xl border-2 flex items-center justify-center transition-all duration-500
            ${toggles.mic ? "border-cyan-400 bg-cyan-400/10" : "border-gray-800"}`}>
            <Mic size={15} className={toggles.mic ? "text-cyan-400" : "text-gray-700"} strokeWidth={1.8} />
          </div>
          <div className="w-3 h-px bg-gray-800" />
          <div className={`relative z-10 w-16 h-10 rounded-2xl border-2 flex items-center justify-center transition-all duration-500
            ${streamState === "ACTIVE" || toggles.camera ? "border-yellow-400 bg-yellow-400/10" : "border-gray-800"}`}>
            <Camera size={15} className={streamState === "ACTIVE" || toggles.camera ? "text-yellow-400" : "text-gray-700"} strokeWidth={1.8} />
          </div>
          {toggles.ai && (
            <div className="absolute -top-2 -right-2 w-5 h-5 bg-fuchsia-500 rounded-full flex items-center justify-center shadow-[0_0_10px_rgba(217,70,239,0.7)] animate-pulse z-20">
              <Sparkles size={9} className="text-white" />
            </div>
          )}
          {sdkState !== "Registered" && (
            <button onClick={() => setModal("connect")}
              className="absolute inset-0 flex items-center justify-center bg-gray-950/60 rounded-[26px] opacity-0 hover:opacity-100 transition-all z-30">
              <span className="text-xs text-cyan-400 font-semibold flex items-center gap-1"><Link2 size={11} /> Connect glasses</span>
            </button>
          )}
        </div>
        <span className="text-xs text-gray-700">
          {sdkState === "Registered" ? selectedDevice?.name || "Ray-Ban Meta" : "Tap glasses to connect"}
        </span>
      </div>

      {/* ── CONTEXT PANEL ── */}
      <div className="w-full max-w-sm bg-gray-900/40 rounded-2xl border border-gray-800/60 p-3 mx-auto"
        style={{ minHeight: "148px", maxHeight: "192px", overflow: "hidden" }}>
        {G && (
          <div className="flex items-center gap-1 text-xs text-gray-700 mb-2">
            <G size={10} className="text-yellow-400/60" />
            {C && <><span>/</span><C size={10} className="text-cyan-400/60" /></>}
            {M && <><span>/</span><M size={10} className="text-fuchsia-400/60" /><span className="text-gray-600 ml-0.5">{mLabel}</span></>}
          </div>
        )}
        <div className="overflow-hidden">{renderPanel()}</div>
      </div>

      {/* ── NAV STACK ── */}
      <div className="w-full flex flex-col items-center gap-1.5 max-w-sm pb-1">
        <NavPill items={magentaItems} activeKey={magentaActive} onSelect={handleMagenta} color="magenta" show={showMagenta && magentaItems.length > 0} />
        <NavPill items={cyanItems}    activeKey={cyanActive}    onSelect={handleCyan}    color="cyan"    show={showCyan && cyanItems.length > 0} />
        <NavPill items={goldItems}    activeKey={goldActive}    onSelect={handleGold}    color="gold"    show={true} />
      </div>

      {/* ── MODALS ── */}
      {modal === "connect" && (
        <ConnectionModal step="connect" sdkState={sdkState}
          onClose={() => setModal(null)}
          onComplete={() => { setModal(null); setSdkState("Registered"); setToggles(t => ({ ...t, bluetooth: true })); addLog("Meta AI link established ✓", "success"); }} />
      )}
      {modal === "api" && (
        <ApiModal onClose={() => setModal(null)} saved={apiSaved}
          onSave={(cfg) => { setApiConfig(cfg); setApiSaved(true); setToggles(t => ({ ...t, api: true, ai: true })); addLog(`AI configured: ${cfg.model}`, "success"); setTimeout(() => { setModal(null); setApiSaved(false); }, 900); }} />
      )}
      {modal === "logs" && <LogsPanel logs={logs} onClose={() => setModal(null)} />}
    </div>
  );
}
