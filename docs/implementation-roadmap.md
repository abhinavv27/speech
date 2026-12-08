# Implementation plan and release gates

This plan separates work that can be shipped from this repository today from work that needs participant data, community review, or target machines. A demo UI or model score is not evidence of correct ISL translation.

## Phase 1 — Make local speech sessions diagnosable

**Status: implemented in the current release.**

- Show when the local audio service is checking, available, missing playback devices, or unavailable.
- Let the user refresh device discovery after starting the backend or changing audio setup.
- Keep the current language, model, and loopback device controls visible in the interpreter.
- Show model-loading and capture state from the local service; report capture errors without labeling Whisper token scores as accuracy.

**Release check:** run the app with the local service stopped, then start the service and refresh; verify a device list appears. Start and stop one local session and confirm the status and transcript controls return to idle. Record OS, audio device, model, and observed end-to-end time in the private evaluation log.

## Phase 2 — Bound and control research landmark samples

**Status: implemented in the current release.**

- Keep camera frames in the browser and collect only normalized hand landmarks when the user explicitly enables collection.
- Require confirmed informed consent before capture or export.
- Clear unsaved samples when consent is withdrawn and provide an explicit clear action.
- Bound each capture to 300 frames (about 30 seconds at the 10 fps sampling interval); timestamps are relative to the sample start.

**Release check:** without consent, recording and export are unavailable. With consent, collect a short sample, stop it, clear it, and verify the count returns to zero. Revoke consent during capture and verify collection stops and the in-memory sample is cleared. Keep any exported JSON private and follow `docs/isl-content-review.md`.

## Phase 3 — Collect reproducible speech and platform evidence

**Status: tooling and checklist are ready; measurements are not yet available.**

1. Collect only consented speech covering English, Hindi, Hinglish, Bengali, Tamil, Telugu, and Marathi, with multiple speakers and realistic recording conditions.
2. Keep an untouched speaker-disjoint evaluation set. Store recordings, references, and detailed reports locally under ignored `private-eval/`.
3. Run the consent-gated WER benchmark described in `tools/speech_eval/README.md`. Report WER by language/cohort and decode p50/p95; measure live capture-to-visible-transcript latency separately because offline decode time excludes audio buffering and model startup.
4. Smoke-check system-output capture on Windows 10/11, at least one supported macOS version, and representative Linux audio setups before changing platform support from best-effort.
5. Publish only aggregates with model/version, hardware, sample counts, language/cohort, conditions, and methodology. Do not publish transcripts or participant identifiers.

**Release gate:** no accuracy or sub-1.5-second latency claim until the result can be reproduced from the held-out data and the measurement method is documented.

## Phase 4 — Validate sign content and sign-to-text with the community

**Status: blocked on external participation and consented data.**

- For speech-to-sign, start with a small licensed phrase set. Record intended meaning, regional variation, source/license, captions, and reviewer notes. Require approval from a Deaf ISL signer and a qualified interpreter before a clip is playable.
- For sign-to-text, collect consented clips across signers, camera positions, lighting, and signing styles. Split train/validation/test by signer so evaluation uses signers the model has never seen.
- Show uncertainty and let the signer correct predictions. Publish per-class precision/recall, signer-held-out results, and abstention coverage; do not treat hand-landmark detection as sign recognition.
- Test all approved clips and predictions with Deaf ISL users before expanding the vocabulary.

**Release gate:** do not fill the approved sign catalog or claim sign recognition quality until review records, data rights, held-out evaluation, and user feedback are in place.

## Phase 5 — Package desktop and meeting-app integration

**Status: research and target-device validation needed.**

- Package the local service with clear setup, permission, startup, update, and uninstall behavior for each supported OS.
- Evaluate supported virtual audio devices for routing local speech output into meeting apps. Do not install drivers silently.
- Verify input/output selection and audio quality with actual Google Meet, Zoom, and Teams clients on target machines; document the exact tested versions and device setup.

**Release gate:** call a platform or meeting app supported only after a repeatable install, permission, capture, route, and teardown check on real hardware.

## Phase 6 — Complete accessibility and privacy verification

**Status: checklist exists; conformance has not been certified.**

- Test keyboard-only operation, focus order and visibility, screen-reader names/statuses, captions, contrast, text zoom, and reduced motion against the checklist in `docs/accessibility/audit-and-data-flow.md`.
- Record the browser, operating system, assistive technology, tester, date, findings, and retest evidence.
- Review every provider boundary (including browser-managed speech recognition, Gemini, and external model downloads), explain what is sent, and retain only what the feature needs.

**Release gate:** do not claim WCAG 2.1 AA conformance until applicable criteria have been tested and remaining blockers resolved.
