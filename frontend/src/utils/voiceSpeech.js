export const isSpeechRecognitionSupported = () =>
  typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

export const isSpeechSynthesisSupported = () =>
  typeof window !== "undefined" && "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance !== "undefined";

export const stopSpeaking = () => {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore synthesis cancel errors
  }
};

export const speakText = (text, { lang = "en-US", rate = 1.0, onStart, onEnd, onError } = {}) => {
  if (!isSpeechSynthesisSupported() || !text) {
    onError?.("Browser speech synthesis unavailable");
    return false;
  }
  stopSpeaking();
  try {
    const utterance = new window.SpeechSynthesisUtterance(String(text));
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onError?.("Speech synthesis interrupted");
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    onError?.("Speech synthesis failed");
    return false;
  }
};

export const startDictation = ({
  lang = "en-US",
  interimResults = true,
  onTranscript,
  onStart,
  onEnd,
  onError
} = {}) => {
  if (!isSpeechRecognitionSupported()) {
    onError?.("Speech recognition is unavailable in this browser.");
    return null;
  }
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new Recognition();
  recognition.lang = lang;
  recognition.continuous = true;
  recognition.interimResults = interimResults;

  recognition.onstart = () => onStart?.();
  recognition.onend = () => onEnd?.();
  recognition.onerror = (event) => onError?.(event?.error || "Speech capture error");
  recognition.onresult = (event) => {
    let combined = "";
    for (let i = 0; i < event.results.length; i += 1) {
      combined += `${event.results[i][0]?.transcript || ""} `;
    }
    onTranscript?.(combined.trim());
  };

  try {
    recognition.start();
    return recognition;
  } catch {
    onError?.("Could not start microphone dictation");
    return null;
  }
};
