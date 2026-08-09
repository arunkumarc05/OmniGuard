# OmniGuard Mobile App (Flutter / Dart)

A cross-platform (Android & iOS) emergency safety and rapid response mobile application built with **Flutter** and **Dart**.

---

## Key Features

1. **SOS Emergency Orchestration**:
   - Animated pulsating SOS button with haptics & ripple effects.
   - 3-second grace countdown with full-screen cancellation.
   - Immediate dispatch of GPS coordinates, audio stream, and alert to contacts & dashboard.

2. **Live Telemetry & Tracking**:
   - Continuous GPS geolocation tracking via `geolocator`.
   - Real-time coordinates broadcasting to the emergency dashboard via `socket_io_client`.

3. **Multi-Sensor Emergency Triggers**:
   - **Shake / Crash Sensor**: Multi-axis accelerometer monitoring using `sensors_plus`.
   - **Hands-free Voice Trigger**: Speech keyword recognition ("Help", "Emergency") using `speech_to_text`.

4. **Safety Tools**:
   - **Simulated Fake Call**: Realistic incoming caller screen to escape suspicious situations.
   - **Safety Siren Alarm**: High-decibel deterrent sound.
   - **Emergency Contacts**: One-tap dialing, SMS notification, and priority ordering.
   - **PIN-Protected Deactivation**: Secure 4-digit PIN pad to cancel active alerts.

---

## How to Run the Flutter App

### Prerequisites
1. Install the [Flutter SDK](https://docs.flutter.dev/get-started/install/windows) (version `>= 3.0.0`).
2. Install [Android Studio](https://developer.android.com/studio) with the Android SDK & an Android Emulator (or connect a physical Android device with USB Debugging enabled).
3. (For iOS) Xcode on a macOS device or cloud CI/CD.

### Steps to Run

1. **Navigate to the Flutter directory**:
   ```bash
   cd omni_guard_flutter
   ```

2. **Get Dependencies**:
   ```bash
   flutter pub get
   ```

3. **Launch the Backend Server** (in a separate terminal from project root):
   ```bash
   cd backend
   npm run dev
   ```

4. **Run the Flutter App**:
   ```bash
   flutter run
   ```

---

## Project Structure

```
omni_guard_flutter/
├── pubspec.yaml                 # Dependencies & asset definitions
├── android/                     # Android native configs & permissions
├── ios/                         # iOS native configs & permissions
└── lib/
    ├── main.dart                # App entry point & multi-provider tree
    ├── config/
    │   ├── api_config.dart      # REST & Socket.IO endpoints
    │   └── theme.dart           # Dark safety UI palette
    ├── models/
    │   ├── user_model.dart
    │   ├── contact_model.dart
    │   ├── emergency_session.dart
    │   └── incident_model.dart
    ├── services/
    │   ├── api_service.dart              # REST backend communication
    │   ├── socket_service.dart           # Real-time Socket.IO stream
    │   ├── emergency_orchestrator.dart   # 8-step safety chain
    │   ├── location_service.dart         # GPS & reverse geocoding
    │   ├── shake_detector_service.dart   # Accelerometer trigger
    │   ├── voice_detector_service.dart   # Speech recognition trigger
    │   ├── audio_recorder_service.dart   # Ambient evidence capture
    │   ├── fake_call_service.dart        # Scheduled fake call
    │   └── storage_service.dart          # Local cache & PIN
    ├── providers/
    │   ├── auth_provider.dart
    │   ├── emergency_provider.dart
    │   ├── contacts_provider.dart
    │   └── settings_provider.dart
    ├── screens/
    │   ├── splash_screen.dart
    │   ├── onboarding/permissions_screen.dart
    │   ├── auth/login_screen.dart
    │   ├── auth/register_screen.dart
    │   ├── main_shell.dart
    │   ├── home/sos_home_screen.dart
    │   ├── emergency/countdown_screen.dart
    │   ├── emergency/active_sos_screen.dart
    │   ├── contacts/contacts_screen.dart
    │   ├── history/incident_history_screen.dart
    │   ├── fake_call/fake_call_screen.dart
    │   └── settings/settings_screen.dart
    └── widgets/
        ├── safety_sos_button.dart
        ├── sensor_indicator_card.dart
        ├── quick_action_tile.dart
        └── custom_pin_dialog.dart
```
