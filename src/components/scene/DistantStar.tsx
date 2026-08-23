import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Group, MathUtils } from 'three';
import { useFlightStore } from '../../stores/useFlightStore';
import { useGameStore } from '../../stores/useGameStore';
import { advanceFlightPoint } from '../../systems/flightMotion';
import { getSectorTheme } from '../../systems/sectorSystem';

export const DistantStar = () => {
  const groupRef = useRef<Group>(null);
  const sector = useFlightStore((state) => state.sector);
  const isRunning = useGameStore((state) => state.status === 'running');
  const theme = getSectorTheme(sector);

  useFrame(({ clock }, delta) => {
    const group = groupRef.current;

    if (!group) {
      return;
    }

    const pulse = 1 + Math.sin(clock.elapsedTime * 0.42) * 0.008;
    group.rotation.y += delta * 0.018;
    group.rotation.z = pulse * 0.012;

    if (!isRunning) {
      return;
    }

    const flight = useFlightStore.getState();
    advanceFlightPoint(group.position, flight, delta, {
      forwardScale: 0.42,
      slipScale: 0.012,
      turnScale: 0.34,
    });

    if (group.position.z > 420) {
      group.position.set(sector % 2 === 0 ? 720 : -720, sector % 3 === 0 ? 260 : -180, -4400);
      group.scale.setScalar(MathUtils.lerp(88, 132, (sector % 4) / 3));
    }
  });

  return (
    <group ref={groupRef} position={[650, 230, -2550]} scale={92}>
      <mesh>
        <sphereGeometry args={[1, 40, 28]} />
        <meshBasicMaterial color={theme.starColorA} toneMapped={false} />
      </mesh>
    </group>
  );
};
