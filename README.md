# Aster

An early speech-to-sign accessibility prototype. **Aster is a working name.**

## Prototype status

- Responsive speech-to-sign workspace.
- Browser speech recognition where supported, with English (India), Hindi, and English (US) choices.
- Editable transcript and a small set of reviewed phrase matches.
- Animated interface preview and replay controls.
- Clear disclosure: this is not open-ended ISL translation and the illustrated avatar is not validated signing.

This prototype is for product exploration. It is not an interpreter and must not be used as a substitute for one.

## Run locally

Open `index.html` in a current browser. Microphone recognition generally requires HTTPS or `localhost` and browser support. No package installation is needed for this UI prototype.

## Roadmap

1. Move the prototype to Vite, React, and TypeScript.
2. Add a local FastAPI service for Windows system audio capture and Faster-Whisper.
3. Define reviewed ISL content with signers and interpreters, including source and review metadata.
4. Prototype an articulated avatar on a small reviewed sign set.
5. Evaluate comprehension and latency with Deaf ISL users before expanding coverage.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). All contributions are subject to the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

This project is offered under the MIT License. See [LICENSE](LICENSE).
