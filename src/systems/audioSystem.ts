type AmbientAudio = {
  setActive: (active: boolean) => void;
  setVolume: (volume: number) => void;
  setFlight: (speedRatio: number, boost: boolean, warping: boolean) => void;
  dispose: () => void;
};

const createNoiseBuffer = (context: AudioContext) => {
  const length = context.sampleRate * 2;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);

  for (let index = 0; index < length; index += 1) {
    data[index] = Math.random() * 2 - 1;
  }

  return buffer;
};

export const createAmbientAudio = (): AmbientAudio => {
  const context = new AudioContext();
  const master = context.createGain();
  const droneGain = context.createGain();
  const harmonyGain = context.createGain();
  const engineGain = context.createGain();
  const noiseGain = context.createGain();
  const lowpass = context.createBiquadFilter();
  const bandpass = context.createBiquadFilter();
  const engineFilter = context.createBiquadFilter();
  const drone = context.createOscillator();
  const harmony = context.createOscillator();
  const engine = context.createOscillator();
  const lfo = context.createOscillator();
  const lfoGain = context.createGain();
  const noise = context.createBufferSource();

  master.gain.value = 0;
  droneGain.gain.value = 0.06;
  harmonyGain.gain.value = 0.025;
  engineGain.gain.value = 0.012;
  noiseGain.gain.value = 0.018;
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 420;
  lowpass.Q.value = 0.7;
  bandpass.type = 'bandpass';
  bandpass.frequency.value = 960;
  bandpass.Q.value = 0.4;
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 150;
  engineFilter.Q.value = 1.2;

  drone.type = 'sine';
  drone.frequency.value = 54;
  harmony.type = 'triangle';
  harmony.frequency.value = 81;
  engine.type = 'sine';
  engine.frequency.value = 38;
  lfo.type = 'sine';
  lfo.frequency.value = 0.035;
  lfoGain.gain.value = 0.018;
  noise.buffer = createNoiseBuffer(context);
  noise.loop = true;

  drone.connect(droneGain);
  harmony.connect(harmonyGain);
  engine.connect(engineFilter);
  engineFilter.connect(engineGain);
  noise.connect(bandpass);
  bandpass.connect(noiseGain);
  lfo.connect(lfoGain);
  lfoGain.connect(droneGain.gain);
  droneGain.connect(lowpass);
  harmonyGain.connect(lowpass);
  engineGain.connect(master);
  lowpass.connect(master);
  noiseGain.connect(master);
  master.connect(context.destination);

  drone.start();
  harmony.start();
  engine.start();
  lfo.start();
  noise.start();

  let targetVolume = 0.42;

  return {
    setActive: (active) => {
      if (active) {
        void context.resume();
      }

      master.gain.setTargetAtTime(active ? targetVolume * 0.28 : 0, context.currentTime, 0.08);
    },
    setVolume: (volume) => {
      targetVolume = Math.min(1, Math.max(0, volume));
      master.gain.setTargetAtTime(targetVolume * 0.28, context.currentTime, 0.08);
    },
    setFlight: (speedRatio, boost, warping) => {
      const amount = Math.min(1, Math.max(0, speedRatio));
      const intensity = warping ? 1 : boost ? 0.72 : amount * 0.45;
      engine.frequency.setTargetAtTime(36 + amount * 34 + (warping ? 22 : 0), context.currentTime, 0.12);
      engineFilter.frequency.setTargetAtTime(125 + intensity * 290, context.currentTime, 0.18);
      engineGain.gain.setTargetAtTime(0.008 + intensity * 0.026, context.currentTime, 0.16);
      bandpass.frequency.setTargetAtTime(760 + intensity * 720, context.currentTime, 0.25);
    },
    dispose: () => {
      drone.stop();
      harmony.stop();
      engine.stop();
      lfo.stop();
      noise.stop();
      void context.close();
    },
  };
};
