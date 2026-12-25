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

## Build and release

With Expo, after `eas login` and `eas init`:

```powershell
eas build --platform android --profile preview
```

This gives an APK to install on a phone. Setup, signing, Google Play and building on your own computer: [build and release](docs/BUILD.md).

## Tested so far

On 2026-12-18, the release build on an Android emulator (x86_64) with the network off: onboarding, camera and gallery photos, detection, low-confidence answers, manual choice, saving, data after a restart, challenge points, deleting the history, dark theme, and scheduling reminders. Analysis took 0.2 to 0.3 s there.

On 2026-12-19, version 1.1.0 on the same emulator: updating from 1.0.0 with the history kept, project ideas with the user's photo, two tutorials (one to the end), the fuller guide and dark theme.

On 2026-12-25, version 1.2.0 with the new model, on the same emulator with the network off: six gallery photos the model never trained on (four named correctly; the other two asked the user to confirm or choose), a special item (clothes), saving, and data after a restart.

Version 1.0.0 has been installed on a physical phone, but nothing was measured there. Not tested yet: speed, camera quality and battery on a phone, reminders actually arriving, data export, and the Maestro flow. The ARM build compiles but has not been run. With only ARM 64-bit code the APK would be about 78 MB.

The model names 24 exact items. On 1,948 test photos its first answer was the right item 77 % of the time and the right material 84 %. It does not reach the SRS accuracy targets yet: see [model](docs/MODEL.md).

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
| `website` | Landing page and privacy policy (Astro), with its own packages. See [website](website/README.md) | Separate |

More: [user guide](docs/USER_GUIDE.md) · [build and release](docs/BUILD.md) · [content](docs/CONTENT.md) · [database](docs/DATABASE.md) · [model](docs/MODEL.md)

## Change the content

Edit the files in `src/content` and run `npm test`. [Content](docs/CONTENT.md) explains each file, lists the projects and shows how to add one with its drawings.

To add a region, add it to `regions` in `guidance.json`, plus only those rules that differ from `general`. **Have local rules reviewed by someone who knows the local program.** The bundled rules are general advice and have not been reviewed by a specialist.

## Project-specific workarounds

- `patches/onnxruntime-react-native+*.patch` replaces an API that Gradle 9 removed and pins the native runtime version. `npm install` applies it.
- `plugins/withShortObjectPaths.js` keeps C++ build paths under Windows' 260-character limit.
- `react-native.config.js` links ONNX Runtime explicitly. Expo's autolinking skips it, and the app then crashes at start.
- Keep `cameraPermission` of `expo-image-picker` in `app.json` set to a text. `false` removes the camera from the whole app.

## Licences

The app's code is under the [GNU AGPL-3.0](LICENSE), because the detector is based on Ultralytics YOLO11, which has that licence. Whoever distributes a modified version must publish its source under the same terms.

The photos the model learned from are not in this repository. Their licences ask for credit, which the app gives in Settings:

| Photos | Licence |
|---|---|
| [TACO](http://tacodataset.org) (litter outdoors) | CC BY 4.0 |
| BD-DecomWaste (litter on the ground) | CC BY 4.0 |
| RealWaste (dirty items from a landfill) | CC BY 4.0 |
| [Open Images V7](https://storage.googleapis.com/openimages/web/index.html) (a selection) | labels CC BY 4.0, photos CC BY 2.0 |
| "Garbage Classification 3" by Material Identification, Roboflow | CC BY 4.0 |
| "bower-waste-annotations" by Bower | MIT |
