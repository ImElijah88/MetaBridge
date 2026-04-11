# BLUEPRINT: Universal Bridge Architecture

## Tech Stack
- **Android**: Kotlin, Jetpack Compose, Meta Wearables DAT SDK.
- **Web Bridge**: JavaScript Interface (WebView), Base64 Image Encoding.
- **Frontend**: React (for the Bridge Console/Webapps).
- **Backend**: Firebase (Hosting, Functions, Auth).

## Architecture Overview
The Universal Bridge acts as a thin wrapper around a WebView. It manages the lifecycle of the Meta SDK and exposes its capabilities via a globally injected `window.meta` object.

### Mermaid System Diagram
```mermaid
graph TD
    Glasses[Meta Ray-Ban Glasses] <-->|Bluetooth/SDK| BridgeApp[Android Universal Bridge]
    BridgeApp <-->|JS Interface| WebApp[Firebase Web App]
    WebApp <-->|API| Firebase[Firebase Cloud Functions]
    BridgeApp -->|Deep Link| MetaAI[Meta AI App]
```

## Data Models
### JS Bridge API (`window.meta`)
- `register()`: Initiates SDK pairing.
- `startStream()`: Toggles camera session.
- `takePhoto()`: Returns `{ image: string, path: string }`.
- `getStatus()`: Returns `{ registration: State, stream: State }`.

## API Surface
### Native to Web (Events)
- `onDeviceConnected`: Emitted when glasses link.
- `onDeviceDisconnected`: Emitted when glasses unlink.
- `onPhotoCaptured`: Emitted when a capture is triggered.

## Auth and Security
- **Android**: Standard Meta SDK permissions.
- **Web**: Firebase Auth (handled by the webapp itself).
- **Bridge**: The bridge does not store user data; it only passes media to the webapp.

## Infrastructure
- **Hosting**: Firebase Hosting for webapps.
- **Processing**: Firebase Cloud Functions for AI analysis of images.
