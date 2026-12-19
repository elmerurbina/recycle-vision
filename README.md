# RecycleVision

Android app that identifies waste with the phone's camera and explains how to dispose of it and what you can build with it. Everything runs on the phone: no account, server or internet connection. English and Spanish.

**Identify. Understand. Recycle.**

## Run it

You need Node 22 or later, JDK 17 and the Android SDK (`ANDROID_HOME` set). Expo Go does not work, because the app contains native code (ONNX Runtime and a small image module).

```powershell
npm install
npm run android
```

The first build compiles C++ and takes several minutes.

| Command | What it does |
|---|---|
| `npm run check` | Type check, lint and tests |
| `npm test` | Tests only. They run the real SQL on Node's SQLite |
| `maestro test .maestro` | End-to-end flow on a device ([Maestro](https://maestro.mobile.dev) required) |

## Release build

```powershell
npx expo prebuild -p android
cd android
.\gradlew :app:assembleRelease
```

The APK lands in `android/app/build/outputs/apk/release/`. It is signed with the debug key: create your own upload key before publishing to Google Play.

## Tested so far

On 2026-12-18, the release build on an Android emulator (x86_64) with the network off: onboarding, camera and gallery photos, detection, low-confidence answers, manual choice, saving, data after a restart, challenge points, deleting the history, dark theme, and scheduling reminders. Analysis took 0.2 to 0.3 s there.

On 2026-12-19, version 1.1.0 on the same emulator: updating from 1.0.0 with the history kept, project ideas with the user's photo, two tutorials (one to the end), the fuller guide and dark theme.

Version 1.0.0 has been installed on a physical phone, but nothing was measured there. Not tested yet: speed, camera quality and battery on a phone, reminders actually arriving, data export, and the Maestro flow. The ARM build compiles but has not been run. With only ARM 64-bit code the APK would be about 78 MB.

The detector does not reach the SRS accuracy targets yet: see [model](docs/MODEL.md).

## How it is organized

| Folder | Contents | SRS layer |
|---|---|---|
| `src/screens`, `src/ui`, `App.tsx` | Screens, components, navigation | Presentation |
| `src/store` | Zustand state, the link between screens and services | Presentation |
| `src/services`, `src/domain` | Business rules, independent of React | Business logic |
| `src/cv`, `modules/image-tensor` | Preprocessing (Kotlin), ONNX inference, decoding, NMS | Computer vision |
| `src/db` | Migrations, repositories | Data |
| `src/content` | Guidance, projects, lessons, challenges, label mapping (JSON) and drawings | Data |
| `ml` | Dataset preparation, training, evaluation, export | Development only |

More: [database](docs/DATABASE.md) · [model](docs/MODEL.md)

## Change the content

Edit the JSON files in `src/content` and run `npm test`, which checks ids, translations and links between files. Nothing else is needed: the app reloads them at every start, independently of the AI model.

- `projects.json` holds the things to build: objects they are made from, materials, safety notes and steps. Every step needs a drawing in `art.ts`, in the same order; the tests fail if one is missing. The drawings are SVG text built from shared shapes.
- `details.json` holds the background of each object: what it is, what it is recycled into, and what programs usually accept.

The projects and safety notes are general advice, written without trying out each build. Have them reviewed before publishing the app, above all those with cutting, glass, metal or fermentation.

To add a region, add it to `regions` in `guidance.json`, plus only those rules that differ from `general`. **Have local rules reviewed by someone who knows the local program.** The bundled rules are general advice and have not been reviewed by a specialist.

## Project-specific workarounds

- `patches/onnxruntime-react-native+*.patch` replaces an API that Gradle 9 removed and pins the native runtime version. `npm install` applies it.
- `plugins/withShortObjectPaths.js` keeps C++ build paths under Windows' 260-character limit.
- `react-native.config.js` links ONNX Runtime explicitly. Expo's autolinking skips it, and the app then crashes at start.
- Keep `cameraPermission` of `expo-image-picker` in `app.json` set to a text. `false` removes the camera from the whole app.

## Licences

The detector is based on Ultralytics YOLO11, which is **AGPL-3.0**. Distributing the app with it means publishing the app's source under compatible terms, or buying an Ultralytics Enterprise licence. Training data: "Garbage Classification 3" by Material Identification on Roboflow (CC BY 4.0, credited in Settings) and Bower's "bower-waste-annotations" (MIT).
