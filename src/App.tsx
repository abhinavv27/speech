import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { DEMO_PHRASES, getPlayableClip } from "./content/isl/demoPhrases";
import type { DemoPhrase } from "./content/isl/types";

const AvatarScene = lazy(() => import("./components/AvatarScene"));
const DostModel = lazy(() => import("./components/DostModel"));
import {
  Accessibility, ArrowUp, AudioLines, BookOpen, Camera, ChevronDown, CircleHelp,
  FileText, Home, Languages, Library, Mic, MicOff, MoreHorizontal, Pause,
  Play, RotateCcw, Send, Settings2, Sparkles, Volume2, VolumeX,
} from "lucide-react";

type Page = "overview" | "interpreter" | "dost" | "library" | "dictation" | "sign-to-speech" | "live-communication" | "avatar" | "desktop" | "accessibility-settings";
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
type LocalAudioStatus = "idle" | "checking" | "ready" | "unavailable" | "no-devices";
type ChatMessage = { role: "user" | "assistant"; content: string };
type DocumentBlock = { type: "heading" | "paragraph" | "list_item" | "notice"; text: string; location?: string };
type AvatarPreviewState = "idle" | "listening" | "processing" | "namaste" | "thank-you";
const overviewSections = [
  { id: "ways-to-connect", label: "Ways to connect" },
  { id: "dost-companion", label: "Dost" },
  { id: "live-communication", label: "Communication" },
  { id: "signing-avatar", label: "Signing avatar" },
  { id: "desktop-companion", label: "Desktop" },
  { id: "accessibility-commitment", label: "Our approach" },
];
const avatarStates: { id: AvatarPreviewState; label: string; description: string }[] = [
  { id: "idle", label: "Idle", description: "Resting, ready to communicate" },
  { id: "listening", label: "Listening", description: "Paying attention to your signs" },
  { id: "processing", label: "Processing", description: "Preparing a response" },
  { id: "namaste", label: "Signing: Namaste", description: "Greeting preview · illustrative motion only" },
  { id: "thank-you", label: "Signing: Thank You", description: "Thank-you preview · illustrative motion only" },
];

const phrases = DEMO_PHRASES;
const MAX_LANDMARK_FRAMES = 300;
const brailleMap: Record<string, string> = { a:"â ",b:"â ƒ",c:"â ‰",d:"â ™",e:"â ‘",f:"â ‹",g:"â ›",h:"â “",i:"â Š",j:"â š",k:"â …",l:"â ‡",m:"â ",n:"â ",o:"â •",p:"â ",q:"â Ÿ",r:"â —",s:"â Ž",t:"â ž",u:"â ¥",v:"â §",w:"â º",x:"â ­",y:"â ½",z:"â µ"," ":" ",".":"â ²",",":"â ‚","?":"â ¦","!":"â –","'":"â „","-":"â ¤" };
function toBraille(text: string) { return [...text.toLowerCase()].map((character) => brailleMap[character] ?? character).join(""); }


const navItems: { id: Page; label: string; icon: typeof Home }[] = [
  { id: "overview", label: "Overview", icon: Home },
  { id: "interpreter", label: "Live interpreter", icon: Languages },
  { id: "dost", label: "Dost tutor", icon: Sparkles },
  { id: "live-communication", label: "Live communication", icon: AudioLines },
  { id: "library", label: "Accessible library", icon: Library },
  { id: "dictation", label: "Voice studio", icon: AudioLines },
  { id: "sign-to-speech", label: "Sign input", icon: Accessibility },
  { id: "avatar", label: "Avatar preview", icon: Accessibility },
  { id: "desktop", label: "Desktop companion", icon: Settings2 },
  { id: "accessibility-settings", label: "Accessibility settings", icon: Settings2 },
];

function matchPhrase(text: string) {
  const normalized = text.toLocaleLowerCase();
  return phrases.find((phrase) => phrase.keywords.some((keyword) => normalized.includes(keyword)));
}

