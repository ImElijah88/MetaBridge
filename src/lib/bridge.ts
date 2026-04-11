/**
 * Bridge interface for communicating with the Android Native host.
 */

export interface AudioState {
  currentOwner: string;
  focusGranted: boolean;
  route: string;
}

export interface PermissionState {
  android: string;
  metaRegistration: string;
  metaCamera: string;
  metaAudio: string;
}

export interface DeviceState {
  connected: boolean;
  battery: number;
  cameraActive: boolean;
  rssi: number; // Signal strength
  lastSeen: string;
  isScanning: boolean;
}

type EventCallback = (payload: any) => void;

class Bridge {
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private isNative: boolean = false;
  private mockState: {
    permissions: PermissionState;
    audio: AudioState;
    device: DeviceState;
    settings: any;
  };

  constructor() {
    this.isNative = !!(window as any).NativeBridge;
    
    // Initialize mock state from localStorage or defaults
    const savedState = localStorage.getItem('bridge_mock_state');
    this.mockState = savedState ? JSON.parse(savedState) : {
      permissions: { android: 'granted', metaRegistration: 'registered', metaCamera: 'granted', metaAudio: 'granted' },
      audio: { currentOwner: 'none', focusGranted: false, route: 'speaker' },
      device: { connected: true, battery: 85, cameraActive: false, rssi: -65, lastSeen: new Date().toISOString(), isScanning: false },
      settings: {}
    };

    // Setup listener for native events
    if (this.isNative) {
      (window as any).NativeBridge._receive = (json: any) => {
        const { type, payload } = json;
        this.emit(type, payload);
      };
    }
  }

  private saveMockState() {
    localStorage.setItem('bridge_mock_state', JSON.stringify(this.mockState));
  }

  async send(type: string, payload: any = {}): Promise<any> {
    if (!this.isNative) {
      return this.mockResponse(type, payload);
    }
    return (window as any).NativeBridge.send(type, payload);
  }

