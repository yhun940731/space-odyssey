import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BackSide,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  MeshStandardMaterial,
  SRGBColorSpace,
} from 'three';
import { useFlightStore } from '../../stores/useFlightStore';
import { useGameStore } from '../../stores/useGameStore';
import { advanceFlightPoint } from '../../systems/flightMotion';
import { gameplayConfig } from '../../systems/gameplayConfig';
import { getSectorTheme } from '../../systems/sectorSystem';
import { createSeededRandom, randomBetween, randomFrom, randomSign } from '../../utils/random';

const config = gameplayConfig.planets;

type PlanetFieldProps = {
  count?: number;
};

type PlanetData = {
  position: [number, number, number];
  radius: number;
  color: string;
  accent: string;
  atmosphere: string;
  ringed: boolean;
  moonCount: number;
  drift: number;
  tilt: number;
  rotationSpeed: number;
};

const createPlanet = (
  seed: number,
  palette: readonly string[],
  index: number,
  initial: boolean,
): PlanetData => {
  const random = createSeededRandom(seed);
  const radius = index === 0 && initial ? 275 : randomBetween(random, 70, 215);
  const sideDistance = index === 0 && initial
    ? 660
    : randomBetween(random, radius * 1.35 + 120, 1160);

  return {
    position: [
      sideDistance * (index === 0 && initial ? -1 : randomSign(random)),
      index === 0 && initial ? 90 : randomBetween(random, -360, 380),
      index === 0 && initial ? -1750 : randomBetween(random, config.zMin, config.zMax),
    ],
    radius,
    color: randomFrom(random, palette),
    accent: randomFrom(random, palette),
    atmosphere: randomFrom(random, palette),
    ringed: index === 0 || random() > 0.64,
    moonCount: random() > 0.58 ? (random() > 0.78 ? 2 : 1) : 0,
    drift: randomBetween(random, 0.5, 0.82),
    tilt: randomBetween(random, -0.55, 0.55),
    rotationSpeed: randomBetween(random, 0.012, 0.04) * randomSign(random),
  };
};

const createPlanetTexture = (planet: PlanetData, seed: number) => {
  const random = createSeededRandom(seed);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext('2d');

  if (context) {
    const base = context.createLinearGradient(0, 0, 0, canvas.height);
    base.addColorStop(0, planet.accent);
    base.addColorStop(0.45, planet.color);
    base.addColorStop(1, '#08101d');
    context.fillStyle = base;
    context.fillRect(0, 0, canvas.width, canvas.height);

    for (let band = 0; band < 18; band += 1) {
      const y = randomBetween(random, 0, canvas.height);
      const height = randomBetween(random, 1, 12);
      context.globalAlpha = randomBetween(random, 0.035, 0.18);
      context.fillStyle = band % 3 === 0 ? '#ffffff' : planet.accent;
      context.fillRect(0, y, canvas.width, height);
    }

    for (let storm = 0; storm < 28; storm += 1) {
      context.globalAlpha = randomBetween(random, 0.025, 0.12);
      context.fillStyle = storm % 2 === 0 ? '#ffffff' : '#000000';
      context.beginPath();
      context.ellipse(
        randomBetween(random, 0, canvas.width),
        randomBetween(random, 10, canvas.height - 10),
        randomBetween(random, 3, 24),
        randomBetween(random, 1, 5),
        0,
        0,
        Math.PI * 2,
      );
      context.fill();
    }
    context.globalAlpha = 1;
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
};

export const PlanetField = ({ count = config.count }: PlanetFieldProps) => {
  const refs = useRef<Array<Group | null>>([]);
  const materialRefs = useRef<Array<MeshStandardMaterial | null>>([]);
  const sector = useFlightStore((state) => state.sector);
  const isRunning = useGameStore((state) => state.status === 'running');
  const theme = getSectorTheme(sector);

  const planets = useMemo(
    () => Array.from(
      { length: count },
      (_, index) => createPlanet(2100 + sector * 97 + index * 31, theme.planetPalette, index, true),
    ),
    [count, sector, theme.planetPalette],
  );
  const textures = useMemo(
    () => planets.map((planet, index) => createPlanetTexture(planet, 3200 + sector * 71 + index)),
    [planets, sector],
  );

  useEffect(() => () => textures.forEach((texture) => texture.dispose()), [textures]);

  useFrame((_, delta) => {
    if (!isRunning) {
      return;
    }

    const flight = useFlightStore.getState();

    refs.current.forEach((group, index) => {
      if (!group) {
        return;
      }

      const planet = planets[index];
      advanceFlightPoint(group.position, flight, delta, {
        forwardScale: planet.drift,
        slipScale: planet.drift * 0.035,
        turnScale: planet.drift * 0.78,
      });
      group.rotation.y += delta * planet.rotationSpeed;

      const surfaceMaterial = materialRefs.current[index];
      if (surfaceMaterial) {
        const proximity = Math.max(0, Math.min(1, (900 - Math.abs(group.position.z)) / 900));
        surfaceMaterial.emissiveIntensity = 0.06 + proximity * 0.08;
      }

      if (group.position.z > config.recycleZ) {
        const next = createPlanet(
          9000 + sector * 131 + index * 47 + Math.floor(flight.distance * 0.01),
          theme.planetPalette,
          index,
          false,
        );
        group.position.set(...next.position);
        group.scale.setScalar(next.radius);
      }

      if (group.position.x > 1480) {
        group.position.x = -1420;
      } else if (group.position.x < -1480) {
        group.position.x = 1420;
      }

      if (group.position.y > 860) {
        group.position.y = -800;
      } else if (group.position.y < -860) {
        group.position.y = 800;
      }
    });
  });

  return (
    <group>
      {planets.map((planet, index) => (
        <group
          key={`${sector}-${index}`}
          ref={(group) => {
            refs.current[index] = group;
          }}
          position={planet.position}
          rotation={[0, 0, planet.tilt]}
          scale={planet.radius}
        >
          <mesh>
            <sphereGeometry args={[1, 48, 32]} />
            <meshStandardMaterial
              ref={(material) => {
                materialRefs.current[index] = material;
              }}
              map={textures[index]}
              color="#ffffff"
              emissive={new Color(planet.accent)}
              emissiveIntensity={0.045}
              roughness={0.88}
              metalness={0.02}
            />
          </mesh>

          <mesh scale={1.035}>
            <sphereGeometry args={[1, 36, 24]} />
            <meshBasicMaterial
              color={planet.atmosphere}
              side={BackSide}
              transparent
              opacity={0.2}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          {planet.ringed && (
            <mesh rotation={[1.18, 0.08, 0]}>
              <ringGeometry args={[1.28, 2.15, 96]} />
              <meshBasicMaterial
                color={planet.accent}
                side={DoubleSide}
                transparent
                opacity={0.24}
                depthWrite={false}
              />
            </mesh>
          )}

          {Array.from({ length: planet.moonCount }, (_, moonIndex) => (
            <mesh
              key={moonIndex}
              position={[1.55 + moonIndex * 0.52, 0.18 - moonIndex * 0.32, 0.15 + moonIndex * 0.2]}
              scale={0.1 + moonIndex * 0.025}
            >
              <icosahedronGeometry args={[1, 2]} />
              <meshStandardMaterial color="#aeb8c5" roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};
