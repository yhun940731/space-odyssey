import { useEventStore } from '../../stores/useEventStore';
import { useFlightStore } from '../../stores/useFlightStore';
import { useGameStore } from '../../stores/useGameStore';
import { getSectorTheme } from '../../systems/sectorSystem';

export const HUD = () => {
  const speed = useFlightStore((state) => state.speed);
  const distance = useFlightStore((state) => state.distance);
  const boost = useFlightStore((state) => state.boost);
  const sector = useFlightStore((state) => state.sector);
  const isWarping = useFlightStore((state) => state.isWarping);
  const wormholeState = useEventStore((state) => state.wormholeState);
  const nextWormholeDistance = useEventStore((state) => state.nextWormholeDistance);
  const status = useGameStore((state) => state.status);
  const theme = getSectorTheme(sector);
  const speedPercent = Math.min(100, (speed / useFlightStore.getState().maxSpeed) * 100);
  const foldDistance = Math.max(0, nextWormholeDistance - distance);
  const flightMode = isWarping
    ? 'Spatial fold'
    : boost
      ? 'Velocity bloom'
      : wormholeState === 'approaching'
        ? 'Anomaly ahead'
        : 'Quiet cruise';

  return (
    <aside className="hud" aria-label="Flight information">
      <div className="hud__header">
        <div className="hud__brandmark" aria-hidden="true"><span /></div>
        <div>
          <span className="hud__eyebrow">COSMIC DRIFT · EXPLORER 01</span>
          <h1>{theme.name}</h1>
        </div>
      </div>
      <div className="hud__velocity">
        <div className="hud__velocity-copy">
          <span>{flightMode}</span>
          <strong>{speed.toFixed(0)} <small>SU/S</small></strong>
        </div>
        <div className="hud__velocity-track" aria-label={`Speed ${speed.toFixed(0)}`}>
          <span style={{ width: `${speedPercent}%` }} />
        </div>
      </div>
      <dl className="hud__stats">
        <div>
          <dt>Journey</dt>
          <dd>{(distance / 1000).toFixed(2)} kSU</dd>
        </div>
        <div>
          <dt>Next fold</dt>
          <dd>{(foldDistance / 1000).toFixed(1)} kSU</dd>
        </div>
        <div>
          <dt>Sector</dt>
          <dd>{String(sector + 1).padStart(2, '0')}</dd>
        </div>
      </dl>
      <div className="hud__controls">
        <span><kbd>WASD</kbd> drift</span>
        <span><kbd>Q E</kbd> roll</span>
        <span><kbd>SPACE</kbd> bloom</span>
      </div>
      <span className={`hud__status-dot hud__status-dot--${status}`} />
    </aside>
  );
};
