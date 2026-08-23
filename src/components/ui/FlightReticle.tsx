import type { CSSProperties } from 'react';
import { useFlightStore } from '../../stores/useFlightStore';
import { useGameStore } from '../../stores/useGameStore';

export const FlightReticle = () => {
  const yaw = useFlightStore((state) => state.yaw);
  const pitch = useFlightStore((state) => state.pitch);
  const roll = useFlightStore((state) => state.roll);
  const boost = useFlightStore((state) => state.boost);
  const speed = useFlightStore((state) => state.speed);
  const maxSpeed = useFlightStore((state) => state.maxSpeed);
  const status = useGameStore((state) => state.status);

  const horizonStyle: CSSProperties = {
    transform: `translate(${yaw * 22}px, ${pitch * 17}px) rotate(${(-yaw * 8 - roll * 5).toFixed(2)}deg)`,
  };
  const wakeStyle = {
    '--wake-strength': Math.min(1, speed / maxSpeed + (boost ? 0.25 : 0)),
  } as CSSProperties;

  return (
    <div className={`flight-reticle ${status !== 'running' ? 'flight-reticle--idle' : ''}`} aria-hidden="true">
      <div className="flight-reticle__wake" style={wakeStyle} />
      <div className="flight-reticle__horizon" style={horizonStyle}>
        <span className="flight-reticle__line flight-reticle__line--left" />
        <span className="flight-reticle__diamond" />
        <span className="flight-reticle__line flight-reticle__line--right" />
      </div>
      <div className="flight-reticle__bracket flight-reticle__bracket--left" />
      <div className="flight-reticle__bracket flight-reticle__bracket--right" />
      <span className="flight-reticle__dot" />
      <span className="flight-reticle__label">DRIFT VECTOR</span>
    </div>
  );
};