function App() {
  const [page, setPage] = useState<Page>("overview");
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [activeOverviewSection, setActiveOverviewSection] = useState(overviewSections[0].id);
  const [revealEnabled, setRevealEnabled] = useState(false);
  const [highContrast, setHighContrast] = useState(() => localStorage.getItem("aster-high-contrast") === "true");
  const [largeText, setLargeText] = useState(() => localStorage.getItem("aster-large-text") === "true");
  const [language, setLanguage] = useState("en-IN");
  const [whisperModel, setWhisperModel] = useState<"base" | "small" | "medium">("small");
  const [transcriptConfidence, setTranscriptConfidence] = useState<number | null>(null);
  const [transcriptLatencyMs, setTranscriptLatencyMs] = useState<number | null>(null);
  const [audioSource, setAudioSource] = useState<"browser" | "system">("browser");
  const [audioDevices, setAudioDevices] = useState<AudioDevice[]>([]);
  const [localAudioStatus, setLocalAudioStatus] = useState<LocalAudioStatus>("idle");
  const [audioDeviceRefresh, setAudioDeviceRefresh] = useState(0);
  const [deviceId, setDeviceId] = useState("");
  const [transcript, setTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState("Ready when you are");
  const [toast, setToast] = useState("");
  const [phrase, setPhrase] = useState<DemoPhrase | null>(null);
  const [dostMode, setDostMode] = useState<"teacher" | "friend">("teacher");
  const [dostQuestion, setDostQuestion] = useState("");
  const [dostMessages, setDostMessages] = useState<ChatMessage[]>([]);
  const [dostBusy, setDostBusy] = useState(false);
  const [dostLanguage, setDostLanguage] = useState<"en" | "hi" | "hinglish">("en");
  const [ageBand, setAgeBand] = useState<"child" | "teen" | "adult">("adult");
  const [documentName, setDocumentName] = useState("");
  const [documentText, setDocumentText] = useState("");
  const [documentBlocks, setDocumentBlocks] = useState<DocumentBlock[]>([]);
  const [documentWarnings, setDocumentWarnings] = useState<string[]>([]);
  const [readerMode, setReaderMode] = useState<"read" | "listen" | "braille">("read");
  const [voiceNavigation, setVoiceNavigation] = useState(false);
  const [dyslexiaFont, setDyslexiaFont] = useState(() => localStorage.getItem("aster-dyslexia-font") === "true");
  const [reduceMotion, setReduceMotion] = useState(() => localStorage.getItem("aster-reduce-motion") === "true");
  const [liveDraft, setLiveDraft] = useState("");
  const [liveQueue, setLiveQueue] = useState<string[]>([]);
  const [avatarPreviewState, setAvatarPreviewState] = useState<AvatarPreviewState>("idle");
  const [avatarPlayKey, setAvatarPlayKey] = useState(0);
  const [avatarSpeed, setAvatarSpeed] = useState("1");
  const [avatarPlaying, setAvatarPlaying] = useState(false);
  const [simplifying, setSimplifying] = useState(false);
  const [signCapture, setSignCapture] = useState(false);
  const [signText, setSignText] = useState("");
  const [signStatus, setSignStatus] = useState("Camera is off");
  const [landmarkConsent, setLandmarkConsent] = useState(false);
  const [signerPseudonym, setSignerPseudonym] = useState("");
  const [signRegion, setSignRegion] = useState("");
  const [recordLandmarks, setRecordLandmarks] = useState(false);
  const [landmarkSampleCount, setLandmarkSampleCount] = useState(0);
  const [isReading, setIsReading] = useState(false);
  const [dictation, setDictation] = useState("");
  const recognitionRef = useRef<Recognition | null>(null);
  const voiceNavigationRef = useRef<Recognition | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const toastTimer = useRef<number | undefined>(undefined);
  const fileInput = useRef<HTMLInputElement>(null);
  const signVideo = useRef<HTMLVideoElement>(null);
  const signCanvas = useRef<HTMLCanvasElement>(null);
  const signStream = useRef<MediaStream | null>(null);
  const handLandmarker = useRef<import("@mediapipe/tasks-vision").HandLandmarker | null>(null);
  const frameRequest = useRef<number | null>(null);
  const stablePrediction = useRef<{ value: string; frames: number }>({ value: "", frames: 0 });
  const recordLandmarksRef = useRef(false);
  const landmarkSamplesRef = useRef<Array<{ timeMs: number; hands: number[][][] }>>([]);
  const lastLandmarkSampleAt = useRef(0);
  const landmarkCaptureStartedAt = useRef(0);
  const activeCaptureRef = useRef<"browser" | "dictation" | "system" | null>(null);

  useEffect(() => {
    let frame = 0;
    const updateScrollState = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const root = document.documentElement;
        const maxScroll = root.scrollHeight - window.innerHeight;
        setScrollProgress(maxScroll > 0 ? window.scrollY / maxScroll : 0);
        setShowScrollTop(window.scrollY > 420);
        if (page === "overview") {
          const current = [...overviewSections].reverse().find(({ id }) => {
            const section = document.getElementById(id);
            return section && section.getBoundingClientRect().top <= 250;
          });
          if (current) setActiveOverviewSection(current.id);
        }
      });
    };
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [page]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    setActiveOverviewSection(overviewSections[0].id);
  }, [page]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || prefersReducedMotion || !("IntersectionObserver" in window)) {
      setRevealEnabled(false);
      return;
    }

    const targets = Array.from(document.querySelectorAll<HTMLElement>(".scroll-reveal"));
    if (targets.length === 0) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("is-revealed", entry.isIntersecting);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });

    targets.forEach((target) => observer.observe(target));
    setRevealEnabled(true);
    return () => {
      observer.disconnect();
      targets.forEach((target) => target.classList.remove("is-revealed"));
    };
  }, [page, reduceMotion]);

  const notify = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2800);
  };

  const startVoiceNavigation = () => {
    if (voiceNavigation) {
      voiceNavigationRef.current?.stop();
      setVoiceNavigation(false);
      return;
    }
    const BrowserRecognition = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
    if (!BrowserRecognition) {
      notify("Voice navigation is unavailable in this browser. Use the page links instead.");
      return;
    }
    const recognition = new BrowserRecognition();
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const command = event.results[event.resultIndex]?.[0]?.transcript?.toLocaleLowerCase() ?? "";
      const destinations: Array<[string[], Page]> = [
        [["home", "overview"], "overview"], [["speech", "interpreter"], "interpreter"],
        [["dost", "tutor", "learn"], "dost"], [["library", "document", "reader"], "library"],
        [["dictation", "voice studio"], "dictation"], [["camera", "sign input"], "sign-to-speech"],
        [["communication", "message queue"], "live-communication"], [["avatar"], "avatar"],
        [["desktop"], "desktop"], [["settings", "accessibility"], "accessibility-settings"],
      ];
      const destination = destinations.find(([terms]) => terms.some((term) => command.includes(term)));
      if (destination) { setPage(destination[1]); notify(`Opening ${navItems.find((item) => item.id === destination[1])?.label ?? "page"}.`); }
      else notify("I did not recognize that page. Try saying open library or open camera.");
    };
    recognition.onerror = (event) => { setVoiceNavigation(false); if (event.error === "not-allowed") notify("Allow microphone access to use voice navigation."); else notify(`Voice navigation paused: ${event.error}`); };
    recognition.onend = () => { setVoiceNavigation(false); voiceNavigationRef.current = null; };
    try { recognition.start(); voiceNavigationRef.current = recognition; setVoiceNavigation(true); }
    catch { setVoiceNavigation(false); notify("The microphone could not start. Please try again."); }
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
          setStatus("Demo phrase matched");
        } else {
          setPhrase(null);
          setStatus("Transcript ready Â· no phrase match");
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
        const message = JSON.parse(String(event.data)) as { type: string; active?: boolean; transcript?: string; status?: string; message?: string; text?: string; hint?: string; token_probability_estimate?: number; detected_language?: string; review_recommended?: boolean; latency_ms?: number };
        if (message.type === "session" && message.transcript) { setTranscript(message.transcript); setFinalTranscript(message.transcript); return; }
        if (message.type === "status") {
          setStatus(message.message ?? message.status ?? "System audio active");
          if (message.status === "stopped") {
            setListening(false);
            activeCaptureRef.current = null;
          }
        } else if (message.type === "transcript" && message.text) {
          setTranscriptConfidence(message.token_probability_estimate ?? null);
          setTranscriptLatencyMs(message.latency_ms ?? null);
          setTranscript(message.text);
          setFinalTranscript(message.text);
          const found = matchPhrase(message.text);
          setPhrase(found ?? null);
          setStatus(found ? "Demo phrase matched" : "Local transcript updated Â· no phrase match");
        } else if (message.type === "error") {
          setListening(false);
          activeCaptureRef.current = null;
          setStatus("System audio stopped");
          notify(`${message.message ?? "Local transcription failed."}${message.hint ? ` ${message.hint}` : ""}`);
          socket.close();
        }
      };
      socket.onclose = () => {
        if (activeCaptureRef.current !== "system") return;
        reconnectAttemptsRef.current += 1;
        if (reconnectAttemptsRef.current > 6) {
          activeCaptureRef.current = null; setListening(false); setStatus("Reconnect limit reached ? restart the session"); notify("The local transcription connection could not be restored."); return;
        }
        setStatus(`Connection lost ? reconnecting (${reconnectAttemptsRef.current}/6)?`);
        const delay = Math.min(10000, 500 * (2 ** (reconnectAttemptsRef.current - 1)));
        window.setTimeout(() => {
          if (activeCaptureRef.current !== "system") return;
          try {
            const retry = new WebSocket("ws://127.0.0.1:8765/ws/session");
            socketRef.current = retry;
            retry.onmessage = socket.onmessage;
            retry.onclose = socket.onclose;
            retry.onopen = () => { reconnectAttemptsRef.current = 0; setStatus("Reconnected to local transcription"); };
            retry.onerror = () => retry.close();
          } catch { setStatus("Reconnect failed ? stop and restart transcription"); }
        }, delay);
      };
      const response = await fetch("http://127.0.0.1:8765/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: language.startsWith("hi") ? "hi" : language.startsWith("en") ? "en" : language.startsWith("bn") ? "bn" : language.startsWith("ta") ? "ta" : language.startsWith("te") ? "te" : language.startsWith("mr") ? "mr" : "auto",
          model: whisperModel,
          device_id: deviceId || null,
        }),
      });
      const result = await response.json() as { detail?: string };
      if (!response.ok) throw new Error(result.detail ?? "Could not start local system-audio capture.");
      setTranscript("");
      setFinalTranscript("");
      setPhrase(null);
      activeCaptureRef.current = "system";
      reconnectAttemptsRef.current = 0;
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
    if (frameRequest.current !== null) cancelAnimationFrame(frameRequest.current);
    handLandmarker.current?.close(); signStream.current?.getTracks().forEach((track) => track.stop());
    window.clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    if (audioSource !== "system") { setLocalAudioStatus("idle"); return; }
    const controller = new AbortController();
    setLocalAudioStatus("checking");
    void fetch("http://127.0.0.1:8765/api/audio/devices", { signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<{ default_device_id: string; devices: AudioDevice[] }> : Promise.reject(new Error("Local audio service unavailable")))
      .then((result) => {
        setAudioDevices(result.devices);
        setDeviceId((current) => current || result.default_device_id);
        setLocalAudioStatus(result.devices.length ? "ready" : "no-devices");
      })
      .catch(() => { if (!controller.signal.aborted) { setAudioDevices([]); setLocalAudioStatus("unavailable"); } });
    return () => controller.abort();
  }, [audioSource, audioDeviceRefresh]);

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

  const choosePhrase = (item: DemoPhrase) => {
    setPhrase(item);
    setTranscript(item.text);
    setFinalTranscript(item.text);
    setStatus("Demo phrase matched");
  };

  const clearTranscript = () => {
    setTranscript("");
    setFinalTranscript("");
    setPhrase(null);
    setStatus("Ready when you are");
  };

  const uploadDocument = async (file?: File) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      notify("Choose a file that is 25 MB or smaller.");
      return;
    }
    setDocumentName(file.name);
    setDocumentWarnings([]);
    try {
      if (/\.(txt|md)$/i.test(file.name)) {
        const text = await file.text(); setDocumentText(text); setDocumentBlocks([]);
      } else if (/\.(pdf|pptx)$/i.test(file.name)) {
        const body = new FormData(); body.append("file", file);
        const response = await fetch("http://127.0.0.1:8765/api/documents/parse", { method: "POST", body });
        const result = await response.json() as { blocks?: DocumentBlock[]; warnings?: string[]; detail?: string };
        if (!response.ok) throw new Error(result.detail ?? "Could not parse this document.");
        const blocks = result.blocks ?? []; setDocumentBlocks(blocks); setDocumentWarnings(result.warnings ?? []); setDocumentText(blocks.map((block) => block.text).join("\n\n"));
      } else throw new Error("Choose a TXT, Markdown, PDF, or PPTX document.");
      notify("Document opened. Source text stays on this device until you choose an AI action.");
    } catch (error) { setDocumentText(""); setDocumentBlocks([]); notify(error instanceof Error ? error.message : "Could not open the document. Start the local service for PDF/PPTX."); }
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

  const sendDostMessage = async () => {
    if (!dostQuestion.trim()) return;
    const message = dostQuestion.trim(); const history = dostMessages;
    setDostMessages((current) => [...current, { role: "user", content: message }]);
    setDostQuestion("");
    setDostBusy(true);
    try {
      const response = await fetch("http://127.0.0.1:8765/api/dost/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, history, mode: dostMode, age_band: ageBand, language: dostLanguage }) });
      const result = await response.json() as { answer?: string; detail?: string };
      if (!response.ok) throw new Error(result.detail ?? "Dost could not reply.");
      setDostMessages((current) => [...current, { role: "assistant", content: result.answer ?? "" }]);
    } catch (error) { notify(error instanceof Error ? error.message : "Dost is unavailable. Check its configuration."); }
    finally { setDostBusy(false); }
  };

  const simplifyDocument = async () => {
    if (!documentText.trim()) return;
    setSimplifying(true);
    try {
      const response = await fetch("http://127.0.0.1:8765/api/dost/simplify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: documentText.slice(0, 20000), age_band: ageBand, language: dostLanguage }) });
      const result = await response.json() as { text?: string; detail?: string };
      if (!response.ok) throw new Error(result.detail ?? "Could not simplify this document.");
      setDocumentText(result.text ?? ""); setDocumentBlocks([]); notify("Simplified copy is ready. Your original file is unchanged.");
    } catch (error) { notify(error instanceof Error ? error.message : "Could not simplify the document."); }
    finally { setSimplifying(false); }
  };

  const stopSignCapture = () => {
    recordLandmarksRef.current = false;
    setRecordLandmarks(false);
    if (frameRequest.current !== null) cancelAnimationFrame(frameRequest.current);
    frameRequest.current = null;
    handLandmarker.current?.close(); handLandmarker.current = null;
    signStream.current?.getTracks().forEach((track) => track.stop()); signStream.current = null;
    if (signVideo.current) signVideo.current.srcObject = null;
    setSignCapture(false); setSignStatus("Camera is off"); stablePrediction.current = { value: "", frames: 0 };
  };

  const clearLandmarkSamples = () => {
    recordLandmarksRef.current = false;
    setRecordLandmarks(false);
    landmarkSamplesRef.current = [];
    setLandmarkSampleCount(0);
    lastLandmarkSampleAt.current = 0;
    landmarkCaptureStartedAt.current = 0;
  };

  const startSignCapture = async () => {
    if (!navigator.mediaDevices?.getUserMedia) { notify("Camera access requires localhost or HTTPS in a supported browser."); return; }
    setSignStatus("Loading local hand trackerâ€¦");
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const files = await vision.FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm");
      const model = await vision.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task", delegate: "GPU" }, runningMode: "VIDEO", numHands: 2 });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
      signStream.current = stream; handLandmarker.current = model;
      if (!signVideo.current) throw new Error("Camera preview is unavailable.");
      signVideo.current.srcObject = stream; await signVideo.current.play();
      setSignCapture(true); setSignStatus("Tracking hands locally Â· no sign classifier loaded");
      const draw = () => {
        const video = signVideo.current; const canvas = signCanvas.current; const tracker = handLandmarker.current;
        if (!video || !canvas || !tracker || video.readyState < 2) { frameRequest.current = requestAnimationFrame(draw); return; }
        const ctx = canvas.getContext("2d"); if (!ctx) return;
        canvas.width = video.videoWidth; canvas.height = video.videoHeight; ctx.clearRect(0, 0, canvas.width, canvas.height);
        const frameTime = performance.now();
        const result = tracker.detectForVideo(video, frameTime);
        if (recordLandmarksRef.current && frameTime - lastLandmarkSampleAt.current >= 100) {
          landmarkSamplesRef.current.push({ timeMs: Math.round(frameTime - landmarkCaptureStartedAt.current), hands: result.landmarks.map((hand) => hand.map((point) => [point.x, point.y, point.z])) });
          lastLandmarkSampleAt.current = frameTime;
          setLandmarkSampleCount(landmarkSamplesRef.current.length);
          if (landmarkSamplesRef.current.length >= MAX_LANDMARK_FRAMES) { recordLandmarksRef.current = false; setRecordLandmarks(false); setSignStatus("Sample limit reached · stop the camera or clear/export the sample"); }
        }
        for (const landmarks of result.landmarks) {
          ctx.fillStyle = "#7b5be6"; ctx.strokeStyle = "#d4c9ff"; ctx.lineWidth = 3;
          for (const point of landmarks) { ctx.beginPath(); ctx.arc(point.x * canvas.width, point.y * canvas.height, 4, 0, Math.PI * 2); ctx.fill(); }
          for (const edge of vision.HandLandmarker.HAND_CONNECTIONS) { const from = landmarks[edge.start]; const to = landmarks[edge.end]; ctx.beginPath(); ctx.moveTo(from.x * canvas.width, from.y * canvas.height); ctx.lineTo(to.x * canvas.width, to.y * canvas.height); ctx.stroke(); }
        }
        frameRequest.current = requestAnimationFrame(draw);
      };
      frameRequest.current = requestAnimationFrame(draw);
    } catch (error) { stopSignCapture(); setSignStatus("Camera is off"); notify(error instanceof Error ? error.message : "Could not start the local hand tracker."); }
  };

  const handleKeyboard = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") sendDostMessage();
  };

  const renderInterpreter = () => {
    const approvedClip = phrase?.gloss.map((word) => getPlayableClip(word)).find(Boolean);
    const hasApprovedClip = Boolean(approvedClip);
    return (
    <div className="work-grid">
      <section className="surface translation-card scroll-reveal" aria-labelledby="translation-title">
        <div className="card-top"><div><p className="eyebrow"><span className="live-dot" /> LIVE SESSION</p><h2 id="translation-title">Speech to signs</h2></div><button className="icon-button" aria-label="Session settings"><Settings2 size={17} /></button></div>
        <div className="session-tools scroll-reveal">
          <div className="session-selectors scroll-reveal"><label className="select-control"><span className="sr-only">Audio source</span><select value={audioSource} onChange={(event) => setAudioSource(event.target.value as "browser" | "system")}><option value="browser">Browser microphone</option><option value="system">System audio Â· local</option></select><ChevronDown size={13} /></label>{audioSource === "system" && audioDevices.length > 0 && <label className="select-control device-picker"><span className="sr-only">Playback device</span><select value={deviceId} onChange={(event) => setDeviceId(event.target.value)}>{audioDevices.map((device) => <option key={device.id} value={device.id}>{device.name}{device.is_default ? " Â· default" : ""}</option>)}</select><ChevronDown size={13} /></label>}<label className="select-control language-picker"><span className="sr-only">Spoken language</span><Languages size={14} /><select value={language} onChange={(event) => setLanguage(event.target.value)}><option value="en-IN">English (India)</option><option value="hi-IN">Hindi / Hinglish</option><option value="bn-IN">Bengali</option><option value="ta-IN">Tamil</option><option value="te-IN">Telugu</option><option value="mr-IN">Marathi</option><option value="en-US">English (US)</option></select><ChevronDown size={13} /></label>{audioSource === "system" && <label className="select-control"><span>Whisper quality</span><select value={whisperModel} onChange={(event) => setWhisperModel(event.target.value as typeof whisperModel)}><option value="base">Base ? faster</option><option value="small">Small ? balanced</option><option value="medium">Medium ? slower</option></select></label>}</div>
          <button className={`primary-button ${listening ? "recording" : ""}`} onClick={() => listening ? stopListening() : audioSource === "system" ? void startSystemAudio() : startListening()} aria-pressed={listening}>{listening ? <MicOff size={15} /> : <Mic size={15} />}{listening ? "Stop listening" : "Start listening"}<kbd>Space</kbd></button>
        </div>
        {audioSource === "system" && <div className={`local-audio-health ${localAudioStatus}`} role="status" aria-live="polite"><span className="local-audio-indicator" aria-hidden="true" /><span>{localAudioStatus === "checking" ? "Checking local audio service…" : localAudioStatus === "ready" ? `${audioDevices.length} playback device${audioDevices.length === 1 ? "" : "s"} available · transcription stays on this device` : localAudioStatus === "no-devices" ? "Service is running, but no playback devices were found. Check audio output and permissions." : localAudioStatus === "unavailable" ? "Local service is unavailable. Start it with run-backend.ps1, then retry." : ""}</span>{localAudioStatus !== "checking" && <button type="button" className="text-button" onClick={() => setAudioDeviceRefresh((current) => current + 1)}>Refresh devices</button>}</div>}
        <div className="transcript-box"><div className="box-heading"><span>TRANSCRIPT</span><button className="text-button" onClick={clearTranscript}>Clear</button></div><p className={`transcript-content ${!transcript ? "muted-copy" : ""}`} aria-live="polite">{transcript || "Your words will appear here as you speak."}</p><p className="helper-copy">{listening ? "Speak a short phrase, then pause." : audioSource === "system" ? `Whisper token-score estimate ${transcriptConfidence === null ? "pending" : `${Math.round(transcriptConfidence * 100)}%`} (not accuracy); chunk latency ${transcriptLatencyMs === null ? "pending" : `${transcriptLatencyMs} ms`}. Review uncertain wording.` : "Browser speech recognition may use a browser-managed service."}</p></div>
        <div className="hairline" />
        <div className="box-heading"><span>ILLUSTRATIVE TEXT TOKENS</span><span className="demo-tag">NOT ISL TRANSLATION</span></div>
        <div className="gloss-list" aria-live="polite">{phrase ? phrase.gloss.map((word) => <span className="gloss-chip" key={word}>{word}</span>) : <span className="muted-copy small-copy">A supported phrase will appear here.</span>}</div>
        <div className="disclosure scroll-reveal"><span className="info-symbol">i</span><p>{audioSource === "system" ? "System audio is processed by the local Windows service and is not uploaded by Aster. These four sample text mappings are not verified ISL." : "Aster matches four demo phrases to illustrative text tokens only. These examples are not verified ISL or open-ended translation."}</p></div>
        <div className="quick-phrases"><div className="box-heading"><span>TRY A DEMO PHRASE</span><span>4 EXAMPLES</span></div><div className="phrase-buttons">{phrases.map((item) => <button key={item.text} className={phrase?.text === item.text ? "chosen" : ""} onClick={() => choosePhrase(item)}>{item.text}<span>â†’</span></button>)}</div></div>
        <div className="card-footer"><span className="status-line"><i />{status}</span><button className="text-button" onClick={() => { const edited = window.prompt("Edit the transcript", transcript); if (edited !== null) { setTranscript(edited); setFinalTranscript(edited); const found = matchPhrase(edited); setPhrase(found ?? null); } }}>Edit transcript <span>â†—</span></button></div>
      </section>

      <section className="surface preview-card scroll-reveal" aria-labelledby="preview-title">
        <div className="card-top"><div><p className="eyebrow">3D AVATAR STAGE</p><h2 id="preview-title">Signing preview</h2></div><button className="icon-button" aria-label="Avatar settings" onClick={() => notify("The neutral avatar is a placeholder. Reviewed signing clips are not in the catalog yet.")}><Settings2 size={17} /></button></div>
        <div className="avatar-stage" aria-label={approvedClip ? `Reviewed ISL clip: ${approvedClip.meaning}` : "Neutral 3D avatar placeholder; no sign is performed."}>
          {approvedClip && /\.(mp4|webm)$/i.test(approvedClip.animationAsset) ? <video className="reviewed-sign-video" controls playsInline preload="metadata" aria-label={`Reviewed ISL sign: ${approvedClip.meaning}`} src={approvedClip.animationAsset}><track kind="captions" srcLang="en" label="English description" src={`/assets/isl/${approvedClip.id}.vtt`} /></video> : <><div className="orbit orbit-a" /><div className="orbit orbit-b" /><Suspense fallback={<div className="avatar-load" role="status">Preparing the 3D preview?</div>}><AvatarScene clip={approvedClip && /\.(glb|vrm)$/i.test(approvedClip.animationAsset) ? approvedClip : undefined} /></Suspense></>}
          <p className="avatar-caption">{approvedClip ? `${approvedClip.meaning} ? ${approvedClip.dialect}` : phrase ? `Illustrative text only ? ${phrase.gloss.join(" ? ")}` : "Neutral pose ? no reviewed sign clip loaded"}</p>
          <div className="preview-controls"><span className="clip-status"><i />{hasApprovedClip ? "Clip record ready" : "No reviewed clips"}</span></div>
        </div>
        <div className="avatar-details"><div className="person-badge">A</div><div><strong>Aster 3D guide</strong><span>Neutral pose Â· illustrative model</span></div><span className="ready-badge"><i />{hasApprovedClip ? "Review passed" : "Review pending"}</span></div>
      </section>
    </div>
    );
  };

  const renderDost = () => (
    <section className="surface feature-workspace">
      <div className="feature-heading scroll-reveal"><div><p className="eyebrow">YOUR LEARNING COMPANION</p><h2>Meet Dost</h2><p>Choose how you want help today. Teacher mode offers structured explanations; Friend mode is casual and encouraging.</p></div><div className="dost-orb"><Sparkles size={25}/></div></div>
      <div className="mode-switch scroll-reveal" role="group" aria-label="Dost conversation mode"><button className={dostMode === "teacher" ? "selected" : ""} onClick={() => setDostMode("teacher")}><BookOpen size={16} />Teacher</button><button className={dostMode === "friend" ? "selected" : ""} onClick={() => setDostMode("friend")}><Sparkles size={16} />Friend</button></div>
      <div className="session-selectors scroll-reveal"><label className="select-control"><span>Language</span><select value={dostLanguage} onChange={(event) => setDostLanguage(event.target.value as typeof dostLanguage)}><option value="en">English</option><option value="hi">Hindi</option><option value="hinglish">Hinglish</option></select></label><label className="select-control"><span>Answer style</span><select value={ageBand} onChange={(event) => setAgeBand(event.target.value as typeof ageBand)}><option value="child">Child</option><option value="teen">Teen</option><option value="adult">Adult</option></select></label></div>
      <div className="chat-empty scroll-reveal" aria-live="polite">{dostMessages.length ? dostMessages.map((message, index) => <p key={index}><strong>{message.role === "user" ? "You" : "Dost"}:</strong> {message.content}</p>) : <><div className="dost-avatar"><Sparkles size={19} /></div><h3>{dostMode === "teacher" ? "What would you like to learn?" : "Whatâ€™s on your mind?"}</h3><p>{dostMode === "teacher" ? "Ask about a topic and Dost will explain it step by step." : "Start a conversation at your own pace."}</p></>}{dostBusy && <p role="status">Dost is thinkingâ€¦</p>}</div>
      <div className="disclosure scroll-reveal"><span className="info-symbol">i</span><p>When you select Send, your message and recent chat are sent to Google Gemini through your local service. Do not include sensitive personal information. Gemini is unavailable until you add your own API key.</p></div>
      <div className="chat-compose scroll-reveal"><input value={dostQuestion} onChange={(event) => setDostQuestion(event.target.value)} onKeyDown={handleKeyboard} placeholder="Ask Dost a questionâ€¦" aria-label="Ask Dost a question" /><button className="primary-button" onClick={() => void sendDostMessage()} disabled={dostBusy || !dostQuestion.trim()}><Send size={14} />Send</button></div>
      <p className="fine-print">Dost can make mistakes. Verify important information with trusted sources.</p>
    </section>
  );

  const renderLibrary = () => (
    <section className="library-layout">
      <div className="surface library-intro scroll-reveal"><p className="eyebrow">LEARNING MATERIALS</p><h2>Accessible library</h2><p>Open a text, Markdown, PDF, or PPTX file to read it with clear typography or listen with your browserâ€™s text-to-speech voice.</p><input ref={fileInput} type="file" accept=".txt,.md,.pdf,.pptx,text/plain,text/markdown,application/pdf" hidden onChange={(event) => void uploadDocument(event.target.files?.[0])} /><button className="primary-button" onClick={() => fileInput.current?.click()}><FileText size={15} />Open a document</button><span className="phase-note"><CircleHelp size={13} />PDF/PPTX files are extracted by the local service. Scanned-page OCR is not included.</span></div>
      <div className="surface document-viewer scroll-reveal"><div className="document-toolbar scroll-reveal"><div><p className="eyebrow">CURRENT DOCUMENT</p><h3>{documentName || "No document selected"}</h3></div><div className="reader-controls"><button className="icon-button" aria-label={isReading ? "Pause reading" : "Read aloud"} onClick={toggleRead}>{isReading ? <Pause size={16} /> : <Volume2 size={16} />}</button><button className="icon-button" aria-label="Stop reading" onClick={() => { window.speechSynthesis.cancel(); setIsReading(false); }}><VolumeX size={16} /></button></div></div><div className="reader-tabs scroll-reveal" role="tablist" aria-label="Reading mode"><button role="tab" aria-selected={readerMode === "read"} className={readerMode === "read" ? "selected" : ""} onClick={() => setReaderMode("read")}>Read</button><button role="tab" aria-selected={readerMode === "listen"} className={readerMode === "listen" ? "selected" : ""} onClick={() => { setReaderMode("listen"); toggleRead(); }}>Listen</button><button role="tab" aria-selected={readerMode === "braille"} className={readerMode === "braille" ? "selected" : ""} onClick={() => setReaderMode("braille")}>Braille preview</button></div><div className={`document-content scroll-reveal ${readerMode === "braille" ? "braille-content" : ""}`}>{readerMode === "braille" ? <><p>{toBraille(documentText || "Your document will appear here after you open a file.")}</p><p className="fine-print">Basic uncontracted English character mapping preview. This is not a complete translation or a certified refreshable Braille display output.</p></> : documentBlocks.length ? documentBlocks.map((block, index) => block.type === "heading" ? <h3 key={index}>{block.text}</h3> : block.type === "list_item" ? <ul key={index}><li>{block.text}</li></ul> : <p key={index}>{block.text}</p>) : documentText ? documentText.split(/\n\s*\n/).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 12)}`}>{paragraph}</p>) : <div className="empty-document"><FileText size={25} /><p>Your document will appear here.</p><span>Supported formats: TXT, Markdown, PDF, and PPTX.</span></div>}{documentWarnings.map((warning) => <p className="fine-print" key={warning}>{warning}</p>)}</div>{documentText && <div className="dictation-actions scroll-reveal"><span className="fine-print">AI simplification sends up to 20,000 characters to Google Gemini when selected.</span><button className="secondary-button" disabled={simplifying} onClick={() => void simplifyDocument()}>{simplifying ? "Simplifyingâ€¦" : "Simplify with Gemini"}</button></div>}</div>
    </section>
  );

  const renderDictation = () => (
    <section className="surface dictation-workspace"><div className="feature-heading scroll-reveal"><div><p className="eyebrow">VOICE TO TEXT</p><h2>Voice studio</h2><p>Capture your ideas, review the transcript, then copy or save it.</p></div><div className="dost-orb"><AudioLines size={24} /></div></div><div className="session-tools dictation-tools"><label className="select-control"><Languages size={15} /><select value={language} onChange={(event) => setLanguage(event.target.value)}><option value="en-IN">English (India)</option><option value="hi-IN">Hindi / Hinglish</option><option value="bn-IN">Bengali</option><option value="ta-IN">Tamil</option><option value="te-IN">Telugu</option><option value="mr-IN">Marathi</option><option value="en-US">English (US)</option></select><ChevronDown size={13} /></label><button className={`primary-button ${listening && page === "dictation" ? "recording" : ""}`} onClick={() => listening ? stopListening() : startListening("dictation")} aria-pressed={listening && page === "dictation"}>{listening && page === "dictation" ? <MicOff size={15} /> : <Mic size={15} />}{listening && page === "dictation" ? "Stop dictation" : "Start dictation"}</button></div><label className="sr-only" htmlFor="dictation-text">Dictation transcript</label><textarea id="dictation-text" className="dictation-area scroll-reveal" value={dictation} onChange={(event) => setDictation(event.target.value)} placeholder="Your dictated notes will appear here. You can also type or edit them." /><div className="dictation-actions scroll-reveal"><span className="status-line"><i />{listening && page === "dictation" ? "Listening" : "Your audio is handled by browser speech recognition."}</span><div><button className="secondary-button" onClick={() => { void navigator.clipboard?.writeText(dictation); notify("Copied to clipboard."); }}>Copy text</button><button className="secondary-button" onClick={() => { const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([dictation], { type: "text/plain" })); link.download = "aster-dictation.txt"; link.click(); URL.revokeObjectURL(link.href); }}>Download .txt</button></div></div></section>
  );

  const renderSignToSpeech = () => (
    <section className="surface feature-workspace">
      <div className="feature-heading scroll-reveal"><div><p className="eyebrow">CAMERA TO TEXT</p><h2>Sign input workspace</h2><p>Preview your hands and landmarks locally. This prototype does not recognize ISL words or letters.</p></div><div className="dost-orb"><Accessibility size={24} /></div></div>
      <div className="disclosure scroll-reveal"><span className="info-symbol">i</span><p>Camera frames stay in this browser session. Hand landmark tracking loads its model and runtime from public CDNs. No classifier or validated sign dataset is included, so predictions and automatic speech are disabled.</p></div>
      <div className="avatar-stage sign-camera-stage scroll-reveal"><video ref={signVideo} muted playsInline aria-label="Local hand camera preview"/><canvas ref={signCanvas} aria-hidden="true"/><p className="avatar-caption" role="status">{signStatus}</p></div>
      <div className="session-tools scroll-reveal"><button className={`primary-button ${signCapture ? "recording" : ""}`} onClick={() => signCapture ? stopSignCapture() : void startSignCapture()} aria-pressed={signCapture}>{signCapture ? <MicOff size={15}/> : <Mic size={15}/>} {signCapture ? "Stop camera" : "Start camera preview"}</button><button className="secondary-button" onClick={() => { setSignText(""); setSignStatus(signCapture ? "Tracking hands locally Â· no sign classifier loaded" : "Camera is off"); }}>Clear text</button></div>
      <div className="landmark-capture scroll-reveal"><label>Signer pseudonym<input value={signerPseudonym} onChange={(event) => setSignerPseudonym(event.target.value)} autoComplete="off" /></label><label>ISL region or variant<input value={signRegion} onChange={(event) => setSignRegion(event.target.value)} /></label><label><input type="checkbox" checked={landmarkConsent} onChange={(event) => { const allowed = event.target.checked; setLandmarkConsent(allowed); if (!allowed) { clearLandmarkSamples(); notify("Consent was withdrawn; unsaved landmark samples were cleared."); } }} /> I have informed consent to collect this sign sample for research.</label><p>With camera running, enter a label below and collect a short sequence. Only normalized hand landmarks are held in memory; frames are not saved or uploaded.</p><div className="session-tools scroll-reveal"><button className="secondary-button" disabled={!landmarkConsent || !signCapture || !signText.trim() || !signerPseudonym.trim()} aria-pressed={recordLandmarks} onClick={() => { const next = !recordLandmarks; recordLandmarksRef.current = next; setRecordLandmarks(next); if (next) { landmarkSamplesRef.current = []; setLandmarkSampleCount(0); lastLandmarkSampleAt.current = 0; landmarkCaptureStartedAt.current = performance.now(); } }}>{recordLandmarks ? "Stop sample capture" : "Record labeled landmarks"}</button><span role="status">{landmarkSampleCount} / {MAX_LANDMARK_FRAMES} frames</span><button className="secondary-button" disabled={recordLandmarks || !landmarkSampleCount} onClick={clearLandmarkSamples}>Clear sample</button><button className="secondary-button" disabled={!landmarkConsent || recordLandmarks || !landmarkSampleCount} onClick={() => { const payload = { schema: "aster-landmark-sequence-v1", label: signText.trim(), signer_id: signerPseudonym.trim(), region: signRegion.trim(), consent_confirmed: landmarkConsent, frames: landmarkSamplesRef.current }; const url = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: "application/json" })); const link = document.createElement("a"); link.href = url; link.download = `isl-landmarks-${Date.now()}.json`; link.click(); URL.revokeObjectURL(url); }}>Export sample JSON</button></div></div>
      <label htmlFor="sign-output">Editable recognized text (manual entry only)</label><textarea id="sign-output" className="dictation-area scroll-reveal" value={signText} onChange={(event) => setSignText(event.target.value)} placeholder="Until reviewed ISL training data and an evaluated classifier are available, type the message here." />
      <div className="dictation-actions scroll-reveal"><span className="status-line"><i/>{signCapture ? "Landmarks drawn locally" : "Camera stopped"}</span><button className="secondary-button" disabled={!signText.trim()} onClick={() => { const utterance = new SpeechSynthesisUtterance(signText); window.speechSynthesis.speak(utterance); }}>Speak typed text</button></div>
      <p className="fine-print">For virtual microphone routing, install and select a virtual audio cable as the meeting microphone. This browser preview does not inject audio into Meet, Zoom, or Teams.</p>
    </section>
  );

  const renderLiveCommunication = () => (
    <section className="surface feature-workspace live-bridge">
      <div className="feature-heading scroll-reveal"><div><p className="eyebrow">LIVE COMMUNICATION</p><h2>Message queue</h2><p>Compose a short message, review it, then play it aloud from this device.</p></div><div className="dost-orb"><AudioLines size={24}/></div></div>
      <div className="disclosure scroll-reveal"><span className="info-symbol">i</span><p>This workspace does not recognize sign language or connect to a virtual meeting microphone. Speech plays through your selected system output.</p></div>
      <form className="chat-compose scroll-reveal" onSubmit={(event) => { event.preventDefault(); const text = liveDraft.trim(); if (text) { setLiveQueue((queue) => [...queue, text]); setLiveDraft(""); } }}><input value={liveDraft} onChange={(event) => setLiveDraft(event.target.value)} aria-label="Compose a message" placeholder="Type a message to say aloud?"/><button className="primary-button" disabled={!liveDraft.trim()}><Send size={14}/>Add to queue</button></form>
      <div className="live-queue scroll-reveal" aria-live="polite"><h3>Message queue <span>{liveQueue.length}</span></h3>{liveQueue.length ? liveQueue.map((text,index)=><div className="live-queue-item" key={`${index}-${text}`}><span>{text}</span><div><button className="secondary-button" onClick={()=>window.speechSynthesis.speak(new SpeechSynthesisUtterance(text))}><Volume2 size={14}/>Speak</button><button className="text-button" onClick={()=>setLiveQueue((queue)=>queue.filter((_,item)=>item!==index))}>Remove</button></div></div>) : <p className="muted-copy">Your messages will appear here before you choose to speak them.</p>}</div>
      {liveQueue.length>0 && <div className="dictation-actions scroll-reveal"><span className="status-line"><i/>You control each message</span><button className="secondary-button" onClick={()=>{const text=liveQueue.join(". "); window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));}}>Speak all messages</button><button className="text-button" onClick={()=>setLiveQueue([])}>Clear queue</button></div>}
    </section>
  );

  const renderAvatar = () => {
    const currentState = avatarStates.find((state) => state.id === avatarPreviewState) ?? avatarStates[0];
    const playAvatarPreview = () => {
      setAvatarPlaying(true);
      setAvatarPlayKey((key) => key + 1);
      window.setTimeout(() => setAvatarPlaying(false), 2700);
    };
    return (
      <section className="surface avatar-workspace">
        <div className="avatar-preview-layout">
          <div className="avatar-preview-left scroll-reveal">
            <div className={`friendly-avatar-stage state-${avatarPreviewState} ${avatarPlaying ? "avatar-playing" : ""}`}>
              <div className="avatar-halo" />
              <div className="friendly-avatar" key={avatarPlayKey} style={{ "--avatar-speed": `${avatarSpeed}s` } as React.CSSProperties} aria-hidden="true">
                <span className="avatar-shadow" />
                <span className="avatar-neck" />
                <span className="avatar-head"><i className="avatar-eye eye-left"/><i className="avatar-eye eye-right"/><i className="avatar-smile"/></span>
                <span className="avatar-body"><i/></span>
                <span className="avatar-arm avatar-arm-left"><i/></span><span className="avatar-arm avatar-arm-right"><i/></span>
              </div>
            </div>
            <span className={`avatar-state-pill state-pill-${avatarPreviewState}`}>{currentState.label}</span>
            <p className="avatar-state-description" aria-live="polite">{currentState.description}</p>
            <div className="avatar-play-controls">
              <button className="primary-button" onClick={playAvatarPreview}><Play size={15}/>Play</button>
              <button className="icon-button" aria-label="Replay preview" onClick={playAvatarPreview}><RotateCcw size={16}/></button>
              <label className="avatar-speed"><span className="sr-only">Preview speed</span><select value={avatarSpeed} onChange={(event) => setAvatarSpeed(event.target.value)}><option value="1.25">0.75×</option><option value="1">1×</option><option value="0.65">1.5×</option></select></label>
            </div>
          </div>
          <div className="avatar-state-panel scroll-reveal">
            <h3>Select avatar state</h3>
            <div className="avatar-state-list" role="group" aria-label="Select avatar preview state">
              {avatarStates.map((state) => <button key={state.id} className={`avatar-state-option ${avatarPreviewState === state.id ? "selected" : ""}`} aria-pressed={avatarPreviewState === state.id} onClick={() => setAvatarPreviewState(state.id)}><span className={`avatar-state-tag state-pill-${state.id}`}>{state.label}</span><span>{state.description}</span>{avatarPreviewState === state.id && <i aria-hidden="true"/>}</button>)}
            </div>
            <div className="avatar-preview-note">This friendly illustration and its motion are placeholders. They do not demonstrate accurate ISL handshapes, facial grammar, or signing. Sign clips will be added only after licensing and Deaf-led review.</div>
          </div>
        </div>
      </section>
    );
  };

  const renderDesktop = () => (
    <section className="surface feature-workspace"><div className="feature-heading scroll-reveal"><div><p className="eyebrow">DESKTOP COMPANION</p><h2>Coming later</h2><p>A transparent always-on-top signing overlay is a planned desktop feature.</p></div><span className="status-chip">Preview</span></div><div className="desktop-preview scroll-reveal"><div className="desktop-window"><div className="window-dots"><i/><i/><i/></div><div className="window-placeholder"><Accessibility size={30}/><strong>Aster overlay</strong><span>Desktop integration is not built yet</span></div></div><ul><li>Windows desktop packaging is still in development.</li><li>No global shortcut or always-on-top window is installed.</li><li>Reviewed ISL avatar clips are not available yet.</li></ul></div></section>
  );

  const renderAccessibilitySettings = () => (
    <section className="surface feature-workspace"><div className="feature-heading scroll-reveal"><div><p className="eyebrow">YOUR PREFERENCES</p><h2>Accessibility settings</h2><p>Adjust the interface for your comfort. Preferences are saved in this browser.</p></div><div className="dost-orb"><Accessibility size={24}/></div></div><div className="settings-grid scroll-reveal"><label className="setting-row"><span><strong>Text size</strong><small>Default or larger interface text</small></span><div className="font-size-options"><button aria-pressed={!largeText} onClick={()=>{setLargeText(false);localStorage.setItem("aster-large-text","false");}}>A</button><button aria-pressed={largeText} onClick={()=>{setLargeText(true);localStorage.setItem("aster-large-text","true");}}>A+</button></div></label><label className="setting-row"><span><strong>Dyslexia-friendly font</strong><small>Use a more distinct system font when available</small></span><input type="checkbox" checked={dyslexiaFont} onChange={(event)=>{setDyslexiaFont(event.target.checked);localStorage.setItem("aster-dyslexia-font",String(event.target.checked));}}/></label><label className="setting-row"><span><strong>High contrast</strong><small>Strengthen text and control contrast</small></span><input type="checkbox" checked={highContrast} onChange={(event)=>{setHighContrast(event.target.checked);localStorage.setItem("aster-high-contrast",String(event.target.checked));}}/></label><label className="setting-row"><span><strong>Reduce motion</strong><small>Limit interface movement and transitions</small></span><input type="checkbox" checked={reduceMotion} onChange={(event)=>{setReduceMotion(event.target.checked);localStorage.setItem("aster-reduce-motion",String(event.target.checked));}}/></label><label className="setting-row"><span><strong>Voice navigation</strong><small>Navigate by spoken page names</small></span><button className="secondary-button" onClick={startVoiceNavigation}>{voiceNavigation ? "Stop listening" : "Start listening"}</button></label></div><div className="disclosure scroll-reveal"><span className="info-symbol">i</span><p>These preferences help customize the interface but do not establish WCAG 2.1 AA conformance. The dyslexia option uses fonts available on your device. See the audit guide for current verification status.</p></div></section>
  );

  const renderOverview = () => (
    <div className="landing-page">
      <section className="landing-hero scroll-reveal" aria-labelledby="landing-title">
        <div className="landing-copy">
          <span className="landing-kicker"><i/> ACCESSIBILITY, BUILT AROUND YOU</span>
          <h2 id="landing-title">Communication should meet you <em>where you are.</em></h2>
          <p>Aster brings speech tools, accessible learning, and ISL research into one welcoming workspace. Choose the way that works for you.</p>
          <div className="landing-actions"><button className="primary-button" onClick={() => setPage("interpreter")}><Languages size={16}/>Explore speech tools</button><button className="secondary-button" onClick={() => setPage("dost")}><Sparkles size={16}/>Meet Dost</button></div>
          <div className="landing-pills"><span>Speech tools</span><span>Accessible reading</span><span>ISL research</span><span>Voice studio</span></div>
        </div>
        <div className="landing-art dost-companion" aria-label="Dost AI companion">
          <div className="dost-companion-glow"/>
          <Suspense fallback={<div className="dost-model-loading" role="status">Loading Dost model...</div>}><DostModel/></Suspense>
          <div className="dost-greeting">Hi! I'm Dost, your AI companion</div>
          <div className="dost-shortcuts">
            <button onClick={() => setPage("sign-to-speech")} title="Open camera hand-landmark preview; ISL sign recognition is not available yet"><Camera size={16}/>ISL Camera</button>
            <button onClick={() => setPage("live-communication")}><i/>Live Communication</button>
          </div>
        </div>
      </section>

      <section className="landing-section" id="ways-to-connect" aria-labelledby="ways-title"><div className="landing-section-heading scroll-reveal"><span className="landing-kicker">ONE WORKSPACE, MANY WAYS IN</span><h2 id="ways-title">Tools for everyday communication</h2><p>Start with the feature you need. Each card opens a working Aster workspace.</p></div>
        <div className="landing-feature-grid scroll-reveal">
          <button className="landing-feature" onClick={() => setPage("interpreter")}><span className="feature-icon coral"><Languages/></span><small>LIVE SPEECH</small><h3>Follow spoken conversations</h3><p>View browser or local system-audio transcription. Phrase tokens are illustrative, not ISL translation.</p><span className="feature-link">Open speech workspace <span>?</span></span></button>
          <button className="landing-feature" onClick={() => setPage("dost")}><span className="feature-icon lilac"><Sparkles/></span><small>LEARNING COMPANION</small><h3>Ask Dost</h3><p>Teacher and Friend response styles with English, Hindi, and Hinglish options. Gemini key required.</p><span className="feature-link">Explore Dost <span>?</span></span></button>
          <button className="landing-feature" onClick={() => setPage("library")}><span className="feature-icon sage"><BookOpen/></span><small>ACCESSIBLE READING</small><h3>Read and listen</h3><p>Open TXT, Markdown, PDF, and PPTX files. Extract text and use browser read-aloud.</p><span className="feature-link">Open the library <span>?</span></span></button>
          <button className="landing-feature" onClick={() => setPage("dictation")}><span className="feature-icon butter"><Mic/></span><small>VOICE STUDIO</small><h3>Capture your thoughts</h3><p>Dictate, edit, and export notes from the browser speech interface.</p><span className="feature-link">Start dictating <span>?</span></span></button>
          <button className="landing-feature" onClick={() => setPage("sign-to-speech")}><span className="feature-icon blush"><Accessibility/></span><small>ISL RESEARCH</small><h3>Explore hand landmarks</h3><p>Use the camera preview and consent-gated landmark capture. Recognition is not connected yet.</p><span className="feature-link">Open sign research <span>?</span></span></button>
          <button className="landing-feature" onClick={() => { setHighContrast((value) => !value); localStorage.setItem("aster-high-contrast", String(!highContrast)); }}><span className="feature-icon ink"><Accessibility/></span><small>ACCESSIBILITY</small><h3>Make this space yours</h3><p>Turn on high contrast or larger text from the settings in the sidebar.</p><span className="feature-link">{highContrast ? "High contrast is on" : "Try high contrast"} <span>?</span></span></button>
        </div>
      </section>

      <section className="landing-dost scroll-reveal" id="dost-companion"><div className="dost-mark"><Sparkles size={25}/></div><div><span className="landing-kicker">A FRIENDLY PLACE TO START</span><h2>Meet Dost, your learning companion.</h2><p>Ask a question, request a simpler explanation, or explore a topic in Teacher or Friend mode.</p></div><button className="primary-button" onClick={() => setPage("dost")}>Start a conversation <span>?</span></button></section>

      <section className="landing-bridge scroll-reveal" id="live-communication"><div className="bridge-demo"><div className="bridge-header"><span><i/>Message queue</span><small>Manual text preview</small></div><div className="bridge-body"><div className="bridge-camera"><Accessibility size={28}/><span>Camera preview</span></div><div className="bridge-messages"><p>Hello</p><p>Thank you</p><p>Please help</p><button className="primary-button" onClick={() => setPage("live-communication")}>Open message queue</button></div></div></div><div className="bridge-copy"><span className="landing-kicker">LIVE COMMUNICATION</span><h2>A message bridge you control.</h2><p>Queue text, review each message, and speak it through your device. Sign recognition and virtual meeting microphone routing are not connected yet.</p><button className="secondary-button" onClick={() => setPage("live-communication")}>Explore live communication ?</button></div></section>
      <section className="landing-visual-row scroll-reveal" id="signing-avatar"><div className="landing-visual-copy"><span className="landing-kicker">SIGNING AVATAR</span><h2>Designed for a reviewed signing library.</h2><p>Preview the current neutral 3D figure and learn what needs to happen before real ISL clips are added.</p><button className="primary-button" onClick={() => setPage("avatar")}>View avatar preview ?</button></div><div className="avatar-teaser"><div className="teaser-orbit"/><Accessibility size={54}/><span>Neutral pose ? no sign clips yet</span></div></section>
      <section className="landing-desktop scroll-reveal" id="desktop-companion"><div className="desktop-teaser"><div className="desktop-teaser-top"><i/><i/><i/><span>aster.local/workspace</span></div><div><Accessibility size={28}/><strong>Desktop companion</strong><small>Planned Windows overlay</small></div></div><div><span className="landing-kicker">DESKTOP COMPANION</span><h2>Bring the workspace closer.</h2><p>A desktop overlay is part of the roadmap. The current web app does not install an always-on-top window or system-wide shortcut.</p><button className="secondary-button" onClick={() => setPage("desktop")}>View desktop status ?</button></div></section>

      <section className="landing-trust scroll-reveal" id="accessibility-commitment"><div><span className="landing-kicker">BUILT WITH CARE</span><h2>Access starts with honesty.</h2><p>Sign languages are full languages. Aster?s camera currently tracks hand landmarks but does not translate ISL. Real signing clips and recognition need consented data and review by Deaf ISL signers.</p></div><div className="trust-stats"><div><strong>Local</strong><span>System speech processing</span></div><div><strong>Reviewed</strong><span>Sign content gate</span></div><div><strong>Flexible</strong><span>Reading and voice tools</span></div></div></section>
      <footer className="landing-footer scroll-reveal"><span>ASTER <i>?</i> LEARN. GROW. BELONG.</span><span>Designed for more accessible conversations.</span></footer>
    </div>
  );

  const title = navItems.find((item) => item.id === page)?.label ?? "Workspace";
  return (
    <div className={`app-layout ${highContrast ? "high-contrast" : ""} ${largeText ? "large-text" : ""} ${dyslexiaFont ? "dyslexia-friendly" : ""} ${reduceMotion ? "reduced-motion" : ""} ${revealEnabled ? "reveal-enabled" : ""}`}>
      <aside className="sidebar">
        <button className="brand-lockup" onClick={() => setPage("overview")} aria-label="Aster overview"><span className="brand-mark">a</span><span>Aster<small>Learn Â· Grow Â· Belong</small></span></button>
        <p className="sidebar-label">WORKSPACE</p>
        <nav aria-label="Main navigation">{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => setPage(id)} aria-current={page === id ? "page" : undefined}><Icon size={17} strokeWidth={1.8}/><span>{label}</span>{id === "interpreter" && <span className="nav-dot"/>}</button>)}</nav>
        <div className="sidebar-spacer"/>
        <div className="sidebar-note"><span className="note-mark">âœ³</span><strong>Designed for access</strong><p>Readable layouts, simple controls, and room to learn.</p><div className="accessibility-toggles"><label><input type="checkbox" checked={highContrast} onChange={(event) => { setHighContrast(event.target.checked); localStorage.setItem("aster-high-contrast", String(event.target.checked)); }} /> High contrast</label><label><input type="checkbox" checked={largeText} onChange={(event) => { setLargeText(event.target.checked); localStorage.setItem("aster-large-text", String(event.target.checked)); }} /> Larger text</label></div></div>
        <button className="profile-row"><span className="profile-avatar">AS</span><span><strong>Abhinav</strong><small>Personal workspace</small></span><MoreHorizontal size={17}/></button>
      </aside>
      <main className="main-content">
        <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><b>/</b><strong>{title}</strong></div><div className="topbar-end"><span className="privacy-indicator"><i/>Private session</span><button className={`voice-nav-button ${voiceNavigation ? "active" : ""}`} onClick={startVoiceNavigation} aria-pressed={voiceNavigation}><Mic size={14}/>{voiceNavigation ? "Listening…" : "Voice nav"}</button><button className="icon-button settings-shortcut" onClick={() => setPage("accessibility-settings")} aria-label="Accessibility settings"><Settings2 size={16}/></button><button className="help-button" onClick={() => notify("Aster is an early prototype. Share feedback from the repository.")} aria-label="Help"><CircleHelp size={17}/></button></div></header>
        <div className="page-content">
          <section className="welcome-row scroll-reveal"><div><p className="eyebrow">ACCESSIBLE COMMUNICATION</p><h1>{page === "overview" ? "Learn. Grow. Belong." : title}<span>.</span></h1><p>{page === "interpreter" ? "Make spoken conversations easier to follow." : page === "overview" ? "A little more access in every conversation." : page === "dost" ? "Learning support that meets you where you are." : page === "library" ? "Your learning materials, in a format that works for you." : page === "sign-to-speech" ? "Local hand tracking and editable text." : page === "avatar" ? "Explore the character states and preview controls." : "A quiet space to capture your thoughts."}</p></div><div className="welcome-action"><span className="privacy-indicator"><i/>On-device session</span><button className="quiet-button" onClick={() => notify("How Aster works: choose a workspace, then follow its prompts.")}>How it works <span>â†—</span></button></div></section>
          {page === "overview" && <nav className="overview-section-nav" aria-label="On this page"><span className="overview-nav-label">JUMP TO</span><div>{overviewSections.map(({ id, label }) => <a key={id} href={`#${id}`} aria-current={activeOverviewSection === id ? "location" : undefined}>{label}</a>)}</div><span className="overview-nav-progress" aria-hidden="true">{String(overviewSections.findIndex(({ id }) => id === activeOverviewSection) + 1).padStart(2, "0")} <i>/</i> {String(overviewSections.length).padStart(2, "0")}</span></nav>}
          {page === "interpreter" && renderInterpreter()}
          {page === "dost" && renderDost()}
          {page === "live-communication" && renderLiveCommunication()}
          {page === "avatar" && renderAvatar()}
          {page === "desktop" && renderDesktop()}
          {page === "accessibility-settings" && renderAccessibilitySettings()}
          {page === "library" && renderLibrary()}
          {page === "dictation" && renderDictation()}
          {page === "sign-to-speech" && renderSignToSpeech()}
          {page === "overview" && renderOverview()}
          <footer className="page-footer scroll-reveal"><span>ASTER <i>Â·</i> EARLY ACCESS</span><span>Built for more accessible conversations.</span></footer>
        </div>
      </main>
      <div className="scroll-progress" role="progressbar" aria-label="Page scroll progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(scrollProgress * 100)}><span style={{ transform: `scaleX(${scrollProgress})` }}/></div>
      {showScrollTop && <button className="scroll-to-top" onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" })} aria-label="Back to top" title="Back to top"><ArrowUp size={17}/></button>}
      <button className="floating-dost" onClick={() => setPage("dost")} aria-label="Open Dost learning companion"><Sparkles size={21}/><span>Dost</span></button>
      <div className={`toast ${toast ? "visible" : ""}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}

export default App;
