export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
      .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
  );
}

export function isSpeechSynthesisSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function speakText(
  text: string,
  options?: {
    rate?: number;
    voiceURI?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): void {
  if (!isSpeechSynthesisSupported()) {
    options?.onError?.();
    return;
  }
  window.speechSynthesis.cancel();
  const clean = text.replace(/[*_`#]+/g, '').replace(/\n+/g, '. ');
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.rate = Math.max(0.75, Math.min(1.4, options?.rate ?? 0.98));
  if (options?.voiceURI) {
    const match = window.speechSynthesis.getVoices().find((v) => v.voiceURI === options.voiceURI);
    if (match) utterance.voice = match;
  }
  utterance.onstart = () => options?.onStart?.();
  utterance.onend = () => options?.onEnd?.();
  utterance.onerror = () => options?.onError?.();
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  window.speechSynthesis.cancel();
}

export function createSpeechRecognition(handlers: {
  onTranscript: (text: string) => void;
  onInterim?: (text: string) => void;
  onEnd?: () => void;
  onError?: (errMessage: string) => void;
}) {
  if (!isSpeechRecognitionSupported()) return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognition;
    webkitSpeechRecognition?: new () => SpeechRecognition;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = 'en-US';
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event: SpeechRecognitionEvent) => {
    let interim = '';
    let finalText = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) {
        finalText += result[0].transcript;
      } else {
        interim += result[0].transcript;
      }
    }
    if (interim && handlers.onInterim) handlers.onInterim(interim);
    if (finalText.trim()) handlers.onTranscript(finalText.trim());
  };

  recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
    if (event.error === 'not-allowed') {
      handlers.onError?.('Microphone access was denied. Enable mic permissions or type below.');
    } else if (event.error === 'no-speech') {
      handlers.onError?.('No speech detected. Hold or press Speak and try again.');
    } else {
      handlers.onError?.(`Voice input stopped (${event.error}). You can continue typing anytime.`);
    }
  };

  recognition.onend = () => handlers.onEnd?.();
  return recognition;
}
