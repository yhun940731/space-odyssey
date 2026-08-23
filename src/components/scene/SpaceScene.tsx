import { Canvas } from '@react-three/fiber';
import { useFlightStore } from '../../stores/useFlightStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { qualityProfiles } from '../../systems/qualityConfig';
import { getSectorTheme } from '../../systems/sectorSystem';
import { visualConfig } from '../../systems/visualConfig';
import { AsteroidField } from './AsteroidField';
import { DistantStar } from './DistantStar';
import { FlightController } from './FlightController';
import { NebulaField } from './NebulaField';
import { PlanetField } from './PlanetField';
import { PlayerShip } from './PlayerShip';
import { SceneEffects } from './SceneEffects';
import { SpeedLines } from './SpeedLines';
import { StarField } from './StarField';
import { Wormhole } from './Wormhole';

type SceneContentsProps = {
  profile: (typeof qualityProfiles)[keyof typeof qualityProfiles];
};

const SceneContents = ({ profile }: SceneContentsProps) => {
  const sector = useFlightStore((state) => state.sector);
  const theme = getSectorTheme(sector);

  return (
    <>
      <color attach="background" args={[theme.backgroundColor]} />
      <fog attach="fog" args={[theme.fogColor, 1900, 6800]} />
      <ambientLight intensity={0.34} />
      <hemisphereLight args={[theme.starColorA, theme.backgroundColor, 0.52]} />
      <directionalLight position={[7, 9, 10]} intensity={1.15} color={theme.starColorA} />
      <FlightController />
      <StarField count={profile.starCount} />
      <SpeedLines count={profile.speedLineCount} />
      <NebulaField count={profile.nebulaCount} />
      <DistantStar />
      <PlanetField count={profile.planetCount} />
      <AsteroidField count={profile.asteroidCount} />
      <Wormhole />
      <PlayerShip />
      <SceneEffects />
    </>
  );
};

export const SpaceScene = () => {
  const quality = useSettingsStore((state) => state.quality);
  const profile = qualityProfiles[quality];

  return (
    <Canvas
      gl={{ antialias: profile.antialias, powerPreference: 'high-performance' }}
      camera={{
        fov: visualConfig.camera.normalFov,
        near: 0.1,
        far: 8000,
        position: [0, visualConfig.camera.thirdPerson.height, visualConfig.camera.thirdPerson.distance],
      }}
      dpr={profile.dpr}
    >
      <SceneContents profile={profile} />
    </Canvas>
  );
};
