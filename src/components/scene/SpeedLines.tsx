import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, Color, LineBasicMaterial, MathUtils } from 'three';
import { useEventStore } from '../../stores/useEventStore';
import { useFlightStore } from '../../stores/useFlightStore';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { getSectorTheme } from '../../systems/sectorSystem';
import { createSeededRandom, randomBetween } from '../../utils/random';

type SpeedLinesProps = {
  count?: number;
};

const Z_MIN = -820;
const Z_MAX = 120;

export const SpeedLines = ({ count = 160 }: SpeedLinesProps) => {
  const materialRef = useRef<LineBasicMaterial>(null);
  const isRunning = useGameStore((state) => state.status === 'running');
  const sector = useFlightStore((state) => state.sector);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const wormholeState = useEventStore((state) => state.wormholeState);
  const theme = getSectorTheme(sector);

  const geometry = useMemo(() => {
    const random = createSeededRandom(8842);
    const positions = new Float32Array(count * 6);
    const seeds = new Float32Array(count * 3);

    for (let index = 0; index < count; index += 1) {
      const seedIndex = index * 3;
      const radius = Math.pow(random(), 0.72) * 165 + 10;
      const angle = random() * Math.PI * 2;
      seeds[seedIndex] = Math.cos(angle) * radius;
      seeds[seedIndex + 1] = Math.sin(angle) * radius * 0.62;
      seeds[seedIndex + 2] = randomBetween(random, Z_MIN, Z_MAX);

      const positionIndex = index * 6;
      positions[positionIndex] = seeds[seedIndex];
      positions[positionIndex + 1] = seeds[seedIndex + 1];
      positions[positionIndex + 2] = seeds[seedIndex + 2];
      positions[positionIndex + 3] = seeds[seedIndex];
      positions[positionIndex + 4] = seeds[seedIndex + 1];
      positions[positionIndex + 5] = seeds[seedIndex + 2] - 1;
    }

    const bufferGeometry = new BufferGeometry();
    bufferGeometry.setAttribute('position', new BufferAttribute(positions, 3));
    bufferGeometry.userData.seeds = seeds;
    return bufferGeometry;
  }, [count]);

  useFrame((_, delta) => {
    if (!isRunning) {
      return;
    }

    const flight = useFlightStore.getState();
    const positions = geometry.getAttribute('position') as BufferAttribute;
    const array = positions.array as Float32Array;
    const speedRatio = MathUtils.clamp(
      (flight.speed - flight.baseSpeed) / (flight.maxSpeed - flight.baseSpeed),
      0,
      1,
    );
    const warp = wormholeState === 'entering' || wormholeState === 'tunnel' || flight.isWarping;
    const motionAmount = reducedMotion ? speedRatio * 0.35 : speedRatio;
    const lineLength = 1.5 + motionAmount * 24 + (warp ? 55 : 0);
    const forward = flight.speed * delta * (warp ? 1.4 : 0.86);

    for (let index = 0; index < count; index += 1) {
      const i = index * 6;
      array[i] -= flight.driftX * delta * 0.12;
      array[i + 1] -= flight.driftY * delta * 0.12;
      array[i + 2] += forward;

      if (array[i + 2] > Z_MAX) {
        array[i + 2] = Z_MIN - (index % 17) * 12;
        array[i] = ((index * 83) % 330) - 165;
        array[i + 1] = ((index * 47) % 200) - 100;
      }

      array[i + 3] = array[i] + flight.turnYaw * lineLength * 0.2;
      array[i + 4] = array[i + 1] - flight.turnPitch * lineLength * 0.2;
      array[i + 5] = array[i + 2] - lineLength;
    }

    positions.needsUpdate = true;

    if (materialRef.current) {
      const targetOpacity = reducedMotion
        ? 0.025
        : 0.035 + speedRatio * 0.26 + (flight.boost ? 0.14 : 0) + (warp ? 0.34 : 0);
      materialRef.current.opacity = MathUtils.damp(materialRef.current.opacity, targetOpacity, 5, delta);
    }
  });

  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <lineBasicMaterial
        ref={materialRef}
        color={new Color(theme.starColorA)}
        transparent
        opacity={0.035}
        depthWrite={false}
        toneMapped={false}
      />
    </lineSegments>
  );
};
