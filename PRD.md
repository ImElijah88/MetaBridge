# PRD: Universal Bridge for Meta Glasses

## Product Vision
A robust, "dumb simple" Android control center that acts as a bridge between Meta Ray-Ban glasses and any web application. It enables developers to build glasses-powered experiences using standard web technologies (Firebase, React, etc.) without needing to touch Android code.

## Problem
Developing for Meta glasses currently requires native Android knowledge and deep SDK integration. Developers who prefer web stacks (like Firebase) have no easy way to access the glasses' camera, audio, and sensors from a browser.

## Goals
- Create a "Universal Bridge" Android app that handles all Meta SDK complexity.
- Provide a `window.meta` JavaScript API for webapps to interact with the glasses.
- Enable easy switching between different web applications (App Hub).
- Provide real-time diagnostic indicators for SDK, Glasses, and Stream status.

## Target Users
- Web developers building AI/AR experiences.
- Users who want a centralized hub for multiple glasses-enabled apps.

## User Stories
- As a developer, I want to enter my Firebase URL into the bridge and have it "just work" with the glasses.
- As a user, I want to see clearly if my glasses are connected before I start using a webapp.
- As a developer, I want to capture a photo from the glasses and receive it as a Base64 string in my webapp.

## MVP Scope
- Android app with WebView and JS Bridge.
- `window.meta` API: `register()`, `startStream()`, `takePhoto()`, `getStatus()`.
- URL Bar and App Hub (Sidebar) for URL management.
- Diagnostic Ribbon for connectivity status.

## Functional Requirements
- **JS Injection**: Automatically inject `window.meta` into every loaded page.
- **Deep Linking**: Handle the Meta AI registration flow.
- **Media Handling**: Convert raw SDK frames to Base64 JPEGs for the web.
- **Persistence**: Save a list of "Favorite" webapp URLs.

## Non-Functional Requirements
- **Minimal Latency**: Fast photo capture and status updates.
- **Stability**: The bridge should remain active even if the webapp reloads.
- **Security**: Only allow `window.meta` access to the currently loaded URL.

## Success Metrics
- Successful photo capture from a webapp.
- Successful switching between two different Firebase-hosted apps.
- Clear diagnostic feedback in the Android UI.

## Out of Scope
- Native AI processing (this should be done in the webapp/Firebase).
- Native storage of photos (the bridge is a pass-through).
