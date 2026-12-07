import { useEffect, useRef, useState } from "react";
import {
  Accessibility, AudioLines, BookOpen, ChevronDown, CircleHelp,
  FileText, Home, Languages, Library, Mic, MicOff, MoreHorizontal, Pause,
  RotateCcw, Send, Settings2, Sparkles, Volume2, VolumeX, Zap,
} from "lucide-react";

type Page = "overview" | "interpreter" | "dost" | "library" | "dictation";
type Phrase = { text: string; gloss: string[]; keywords: string[] };
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = Event & { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: Event & { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
type AudioDevice = { id: string; name: string; is_default: boolean };

const phrases: Phrase[] = [
  { text: "Hello, how are you?", gloss: ["HELLO", "YOU", "HOW"], keywords: ["hello", "how are you"] },
  { text: "Thank you", gloss: ["THANK-YOU"], keywords: ["thank", "thanks"] },
  { text: "Please repeat that", gloss: ["PLEASE", "REPEAT"], keywords: ["repeat", "again"] },
  { text: "I understand", gloss: ["I", "UNDERSTAND"], keywords: ["understand", "got it"] },
];

const navItems: { id: Page; label: string; icon: typeof Home }[] = [
  { id: "overview", label: "Overview", icon: Home },
  { id: "interpreter", label: "Live interpreter", icon: Languages },
  { id: "dost", label: "Dost tutor", icon: Sparkles },
  { id: "library", label: "Accessible library", icon: Library },
  { id: "dictation", label: "Voice studio", icon: AudioLines },
];

function matchPhrase(text: string) {
  const normalized = text.toLocaleLowerCase();
  return phrases.find((phrase) => phrase.keywords.some((keyword) => normalized.includes(keyword)));
}

function App() {
  const [page, setPage] = useState<Page>("interpreter");
  const [language, setLanguage] = useState("en-IN");
  const [audioSource, setAudioSource] = useState<"browser" | "system">("browser");
  const [audioDevices, setAudioDevices] = useState<AudioDevice[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [transcript, setTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState("Ready when you are");
  const [toast, setToast] = useState("");
  const [phrase, setPhrase] = useState<Phrase | null>(null);
  const [speed, setSpeed] = useState(1);
  const [dostMode, setDostMode] = useState<"teacher" | "friend">("teacher");
  const [dostQuestion, setDostQuestion] = useState("");
  const [documentName, setDocumentName] = useState("");
  const [documentText, setDocumentText] = useState("");
  const [isReading, setIsReading] = useState(false);
  const [dictation, setDictation] = useState("");
  const recognitionRef = useRef<Recognition | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const fileInput = useRef<HTMLInputElement>(null);
  const activeCaptureRef = useRef<"browser" | "dictation" | "system" | null>(null);

  const notify = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2800);
  };

  const startListening = (target: "interpreter" | "dictation" = "interpreter") => {
    const BrowserRecognition = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
    if (!BrowserRecognition) {
      notify("Live speech recognition is unavailable in this browser. Try a current version of Chrome or Edge.");
      return;
    }
    const recognition = new BrowserRecognition();
    recognition.lang = language;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) finalChunk += result[0].transcript;
        else interimChunk += result[0].transcript;
      }
      if (target === "dictation") {
        setDictation((current) => {
          const completed = `${current} ${finalChunk}`.trim();
          return `${completed} ${interimChunk}`.trim();
        });
        return;
      }
      const completed = `${finalTranscript} ${finalChunk}`.trim();
      if (finalChunk) setFinalTranscript(completed);
      setTranscript(`${completed} ${interimChunk}`.trim());
      if (finalChunk) {
        const match = matchPhrase(completed || finalChunk);
        if (match) {
          setPhrase(match);
          setStatus("Reviewed phrase matched");
        } else {
          setPhrase(null);
          setStatus("Transcript ready · no phrase match");
        }
      }
    };
    recognition.onerror = (event) => {
      setListening(false);
      activeCaptureRef.current = null;
      if (event.error === "not-allowed") notify("Allow microphone access in your browser to transcribe speech.");
      else if (event.error !== "no-speech" && event.error !== "aborted") notify(`Speech recognition paused: ${event.error}`);
    };
    recognition.onend = () => {
      setListening(false);
      activeCaptureRef.current = null;
      recognitionRef.current = null;
    };
    try {
      recognition.start();
      recognitionRef.current = recognition;
      activeCaptureRef.current = target === "dictation" ? "dictation" : "browser";
      setListening(true);
      setStatus("Listening for speech");
    } catch {
      notify("The microphone could not start. Please try again.");
    }
  };

  const startSystemAudio = async () => {
    try {
      const health = await fetch("http://127.0.0.1:8765/api/health", { signal: AbortSignal.timeout(2500) });
      if (!health.ok) throw new Error("Local speech service is not ready.");
      const socket = new WebSocket("ws://127.0.0.1:8765/ws/session");
      socketRef.current = socket;
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => reject(new Error("Local speech service did not respond.")), 3500);
        socket.onopen = () => { window.clearTimeout(timeout); resolve(); };
        socket.onerror = () => { window.clearTimeout(timeout); reject(new Error("Could not connect to the local speech service.")); };
      });
      socket.onmessage = (event) => {
        const message = JSON.parse(String(event.data)) as { type: string; status?: string; message?: string; text?: string; hint?: string };
        if (message.type === "status") {
          setStatus(message.message ?? message.status ?? "System audio active");
          if (message.status === "stopped") {
            setListening(false);
            activeCaptureRef.current = null;
          }
        } else if (message.type === "transcript" && message.text) {
          setTranscript(message.text);
          setFinalTranscript(message.text);
          const found = matchPhrase(message.text);
          setPhrase(found ?? null);
          setStatus(found ? "Reviewed phrase matched" : "Local transcript updated · no phrase match");
        } else if (message.type === "error") {
          setListening(false);
          activeCaptureRef.current = null;
          setStatus("System audio stopped");
          notify(`${message.message ?? "Local transcription failed."}${message.hint ? ` ${message.hint}` : ""}`);
          socket.close();
        }
      };
      const response = await fetch("http://127.0.0.1:8765/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: language.startsWith("hi") ? "hi" : language.startsWith("en") ? "en" : "auto",
          device_id: deviceId || null,
        }),
      });
      const result = await response.json() as { detail?: string };
      if (!response.ok) throw new Error(result.detail ?? "Could not start local system-audio capture.");
      setTranscript("");
      setFinalTranscript("");
      setPhrase(null);
      activeCaptureRef.current = "system";
      setListening(true);
      setStatus("Starting local system-audio capture");
    } catch (error) {
      socketRef.current?.close();
      socketRef.current = null;
      activeCaptureRef.current = null;
      const message = error instanceof Error ? error.message : "Local speech service is unavailable.";
      notify(`${message} Start the local service with run-backend.ps1.`);
      setListening(false);
    }
  };

  const stopListening = () => {
    if (activeCaptureRef.current === "system") {
      void fetch("http://127.0.0.1:8765/api/session/stop", { method: "POST" }).catch(() => undefined);
      socketRef.current?.close();
      socketRef.current = null;
      activeCaptureRef.current = null;
      setListening(false);
      setStatus("Ready when you are");
      return;
    }
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    activeCaptureRef.current = null;
    setListening(false);
    setStatus("Ready when you are");
  };

  useEffect(() => () => {
    recognitionRef.current?.abort();
    socketRef.current?.close();
    if (activeCaptureRef.current === "system") void fetch("http://127.0.0.1:8765/api/session/stop", { method: "POST" }).catch(() => undefined);
    window.speechSynthesis?.cancel();
    window.clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    if (audioSource !== "system") return;
    const controller = new AbortController();
    void fetch("http://127.0.0.1:8765/api/audio/devices", { signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<{ default_device_id: string; devices: AudioDevice[] }> : Promise.reject(new Error("Local audio service unavailable")))
      .then((result) => {
        setAudioDevices(result.devices);
        setDeviceId((current) => current || result.default_device_id);
      })
      .catch(() => setAudioDevices([]));
    return () => controller.abort();
  }, [audioSource]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable = target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target?.tagName ?? "");
      if (event.code === "Space" && page === "interpreter" && !isEditable) {
        event.preventDefault();
        if (listening) stopListening();
        else startListening();
      }
      if (event.key === "Escape" && listening) stopListening();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [page, listening]);

  const choosePhrase = (item: Phrase) => {
    setPhrase(item);
    setTranscript(item.text);
    setFinalTranscript(item.text);
    setStatus("Reviewed phrase matched");
  };

  const clearTranscript = () => {
    setTranscript("");
    setFinalTranscript("");
    setPhrase(null);
    setStatus("Ready when you are");
  };

  const uploadDocument = async (file?: File) => {
    if (!file) return;
    if (!/\.(txt|md)$/i.test(file.name)) {
      notify("This first phase reads .txt and .md files. PDF and PPTX parsing is planned for Phase 3.");
      return;
    }
    setDocumentName(file.name);
    setDocumentText(await file.text());
    notify("Document opened in your browser.");
  };

  const toggleRead = () => {
    if (isReading) {
      window.speechSynthesis.cancel();
      setIsReading(false);
      return;
    }
    if (!documentText) return notify("Open a text document to start listening.");
    if (!("speechSynthesis" in window)) return notify("Text to speech is not supported in this browser.");
    const utterance = new SpeechSynthesisUtterance(documentText);
    utterance.rate = 0.95;
    utterance.onend = () => setIsReading(false);
    utterance.onerror = () => setIsReading(false);
    window.speechSynthesis.speak(utterance);
    setIsReading(true);
  };

  const sendDostMessage = () => {
    if (!dostQuestion.trim()) return;
    notify("Dost’s Gemini connection is planned for Phase 4. This prototype does not send your text to an AI service.");
    setDostQuestion("");
  };

  const handleKeyboard = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") sendDostMessage();
  };

  const renderInterpreter = () => (
    <div className="work-grid">
      <section className="surface translation-card" aria-labelledby="translation-title">
        <div className="card-top"><div><p className="eyebrow"><span className="live-dot" /> LIVE SESSION</p><h2 id="translation-title">Speech to signs</h2></div><button className="icon-button" aria-label="Session settings"><Settings2 size={17} /></button></div>
        <div className="session-tools">
          <div className="session-selectors"><label className="select-control"><span className="sr-only">Audio source</span><select value={audioSource} onChange={(event) => setAudioSource(event.target.value as "browser" | "system")}><option value="browser">Browser microphone</option><option value="system">System audio · local</option></select><ChevronDown size={13} /></label>{audioSource === "system" && audioDevices.length > 0 && <label className="select-control device-picker"><span className="sr-only">Playback device</span><select value={deviceId} onChange={(event) => setDeviceId(event.target.value)}>{audioDevices.map((device) => <option key={device.id} value={device.id}>{device.name}{device.is_default ? " · default" : ""}</option>)}</select><ChevronDown size={13} /></label>}<label className="select-control language-picker"><span className="sr-only">Spoken language</span><Languages size={14} /><select value={language} onChange={(event) => setLanguage(event.target.value)}><option value="en-IN">English (India)</option><option value="hi-IN">Hindi</option><option value="en-US">English (US)</option></select><ChevronDown size={13} /></label></div>
          <button className={`primary-button ${listening ? "recording" : ""}`} onClick={() => listening ? stopListening() : audioSource === "system" ? void startSystemAudio() : startListening()} aria-pressed={listening}>{listening ? <MicOff size={15} /> : <Mic size={15} />}{listening ? "Stop listening" : "Start listening"}<kbd>Space</kbd></button>
        </div>
        <div className="transcript-box"><div className="box-heading"><span>TRANSCRIPT</span><button className="text-button" onClick={clearTranscript}>Clear</button></div><p className={`transcript-content ${!transcript ? "muted-copy" : ""}`} aria-live="polite">{transcript || "Your words will appear here as you speak."}</p><p className="helper-copy">{listening ? "Speak a short phrase, then pause." : "Microphone speech recognition runs in your browser."}</p></div>
        <div className="hairline" />
        <div className="box-heading"><span>ISL GLOSS PREVIEW</span><span className="demo-tag">REVIEWED PHRASE SET</span></div>
        <div className="gloss-list" aria-live="polite">{phrase ? phrase.gloss.map((word) => <span className="gloss-chip" key={word}>{word}</span>) : <span className="muted-copy small-copy">A supported phrase will appear here.</span>}</div>
        <div className="disclosure"><span className="info-symbol">i</span><p>{audioSource === "system" ? "System audio is processed by the local Windows service and is not uploaded by Aster. Four reviewed phrases are matched; this is not fluent ISL translation." : "Aster currently matches four demo phrases. It does not translate open-ended speech into fluent ISL. Sign video and avatar animation are in a later phase."}</p></div>
        <div className="quick-phrases"><div className="box-heading"><span>TRY A REVIEWED PHRASE</span><span>4 EXAMPLES</span></div><div className="phrase-buttons">{phrases.map((item) => <button key={item.text} className={phrase?.text === item.text ? "chosen" : ""} onClick={() => choosePhrase(item)}>{item.text}<span>→</span></button>)}</div></div>
        <div className="card-footer"><span className="status-line"><i />{status}</span><button className="text-button" onClick={() => { const edited = window.prompt("Edit the transcript", transcript); if (edited !== null) { setTranscript(edited); setFinalTranscript(edited); const found = matchPhrase(edited); setPhrase(found ?? null); } }}>Edit transcript <span>↗</span></button></div>
      </section>

      <section className="surface preview-card" aria-labelledby="preview-title">
        <div className="card-top"><div><p className="eyebrow">SIGNING PREVIEW</p><h2 id="preview-title">Your interpreter</h2></div><button className="icon-button" aria-label="Avatar settings"><Settings2 size={17} /></button></div>
        <div className="avatar-stage" aria-label="Illustrated avatar placeholder. Not validated ISL signing.">
          <div className="orbit orbit-a" /><div className="orbit orbit-b" />
          <div className={`avatar ${phrase ? "avatar-active" : ""}`} aria-hidden="true"><div className="hair" /><div className="face"><i className="eye eye-a" /><i className="eye eye-b" /><i className="brow brow-a" /><i className="brow brow-b" /><i className="nose" /><i className="smile" /></div><div className="neck" /><div className="torso" /><div className="arm arm-a"><i className="palm" /><i className="finger finger-a" /><i className="finger finger-b" /><i className="finger finger-c" /></div><div className="arm arm-b"><i className="palm" /><i className="finger finger-a" /><i className="finger finger-b" /><i className="finger finger-c" /></div></div>
          <p className="avatar-caption">{phrase ? `Gloss only · ${phrase.gloss.join(" · ")}` : "Awaiting a supported phrase"}</p>
          <div className="preview-controls"><button aria-label="Replay preview" onClick={() => phrase ? notify("Real ISL avatar playback is planned for a later phase.") : notify("Choose a supported phrase first.")}><RotateCcw size={14} /></button><button aria-label="Pause preview" onClick={() => notify("No avatar animation is playing yet.")}><Pause size={14} /></button><label className="speed-select"><span className="sr-only">Preview speed</span><select value={speed} onChange={(event) => setSpeed(Number(event.target.value))}><option value={1}>1×</option><option value={0.75}>0.75×</option><option value={0.5}>0.5×</option></select><ChevronDown size={12} /></label><button aria-label="Expand preview" onClick={() => notify("Expanded avatar preview is planned for a later phase.")}>⛶</button></div>
        </div>
        <div className="avatar-details"><div className="person-badge">A</div><div><strong>Aster guide</strong><span>Illustrative UI placeholder</span></div><span className="ready-badge"><i />{phrase ? "Gloss ready" : "Ready"}</span></div>
      </section>
    </div>
  );

  const renderDost = () => (
    <section className="surface feature-workspace">
      <div className="feature-heading"><div><p className="eyebrow">YOUR LEARNING COMPANION</p><h2>Meet Dost</h2><p>Choose how you want help today. Teacher mode offers structured explanations; Friend mode is casual and encouraging.</p></div><div className="dost-orb"><Sparkles size={25} /></div></div>
      <div className="mode-switch" role="group" aria-label="Dost conversation mode"><button className={dostMode === "teacher" ? "selected" : ""} onClick={() => setDostMode("teacher")}><BookOpen size={16} />Teacher</button><button className={dostMode === "friend" ? "selected" : ""} onClick={() => setDostMode("friend")}><Sparkles size={16} />Friend</button></div>
      <div className="chat-empty"><div className="dost-avatar"><Sparkles size={19} /></div><h3>{dostMode === "teacher" ? "What would you like to learn?" : "What’s on your mind?"}</h3><p>{dostMode === "teacher" ? "Ask about a topic and Dost will explain it step by step." : "Start a conversation at your own pace."}</p><span className="phase-note"><Zap size={13} /> AI connection planned for Phase 4 · no message leaves this browser</span></div>
      <div className="chat-compose"><input value={dostQuestion} onChange={(event) => setDostQuestion(event.target.value)} onKeyDown={handleKeyboard} placeholder="Ask Dost a question…" aria-label="Ask Dost a question" /><button className="primary-button" onClick={sendDostMessage}><Send size={14} />Send</button></div>
      <p className="fine-print">Dost is an AI learning companion concept. Verify important information with trusted sources.</p>
    </section>
  );

  const renderLibrary = () => (
    <section className="library-layout">
      <div className="surface library-intro"><p className="eyebrow">LEARNING MATERIALS</p><h2>Accessible library</h2><p>Open a text or Markdown file to read it with clear typography or listen with your browser’s text-to-speech voice.</p><input ref={fileInput} type="file" accept=".txt,.md,text/plain,text/markdown" hidden onChange={(event) => void uploadDocument(event.target.files?.[0])} /><button className="primary-button" onClick={() => fileInput.current?.click()}><FileText size={15} />Open a document</button><span className="phase-note"><CircleHelp size={13} />PDF and PPTX extraction with structure is planned for Phase 3.</span></div>
      <div className="surface document-viewer"><div className="document-toolbar"><div><p className="eyebrow">CURRENT DOCUMENT</p><h3>{documentName || "No document selected"}</h3></div><div className="reader-controls"><button className="icon-button" aria-label={isReading ? "Pause reading" : "Read aloud"} onClick={toggleRead}>{isReading ? <Pause size={16} /> : <Volume2 size={16} />}</button><button className="icon-button" aria-label="Stop reading" onClick={() => { window.speechSynthesis.cancel(); setIsReading(false); }}><VolumeX size={16} /></button></div></div><div className="document-content">{documentText ? documentText.split(/\n\s*\n/).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 12)}`}>{paragraph}</p>) : <div className="empty-document"><FileText size={25} /><p>Your document will appear here.</p><span>For now, supported formats are .txt and .md.</span></div>}</div></div>
    </section>
  );

  const renderDictation = () => (
    <section className="surface dictation-workspace"><div className="feature-heading"><div><p className="eyebrow">VOICE TO TEXT</p><h2>Voice studio</h2><p>Capture your ideas, review the transcript, then copy or save it.</p></div><div className="dost-orb"><AudioLines size={24} /></div></div><div className="session-tools dictation-tools"><label className="select-control"><Languages size={15} /><select value={language} onChange={(event) => setLanguage(event.target.value)}><option value="en-IN">English (India)</option><option value="hi-IN">Hindi</option><option value="en-US">English (US)</option></select><ChevronDown size={13} /></label><button className={`primary-button ${listening && page === "dictation" ? "recording" : ""}`} onClick={() => listening ? stopListening() : startListening("dictation")} aria-pressed={listening && page === "dictation"}>{listening && page === "dictation" ? <MicOff size={15} /> : <Mic size={15} />}{listening && page === "dictation" ? "Stop dictation" : "Start dictation"}</button></div><label className="sr-only" htmlFor="dictation-text">Dictation transcript</label><textarea id="dictation-text" className="dictation-area" value={dictation} onChange={(event) => setDictation(event.target.value)} placeholder="Your dictated notes will appear here. You can also type or edit them." /><div className="dictation-actions"><span className="status-line"><i />{listening && page === "dictation" ? "Listening" : "Your audio is handled by browser speech recognition."}</span><div><button className="secondary-button" onClick={() => { void navigator.clipboard?.writeText(dictation); notify("Copied to clipboard."); }}>Copy text</button><button className="secondary-button" onClick={() => { const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([dictation], { type: "text/plain" })); link.download = "aster-dictation.txt"; link.click(); URL.revokeObjectURL(link.href); }}>Download .txt</button></div></div></section>
  );

  const renderOverview = () => (
    <div className="overview-layout"><section className="surface overview-hero"><div><p className="eyebrow">ACCESSIBILITY, BUILT AROUND YOU</p><h2>Learn. Grow. Belong.</h2><p>Aster brings communication, learning support, and accessible reading together in one workspace.</p><button className="primary-button" onClick={() => setPage("interpreter")}><Languages size={15} />Open live interpreter</button></div><div className="hero-art"><div className="hero-ring ring-a"/><div className="hero-ring ring-b"/><span>✳</span></div></section><div className="overview-cards"><button className="surface overview-card" onClick={() => setPage("interpreter")}><Languages size={20}/><h3>Live interpreter</h3><p>Speech transcript and reviewed phrase preview.</p><span>Open workspace ↗</span></button><button className="surface overview-card" onClick={() => setPage("dost")}><Sparkles size={20}/><h3>Dost tutor</h3><p>Teacher and Friend modes for learning support.</p><span>Explore Dost ↗</span></button><button className="surface overview-card" onClick={() => setPage("library")}><Library size={20}/><h3>Accessible library</h3><p>Read text files and listen with text to speech.</p><span>Open library ↗</span></button><button className="surface overview-card" onClick={() => setPage("dictation")}><AudioLines size={20}/><h3>Voice studio</h3><p>Dictate, edit, and export your notes.</p><span>Start dictating ↗</span></button></div><section className="surface roadmap-callout"><Accessibility size={19}/><p><strong>Built with care.</strong> Sign language is a full language. Aster does not claim open-ended ISL translation yet; sign content and avatar work must be reviewed with Deaf ISL signers.</p></section></div>
  );

  const title = navItems.find((item) => item.id === page)?.label ?? "Workspace";
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <button className="brand-lockup" onClick={() => setPage("overview")} aria-label="Aster overview"><span className="brand-mark">a</span><span>Aster<small>Learn · Grow · Belong</small></span></button>
        <p className="sidebar-label">WORKSPACE</p>
        <nav aria-label="Main navigation">{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => setPage(id)} aria-current={page === id ? "page" : undefined}><Icon size={17} strokeWidth={1.8}/><span>{label}</span>{id === "interpreter" && <span className="nav-dot"/>}</button>)}</nav>
        <div className="sidebar-spacer"/>
        <div className="sidebar-note"><span className="note-mark">✳</span><strong>Designed for access</strong><p>Readable layouts, simple controls, and room to learn.</p><button onClick={() => notify("Accessibility settings will be expanded in Phase 5.")}>Accessibility settings <span>↗</span></button></div>
        <button className="profile-row"><span className="profile-avatar">AS</span><span><strong>Abhinav</strong><small>Personal workspace</small></span><MoreHorizontal size={17}/></button>
      </aside>
      <main className="main-content">
        <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><b>/</b><strong>{title}</strong></div><div className="topbar-end"><span className="privacy-indicator"><i/>Private session</span><button className="help-button" onClick={() => notify("Aster is an early prototype. Share feedback from the repository.")} aria-label="Help"><CircleHelp size={17}/></button></div></header>
        <div className="page-content">
          <section className="welcome-row"><div><p className="eyebrow">TUESDAY, DECEMBER 08, 2026</p><h1>{page === "overview" ? "Good morning, Abhinav." : title}<span>.</span></h1><p>{page === "interpreter" ? "Make spoken conversations easier to follow." : page === "overview" ? "A little more access in every conversation." : page === "dost" ? "Learning support that meets you where you are." : page === "library" ? "Your learning materials, in a format that works for you." : "A quiet space to capture your thoughts."}</p></div><div className="welcome-action"><span className="privacy-indicator"><i/>On-device session</span><button className="quiet-button" onClick={() => notify("How Aster works: choose a workspace, then follow its prompts.")}>How it works <span>↗</span></button></div></section>
          {page === "interpreter" && renderInterpreter()}
          {page === "dost" && renderDost()}
          {page === "library" && renderLibrary()}
          {page === "dictation" && renderDictation()}
          {page === "overview" && renderOverview()}
          <footer className="page-footer"><span>ASTER <i>·</i> EARLY ACCESS</span><span>Built for more accessible conversations.</span></footer>
        </div>
      </main>
      <div className={`toast ${toast ? "visible" : ""}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}

export default App;
