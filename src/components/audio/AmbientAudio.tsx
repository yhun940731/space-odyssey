import { useEffect, useRef } from 'react';
import { useGameStore } from '../../stores/useGameStore';
import { useFlightStore } from '../../stores/useFlightStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { createAmbientAudio } from '../../systems/audioSystem';

type AmbientAudioHandle = ReturnType<typeof createAmbientAudio>;

export const AmbientAudio = () => {
  const audioRef = useRef<AmbientAudioHandle | null>(null);
  const status = useGameStore((state) => state.status);
  const audioEnabled = useSettingsStore((state) => state.audioEnabled);
  const volume = useSettingsStore((state) => state.volume);

  useEffect(() => {
    if (!audioEnabled) {
      audioRef.current?.dispose();
      audioRef.current = null;
      return;
    }

    audioRef.current ??= createAmbientAudio();
    audioRef.current.setVolume(volume);
    audioRef.current.setActive(status === 'running');
    const flight = useFlightStore.getState();
    audioRef.current.setFlight(
      (flight.speed - flight.baseSpeed) / (flight.maxSpeed - flight.baseSpeed),
      flight.boost,
      flight.isWarping,
    );
  }, [audioEnabled, status, volume]);

  useEffect(
    () => useFlightStore.subscribe((flight) => {
      audioRef.current?.setFlight(
        (flight.speed - flight.baseSpeed) / (flight.maxSpeed - flight.baseSpeed),
        flight.boost,
        flight.isWarping,
      );
    }),
    [],
  );

  useEffect(
    () => () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    },
    [],
  );

  return null;
};
