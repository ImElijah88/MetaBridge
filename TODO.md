# TODO: Universal Bridge

## [x] Task 1: SDK & Bridge Foundation
- **Objective**: Establish the Android-to-Web communication layer.
- **Files**: `NativeBridge.kt`, `MainActivity.kt`
- **Status**: Complete. `window.meta` is injected and functional.

## [x] Task 2: Diagnostic & Control UI
- **Objective**: Provide visual feedback on SDK and hardware status.
- **Files**: `DashboardScreen.kt`, `WearablesViewModel.kt`
- **Status**: Complete. Diagnostic ribbon and URL bar are implemented.

## [x] Task 3: App Hub (Switcher)
- **Objective**: Enable switching between multiple Firebase webapps.
- **Files**: `DashboardScreen.kt`
- **Status**: Complete. Sidebar with saved URLs is functional.

## [x] Task 4: Developer Console (Web)
- **Objective**: Create a web-based tool to test the bridge.
- **Files**: `src/App.tsx`
- **Status**: Complete. Console shows live status and capture results.

## Task 5: Audio Bridge Integration
- **Objective**: Add support for recording audio from glasses to the web.
- **Agent Persona**: Media Systems Engineer
- **Files Involved**: `NativeBridge.kt`, `MediaManager.kt`
- **Execution Prompt**: You will add a `startAudioCapture()` method to the `NativeBridge`. This will use the `Wearables` microphone stream to record a short clip, encode it to Base64 (WAV), and return it to the webapp.
- **Acceptance Criteria**:
    - Webapp can trigger audio recording.
    - Base64 audio data is received by the webapp.

## Task 6: Final Validation & Build Guide
- **Objective**: Ensure the bridge is production-ready.
- **Files Involved**: All
- **Execution Prompt**: You will run `compile_applet` to verify the Android build. You will then create `DEPLOYMENT.md` explaining how to build the APK and connect it to a Firebase project.
- **Acceptance Criteria**:
    - `compile_applet` passes.
    - `DEPLOYMENT.md` is complete.
