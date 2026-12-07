const phrases = [
  { text: "Hello, how are you?", gloss: ["HELLO", "YOU", "HOW"], key: "hello" },
  { text: "Thank you", gloss: ["THANK-YOU"], key: "thank" },
  { text: "Please repeat that", gloss: ["PLEASE", "REPEAT"], key: "repeat" },
  { text: "I understand", gloss: ["I", "UNDERSTAND"], key: "understand" },
];

const phraseList = document.querySelector("#phraseList");
const glossRow = document.querySelector("#glossRow");
const transcriptText = document.querySelector("#transcriptText");
const transcriptHint = document.querySelector("#transcriptHint");
const avatarStage = document.querySelector("#avatarStage");
const avatarCaption = document.querySelector("#avatarCaption");
const avatarState = document.querySelector("#avatarState");
const sessionStatus = document.querySelector("#sessionStatus");
const audioToggle = document.querySelector("#audioToggle");
const toast = document.querySelector("#toast");
const helpDialog = document.querySelector("#helpDialog");
let recognition;
let listening = false;
let currentPhrase = null;
let toastTimer;

function announce(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function matchPhrase(text) {
  const normalized = text.toLowerCase();
  return phrases.find((phrase) => phrase.key.split(" ").every((word) => normalized.includes(word)))
    || phrases.find((phrase) => {
      const terms = phrase.text.toLowerCase().replace(/[?.,]/g, "").split(" ");
      return terms.filter((term) => term.length > 3).some((term) => normalized.includes(term));
    });
}

function showPhrase(phrase, sourceText = phrase.text) {
  currentPhrase = phrase;
  transcriptText.textContent = sourceText;
  transcriptHint.textContent = "Phrase match found in the reviewed demo set.";
  glossRow.replaceChildren(...phrase.gloss.map((word) => {
    const chip = document.createElement("span");
    chip.className = "gloss-chip";
    chip.textContent = word;
    return chip;
  }));
  avatarCaption.textContent = `Preview: ${phrase.gloss.join(" · ")}`;
  avatarState.innerHTML = "<i></i> Preview ready";
  sessionStatus.textContent = "Reviewed phrase matched";
  avatarStage.classList.add("signing");
  setTimeout(() => avatarStage.classList.remove("signing"), 3400);
}

function renderPhraseButtons() {
  phrases.forEach((phrase) => {
    const button = document.createElement("button");
    button.className = "phrase-button";
    button.type = "button";
    button.innerHTML = `<span>${phrase.text}</span><span aria-hidden="true">→</span>`;
    button.addEventListener("click", () => showPhrase(phrase));
    phraseList.append(button);
  });
}

function setListening(value) {
  listening = value;
  audioToggle.classList.toggle("is-listening", value);
  audioToggle.setAttribute("aria-pressed", String(value));
  document.querySelector("#audioLabel").textContent = value ? "Listening…" : "Start listening";
  sessionStatus.textContent = value ? "Listening for speech" : "Ready when you are";
  transcriptHint.textContent = value ? "Speak a short phrase, then pause to see the transcript." : "Select “Start listening” to begin. Microphone audio stays in your browser.";
}

function startRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    announce("Live transcription is not supported in this browser. Try Chrome or Edge.");
    return;
  }
  recognition = new SpeechRecognition();
  recognition.lang = document.querySelector("#language").value;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.onresult = (event) => {
    let finalText = "";
    let interimText = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const part = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalText += part;
      else interimText += part;
    }
    const combined = `${transcriptText.dataset.final || ""} ${finalText}`.trim();
    if (finalText) transcriptText.dataset.final = combined;
    if (combined || interimText) transcriptText.textContent = `${combined} ${interimText}`.trim();
    if (finalText) {
      const match = matchPhrase(combined || finalText);
      if (match) showPhrase(match, combined || finalText);
      else {
        transcriptHint.textContent = "No reviewed phrase match yet. Choose a phrase below to preview it.";
        sessionStatus.textContent = "Transcript ready · no phrase match";
        avatarCaption.textContent = "No reviewed phrase match";
      }
    }
  };
  recognition.onerror = (event) => {
    if (event.error === "not-allowed") announce("Allow microphone access in your browser to transcribe speech.");
    else if (event.error !== "no-speech" && event.error !== "aborted") announce(`Transcription paused: ${event.error}`);
    setListening(false);
  };
  recognition.onend = () => {
    if (listening) {
      try { recognition.start(); } catch { setListening(false); }
    }
  };
  try {
    recognition.start();
    setListening(true);
  } catch {
    announce("Could not start the microphone. Please try again.");
    setListening(false);
  }
}

audioToggle.addEventListener("click", () => {
  if (listening) {
    setListening(false);
    recognition?.stop();
  } else {
    transcriptText.dataset.final = "";
    startRecognition();
  }
});

document.querySelector("#clearTranscript").addEventListener("click", () => {
  transcriptText.textContent = "Your words will appear here as you speak.";
  transcriptText.dataset.final = "";
  transcriptHint.textContent = "Select “Start listening” to begin. Microphone audio stays in your browser.";
  glossRow.innerHTML = '<span class="gloss-placeholder">A matching phrase will appear here.</span>';
  avatarCaption.textContent = "Ready to begin";
  avatarState.innerHTML = "<i></i> Ready";
  sessionStatus.textContent = "Ready when you are";
  currentPhrase = null;
});

document.querySelector("#editButton").addEventListener("click", () => {
  const current = transcriptText.textContent === "Your words will appear here as you speak." ? "" : transcriptText.textContent;
  const edited = window.prompt("Edit your transcript", current);
  if (edited === null) return;
  transcriptText.textContent = edited || "Transcript cleared.";
  transcriptText.dataset.final = edited;
  const match = matchPhrase(edited);
  if (match) showPhrase(match, edited);
  else announce("Transcript updated. No reviewed phrase match was found.");
});

document.querySelector("#replayButton").addEventListener("click", () => {
  if (!currentPhrase) return announce("Choose a phrase to preview first.");
  avatarStage.classList.remove("signing");
  void avatarStage.offsetWidth;
  avatarStage.classList.add("signing");
  setTimeout(() => avatarStage.classList.remove("signing"), 3400);
  announce("Replaying phrase preview.");
});
document.querySelector("#pauseButton").addEventListener("click", () => {
  avatarStage.classList.remove("signing");
  announce("Preview paused.");
});
document.querySelector("#speedSelect").addEventListener("change", (event) => {
  avatarStage.style.setProperty("--sign-speed", `${Number(event.target.value)}s`);
  announce(`Preview speed set to ${event.target.value} times.`);
});
document.querySelector("#fullscreenButton").addEventListener("click", async () => {
  try {
    if (!document.fullscreenElement) await avatarStage.requestFullscreen();
    else await document.exitFullscreen();
  } catch { announce("Fullscreen preview is not available here."); }
});
document.querySelector("#helpButton").addEventListener("click", () => helpDialog.showModal());
document.querySelector("#feedbackButton").addEventListener("click", () => announce("Feedback collection will be added in a future version."));
document.querySelector("#language").addEventListener("change", () => {
  if (listening) {
    setListening(false);
    recognition?.stop();
    startRecognition();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.code === "Space" && !["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    audioToggle.click();
  }
  if (event.key === "Escape" && helpDialog.open) helpDialog.close();
});

renderPhraseButtons();
