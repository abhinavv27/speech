# Accessibility and privacy audit plan

This is a verification checklist, not a claim of WCAG 2.1 AA conformance. Record browser, Windows version, assistive technology, tester, date, issue, and retest result for every check.

## Manual checks to complete before a conformance claim

- Keyboard only: navigate every route, dialog/control, file input, camera start/stop, and chat send; verify visible focus, logical order, no traps, and Space/Escape behavior.
- Screen reader: NVDA with Firefox and/or Chrome; verify page landmarks, headings, control names/states, live transcript/status updates, camera consent controls, and document structure.
- Visual: 200% text resize and 400% zoom/reflow at 320 CSS px; verify no clipping, overlap, hidden controls, or two-dimensional scrolling except where essential.
- Contrast: measure text, icons, focus indicators, and control boundaries against WCAG thresholds in default and high-contrast modes.
- Motion: honor reduced-motion preference and avoid unexpected movement or flashing.
- Captions: verify every reviewed signing video includes an accurate WebVTT description/captions file; video remains usable without audio.
- Speech: evaluate transcript accuracy and latency per language with consented representative recordings; token probability estimates are not accuracy metrics.
- Documents: test tagged/untagged PDFs, scanned pages, slide structure, keyboard reading controls, and OCR error disclosure.

## Data flow inventory

- System audio: captured by the local Windows service and transcribed locally with Faster-Whisper. It is not intentionally uploaded or persisted by the service.
- Browser speech recognition: the browser implementation may use a browser-managed remote service. Use local system capture when local-only speech processing is required.
- Dost chat and document simplification: when the user explicitly submits, text is sent from the local backend to Google Gemini using the configured key. Do not send sensitive personal data. Request storage is disabled in the integration; provider processing remains subject to Google's terms.
- PDF/PPTX extraction and OCR: local service. OCR requires local Tesseract. Files are held in memory and not saved by the parser.
- Hand landmarks: computed in browser memory. Research sequence export is user initiated; exported samples are sensitive and must be protected under the consent protocol.
- MediaPipe runtime/model: loaded from public CDNs; browser traffic and vendor SDK metrics may occur even though camera frames are processed locally.

## Issue log

Add findings here with severity, affected workflow, reproduction steps, responsible owner, and verification evidence. Do not state “WCAG 2.1 AA compliant” until applicable criteria have been assessed and blockers fixed.
