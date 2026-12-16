import { useRef, useState } from 'react';
import { useApp } from '../contexts/hooks';
import { PROJECTS, THEMES } from '../data/property';
import { Interior3DCanvas } from '../components/Interior3DCanvas';
import { Icon } from '../components/Icons';

const TOUR_ROOMS = [
  'living',
  'kitchen',
  'master',
  'bath1',
  'bed2',
  'bath2',
  'bed3',
  'bath3',
  'terrace1',
  'terrace2',
];

export function TourPage() {
  const { t, L, nf, roomName, navTarget } = useApp();
  const viewerRef = useRef(null);
  const [theme, setTheme] = useState('sand');
  const [timeOfDay, setTimeOfDay] = useState('day');
  const [curRoom, setCurRoom] = useState(null);

  const unit = navTarget.unit;
  const area = unit ? unit.area : 162;
  const pid = unit ? unit.project : 'bella';
  const titleText = unit ? `${t('tr_for')} ${unit.id}` : L(PROJECTS[pid].name);

  return (
    <div className="wrap">
      <div className="page-h">
        <span className="eyebrow">{t('nav_tour')}</span>
        <h1>{t('tr_h')}</h1>
        <p>{t('tr_p')}</p>
      </div>

      <div className="shell">
        <aside>
          <div className="panel">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '.5rem',
                alignItems: 'center',
                flexWrap: 'wrap',
              }}
            >
              <h3 style={{ margin: 0 }}>{titleText}</h3>
              <span className="pill">
                {nf(area)} {t('sqm')}
              </span>
            </div>

            <button
              type="button"
              className="btn navy sm"
              style={{ marginTop: '.9rem', width: '100%', justifyContent: 'center' }}
              onClick={() => viewerRef.current?.goDoll()}
            >
              <Icon name="layers" /> {t('tr_doll')}
            </button>

            <h3 style={{ marginTop: '1.1rem' }}>{t('tr_rooms')}</h3>
            <div className="chips">
              {TOUR_ROOMS.map((r) => (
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

            <h3 style={{ marginTop: '1.1rem' }}>{t('tr_theme')}</h3>
            <div className="chips">
              {[
                ['sand', 'th_sand'],
                ['sage', 'th_sage'],
                ['blue', 'th_blue'],
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={`chip gold ${theme === k ? 'on' : ''}`}
                  onClick={() => setTheme(k)}
                >
                  {t(lbl)}
                </button>
              ))}
            </div>

            <h3 style={{ marginTop: '1.1rem' }}>{t('tr_sky')}</h3>
            <div className="chips">
              {[
                ['day', 'tod_day', 'sun'],
                ['sunset', 'tod_sunset', 'sun'],
                ['night', 'tod_night', 'moon'],
              ].map(([k, lbl, ic]) => (
                <button
                  key={k}
                  type="button"
                  className={`chip ${timeOfDay === k ? 'on' : ''}`}
                  onClick={() => setTimeOfDay(k)}
                >
                  <Icon name={ic} size={14} /> {t(lbl)}
                </button>
              ))}
            </div>

            <p style={{ fontSize: '.75rem', color: 'var(--muted)', marginTop: '1rem' }}>
              {t('tr_plan')}
            </p>
          </div>

          <div className="panel">
            <div style={{ display: 'flex', gap: '.7rem', alignItems: 'center' }}>
              <Icon name="door" />
              <div style={{ fontSize: '.84rem', color: 'var(--muted)' }}>{t('tr_hint_w')}</div>
            </div>
          </div>
        </aside>

        <Interior3DCanvas ref={viewerRef} sel={THEMES[theme]} timeOfDay={timeOfDay} onRoom={setCurRoom}>
          <div
            className="hud tl glass"
            style={{
              padding: '.5rem .9rem',
              fontWeight: 600,
              color: 'var(--navy)',
              fontSize: '.9rem',
            }}
          >
            {curRoom ? (
              <>
                <Icon name="pin" /> {roomName(curRoom)}
              </>
            ) : (
              <>
                <Icon name="layers" /> {t('tr_doll')}
              </>
            )}
          </div>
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
          <div className="hint">{curRoom ? t('tr_hint_w') : t('tr_hint_d')}</div>
        </Interior3DCanvas>
      </div>
    </div>
  );
}
