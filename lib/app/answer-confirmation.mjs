// A short neutral acknowledgement. Never encodes answer value or correctness.
export function createAnswerConfirmation(getAudioContext = () => typeof window === 'undefined' ? null : window.AudioContext || window.webkitAudioContext) {
  let context;
  return function prepare() {
    try {
      const AudioContext = getAudioContext();
      if (!AudioContext) return () => {};
      if (!context || context.state === 'closed') context = new AudioContext();
      const audio = context;
      const ready = audio.state === 'running' ? Promise.resolve() : Promise.resolve(audio.resume()).catch(() => {});
      let played = false;
      return () => {
        if (played) return;
        played = true;
        void ready.then(() => {
          if (audio.state !== 'running') return;
          const t = audio.currentTime;
          const osc = audio.createOscillator();
          const gain = audio.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(660, t);
          osc.frequency.exponentialRampToValueAtTime(520, t + 0.085);
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(0.035, t + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
          osc.connect(gain);
          gain.connect(audio.destination);
          osc.onended = () => { osc.disconnect(); gain.disconnect(); };
          osc.start(t);
          osc.stop(t + 0.13);
        }).catch(() => {});
      };
    } catch {
      return () => {};
    }
  };
}
export const prepareAnswerConfirmation = createAnswerConfirmation()
