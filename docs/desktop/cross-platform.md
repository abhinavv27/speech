# Cross-platform setup

## Support status

| Platform | Browser workspace | Local speech model | System output capture | Status |
|---|---|---|---|---|
| Windows 10/11 | Yes | Faster-Whisper CPU | WASAPI loopback | Primary development target |
| macOS | Yes | Faster-Whisper CPU | SoundCard/CoreAudio, subject to OS privacy permission and device support | Best-effort; validate on target macOS versions |
| Linux | Yes | Faster-Whisper CPU | SoundCard/PulseAudio monitor source (PipeWire PulseAudio compatibility may be needed) | Best-effort; validate on target distributions |

SoundCard documents Linux/PulseAudio, macOS/CoreAudio, and Windows/WASAPI support. Device names and latency vary. See [SoundCard's documentation](https://soundcard.readthedocs.io/en/stable/).

## macOS

1. Install Python 3.11+, Node.js 22.12+, and Git.
2. Clone the repo and run `chmod +x run-aster.sh run-backend.sh` if needed.
3. Start the full developer stack with `./run-aster.sh`.
4. Grant microphone/audio capture permission to the terminal app running Python in macOS Privacy & Security settings. The OS may require restarting the terminal after granting access.
5. If no monitor/loopback device appears, choose a virtual loopback device installed and configured by the user; Aster does not install audio drivers.

## Linux

1. Install Python 3.11+, Node.js 22.12+, Git, and the PulseAudio client library/runtime. On PipeWire systems, ensure the PulseAudio compatibility service is available.
2. Run `chmod +x run-aster.sh run-backend.sh` and then `./run-aster.sh`.
3. Confirm a monitor/loopback source is visible in the desktop audio settings. Aster captures output, not the microphone, in system-audio mode.

## Browser-only mode

The Vite app can run with `npm ci && npm run dev` without the Python service. Browser microphone recognition varies by browser and may send audio to a browser-managed service. Camera access requires localhost/HTTPS and permission.

## Limitations

This repository is not packaged as a signed native application. Cross-platform launch scripts are developer tools, not installers. We have not certified capture quality across macOS/Linux devices or browser combinations. Report platform, OS version, audio server/device, model, and sample rate with any issue.