  on(type: string, callback: EventCallback) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(callback);
    return () => this.off(type, callback);
  }

  private off(type: string, callback: EventCallback) {
    this.listeners.get(type)?.delete(callback);
  }

  private emit(type: string, payload: any) {
    this.listeners.get(type)?.forEach(cb => cb(payload));
  }

  private async mockResponse(type: string, payload: any): Promise<any> {
    console.log(`[Bridge Mock] Handling ${type}`, payload);
    
    // Simulate network/processing delay
    await new Promise(resolve => setTimeout(resolve, 150));

    switch (type) {
      case 'getPermissionState':
        return this.mockState.permissions;
      case 'getAudioState':
        return this.mockState.audio;
      case 'getDeviceState':
        return this.mockState.device;
      
      case 'startWebAudioSession':
        this.mockState.audio.currentOwner = 'web';
        this.mockState.audio.focusGranted = true;
        this.saveMockState();
        this.emit('audioFocusGranted', {});
        return true;
      
      case 'stopWebAudioSession':
        this.mockState.audio.currentOwner = 'none';
        this.mockState.audio.focusGranted = false;
        this.saveMockState();
        this.emit('audioFocusLost', {});
        return true;

      case 'startCamera':
        this.mockState.device.cameraActive = true;
        this.saveMockState();
        this.emit('deviceStateChanged', this.mockState.device);
        return true;

      case 'stopCamera':
        this.mockState.device.cameraActive = false;
        this.saveMockState();
        this.emit('deviceStateChanged', this.mockState.device);
        return true;

      case 'connectGlasses':
        if (!this.isNative && (this as any)._pendingDevice) {
          try {
            const device = (this as any)._pendingDevice;
            console.log(`Attempting GATT connection to ${device.name}...`);
            
            // Real Web Bluetooth Connection
            if (device.gatt) {
              await device.gatt.connect();
              this.mockState.device.connected = true;
              this.mockState.device.battery = 100;
              this.mockState.device.rssi = -40;
              this.mockState.device.lastSeen = new Date().toISOString();
              this.saveMockState();
              this.emit('deviceConnected', {});
              this.emit('deviceStateChanged', this.mockState.device);
              return true;
            }
          } catch (e) {
            console.error('GATT Connection failed:', e);
          }
        }

        // Fallback to simulation
        this.mockState.device.connected = true;
        this.mockState.device.battery = 100;
        this.mockState.device.rssi = -42;
        this.mockState.device.lastSeen = new Date().toISOString();
        this.saveMockState();
        this.emit('deviceConnected', {});
        this.emit('deviceStateChanged', this.mockState.device);
        return true;

      case 'startScan':
        if (!this.isNative && (navigator as any).bluetooth) {
          try {
            this.mockState.device.isScanning = true;
            this.emit('deviceStateChanged', this.mockState.device);

            // This triggers the REAL browser bluetooth picker
            const device = await (navigator as any).bluetooth.requestDevice({
              acceptAllDevices: true,
              optionalServices: ['battery_service', 'device_information']
            });
            
            this.emit('bluetoothDeviceFound', { 
              name: device.name || 'Meta Glasses (Detected)', 
              rssi: -55
            });
            
            this.mockState.device.isScanning = false;
            this.saveMockState();
            this.emit('deviceStateChanged', this.mockState.device);
            return true;
          } catch (e) {
            console.warn('Web Bluetooth cancelled or failed, falling back to simulation:', e);
            // Fallback to simulation if user cancels or browser blocks it
            this.mockState.device.isScanning = true;
            this.emit('deviceStateChanged', this.mockState.device);
            
            setTimeout(() => {
              this.emit('bluetoothDeviceFound', { name: 'Meta Ray-Ban 01', rssi: -70 });
            }, 500);
            
            setTimeout(() => {
              this.mockState.device.isScanning = false;
              this.saveMockState();
              this.emit('deviceStateChanged', this.mockState.device);
            }, 2000);
            return true;
          }
        }
        
        // Native or fallback simulation
        this.mockState.device.isScanning = true;
        this.emit('deviceStateChanged', this.mockState.device);

      case 'playTTS':
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(payload.text);
          utterance.onend = () => this.emit('ttsCompleted', {});
          window.speechSynthesis.speak(utterance);
        } else {
          setTimeout(() => this.emit('ttsCompleted', {}), 1000);
        }
        return true;

      case 'getAvailableSources':
        if (typeof navigator !== 'undefined' && navigator.mediaDevices) {
          try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            return devices.map(d => ({
              id: d.deviceId,
              label: d.label || `${d.kind} (${d.deviceId.slice(0, 4)})`,
              kind: d.kind
            }));
          } catch (e) {
            console.warn('Device enumeration failed:', e);
          }
        }
        return [
          { id: 'default-mic', label: 'Default Microphone', kind: 'audioinput' },
          { id: 'meta-mic', label: 'Meta Glasses Mic', kind: 'audioinput' },
          { id: 'default-cam', label: 'Integrated Camera', kind: 'videoinput' },
          { id: 'meta-cam', label: 'Meta Glasses Camera', kind: 'videoinput' }
        ];

      case 'updateSettings':
        this.mockState.settings = { ...this.mockState.settings, ...payload };
        if (payload.audioRoute) {
          this.mockState.audio.route = payload.audioRoute;
          this.emit('audioRouteChanged', { route: payload.audioRoute });
        }
        this.saveMockState();
        return true;

      case 'requestPermissions':
        this.mockState.permissions = {
          android: 'granted',
          metaRegistration: 'registered',
          metaCamera: 'granted',
          metaAudio: 'granted'
        };
        this.saveMockState();
        this.emit('permissionStateChanged', this.mockState.permissions);
        return true;

      default:
        return true;
    }
  }
}

export const bridge = new Bridge();
