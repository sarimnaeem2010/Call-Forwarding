# CallBridge - Native Project References

This directory contains skeleton code for building native Android (Kotlin) and iOS (Swift) apps that work with the CallBridge signaling server.

## Architecture Overview

```
┌─────────────┐     WebSocket      ┌──────────────┐     WebSocket      ┌─────────────┐
│   Android    │◄──────────────────►│   Signaling   │◄──────────────────►│   iPhone    │
│  (Forwarder) │    Audio + Events  │    Server     │    Audio + Events  │  (Receiver) │
└─────────────┘                     └──────────────┘                     └─────────────┘
       │                                                                        │
       │ Detects incoming calls                                    Plays call audio
       │ Captures call audio (speaker)                    Captures mic, sends back
       │ Streams to server                                  Two-way conversation
```

## Server Setup

The signaling server runs on the Express backend (port 5000). It handles:
- WebSocket connections on `/ws`
- Room creation and joining
- Audio data relay between paired devices
- Call state events (started, ended)
- Status API at `GET /api/status`

### Server URL
After deploying on Replit, your server URL will be:
```
wss://YOUR-REPLIT-APP.replit.app/ws
```

## Android App (Forwarder)

### Location
`android/MainActivity.kt`

### What it does
1. Detects incoming phone calls using TelephonyManager
2. Enables speaker mode to make call audio recordable
3. Captures audio via AudioRecord (16kHz mono PCM)
4. Encodes audio as base64 and sends via WebSocket
5. Receives audio from iPhone and plays via AudioTrack

### Build Instructions
1. Open **Android Studio** -> New Project -> Empty Activity (Kotlin)
2. Add dependencies to `app/build.gradle`:
   ```gradle
   implementation 'org.java-websocket:Java-WebSocket:1.5.4'
   implementation 'com.google.code.gson:gson:2.10.1'
   ```
3. Add permissions to `AndroidManifest.xml`:
   ```xml
   <uses-permission android:name="android.permission.READ_PHONE_STATE"/>
   <uses-permission android:name="android.permission.RECORD_AUDIO"/>
   <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS"/>
   <uses-permission android:name="android.permission.INTERNET"/>
   <uses-permission android:name="android.permission.FOREGROUND_SERVICE"/>
   ```
4. Copy `MainActivity.kt` into your project
5. Update `SERVER_URL` with your Replit deployment URL
6. Create the layout XML for the UI
7. Build -> Build Bundle(s) / APK(s) -> Build APK(s)

### Important Notes
- Android 10+ restricts direct call audio capture
- Speaker mode is used as a workaround
- For production, consider using a foreground service for background operation

## iOS App (Receiver)

### Location
`ios/CallBridgeViewController.swift`

### What it does
1. Connects to WebSocket signaling server
2. Joins a room using the code from the Android device
3. Plays received audio via AVAudioEngine
4. Captures iPhone microphone and streams back to Android
5. Shows connection status, caller info, and audio levels

### Build Instructions
1. Open **Xcode** -> New Project -> iOS App (Swift)
2. Add Starscream WebSocket library via Swift Package Manager:
   - File -> Add Package Dependencies
   - URL: `https://github.com/daltoniam/Starscream`
3. Copy `CallBridgeViewController.swift` into your project
4. Update `serverURL` with your Replit deployment URL
5. Add to `Info.plist`:
   ```
   NSMicrophoneUsageDescription: "CallBridge needs mic access for two-way audio"
   ```
6. Enable Background Modes -> Audio (in Signing & Capabilities)

### TestFlight Instructions
1. Product -> Archive in Xcode
2. Window -> Organizer -> Select archive -> Distribute App
3. Choose "App Store Connect" -> Upload
4. Go to App Store Connect -> Your App -> TestFlight
5. Add internal/external testers
6. Testers install via TestFlight app on their iPhone

## Audio Protocol

Both apps use the same audio format for compatibility:
- **Sample Rate**: 16,000 Hz (16kHz)
- **Channels**: 1 (Mono)
- **Bit Depth**: 16-bit signed integer (PCM)
- **Encoding**: Raw PCM encoded as base64 for WebSocket transport

### Message Format (JSON over WebSocket)

```json
// Create a room (forwarder)
{ "type": "create_room" }

// Join a room (receiver)
{ "type": "join_room", "code": "ABC123", "role": "receiver" }

// Call started notification
{ "type": "call_started", "callerNumber": "+1 555-123-4567" }

// Audio data
{ "type": "audio_data", "data": "<base64-encoded-pcm>" }

// Call ended
{ "type": "call_ended" }

// Mute state
{ "type": "mute_changed", "muted": true }
```

## Testing

1. Deploy the server on Replit
2. Build and install the Android APK
3. Build and install the iOS app (or use TestFlight)
4. On Android: Open app, tap "Create Room" - note the 6-character code
5. On iPhone: Open app, enter the room code, tap "Connect"
6. Both devices should show "Peer Connected"
7. Make a phone call to the Android device
8. The call audio should stream to the iPhone
9. Speak into the iPhone - audio goes back to Android

## Troubleshooting

- **No audio**: Ensure speaker mode is enabled on Android
- **High latency**: Check Wi-Fi signal strength; use 5GHz if available
- **Connection fails**: Verify the server URL and that the server is running
- **Permission denied**: Grant all required permissions in device settings
