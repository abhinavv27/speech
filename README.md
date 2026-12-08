<a id="aster"></a>

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=30&duration=3000&pause=900&color=58A6FF&center=true&vCenter=true&width=640&height=70&lines=ASTER;Learn.+Grow.+Belong.;Speech+%C2%B7+Learning+%C2%B7+Documents+%C2%B7+ISL+research">
  <source media="(prefers-color-scheme: light)" srcset="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=30&duration=3000&pause=900&color=0969DA&center=true&vCenter=true&width=640&height=70&lines=ASTER;Learn.+Grow.+Belong.;Speech+%C2%B7+Learning+%C2%B7+Documents+%C2%B7+ISL+research">
  <img alt="Aster" src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=30&duration=3000&pause=900&color=0969DA&center=true&vCenter=true&width=640&height=70&lines=ASTER;Learn.+Grow.+Belong.;Speech+%C2%B7+Learning+%C2%B7+Documents+%C2%B7+ISL+research">
</picture>

### An early-stage accessibility workspace for speech, learning, documents and Indian Sign Language research

<br/>

[![React](https://img.shields.io/badge/React-18.3-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev)
[![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org)
[![Gemini](https://img.shields.io/badge/Gemini-BYO_Key-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-Hand_Landmarks-0097A7?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/edge/mediapipe)
[![License: MIT](https://img.shields.io/badge/License-MIT-success?style=for-the-badge)](LICENSE)

<img src="https://img.shields.io/github/last-commit/abhinavv27/speech?style=flat-square&color=58A6FF&label=last%20commit" alt="last commit"/>
<img src="https://img.shields.io/github/repo-size/abhinavv27/speech?style=flat-square&color=3FB950" alt="repo size"/>
<img src="https://img.shields.io/badge/Status-Early_Stage-yellow?style=flat-square" alt="status"/>
<img src="https://img.shields.io/badge/PRs-welcome-F4ACB7?style=flat-square" alt="PRs welcome"/>

<br/><br/>

**[What works](#what-works-today) · [Reality check](#reality-check) · [Architecture](#architecture) · [Run it locally](#run-it-locally) · [Privacy](#privacy-by-design) · [Roadmap](#roadmap) · [FAQ](#faq) · [Contributing](#contributing)**

</div>

<br/>

---

<a id="the-idea"></a>
## 🧭 The idea
Most digital tools assume you can type, listen, and read a standard screen. Aster explores a different starting point: **one workspace that meets people where they communicate**, through speech, text, documents, and eventually sign language.

Aster is **an honest early-stage project**. It has real working tools (live transcription, an AI tutor, an accessible document reader, hand-landmark tracking) and clearly marked research scaffolding for the harder problem of ISL. Nothing here is faked, and the [reality check](#reality-check) below says exactly where the edges are.

<br/>

<a id="what-works-today"></a>
## ✨ What works today
<table>
<tr>
<td width="33%" valign="top">

### 🎙️ Speech Workspaces
Live **interpreter** and **dictation** workspaces using browser speech recognition, where your browser supports it.

Optional **local system-audio transcription** via Faster-Whisper behind a local FastAPI service, so you can caption what your computer is playing.

</td>
<td width="33%" valign="top">

### 🤖 Dost, the AI tutor
A friendly tutor with **Teacher / Friend** modes, answers in **English, Hindi or Hinglish**, and **child / teen / adult** answer styles.

Powered by Gemini with **your own API key**.

</td>
<td width="33%" valign="top">

### 📖 Accessible Documents
Drop in **TXT, Markdown, PDF or PPTX**. Text is extracted locally, read aloud with browser text-to-speech, and can be simplified with Gemini on request.

</td>
</tr>
<tr>
<td width="33%" valign="top">

### 🖐️ Camera + Hand Tracking
Live camera preview with **MediaPipe hand-landmark tracking** in the browser.

With explicit consent, collect and export a **bounded landmark sample** for ISL research.

</td>
<td width="33%" valign="top">

### 🧍 Avatar Preview
A **neutral 3D avatar** (Three.js + React Three Fiber) as the foundation for future signing work. It does not sign yet.

</td>
<td width="33%" valign="top">

### ♿ Live Comm + Accessibility
An **editable live-communication message queue** and accessibility controls built into the workspace shell.

</td>
</tr>
</table>

<br/>

<a id="reality-check"></a>
## 🔍 Reality check
> A project that is honest about its edges is more trustworthy than one that pretends it has none.

<details>
<summary><b>🔍 Feature reality check: click to expand</b></summary>
<br/>

| Capability | Status | What's actually there |
|---|:---:|---|
| Browser speech recognition (interpreter + dictation) | 🟢 Working | Uses the browser's own speech API; browser support varies |
| Local system-audio transcription | 🟢 Working | Faster-Whisper (CPU, int8) through a local FastAPI service |
| Dost tutor (modes, languages, styles) | 🟢 Working | Gemini via `google-genai`, needs your `GEMINI_API_KEY` |
| Document extraction (TXT/MD/PDF/PPTX) | 🟢 Working | PyMuPDF and python-pptx, with optional Tesseract OCR |
| Browser text-to-speech | 🟢 Working | Browser `speechSynthesis` |
| AI document simplification | 🟢 Working | Gemini, only after you trigger it |
| Hand-landmark tracking + consented export | 🟢 Working | MediaPipe Tasks Vision, in-browser |
| Neutral 3D avatar | 🟡 Placeholder | A neutral idle animation, not a signer |
| Speech → ISL translation | 🟡 Demo only | 4 demo phrases map to *illustrative* text tokens, **not verified ISL** |
| macOS / Linux system-audio capture | 🟡 Best-effort | Supported via CoreAudio / PulseAudio, not certified across machines |
| Signing avatar / approved ISL clips | 🔴 Not built | Approved clip catalog is empty |
| ISL sign recognition / sign-to-speech | 🔴 Not built | No classification model is integrated |
| Virtual mic / Meet, Zoom, Teams integration | 🔴 Not built | No routing, no verified integration |
| Published WER, accuracy, latency, WCAG results | 🔴 Not available | **No measured benchmarks exist yet, so none are claimed** |

</details>

<br/>

<a id="architecture"></a>
## 🏗️ Architecture
```mermaid
flowchart TB
    subgraph Browser["🖥️ Browser: React + TypeScript + Vite"]
        UI["Workspace Shell<br/>(accessibility controls)"]
        Interp["Interpreter / Dictation"]
        Dost["Dost Tutor"]
        Docs["Document Reader"]
        Cam["Camera + MediaPipe<br/>hand landmarks"]
        Avatar["3D Avatar Preview<br/>(Three.js / R3F)"]
        Queue["Live Comm Queue"]
        WebSpeech["Web Speech API<br/>(STT + TTS)"]
    end

    subgraph Local["🐍 Local FastAPI Service"]
        Main["main.py"]
        Audio["audio_session.py<br/>system-audio capture"]
        DocSvc["documents.py<br/>TXT · MD · PDF · PPTX"]
        AISvc["ai.py<br/>Gemini client"]
        Whisper["Faster-Whisper<br/>CPU int8"]
    end

    Gemini["☁️ Google Gemini<br/>(your API key)"]

    UI --> Interp & Dost & Docs & Cam & Queue & Avatar
    Interp --> WebSpeech
    Docs --> WebSpeech

    Interp -. "optional: WebSocket" .-> Audio
    Audio --> Whisper
    Docs -->|upload| DocSvc
    Dost --> AISvc
    Docs -.->|"simplify (on request)"| AISvc
    AISvc --> Gemini
    Main --- Audio & DocSvc & AISvc

    style Browser fill:#0d1117,stroke:#58a6ff,color:#c9d1d9
    style Local fill:#0d1117,stroke:#3fb950,color:#c9d1d9
    style Gemini fill:#1a1a2e,stroke:#a371f7,color:#c9d1d9
```

<br/>

### 🎧 Local system-audio transcription

```mermaid
sequenceDiagram
    actor U as You
    participant B as Browser UI
    participant S as Local FastAPI
    participant A as SoundCard (loopback)
    participant W as Faster-Whisper

    U->>B: Start system-audio transcription
    B->>S: WebSocket connect
    S->>A: Open loopback capture
    loop While session is active
        A-->>S: Audio chunks (system output)
        S->>W: Transcribe (CPU, int8)
        W-->>S: Text segment
        S-->>B: Transcript, streamed live
    end
    B-->>U: Live captions
    Note over S,A: Audio stays on your machine,<br/>not intentionally uploaded or persisted
```

<br/>

### 📄 Document pipeline

```mermaid
flowchart LR
    F["📎 Upload<br/>TXT · MD · PDF · PPTX<br/>≤ 25 MB"] --> X{"Local extraction"}
    X -->|PDF| P["PyMuPDF<br/>≤ 200 pages"]
    X -->|PPTX| T["python-pptx<br/>≤ 500 slides"]
    X -->|TXT / MD| R["Plain read"]
    P --> O["Optional OCR<br/>(Tesseract)"]
    P & T & R & O --> C["Clean text"]
    C --> L["🔊 Browser TTS"]
    C -.->|"only if you ask"| G["✨ Gemini simplify"]

    style F fill:#238636,stroke:#3fb950,color:#fff
    style G fill:#8957e5,stroke:#a371f7,color:#fff
```

<br/>

## 🧰 Tech stack

<table>
<tr>
<td valign="top" width="50%">

**Frontend**
- React 18.3 + TypeScript 5.7 + Vite 6
- Three.js + React Three Fiber, for the avatar preview
- MediaPipe Tasks Vision 1.3, for browser-side hand landmarks
- Lucide icons

</td>
<td valign="top" width="50%">

**Backend & models**
- Python 3.11+, FastAPI, Uvicorn, WebSockets
- Faster-Whisper 1.1.1 (CPU int8; `base` / `small` / `medium`)
- SoundCard, for loopback capture (WASAPI / CoreAudio / PulseAudio)
- Google Gemini via `google-genai` (default `gemini-3.5-flash-lite`)
- PyMuPDF, python-pptx, optional Tesseract OCR

</td>
</tr>
</table>

> Browser speech recognition and synthesis use **browser APIs**. Gemini is the **only** generative-AI provider configured, and no Sarvam AI or PyTorch sign-classification model is integrated.

<br/>

<a id="built-in-limits"></a>
## 📏 Built-in limits
| Limit | Value |
|---|---|
| Document upload size | **25 MB** |
| PDF extraction | **200 pages** |
| PPTX extraction | **500 slides** |
| Research landmark recorder | **300 frames**, sampled at up to about **10 FPS** |
| Interpreter locale choices | **7** (Hindi/Hinglish share one Whisper language code; English India/US share another) |
| ISL demo phrase mappings | **4**, illustrative only |

<br/>

<a id="run-it-locally"></a>
## 🚀 Run it locally
<details>
<summary><b>Run it locally: click to expand</b></summary>
<br/>

**Requirements:** Node.js **22.12+** and Python **3.11+**

```bash
# Clone
git clone https://github.com/abhinavv27/speech.git
cd speech
```

**Full app (frontend + backend):**

```powershell
# Windows
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\run-aster.ps1
```
```bash
# macOS / Linux
./run-aster.sh
```

**Enable Dost and AI simplification (optional):**

```bash
cp .env.example .env
# set GEMINI_API_KEY=your_key_here, then restart the backend
```

**Frontend only:**

```bash
npm ci
npm run dev
```

Browser speech recognition, document text-to-speech and the camera tools work without the backend. Local system-audio transcription, document extraction and Dost need the backend running.

**Backend only:**

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\run-backend.ps1  # Windows
```
```bash
./run-backend.sh      # macOS / Linux
```

> No Gemini key? The app still runs. Only Dost and AI simplification are unavailable until you add one.

</details>

<br/>

<a id="privacy-by-design"></a>
## 🔒 Privacy by design
| Data | Where it goes |
|---|---|
| **Local system audio** | Processed by the local service; not intentionally uploaded or persisted |
| **Browser speech recognition** | May use a **browser-managed remote service**, depending on your browser |
| **Chat + simplification text** | Sent to **Google Gemini**, only after *you* initiate the action |
| **Camera frames** | Processed **in the browser**; MediaPipe runtime and model files are fetched from public CDNs |
| **Landmark exports** | Consent-gated, and may be sensitive, so keep them private |

<br/>

<a id="project-structure"></a>
## 📂 Project structure
<details>
<summary><b>Click to expand</b></summary>
<br/>

```
speech/
├── src/
│   ├── App.tsx
│   ├── styles.css
│   ├── components/
│   │   ├── AvatarScene.tsx          # Neutral 3D avatar preview
│   │   └── DostModel.tsx            # Dost robot model
│   └── content/isl/
│       ├── demoPhrases.ts           # 4 illustrative demo mappings
│       └── types.ts
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI entry point
│   │   └── services/
│   │       ├── ai.py                # Gemini integration
│   │       ├── audio_session.py     # System-audio capture + Whisper
│   │       └── documents.py         # TXT / MD / PDF / PPTX extraction
│   └── requirements.txt
├── data/isl/                        # Metadata templates + review guidance (no sign dataset)
├── docs/                            # User, developer, privacy, accessibility, roadmap guides
├── tools/speech_eval/               # Consent-gated speech evaluation tooling
├── public/models/                   # Dost robot GLB asset
├── run-aster.ps1 / run-aster.sh
├── run-backend.ps1 / run-backend.sh
├── package.json
├── .env.example
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── LICENSE
└── README.md
```

</details>

<br/>

<a id="roadmap"></a>
## 🗺️ Roadmap
```mermaid
flowchart LR
    A["✅ Foundation<br/>Speech workspaces<br/>Dost tutor<br/>Document reader<br/>Landmark capture"] --> B["🔬 Research<br/>Consent-based ISL data<br/>Speech evaluation<br/>Measured benchmarks"]
    B --> C["🧑‍🏫 Validation<br/>Expert-reviewed ISL clips<br/>Approved sign catalog"]
    C --> D["🔭 Future<br/>Signing avatar<br/>Sign recognition<br/>Meeting integrations"]

    style A fill:#238636,stroke:#3fb950,color:#fff
    style B fill:#1f6feb,stroke:#58a6ff,color:#fff
    style C fill:#8957e5,stroke:#a371f7,color:#fff
    style D fill:#6e7681,stroke:#8b949e,color:#fff
```

- [x] Browser + local speech transcription
- [x] Dost tutor with modes, languages and answer styles
- [x] Accessible document reading, with optional simplification
- [x] Hand-landmark tracking with consent-gated export
- [ ] Measure speech WER with `tools/speech_eval`
- [ ] Build an expert-reviewed ISL clip catalog
- [ ] Signing 3D avatar from approved clips
- [ ] ISL sign recognition model
- [ ] Verified meeting-app integration
- [ ] Accessibility audit with published results

See the [detailed implementation roadmap](docs/implementation-roadmap.md).

<br/>

<a id="faq"></a>
## ❓ FAQ
<details>
<summary><b>FAQ: click to expand</b></summary>
<br/>

<details>
<summary><b>Does Aster translate speech into Indian Sign Language?</b></summary>
<br/>
Not yet. Four demo phrases map to illustrative text tokens so the interface can be explored, but they are not verified ISL. A real translation pipeline needs expert-reviewed sign content, which is on the roadmap.
</details>

<details>
<summary><b>Can it recognize signs from my camera?</b></summary>
<br/>
No. The camera tool tracks hand landmarks in your browser and, with your consent, can export a bounded sample (up to 300 frames) for research. There is no sign classification model and no automatic sign-to-speech.
</details>

<details>
<summary><b>Does the 3D avatar sign?</b></summary>
<br/>
No. The avatar is a neutral placeholder, and the approved ISL clip catalog is empty. Signing animation will only be built from clips reviewed by qualified people.
</details>

<details>
<summary><b>Do I need API keys?</b></summary>
<br/>
Only for Dost and AI document simplification, which need your own <code>GEMINI_API_KEY</code>. Browser speech recognition, text-to-speech, document extraction, camera tracking and local Faster-Whisper transcription work without one.
</details>

<details>
<summary><b>How accurate is the transcription?</b></summary>
<br/>
There are no measured WER or latency results yet, so none are claimed. Accuracy depends on your browser's speech engine or the Whisper model size you pick (<code>base</code>, <code>small</code> or <code>medium</code>). The <code>tools/speech_eval</code> folder holds consent-gated tooling for measuring this properly.
</details>

<details>
<summary><b>Is my data private?</b></summary>
<br/>
Local system audio is processed by the local service and not intentionally uploaded or persisted. Camera frames are processed in your browser. Chat and simplification text go to Google Gemini only after you trigger the action, and browser speech recognition may use a browser-managed remote service. See <a href="#privacy-by-design">Privacy by design</a>.
</details>

<details>
<summary><b>Does it work with Meet, Zoom or Teams?</b></summary>
<br/>
Not as a verified integration. There is no virtual microphone routing. System-audio capture works on Windows, and macOS and Linux support is best-effort and not certified across machines.
</details>

<details>
<summary><b>Is it WCAG compliant?</b></summary>
<br/>
Aster includes accessibility controls, but no WCAG conformance audit or screen-reader testing results have been published, so no compliance claim is made.
</details>

<details>
<summary><b>How can I help?</b></summary>
<br/>
ISL experts, Deaf community members and accessibility reviewers are especially welcome. See <a href="CONTRIBUTING.md">CONTRIBUTING.md</a>.
</details>

</details>

<br/>

<a id="contributing"></a>
## 🤝 Contributing
Contributions are welcome, especially from **ISL experts, Deaf community members, and accessibility reviewers**. Sign content must be reviewed by qualified people before it ships.

1. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md)
2. Fork, branch, make your change, test locally
3. Open a pull request

<br/>

<a id="license"></a>
## 📜 License
Released under the **MIT License**. See [`LICENSE`](LICENSE).

<br/>

<div align="center">

**Aster** · *Learn. Grow. Belong.*

<sub>Built by <a href="https://github.com/abhinavv27">Abhinav Chauhan</a></sub>

<br/>

<a href="#aster">⬆ Back to top</a>

</div>
