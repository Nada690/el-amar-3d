import { useRef, useState } from 'react';
import { useApp, useProperty } from '../../contexts/hooks';
import {
  BFLOOR,
  BWALL,
  CAB,
  FLOORS,
  PAINTS,
  TOPS,
  VANITY,
  finTotal,
  roomGroup,
} from '../../data/property';
import { Interior3DCanvas } from '../../components/Interior3DCanvas';
import { Icon } from '../../components/Icons';

const PREVIEW_ROOMS = ['living', 'master', 'bed2', 'bed3', 'kitchen', 'bath1', 'bath2', 'bath3'];

export function LivePreviewSection({ unit }) {
  const { t, L, egp, roomName } = useApp();
  const { getFinishes } = useProperty();
  const viewerRef = useRef(null);
  const [curRoom, setCurRoom] = useState(null);
  const [timeOfDay, setTimeOfDay] = useState('day');

  const sel = getFinishes(unit.code);
  const total = finTotal(sel);

  const pickName = (id, list) => L(list.find((o) => o.id === id) || list[0]);

  const renderHudDetails = () => {
    if (!curRoom || !sel[curRoom]) {
      return <b style={{ color: 'var(--navy)' }}>{t('lp_doll')}</b>;
    }
    const s = sel[curRoom];
    const g = roomGroup(curRoom);
    if (g === 'general') {
      return (
        <>
          <b style={{ color: 'var(--navy)' }}>{roomName(curRoom)}</b>
          <span>
            {t('lp_floor')}: <b>{pickName(s.floor, FLOORS)}</b>
          </span>
          <span>
            {t('lp_wall')}: <b>{pickName(s.wall, PAINTS)}</b>
          </span>
        </>
      );
    }
    if (g === 'bathrooms') {
      return (
        <>
          <b style={{ color: 'var(--navy)' }}>{roomName(curRoom)}</b>
          <span>
            {t('lp_floor')}: <b>{pickName(s.bfloor, BFLOOR)}</b>
          </span>
          <span>
            {t('lp_tiles')}: <b>{pickName(s.bwall, BWALL)}</b>
          </span>
          <span>
            {t('lp_vanity')}: <b>{pickName(s.vanity, VANITY)}</b>
          </span>
        </>
      );
    }
    return (
      <>
        <b style={{ color: 'var(--navy)' }}>{roomName(curRoom)}</b>
        <span>
          {t('lp_cab')}: <b>{pickName(s.cab, CAB)}</b>
        </span>
        <span>
          {t('lp_top')}: <b>{pickName(s.top, TOPS)}</b>
        </span>
        <span>
          {t('lp_floor')}: <b>{pickName(s.floor, FLOORS)}</b>
        </span>
      </>
    );
  };

  return (
    <div className="card">
      <h3 style={{ fontSize: '1.6rem' }}>{t('lp_h')}</h3>
      <div className="chips" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          className={`chip ${curRoom == null ? 'on' : ''}`}
          onClick={() => viewerRef.current?.goDoll()}
        >
          {t('lp_doll')}
        </button>
        {PREVIEW_ROOMS.map((r) => (
          <button
            key={r}
            type="button"
            className={`chip ${curRoom === r ? 'on' : ''}`}
            onClick={() => viewerRef.current?.goRoom(r)}
          >
            {roomName(r)}
          </button>
        ))}
      </div>

      <Interior3DCanvas
        ref={viewerRef}
        sel={sel}
        timeOfDay={timeOfDay}
        onRoom={setCurRoom}
        style={{ height: 'min(62vh, 560px)' }}
      >
        <div className="hud tr glass" style={{ padding: 4, gap: 3 }}>
          {[
            ['day', 'tod_day', 'sun'],
            ['sunset', 'tod_sunset', 'sun'],
            ['night', 'tod_night', 'moon'],
          ].map(([k, lbl, ic]) => (
            <button
              key={k}
              type="button"
              className="hbtn"
              style={
                timeOfDay === k
                  ? { background: 'var(--navy)', color: '#fff' }
                  : undefined
              }
              onClick={() => setTimeOfDay(k)}
            >
              <Icon name={ic} size={14} /> {t(lbl)}
            </button>
          ))}
        </div>
        <div
          className="hud bl glass"
          style={{
            padding: '.7rem 1rem',
            flexDirection: 'column',
            gap: '.15rem',
            fontSize: '.84rem',
          }}
        >
          {renderHudDetails()}
          <span style={{ color: '#8a6a2a', fontWeight: 700 }}>
            {t('lp_upg')}: {egp(total)}
          </span>
        </div>
        <div className="hint">{t('lp_hint')}</div>
      </Interior3DCanvas>
    </div>
  );
}
