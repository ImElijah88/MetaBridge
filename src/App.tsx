/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Video,
  Eye,
  Camera, 
  Activity,
  CheckCircle2,
  AlertCircle,
  Play,
  Square,
  RefreshCw,
  Layout,
  Globe,
  Code,
  Cloud,
  Brain,
  Mic,
  Settings,
  User,
  Info,
  ChevronUp,
  ChevronDown,
  Terminal,
  Zap,
  Mic2,
  ShieldAlert,
  Glasses,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Define the Bridge Interface
interface MetaBridge {
  register: () => Promise<any>;
  startStream: () => Promise<any>;
  takePhoto: () => Promise<{ image: string; path: string }>;
  getStatus: () => Promise<any>;
  analyze: (prompt: string) => Promise<{ analysis: string }>;
  speak: (text: string) => Promise<any>;
  startAudio: () => Promise<any>;
  stopAudio: () => Promise<any>;
  registerApp: (name: string, url: string) => Promise<any>;
  call: (url: string, data: any) => Promise<any>;
  toggleAutoGrant: (enabled: boolean) => Promise<any>;
  on: (event: string, callback: (payload: any) => void) => void;
}

declare global {
  interface Window {
    meta: MetaBridge;
  }
}

export default function App() {
  const [activeModule, setActiveModule] = useState<'vision' | 'ai' | 'audio' | 'webapps' | 'system'>('vision');
  const [showLogs, setShowLogs] = useState(false);
  const [isBridgeActive, setIsBridgeActive] = useState(false);
  const [sdkState, setSdkState] = useState('Unknown');
  const [streamState, setStreamState] = useState('Stopped');
  const [lastPhoto, setLastPhoto] = useState<string | null>(() => localStorage.getItem('last_neural_capture'));
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState('What do you see?');
  const [ttsText, setTtsText] = useState('Hello from your smart glasses.');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioRoute, setAudioRoute] = useState('speaker');
  const [cloudResponse, setCloudResponse] = useState<string | null>(null);
  const [isCalling, setIsCalling] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<string | null>(null);
  const [isAutoGrant, setIsAutoGrant] = useState(false);
  const [connectionStep, setConnectionStep] = useState<'onboarding' | 'verification' | 'disconnect' | null>(null);
  const [appConnectionStep, setAppConnectionStep] = useState<'request' | 'verify' | null>(null);
  const [pendingApp, setPendingApp] = useState<{ name: string; url: string } | null>(null);
  const [connectedApps, setConnectedApps] = useState<{ id: string; name: string; url: string; enabled: boolean }[]>(() => {
    const saved = localStorage.getItem('connected_webapps');
    return saved ? JSON.parse(saved) : [];
  });
  const [isTrustEnabled, setIsTrustEnabled] = useState(false);
  const [logs, setLogs] = useState<{ id: number; msg: string; type: 'info' | 'success' | 'error' }[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const [showCameraMenu, setShowCameraMenu] = useState(false);

  useEffect(() => {
    setShowCameraMenu(false);
  }, [activeModule]);

  const addLog = (msg: string, type: 'info' | 'success' | 'error' = 'info') => {
    setLogs(prev => [{ id: Date.now(), msg, type }, ...prev].slice(0, 15));
  };

  useEffect(() => {
    const checkBridge = () => {
      if (window.meta) {
        setIsBridgeActive(true);
        addLog('Neural Bridge Detected', 'success');
        
        // Listen for events
        window.meta.on('audioRouteChanged', (payload: any) => {
          setAudioRoute(payload.route);
          addLog(`Audio Route: ${payload.route}`, 'info');
        });

        window.meta.on('webviewPermissionRequested', (payload: any) => {
          addLog(`WebView Permission Requested: ${payload.resources}`, 'info');
          setPermissionStatus('Requested');
        });

        window.meta.on('webviewPermissionGranted', () => {
          addLog('WebView Permission Granted', 'success');
          setPermissionStatus('Granted');
        });

        window.meta.on('webviewPermissionDenied', () => {
          addLog('WebView Permission Denied', 'error');
          setPermissionStatus('Denied');
        });

        updateStatus();
      } else {
        setIsBridgeActive(false);
      }
    };

    const interval = setInterval(checkBridge, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Proactive Onboarding Check
    const hasConnected = localStorage.getItem('neural_link_established');
    if (!hasConnected && sdkState !== 'Registered') {
      setConnectionStep('onboarding');
    }
  }, [sdkState]);

  const updateStatus = async () => {
    if (!window.meta) return;
    try {
      const [reg, stream] = await window.meta.getStatus();
      setSdkState(reg.state);
      setStreamState(stream.state);
    } catch (e) {
      addLog('Failed to fetch status', 'error');
    }
  };

  const handleTakePhoto = async () => {
    if (!window.meta) return;
    setIsCapturing(true);
    addLog('Requesting Photo...');
    try {
      const result = await window.meta.takePhoto();
      setLastPhoto(result.image);
      localStorage.setItem('last_neural_capture', result.image);
      addLog('Photo Captured Successfully', 'success');
    } catch (e) {
      addLog(`Capture Error: ${e}`, 'error');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleCameraAction = () => {
    if (activeModule !== 'vision') {
      setActiveModule('vision');
      addLog('Switching to Vision Feed', 'info');
    } else {
      setShowCameraMenu(!showCameraMenu);
    }
  };

  const handleToggleStream = async () => {
    if (!window.meta) return;
    addLog('Toggling Stream...');
    try {
      await window.meta.startStream();
      setTimeout(updateStatus, 1000);
    } catch (e) {
      addLog(`Stream Error: ${e}`, 'error');
    }
  };

  const handleAnalyze = async () => {
    if (!window.meta || isAnalyzing) return;
    setIsAnalyzing(true);
    setAnalysis(null);
    addLog('AI Analyzing View...');
    try {
      const result = await window.meta.analyze(aiPrompt);
      setAnalysis(result.analysis);
      addLog('AI Analysis Complete', 'success');
    } catch (err) {
      addLog(`AI Error: ${err}`, 'error');
      setAnalysis('Error: AI analysis failed.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSpeak = async () => {
    if (!window.meta || isSpeaking) return;
    setIsSpeaking(true);
    addLog('Sending TTS to Glasses...');
    try {
      await window.meta.speak(ttsText);
      addLog('TTS Sent', 'success');
    } catch (err) {
      addLog(`TTS Error: ${err}`, 'error');
    } finally {
      setIsSpeaking(false);
    }
  };

  const handleConnect = async () => {
    if (sdkState === 'Registered') {
      setConnectionStep('disconnect');
    } else {
      setConnectionStep('onboarding');
    }
  };

  const finalizeConnection = async () => {
    if (!window.meta) return;
    setConnectionStep(null);
    localStorage.setItem('neural_link_established', 'true');
    addLog('Initiating Neural Link...', 'info');
    
    // Proactively request WebView permissions
    try {
      addLog('Requesting System Permissions...', 'info');
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach(track => track.stop());
      addLog('System Permissions Granted', 'success');
    } catch (err) {
      addLog('Permission request failed', 'error');
    }

    try {
      await window.meta.register();
      addLog('Redirecting to Meta AI...', 'success');
    } catch (err) {
      addLog(`Connection failed: ${err}`, 'error');
    }
  };

  const finalizeDisconnect = async () => {
    setConnectionStep(null);
    localStorage.removeItem('neural_link_established');
    addLog('Neural Link Terminated', 'info');
    setSdkState('Disconnected');
  };

  const handleRegisterApp = async (name: string, url: string) => {
    setPendingApp({ name, url });
    setAppConnectionStep('request');
  };

  const finalizeAppConnection = async () => {
    if (!pendingApp || !window.meta) return;
    try {
      await window.meta.registerApp(pendingApp.name, pendingApp.url);
      const newApp = {
        id: Math.random().toString(36).substr(2, 9),
        name: pendingApp.name,
        url: pendingApp.url,
        enabled: true
      };
      const updatedApps = [...connectedApps, newApp];
      setConnectedApps(updatedApps);
      localStorage.setItem('connected_webapps', JSON.stringify(updatedApps));
      addLog(`App "${pendingApp.name}" connected`, 'success');
    } catch (err) {
      addLog(`App registration failed: ${err}`, 'error');
    } finally {
      setAppConnectionStep(null);
      setPendingApp(null);
      setIsTrustEnabled(false);
    }
  };

  const toggleApp = (id: string) => {
    const updatedApps = connectedApps.map(app => 
      app.id === id ? { ...app, enabled: !app.enabled } : app
    );
    setConnectedApps(updatedApps);
    localStorage.setItem('connected_webapps', JSON.stringify(updatedApps));
    const app = updatedApps.find(a => a.id === id);
    addLog(`App "${app?.name}" ${app?.enabled ? 'Enabled' : 'Disabled'}`, 'info');
  };

  const removeApp = (id: string) => {
    const updatedApps = connectedApps.filter(app => app.id !== id);
    setConnectedApps(updatedApps);
    localStorage.setItem('connected_webapps', JSON.stringify(updatedApps));
    addLog('App connection removed', 'info');
  };

  const handleCallFunction = async () => {
    if (!window.meta || isCalling) return;
    setIsCalling(true);
    setCloudResponse(null);
    addLog('Calling Cloud Function...');
    try {
      const result = await window.meta.call('https://us-central1-myapp.cloudfunctions.net/processImage', {
        timestamp: Date.now(),
        action: 'ping'
      });
      setCloudResponse(result.response);
      addLog('Cloud Function Success', 'success');
    } catch (err) {
      addLog(`Cloud Error: ${err}`, 'error');
      setCloudResponse('Error: Function call failed.');
    } finally {
      setIsCalling(false);
    }
  };

  const handleRequestWebViewMedia = async () => {
    addLog('Requesting Phone Media (WebView)...');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      addLog('Phone Media Stream Active', 'success');
      // Stop stream immediately as this is just a test
      stream.getTracks().forEach(track => track.stop());
    } catch (err) {
      addLog(`Media Request Failed: ${err}`, 'error');
    }
  };

  const handleToggleAutoGrant = async () => {
    if (!window.meta) return;
    const newState = !isAutoGrant;
    try {
      await window.meta.toggleAutoGrant(newState);
      setIsAutoGrant(newState);
      addLog(`Auto-grant ${newState ? 'Enabled' : 'Disabled'}`, 'info');
    } catch (err) {
      addLog(`Toggle failed: ${err}`, 'error');
    }
  };

  return (
    <div className="h-screen w-screen bg-[#020617] text-slate-200 font-sans overflow-hidden flex flex-col relative select-none">
      {/* Connection Flow Modals */}
      <AnimatePresence>
        {connectionStep && (
          <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConnectionStep(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              className="relative w-full max-w-md bg-slate-900 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              {connectionStep === 'onboarding' ? (
                <div className="p-8 flex flex-col items-center text-center">
                  <div className="w-20 h-20 bg-blue-600/10 rounded-full flex items-center justify-center mb-8">
                    <Glasses className="w-10 h-10 text-blue-500" />
                  </div>
                  
                  <div className="space-y-6 w-full mb-10">
                    <div className="flex items-start gap-4 text-left">
                      <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
                        <Video className="w-4 h-4 text-slate-400" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">Video Capture</h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed">Record videos directly from your glasses, from your point of view.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4 text-left">
                      <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
                        <Mic2 className="w-4 h-4 text-slate-400" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">Open-Ear Audio</h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed">Hear notifications while keeping your ears open to the world around you.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4 text-left">
                      <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
                        <Activity className="w-4 h-4 text-slate-400" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">Enjoy On-the-Go</h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed">Stay hands-free while you move through your day. Move freely, stay connected.</p>
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-500 mb-6 px-4">
                    You'll be redirected to the Meta AI app to confirm your connection.
                  </p>

                  <button 
                    onClick={() => setConnectionStep('verification')}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-full text-sm font-bold transition-all active:scale-95 shadow-lg shadow-blue-600/20"
                  >
                    Connect my glasses
                  </button>
                </div>
              ) : connectionStep === 'verification' ? (
                <div className="p-8">
                  <div className="flex justify-between items-center mb-6">
                    <button onClick={() => setConnectionStep('onboarding')} className="p-2 hover:bg-white/5 rounded-full transition-colors">
                      <X className="w-5 h-5 text-slate-400" />
                    </button>
                  </div>

                  <h3 className="text-lg font-bold text-white mb-8 text-center px-4">
                    Connect CameraAccess to your Meta devices?
                  </h3>

                  <div className="bg-white/5 rounded-3xl p-6 mb-10">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1">
                        <h4 className="text-sm font-bold text-white mb-1">Unverified app</h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          This app was created by a third-party developer and is not reviewed or published by Meta. By continuing, you're allowing it to connect to your devices. Only proceed if you trust the source.
                        </p>
                      </div>
                      <button 
                        onClick={() => setIsTrustEnabled(!isTrustEnabled)}
                        className={`w-11 h-6 rounded-full transition-all relative shrink-0 ${isTrustEnabled ? 'bg-blue-600' : 'bg-slate-700'}`}
                      >
                        <motion.div 
                          animate={{ x: isTrustEnabled ? 22 : 2 }}
                          className="absolute top-1 left-0 w-4 h-4 bg-white rounded-full shadow-sm"
                        />
                      </button>
                    </div>
                  </div>

                  <button 
                    disabled={!isTrustEnabled}
                    onClick={finalizeConnection}
                    className={`w-full py-4 rounded-full text-sm font-bold transition-all active:scale-95 shadow-lg ${
                      isTrustEnabled 
                        ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/20' 
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Connect
                  </button>
                </div>
              ) : (
                <div className="p-8 flex flex-col items-center text-center">
                  <div className="w-12 h-1 bg-slate-800 rounded-full mb-8 opacity-50" />
                  
                  <h3 className="text-xl font-bold text-white mb-4">
                    Disconnect this app?
                  </h3>
                  
                  <p className="text-sm text-slate-400 mb-10 px-6">
                    CameraAccess will be removed from your connected apps.
                  </p>

                  <div className="w-full space-y-3">
                    <button 
                      onClick={finalizeDisconnect}
                      className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-full text-sm font-bold transition-all active:scale-95 shadow-lg shadow-blue-600/20"
                    >
                      Disconnect
                    </button>
                    <button 
                      onClick={() => setConnectionStep(null)}
                      className="w-full py-4 bg-slate-800/50 hover:bg-slate-800 text-slate-300 rounded-full text-sm font-bold transition-all active:scale-95"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {appConnectionStep && pendingApp && (
          <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAppConnectionStep(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              className="relative w-full max-w-md bg-slate-900 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              {appConnectionStep === 'request' ? (
                <div className="p-8 flex flex-col items-center text-center">
                  <div className="w-20 h-20 bg-cyan-500/10 rounded-full flex items-center justify-center mb-8">
                    <Globe className="w-10 h-10 text-cyan-500" />
                  </div>
                  
                  <h3 className="text-xl font-bold text-white mb-4">
                    Connect {pendingApp.name}?
                  </h3>
                  
                  <p className="text-sm text-slate-400 mb-10 px-6">
                    This webapp wants to access your neural bridge at <span className="text-cyan-400/80 break-all">{pendingApp.url}</span>.
                  </p>

                  <div className="w-full space-y-3">
                    <button 
                      onClick={() => setAppConnectionStep('verify')}
                      className="w-full py-4 bg-cyan-500 hover:bg-cyan-400 text-black rounded-full text-sm font-bold transition-all active:scale-95 shadow-lg shadow-cyan-500/20"
                    >
                      Review Connection
                    </button>
                    <button 
                      onClick={() => setAppConnectionStep(null)}
                      className="w-full py-4 bg-slate-800/50 hover:bg-slate-800 text-slate-300 rounded-full text-sm font-bold transition-all active:scale-95"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-8">
                  <div className="flex justify-between items-center mb-6">
                    <button onClick={() => setAppConnectionStep('request')} className="p-2 hover:bg-white/5 rounded-full transition-colors">
                      <X className="w-5 h-5 text-slate-400" />
                    </button>
                  </div>

                  <h3 className="text-lg font-bold text-white mb-8 text-center px-4">
                    Allow {pendingApp.name} to connect?
                  </h3>

                  <div className="bg-white/5 rounded-3xl p-6 mb-10">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1">
                        <h4 className="text-sm font-bold text-white mb-1">Unverified WebApp</h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          By continuing, you're allowing this webapp to connect to your Meta devices and access neural streams. Only proceed if you trust this source.
                        </p>
                      </div>
                      <button 
                        onClick={() => setIsTrustEnabled(!isTrustEnabled)}
                        className={`w-11 h-6 rounded-full transition-all relative shrink-0 ${isTrustEnabled ? 'bg-cyan-500' : 'bg-slate-700'}`}
                      >
                        <motion.div 
                          animate={{ x: isTrustEnabled ? 22 : 2 }}
                          className="absolute top-1 left-0 w-4 h-4 bg-white rounded-full shadow-sm"
                        />
                      </button>
                    </div>
                  </div>

                  <button 
                    disabled={!isTrustEnabled}
                    onClick={finalizeAppConnection}
                    className={`w-full py-4 rounded-full text-sm font-bold transition-all active:scale-95 shadow-lg ${
                      isTrustEnabled 
                        ? 'bg-cyan-500 hover:bg-cyan-400 text-black shadow-cyan-500/20' 
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Confirm Connection
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Background Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(34,211,238,0.05)_0%,transparent_70%)] pointer-events-none" />

      {/* Top Status Bar (System Layer) */}
      <header className="h-14 border-b border-slate-800/50 flex items-center justify-between px-6 bg-black/20 backdrop-blur-md z-20 shrink-0">
        <div className="flex items-center gap-3">
          <div className={`w-2 h-2 rounded-full ${isBridgeActive ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
          <div className="flex flex-col">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 leading-none">
              {isBridgeActive ? 'Bridge Active' : 'Bridge Offline'}
            </span>
            <span className="text-[8px] font-bold text-slate-600 uppercase mt-0.5">Neural Link 1.0</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-4 mr-2">
            <div className="flex items-center gap-1.5">
              <Zap className={`w-3 h-3 ${sdkState === 'Registered' ? 'text-cyan-400' : 'text-slate-700'}`} />
              <span className="text-[9px] font-bold text-slate-600 uppercase">SDK</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Activity className={`w-3 h-3 ${streamState === 'STREAMING' ? 'text-cyan-400' : 'text-slate-700'}`} />
              <span className="text-[9px] font-bold text-slate-600 uppercase">Live</span>
            </div>
          </div>
          
          <button 
            onClick={handleConnect}
            className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-all active:scale-95 hover:border-cyan-500/50"
          >
            <User className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Stage (Content Layer) */}
      <main className="flex-1 relative flex flex-col overflow-hidden scrollbar-none">
        <AnimatePresence mode="wait">
          {activeModule === 'vision' && (
            <motion.div 
              key="vision"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="absolute inset-0 p-4 flex flex-col"
            >
              <div className="flex-1 bg-black/40 rounded-[2rem] border border-slate-800/50 overflow-hidden relative group">
                {lastPhoto ? (
                  <img 
                    src={`data:image/jpeg;base64,${lastPhoto}`} 
                    alt="Neural Feed" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                    <div className="w-20 h-20 rounded-full bg-slate-900 flex items-center justify-center border border-slate-800">
                      <Camera className="w-8 h-8 text-slate-700" />
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-600">Feed Offline</p>
                  </div>
                )}
                <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
                  <span className="text-[9px] font-bold text-white/50 uppercase tracking-widest">Glasses View</span>
                </div>
              </div>
            </motion.div>
          )}

          {activeModule === 'ai' && (
            <motion.div 
              key="ai"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute inset-0 p-6 flex flex-col gap-6"
            >
              <div className="flex-1 bg-cyan-500/5 rounded-[2rem] border border-cyan-500/20 p-6 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
                <div className="flex items-center gap-3 mb-2">
                  <Brain className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-cyan-400">Neural Analysis</h3>
                </div>
                {analysis ? (
                  <p className="text-sm text-slate-300 leading-relaxed font-medium">{analysis}</p>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-600 italic text-xs">
                    {isAnalyzing ? (
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-12 h-12 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                        <span>AI is thinking...</span>
                      </div>
                    ) : 'Awaiting prompt...'}
                  </div>
                )}
              </div>
              <div className="bg-slate-900/50 rounded-2xl border border-slate-800 p-4">
                <input 
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="w-full bg-transparent border-none text-white text-sm focus:ring-0 placeholder-slate-600"
                  placeholder="Ask neural network..."
                />
              </div>
            </motion.div>
          )}

          {activeModule === 'audio' && (
            <motion.div 
              key="audio"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="absolute inset-0 p-6 flex flex-col gap-6"
            >
              <div className="flex-1 bg-slate-900/30 rounded-[2rem] border border-slate-800 p-8 flex flex-col items-center justify-center gap-8">
                <div className={`w-32 h-32 rounded-full border-2 flex items-center justify-center transition-all duration-500 ${
                  isSpeaking ? 'bg-cyan-500/20 border-cyan-400 scale-110 shadow-[0_0_40px_rgba(34,211,238,0.2)]' : 'bg-slate-900 border-slate-800'
                }`}>
                  <Mic className={`w-12 h-12 ${isSpeaking ? 'text-cyan-400' : 'text-slate-700'}`} />
                </div>
                <div className="text-center space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Audio Route</p>
                  <p className="text-xl font-bold text-white uppercase">{audioRoute}</p>
                </div>
              </div>
              <div className="bg-slate-900/50 rounded-2xl border border-slate-800 p-4">
                <textarea 
                  value={ttsText}
                  onChange={(e) => setTtsText(e.target.value)}
                  className="w-full bg-transparent border-none text-white text-sm focus:ring-0 placeholder-slate-600 h-20 resize-none"
                  placeholder="Type to speak..."
                />
              </div>
            </motion.div>
          )}

          {activeModule === 'webapps' && (
            <motion.div 
              key="webapps"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="absolute inset-0 p-6 flex flex-col gap-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Globe className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-cyan-400">Connected WebApps</h3>
                </div>
                <button 
                  onClick={() => handleRegisterApp('New WebApp', 'https://example.com')}
                  className="px-4 py-2 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest text-cyan-400 hover:bg-cyan-500/20 transition-all active:scale-95"
                >
                  Connect New
                </button>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4">
                {connectedApps.length > 0 ? (
                  connectedApps.map(app => (
                    <div key={app.id} className="bg-slate-900/50 border border-slate-800 p-5 rounded-[2rem] flex items-center justify-between group hover:border-cyan-500/30 transition-all">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-colors ${app.enabled ? 'bg-cyan-500/10 text-cyan-400' : 'bg-slate-800 text-slate-600'}`}>
                          <Globe className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className={`text-sm font-bold transition-colors ${app.enabled ? 'text-white' : 'text-slate-500'}`}>{app.name}</h4>
                          <p className="text-[10px] text-slate-600 font-mono truncate max-w-[150px]">{app.url}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => toggleApp(app.id)}
                          className={`w-10 h-5 rounded-full transition-all relative ${app.enabled ? 'bg-cyan-500' : 'bg-slate-800'}`}
                        >
                          <motion.div 
                            animate={{ x: app.enabled ? 22 : 2 }}
                            className="absolute top-0.5 left-0 w-4 h-4 bg-white rounded-full shadow-sm"
                          />
                        </button>
                        <button 
                          onClick={() => removeApp(app.id)}
                          className="p-2 text-slate-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-600 gap-4 opacity-50">
                    <Globe className="w-12 h-12" />
                    <p className="text-xs font-medium uppercase tracking-widest">No WebApps Connected</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeModule === 'system' && (
            <motion.div 
              key="system"
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute inset-0 p-4 flex flex-col items-center justify-center overflow-hidden"
            >
              <div className="w-full max-w-md space-y-6">
                {/* Core Engine Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-2">
                    <h3 className="text-[9px] font-black uppercase tracking-[0.3em] text-cyan-500/50">Core Engine</h3>
                    <span className="text-[8px] font-bold text-slate-600 uppercase">v1.0.4</span>
                  </div>
                  <div className="grid gap-1.5">
                    <StatusItem label="SDK Engine" value={sdkState} active={sdkState === 'Registered'} />
                    <StatusItem label="Neural Stream" value={streamState} active={streamState === 'STREAMING'} />
                    <StatusItem label="Permissions" value={permissionStatus || 'Idle'} active={permissionStatus === 'Granted'} />
                  </div>
                  
                  {/* Primary Connection Button */}
                  <button 
                    onClick={handleConnect}
                    className={`w-full py-3 rounded-2xl text-[9px] font-black uppercase tracking-[0.2em] transition-all active:scale-95 flex items-center justify-center gap-3 ${
                      sdkState === 'Registered' 
                        ? 'bg-green-500/10 border border-green-500/20 text-green-400' 
                        : 'bg-cyan-500 text-black hover:bg-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                    }`}
                  >
                    <Zap className="w-3 h-3" />
                    {sdkState === 'Registered' ? 'Neural Link Established' : 'Connect My Glasses'}
                  </button>
                </div>
                
                {/* Cloud Pipeline Section */}
                <div className="p-4 bg-cyan-500/5 rounded-[1.5rem] border border-cyan-500/10 space-y-2 relative overflow-hidden group">
                  <div className="absolute -top-4 -right-4 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                    <Cloud className="w-16 h-16 text-cyan-400" />
                  </div>
                  <div className="flex items-center gap-2 text-cyan-400">
                    <Cloud className="w-3 h-3" />
                    <span className="text-[9px] font-black uppercase tracking-widest">Cloud Pipeline</span>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    Neural Bridge is connected to Firebase. All captures are processed via secure cloud functions with end-to-end encryption.
                  </p>
                </div>

                {/* Footer Info */}
                <div className="flex justify-center gap-6 opacity-30">
                  <div className="flex items-center gap-1.5">
                    <Info className="w-3 h-3" />
                    <span className="text-[8px] font-bold uppercase tracking-widest">Documentation</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Settings className="w-3 h-3" />
                    <span className="text-[8px] font-bold uppercase tracking-widest">Advanced</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Control Deck (Interaction Layer) */}
      <footer className="shrink-0 pb-8 pt-4 px-6 flex flex-col items-center gap-6 bg-gradient-to-t from-black to-transparent z-30">
        
        {/* Logs Panel (Floating) */}
        <AnimatePresence>
          {showLogs && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 160, opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="w-full max-w-md bg-black/80 backdrop-blur-xl rounded-3xl border border-slate-800 overflow-hidden flex flex-col mb-2"
            >
              <div className="h-8 border-b border-slate-800 flex items-center justify-between px-4 shrink-0">
                <span className="text-[8px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                  <Terminal className="w-3 h-3" />
                  System Logs
                </span>
                <button onClick={() => setShowLogs(false)} className="text-slate-500 hover:text-white">
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 p-4 overflow-y-auto font-mono text-[9px] space-y-2 custom-scrollbar">
                {logs.map(log => (
                  <div key={log.id} className={`flex gap-2 ${
                    log.type === 'success' ? 'text-green-400' :
                    log.type === 'error' ? 'text-red-400' :
                    'text-slate-500'
                  }`}>
                    <span className="opacity-30">[{new Date(log.id).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}]</span>
                    <span>{log.msg}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sub Navbar (Secondary Actions) */}
        <div className="border-beam-container">
          <div className="absolute inset-0 rounded-full overflow-hidden pointer-events-none">
            <div className="border-beam-moon" />
          </div>
          <div className="relative bg-slate-900/80 backdrop-blur-2xl border border-cyan-500/10 rounded-full px-4 py-1.5 flex items-center gap-2 shadow-[0_10px_30px_rgba(34,211,238,0.1)] z-10">
            {activeModule === 'vision' && (
              <>
                <span className="text-[8px] font-black uppercase tracking-[0.2em] text-cyan-500/40 mr-2">Vision</span>
                <Tooltip text={streamState === 'STREAMING' ? 'Stop Stream' : 'Start Stream'}>
                  <NavAction 
                    icon={streamState === 'STREAMING' ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />} 
                    label="Stream" 
                    active={streamState === 'STREAMING'}
                    onClick={handleToggleStream} 
                  />
                </Tooltip>
                <div className="w-px h-4 bg-cyan-500/20 mx-1" />
                <Tooltip text="Capture Photo">
                  <NavAction icon={<Camera className="w-4 h-4" />} label="Photo" onClick={handleTakePhoto} loading={isCapturing} />
                </Tooltip>
                <div className="w-px h-4 bg-cyan-500/20 mx-1" />
                <Tooltip text="Refresh Status">
                  <NavAction icon={<RefreshCw className="w-4 h-4" />} label="Update" onClick={updateStatus} />
                </Tooltip>
              </>
            )}
            {activeModule === 'ai' && (
              <>
                <span className="text-[8px] font-black uppercase tracking-[0.2em] text-cyan-500/40 mr-2">Neural AI</span>
                <Tooltip text="Run AI Analysis">
                  <NavAction icon={<Brain className="w-4 h-4" />} label="Analyze" onClick={handleAnalyze} loading={isAnalyzing} />
                </Tooltip>
                <div className="w-px h-4 bg-cyan-500/20 mx-1" />
                <Tooltip text="Edit Prompt">
                  <NavAction icon={<Code className="w-4 h-4" />} label="Prompt" onClick={() => {}} />
                </Tooltip>
              </>
            )}
            {activeModule === 'audio' && (
              <>
                <span className="text-[8px] font-black uppercase tracking-[0.2em] text-cyan-500/40 mr-2">Audio</span>
                <Tooltip text="Send TTS">
                  <NavAction icon={<Zap className="w-4 h-4" />} label="Speak" onClick={handleSpeak} loading={isSpeaking} />
                </Tooltip>
                <div className="w-px h-4 bg-cyan-500/20 mx-1" />
                <Tooltip text="Audio Info">
                  <NavAction icon={<Info className="w-4 h-4" />} label="Route" onClick={() => {}} />
                </Tooltip>
              </>
            )}
            {activeModule === 'webapps' && (
              <>
                <span className="text-[8px] font-black uppercase tracking-[0.2em] text-cyan-500/40 mr-2">WebApps</span>
                <Tooltip text="Refresh Apps">
                  <NavAction icon={<RefreshCw className="w-4 h-4" />} label="Sync" onClick={() => {}} />
                </Tooltip>
                <div className="w-px h-4 bg-cyan-500/20 mx-1" />
                <Tooltip text="App Documentation">
                  <NavAction icon={<Info className="w-4 h-4" />} label="Docs" onClick={() => {}} />
                </Tooltip>
              </>
            )}
            {activeModule === 'system' && (
              <>
                <span className="text-[8px] font-black uppercase tracking-[0.2em] text-cyan-500/40 mr-2">System</span>
                <Tooltip text="Auto-Grant Permissions">
                  <NavAction icon={<Zap className="w-4 h-4" />} label="Auto" active={isAutoGrant} onClick={handleToggleAutoGrant} />
                </Tooltip>
                <div className="w-px h-4 bg-cyan-500/20 mx-1" />
                <Tooltip text="Toggle Debug Logs">
                  <NavAction icon={<Terminal className="w-4 h-4" />} label="Logs" onClick={() => setShowLogs(!showLogs)} />
                </Tooltip>
              </>
            )}
          </div>
        </div>

        {/* Primary Navbar (Middle) */}
        <div className="border-beam-container">
          <div className="absolute inset-0 rounded-[2.5rem] overflow-hidden pointer-events-none">
            <div className="border-beam" />
          </div>
          <div className="relative bg-black/60 backdrop-blur-2xl border border-white/5 rounded-[2.5rem] p-2 flex items-center gap-2 shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-10">
            <Tooltip text="Neural AI">
              <ModuleButton 
                active={activeModule === 'ai'} 
                onClick={() => setActiveModule('ai')}
                icon={<Brain className="w-6 h-6" />}
              />
            </Tooltip>
            <Tooltip text="Audio Control">
              <ModuleButton 
                active={activeModule === 'audio'} 
                onClick={() => setActiveModule('audio')}
                icon={<Mic className="w-6 h-6" />}
              />
            </Tooltip>
            
            {/* Main Action Button (Sun) - Consolidated Camera Access */}
            <Tooltip text={activeModule === 'vision' ? 'Camera Options' : 'Camera Access'}>
              <div className="relative">
                <AnimatePresence>
                  {showCameraMenu && activeModule === 'vision' && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.9 }}
                      className="absolute bottom-full mb-6 left-1/2 -translate-x-1/2 flex flex-col gap-2 p-2 bg-black/90 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl z-[100] min-w-[140px]"
                    >
                      <button 
                        onClick={() => { handleTakePhoto(); setShowCameraMenu(false); }}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-2xl transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-full bg-sun/10 flex items-center justify-center group-hover:bg-sun/20">
                          <Camera className="w-4 h-4 text-sun" />
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-white">Photo</span>
                      </button>
                      <button 
                        onClick={() => { handleToggleStream(); setShowCameraMenu(false); }}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-2xl transition-colors group"
                      >
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${streamState === 'STREAMING' ? 'bg-red-500/10 group-hover:bg-red-500/20' : 'bg-cyan-500/10 group-hover:bg-cyan-500/20'}`}>
                          {streamState === 'STREAMING' ? <Square className="w-4 h-4 text-red-500" /> : <Play className="w-4 h-4 text-cyan-500" />}
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-white">
                          {streamState === 'STREAMING' ? 'Stop' : 'Stream'}
                        </span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button 
                  onClick={handleCameraAction}
                  disabled={isCapturing || !isBridgeActive}
                  className={`w-16 h-16 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-[0_0_30px_rgba(250,191,21,0.2)] ${
                    isCapturing ? 'bg-yellow-500/50 animate-pulse' : 
                    isBridgeActive ? 'bg-sun hover:bg-yellow-400' : 'bg-slate-800'
                  } ${activeModule === 'vision' ? 'ring-2 ring-yellow-500/50 ring-offset-2 ring-offset-black' : ''}`}
                >
                  <Camera className={`w-8 h-8 ${isBridgeActive ? 'text-black' : 'text-slate-600'}`} />
                </button>
              </div>
            </Tooltip>

            <Tooltip text="WebApps Module">
              <ModuleButton 
                active={activeModule === 'webapps'} 
                onClick={() => setActiveModule('webapps')}
                icon={<Globe className="w-6 h-6" />}
              />
            </Tooltip>
            <Tooltip text="System Settings">
              <ModuleButton 
                active={activeModule === 'system'} 
                onClick={() => setActiveModule('system')}
                icon={<Settings className="w-6 h-6" />}
              />
            </Tooltip>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Tooltip({ children, text }: { children: React.ReactNode; text: string }) {
  return (
    <div className="group relative flex flex-col items-center">
      {children}
      <div className="absolute bottom-full mb-4 flex flex-col items-center opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0 pointer-events-none z-[100]">
        <div className="bg-black/90 backdrop-blur-xl text-cyan-400 text-[8px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-full border border-cyan-500/20 whitespace-nowrap shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
          {text}
        </div>
        <div className="w-1.5 h-1.5 bg-black/90 border-r border-b border-cyan-500/20 rotate-45 -mt-1" />
      </div>
    </div>
  );
}

function ModuleButton({ active, onClick, icon }: { active: boolean; onClick: () => void; icon: React.ReactNode }) {
  return (
    <button 
      onClick={onClick}
      className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
        active ? 'bg-white/10 text-white' : 'text-slate-600 hover:text-slate-400'
      }`}
    >
      {icon}
    </button>
  );
}

function NavAction({ icon, label, active, onClick, loading }: { icon: React.ReactNode; label: string; active?: boolean; onClick: () => void; loading?: boolean }) {
  return (
    <button 
      onClick={onClick}
      disabled={loading}
      className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all active:scale-95 ${
        active ? 'bg-cyan-500/20 text-cyan-400' : 'text-slate-500 hover:text-slate-300'
      }`}
    >
      {loading ? <RefreshCw className="w-3 h-3 animate-spin" /> : icon}
      <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
    </button>
  );
}

function StatusItem({ label, value, active }: { label: string; value: string; active: boolean }) {
  return (
    <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-2xl border border-slate-800/50">
      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</span>
      <div className="flex items-center gap-3">
        <span className={`text-[10px] font-black uppercase ${active ? 'text-cyan-400' : 'text-slate-600'}`}>
          {value}
        </span>
        <div className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.5)]' : 'bg-slate-800'}`} />
      </div>
    </div>
  );
}
