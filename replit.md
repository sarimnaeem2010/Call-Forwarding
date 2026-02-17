# CallBridge - Internet Call Forwarding System

## Overview
Cross-platform call forwarding app that bridges phone calls from an Android device (with SIM card) to an iPhone over Wi-Fi or hotspot. The Android receives the call, the user answers on speaker, taps Forward, and the call audio streams to the paired iPhone where the user can listen and talk back.

## Architecture
- **Backend**: Express server on port 5000 with WebSocket signaling server on `/ws`
- **Frontend**: Expo React Native app (port 8081) with file-based routing
- **Native References**: Kotlin (Android) and Swift (iOS) skeleton code in `native-references/`

## Key Files
- `server/routes.ts` - WebSocket signaling server, room management, audio relay
- `lib/CallBridgeContext.tsx` - App state management (connection, call state, history)
- `app/index.tsx` - Home screen with role selection (Android SIM / iPhone Receiver)
- `app/room.tsx` - Active room screen with call controls, forwarding, audio visualization
- `app/history.tsx` - Call history log with persistent storage
- `native-references/` - Native Kotlin/Swift code for building standalone APK/IPA

## How It Works
1. Android device creates a room (gets 6-char code)
2. iPhone joins room with that code
3. When Android gets a phone call, user answers on speaker and taps "Forward"
4. Audio streams between devices via WebSocket relay
5. iPhone user can hear and talk back

## Server API
- `GET /api/status` - Server status, active rooms, connected clients
- `GET /api/room/:code` - Room details
- WebSocket at `/ws` - Signaling (create_room, join_room, audio_data, call events)

## User Preferences
- Dark theme UI
- Inter font family
- Haptic feedback on interactions

## Recent Changes
- Initial build with signaling server, room pairing, call forwarding UI
- Native reference code for Android (Kotlin) and iOS (Swift)
