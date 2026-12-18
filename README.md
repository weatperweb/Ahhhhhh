# Pahadi AI Android

Android WebView wrapper for the supplied JavaScript chat interface.

## Build
GitHub Actions workflow `Build Android APK` builds a debug APK on pushes to `main`/`master` and can also be run manually from Actions. Download the `pahadi-ai-debug-apk` artifact after a successful run.

## Limitations
- This repository contains source code, not a prebuilt APK.
- Local model inference uses WebLLM/WebGPU; Android WebView and device GPU support vary and must be tested on the target phone.
- Model downloads require internet data and storage.
- Astra requires a secured private HTTPS backend URL. No API key is included.
- The app has no subscription, but network, hosting, or provider charges may apply.
