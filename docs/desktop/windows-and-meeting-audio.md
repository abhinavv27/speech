# Windows desktop and meeting audio

`run-aster.ps1` prepares dependencies, starts the loopback-only FastAPI service, and opens the local web app. It is a developer launcher, not a signed installer. Run it from PowerShell; Windows may require an execution-policy bypass as shown below:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\run-aster.ps1
```

## Meeting microphone routing status

The app does not install a virtual audio cable or inject audio into meeting applications. For an experimental manual route, install a virtual audio device from a source you independently trust, configure Windows output to that device, then choose the paired virtual input as the meeting microphone. This routes all system audio, not only Aster speech. Verify echo cancellation, privacy, and device behavior in a private test call before relying on it. Browser `speechSynthesis` may use the system default output and cannot currently be directed by Aster to a selected virtual device.

A supported integrated route still needs a local TTS engine with selectable output device or a signed virtual audio driver, installer, security review, and compatibility validation on Meet, Zoom, and Teams. Do not claim meeting-app compatibility until those tests pass on supported Windows versions.

Cross-platform local audio capture notes: consult [cross-platform setup](cross-platform.md).
