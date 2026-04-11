import React, { useState, useEffect } from 'react';
import { 
  X, 
  Volume2, 
  Cpu, 
  Globe, 
  Key, 
  Save,
  Check,
  ChevronRight,
  Camera,
  RefreshCw,
  Mic,
  Monitor,
  Terminal,
  MessageSquare,
  Upload,
  Command,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { soundService } from '../lib/sounds';
import { bridge } from '../lib/bridge';

interface NeuralOption {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
}

interface NeuralSelectorProps {
  options: NeuralOption[];
  value: string;
  onChange: (value: string) => void;
  color: 'moon' | 'sun';
}

const NeuralSelector: React.FC<NeuralSelectorProps> = ({ options, value, onChange, color }) => {
  const activeColor = color === 'moon' ? 'border-moon text-moon bg-moon/5' : 'border-sun text-sun bg-sun/5';
  
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {options.map((option) => (
        <button
          key={option.id}
          onClick={() => {
            soundService.playToggle(true);
            onChange(option.id);
          }}
          className={`flex items-start gap-4 p-4 rounded-2xl border transition-all text-left group ${
            value === option.id 
              ? activeColor 
              : 'border-slate-800 bg-void hover:border-slate-700 text-slate-400'
          }`}
        >
          <div className={`p-2 rounded-xl transition-colors ${
            value === option.id 
              ? (color === 'moon' ? 'bg-moon/20' : 'bg-sun/20') 
              : 'bg-slate-900 group-hover:bg-slate-800'
          }`}>
            {option.icon}
          </div>
          <div>
            <div className={`text-xs font-black uppercase tracking-widest ${value === option.id ? 'text-white' : ''}`}>
              {option.label}
            </div>
            {option.description && (
              <div className="text-[10px] text-slate-500 mt-1 font-medium leading-tight">
                {option.description}
              </div>
            )}
          </div>
        </button>
      ))}
    </div>
  );
};

interface SdkConfig {
  apiKey: string;
  model: string;
  environment: 'production' | 'staging' | 'development';
  customEndpoint?: string;
  systemInstructions?: string;
  handsfreeCommands?: string;
}

