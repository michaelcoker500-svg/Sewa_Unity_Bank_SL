// Explicit browser actions only. No audio is stored or uploaded by BankWise.
export function createSpeechInput(browser, callbacks) {
  const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
  let active = null;
  return {
    supported: Boolean(Recognition),
    start() {
      if (!Recognition || active) return;
      const recognition = new Recognition();
      active = recognition;
      recognition.lang = 'en-GB';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.onstart = () => { if (active === recognition) callbacks.state('listening'); };
      recognition.onresult = event => {
        if (active !== recognition) return;
        const text = Array.from(event.results).map(result => result[0].transcript).join(' ').slice(0, 1500);
        callbacks.transcript(text);
      };
      recognition.onerror = event => {
        if (active !== recognition) return;
        callbacks.error(({ 'not-allowed': 'Microphone permission denied. You can continue typing.',
          'service-not-allowed': 'Speech recognition is unavailable. You can continue typing.',
          'audio-capture': 'No microphone is available. You can continue typing.',
          'no-speech': 'No speech was detected. Try again or type your question.',
          network: 'Speech recognition could not connect. You can continue typing.' })[event.error] || 'Voice input stopped. You can continue typing.');
      };
      recognition.onend = () => { if (active === recognition) { active = null; callbacks.state('idle'); } };
      try { callbacks.state('starting'); recognition.start(); }
      catch { active = null; callbacks.state('idle'); callbacks.error('Microphone could not start. You can continue typing.'); }
    },
    stop() { active?.stop(); },
    cancel() { const previous = active; active = null; previous?.abort(); callbacks.state('idle'); },
    dispose() { const previous = active; active = null; previous?.abort(); },
  };
}

export function createSpeechOutput(browser, callbacks) {
  const synth = browser.speechSynthesis;
  let current = null;
  const supported = Boolean(synth && browser.SpeechSynthesisUtterance);
  return {
    supported,
    play(id, text) {
      if (!supported) { callbacks.error('Spoken responses are unavailable in this browser. The written answer remains available.'); return; }
      current = null; synth.cancel();
      // Never hand restricted text to a remote speech voice.
      const voice = synth.getVoices().find(v => v.localService && /^en\b/i.test(v.lang));
      if (!voice) { callbacks.error('No local English speech voice is available. Written answers remain available.'); return; }
      const utterance = new browser.SpeechSynthesisUtterance(text.slice(0, 12000));
      utterance.voice = voice; utterance.lang = voice.lang;
      current = utterance;
      utterance.onstart = () => { if (current === utterance) callbacks.state({ id, paused: false }); };
      utterance.onend = () => { if (current === utterance) { current = null; callbacks.state(null); } };
      utterance.onerror = () => { if (current === utterance) { current = null; callbacks.state(null); callbacks.error('Speech playback is unavailable. Read the written answer instead.'); } };
      synth.speak(utterance);
    },
    pause() { synth?.pause(); },
    resume() { synth?.resume(); },
    stop() { current = null; synth?.cancel(); callbacks.state(null); },
    dispose() { current = null; synth?.cancel(); },
  };
}
