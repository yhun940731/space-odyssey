import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, CanvasTexture, Mesh, SRGBColorSpace } from 'three';
import { useFlightStore } from '../../stores/useFlightStore';
import { useGameStore } from '../../stores/useGameStore';
import { advanceFlightPoint } from '../../systems/flightMotion';
import { gameplayConfig } from '../../systems/gameplayConfig';
import { getSectorTheme } from '../../systems/sectorSystem';
import { createSeededRandom, randomBetween, randomFrom, randomSign } from '../../utils/random';

const config = gameplayConfig.nebulae;

type NebulaFieldProps = {
  count?: number;
};

type NebulaData = {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  drift: number;
};

const createNebulaTexture = (color: string, seed: number) => {
  const random = createSeededRandom(seed);
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const context = canvas.getContext('2d');

  if (context) {
    context.clearRect(0, 0, canvas.width, canvas.height);

    for (let cloud = 0; cloud < 34; cloud += 1) {
      const x = randomBetween(random, 30, canvas.width - 30);
      const y = randomBetween(random, 20, canvas.height - 20);
      const radius = randomBetween(random, 28, 105);
      const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, `${color}${cloud % 4 === 0 ? '38' : '24'}`);
      gradient.addColorStop(0.42, `${color}16`);
      gradient.addColorStop(1, `${color}00`);
      context.fillStyle = gradient;
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    const core = context.createRadialGradient(192, 128, 6, 192, 128, 170);
    core.addColorStop(0, `${color}42`);
    core.addColorStop(0.28, `${color}1c`);
    core.addColorStop(1, `${color}00`);
    context.fillStyle = core;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.globalCompositeOperation = 'destination-in';
    const mask = context.createRadialGradient(192, 128, 18, 192, 128, 122);
    mask.addColorStop(0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.48, 'rgba(255,255,255,0.72)');
    mask.addColorStop(0.76, 'rgba(255,255,255,0.16)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = mask;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.globalCompositeOperation = 'source-over';
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
};

const createNebula = (seed: number, colors: readonly string[]): NebulaData => {
  const random = createSeededRandom(seed);
  const x = randomBetween(random, 180, 980) * randomSign(random);

  return {
    position: [x, randomBetween(random, -360, 420), randomBetween(random, config.zMin, config.zMax)],
    scale: [randomBetween(random, 620, 1240), randomBetween(random, 360, 760), 1],
    color: randomFrom(random, colors),
    drift: randomBetween(random, 0.25, 0.55),
  };
};

export const NebulaField = ({ count = config.count }: NebulaFieldProps) => {
  const refs = useRef<Array<Mesh | null>>([]);
  const sector = useFlightStore((state) => state.sector);
  const isRunning = useGameStore((state) => state.status === 'running');
  const theme = getSectorTheme(sector);

  const nebulae = useMemo(
    () => Array.from({ length: count }, (_, index) => createNebula(5100 + sector * 223 + index, theme.nebulaColors)),
    [count, sector, theme.nebulaColors],
  );
  const textures = useMemo(
    () => nebulae.map((nebula, index) => createNebulaTexture(nebula.color, 6100 + sector * 83 + index)),
    [nebulae, sector],
  );

  useEffect(() => () => textures.forEach((texture) => texture.dispose()), [textures]);

  useFrame((_, delta) => {
    if (!isRunning) {
      return;
    }

    const flight = useFlightStore.getState();

    refs.current.forEach((mesh, index) => {
      if (!mesh) {
        return;
      }

      const nebula = nebulae[index];
      advanceFlightPoint(mesh.position, flight, delta, {
        forwardScale: nebula.drift,
        slipScale: nebula.drift * 0.02,
        turnScale: nebula.drift * 0.5,
      });
      mesh.rotation.z += delta * 0.006 * (index % 2 === 0 ? 1 : -1);

      if (mesh.position.z > config.recycleZ) {
        mesh.position.z = config.zMin - index * 120;
        mesh.position.x *= -1;
      }

      if (mesh.position.x > 1450) {
        mesh.position.x = -1320;
      } else if (mesh.position.x < -1450) {
        mesh.position.x = 1320;
      }

      if (mesh.position.y > 820) {
        mesh.position.y = -760;
      } else if (mesh.position.y < -820) {
        mesh.position.y = 760;
      }
    });
  });

  return (
    <group>
      {nebulae.map((nebula, index) => (
        <mesh
          key={`${sector}-${index}`}
          ref={(mesh) => {
            refs.current[index] = mesh;
          }}
          position={nebula.position}
          scale={nebula.scale}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={textures[index]}
            transparent
            opacity={0.4}
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
};