interface AppSettings {
  audioRoute: string;
  cameraResolution: string;
  sdkConfig: SdkConfig;
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (settings: AppSettings) => void;
  initialSettings: AppSettings;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  initialSettings 
}) => {
  const [audioRoute, setAudioRoute] = useState(initialSettings.audioRoute);
  const [cameraResolution, setCameraResolution] = useState(initialSettings.cameraResolution);
  const [sdkConfig, setSdkConfig] = useState<SdkConfig>(initialSettings.sdkConfig);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [availableDevices, setAvailableDevices] = useState<{id: string, label: string, kind: string}[]>([]);

  useEffect(() => {
    if (isOpen) {
      bridge.send('getAvailableSources').then(setAvailableDevices);
    }
  }, [isOpen]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setSdkConfig({ ...sdkConfig, handsfreeCommands: content });
        soundService.playSuccess();
      };
      reader.readAsText(file);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    soundService.playAction();
    // Simulate API call or bridge communication
    await new Promise(resolve => setTimeout(resolve, 800));
    onSave({ audioRoute, cameraResolution, sdkConfig });
    setIsSaving(false);
    setShowSuccess(true);
    soundService.playSuccess();
    setTimeout(() => {
      setShowSuccess(false);
      onClose();
    }, 1500);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-void/90 backdrop-blur-md z-50 flex items-center justify-center p-4"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 40 }}
            className="fixed inset-0 m-auto w-full max-w-2xl h-fit max-h-[90vh] glass-panel shadow-2xl z-50 overflow-hidden flex flex-col border-slate-800/50"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-8 border-b border-slate-800/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-moon/10 rounded-2xl">
                  <Cpu className="w-6 h-6 text-moon" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white tracking-tight">System Configuration</h2>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Neural & Hardware Parameters</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                onMouseEnter={() => soundService.playAction()}
                className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-8 space-y-12 custom-scrollbar">
              {/* Audio Routes */}
              <section className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-slate-200">
                    <Mic className="w-5 h-5 text-moon" />
                    <h3 className="font-bold uppercase tracking-widest text-xs">Neural Audio Input</h3>
                  </div>
                  <span className="text-[9px] font-black text-moon/50 uppercase tracking-widest">Select Active Node</span>
                </div>
                
                <NeuralSelector 
                  color="moon"
                  value={audioRoute}
                  onChange={setAudioRoute}
                  options={availableDevices
                    .filter(d => d.kind === 'audioinput' || d.id.includes('mic'))
                    .map(d => ({
                      id: d.id,
                      label: d.label,
                      description: d.id === 'meta-mic' ? 'Wearable Array' : 'System Default',
                      icon: <Mic className="w-4 h-4" />
                    }))
                  }
                />
              </section>

              {/* Camera Resolution */}
              <section className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-slate-200">
                    <Camera className="w-5 h-5 text-sun" />
                    <h3 className="font-bold uppercase tracking-widest text-xs">Visual Stream Source</h3>
                  </div>
                  <span className="text-[9px] font-black text-sun/50 uppercase tracking-widest">Fidelity Control</span>
                </div>

                <NeuralSelector 
                  color="sun"
                  value={cameraResolution}
                  onChange={setCameraResolution}
                  options={availableDevices
                    .filter(d => d.kind === 'videoinput' || d.id.includes('cam'))
                    .map(d => ({
                      id: d.id,
                      label: d.label,
                      description: d.id === 'meta-cam' ? '1080p Neural Stream' : 'Integrated Sensor',
                      icon: <Camera className="w-4 h-4" />
                    }))
                  }
                />
              </section>

              {/* SDK Configuration */}
              <section className="space-y-6">
                <div className="flex items-center gap-3 text-slate-200">
                  <Key className="w-5 h-5 text-purple-400" />
                  <h3 className="font-bold uppercase tracking-widest text-xs">Intelligence Layer</h3>
                </div>
                <div className="space-y-6 bg-slate-900/50 p-8 rounded-3xl border border-slate-800/50">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Access Token</label>
                    <div className="relative">
                      <input 
                        type="password"
                        value={sdkConfig.apiKey}
                        onChange={(e) => setSdkConfig({ ...sdkConfig, apiKey: e.target.value })}
                        placeholder="••••••••••••••••"
                        className="w-full bg-void border border-slate-800 rounded-2xl py-4 px-6 text-white focus:outline-none focus:border-moon/50 transition-all font-mono text-sm"
                      />
                      <Key className="absolute right-6 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-700" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-8">
                    <div className="space-y-6">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Neural Processing Core</label>
                      <NeuralSelector 
                        color="moon"
                        value={sdkConfig.model}
                        onChange={(val) => setSdkConfig({ ...sdkConfig, model: val })}
                        options={[
                          { id: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro', description: 'Maximum Intelligence', icon: <Cpu className="w-4 h-4" /> },
                          { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash', description: 'Low Latency', icon: <RefreshCw className="w-4 h-4" /> },
                          { id: 'custom-llm', label: 'Custom LLM', description: 'External Endpoint', icon: <Globe className="w-4 h-4" /> }
                        ]}
                      />
                    </div>

                    {sdkConfig.model === 'custom-llm' && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-3"
                      >
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Custom Endpoint URL</label>
                        <input 
                          type="text"
                          value={sdkConfig.customEndpoint || ''}
                          onChange={(e) => setSdkConfig({ ...sdkConfig, customEndpoint: e.target.value })}
                          placeholder="https://api.your-llm.com/v1"
                          className="w-full bg-void border border-slate-800 rounded-2xl py-4 px-6 text-white focus:outline-none focus:border-moon/50 transition-all font-mono text-sm"
                        />
                      </motion.div>
                    )}
                    
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Environment</label>
                      <div className="flex gap-2">
                        {(['production', 'staging', 'development'] as const).map((env) => (
                          <button
                            key={env}
                            onClick={() => {
                              soundService.playToggle(true);
                              setSdkConfig({ ...sdkConfig, environment: env });
                            }}
                            className={`flex-1 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                              sdkConfig.environment === env
                                ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/20'
                                : 'bg-void text-slate-600 hover:bg-slate-800'
                            }`}
                          >
                            {env.slice(0, 4)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* AI Behavior & Commands */}
              <section className="space-y-8">
                <div className="flex items-center gap-3 text-slate-200">
                  <Terminal className="w-5 h-5 text-moon" />
                  <h3 className="font-bold uppercase tracking-widest text-xs">Behavioral Logic</h3>
                </div>

                <div className="space-y-8">
                  {/* System Instructions */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-slate-500" />
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">System Instructions</label>
                      </div>
                      <span className="text-[9px] font-medium text-slate-600 uppercase tracking-tight">Define AI Persona & Constraints</span>
                    </div>
                    <textarea 
                      value={sdkConfig.systemInstructions || ''}
                      onChange={(e) => setSdkConfig({ ...sdkConfig, systemInstructions: e.target.value })}
                      placeholder="e.g. You are a helpful assistant for Meta Ray-Ban glasses. Keep responses concise and focused on visual context."
                      className="w-full h-32 bg-slate-900/50 border border-slate-800 rounded-3xl py-4 px-6 text-white focus:outline-none focus:border-moon/50 transition-all font-sans text-sm resize-none custom-scrollbar"
                    />
                  </div>

                  {/* Handsfree Commands */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-sun" />
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Handsfree Command Set</label>
                      </div>
                      <div className="flex gap-4">
                        <label className="cursor-pointer flex items-center gap-2 text-[9px] font-black text-sun uppercase tracking-widest hover:text-white transition-colors">
                          <Upload className="w-3 h-3" />
                          Upload .txt
                          <input type="file" accept=".txt" onChange={handleFileUpload} className="hidden" />
                        </label>
                      </div>
                    </div>
                    <div className="relative group">
                      <textarea 
                        value={sdkConfig.handsfreeCommands || ''}
                        onChange={(e) => setSdkConfig({ ...sdkConfig, handsfreeCommands: e.target.value })}
                        placeholder="Paste your command list here... (e.g. 'Take a photo', 'What am I looking at?', 'Identify this object')"
                        className="w-full h-48 bg-slate-900/50 border border-slate-800 rounded-3xl py-4 px-6 text-white focus:outline-none focus:border-sun/50 transition-all font-mono text-xs leading-relaxed resize-none custom-scrollbar"
                      />
                      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                        <Command className="w-4 h-4 text-slate-700" />
                      </div>
                    </div>
                    <p className="text-[9px] font-medium text-slate-600 uppercase tracking-tight leading-relaxed">
                      The AI will use semantic matching to recognize these commands and their variations (e.g. "Snap a pic" will match "Take a photo") based on the context of your visual stream.
                    </p>
                  </div>
                </div>
              </section>
            </div>

            {/* Footer */}
            <div className="p-8 border-t border-slate-800/50 bg-slate-900/20 flex items-center justify-between">
              <button 
                onClick={onClose}
                onMouseEnter={() => soundService.playAction()}
                className="text-slate-500 hover:text-white text-xs font-bold uppercase tracking-widest transition-colors"
              >
                Discard
              </button>
              <button 
                onClick={handleSave}
                disabled={isSaving || showSuccess}
                className={`flex items-center gap-3 px-10 py-4 rounded-2xl font-black uppercase text-xs tracking-[0.2em] transition-all active:scale-95 disabled:opacity-50 ${
                  showSuccess 
                    ? 'bg-green-600 text-white' 
                    : 'bg-moon text-void hover:bg-white shadow-xl shadow-moon/10'
                }`}
              >
                {isSaving ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : showSuccess ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isSaving ? 'Processing' : showSuccess ? 'Applied' : 'Commit Changes'}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
