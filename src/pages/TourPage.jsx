import { useRef, useState } from 'react';
import { useApp } from '../contexts/hooks';
import { DOORS, FIN_GROUPS, PROJECTS, THEMES, finTotal, roomGroup } from '../data/property';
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

function cloneSel(base) {
  return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, { ...v }]));
}

export function TourPage() {
  const { t, L, nf, egp, roomName, navTarget } = useApp();
  const viewerRef = useRef(null);
  const [theme, setTheme] = useState('sand');
  const [sel, setSel] = useState(() => cloneSel(THEMES.sand));
  const [timeOfDay, setTimeOfDay] = useState('day');
  const [curRoom, setCurRoom] = useState(null);
  const [finTab, setFinTab] = useState('general');
  const [finRoom, setFinRoom] = useState('living');

  const unit = navTarget.unit;
  const area = unit ? unit.area : 162;
  const pid = unit ? unit.project : 'bella';
  const titleText = unit ? `${t('tr_for')} ${unit.id}` : L(PROJECTS[pid].name);

  const group = FIN_GROUPS[finTab];
  const totalUpgrades = finTotal(sel);

  const applyTheme = (k) => {
    setTheme(k);
    setSel(cloneSel(THEMES[k]));
  };

  const updateFinish = (roomId, catId, optId) => {
    setTheme('');
    setSel((prev) => ({
      ...prev,
      [roomId]: { ...(prev[roomId] || {}), [catId]: optId },
    }));
  };

  const handleRoomChange = (roomId) => {
    setCurRoom(roomId);
    if (roomId && sel[roomId]) {
      const grp = roomGroup(roomId);
      if (FIN_GROUPS[grp]) {
        setFinTab(grp);
        setFinRoom(roomId);
      }
    }
  };

  const selectFinTab = (nextTab) => {
    setFinTab(nextTab);
    const firstRoom = FIN_GROUPS[nextTab].rooms[0];
    setFinRoom(firstRoom);
    viewerRef.current?.goRoom(firstRoom);
  };

  const selectFinRoom = (nextRoom) => {
    setFinRoom(nextRoom);
    setFinTab(roomGroup(nextRoom));
    viewerRef.current?.goRoom(nextRoom);
  };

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
                  onClick={() => applyTheme(k)}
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

            <div className="total-box" style={{ marginTop: '1rem' }}>
              <small>{t('fin_tot')}</small>
              <b>{egp(totalUpgrades)}</b>
            </div>

            <p style={{ fontSize: '.75rem', color: 'var(--muted)', marginTop: '.9rem' }}>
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

        <Interior3DCanvas ref={viewerRef} sel={sel} timeOfDay={timeOfDay} onRoom={handleRoomChange}>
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

      {/* Finishing Options & Live Preview */}
      <section style={{ marginTop: '2.2rem', marginBottom: '2.5rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '1rem',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            marginBottom: '1.1rem',
          }}
        >
          <div>
            <h2 style={{ marginBottom: '.25rem' }}>{t('fin_h')}</h2>
            <p className="sub" style={{ margin: 0 }}>{t('fin_p')}</p>
          </div>
          <div className="total-box" style={{ minWidth: 210 }}>
            <small>{t('fin_tot')}</small>
            <b>{egp(totalUpgrades)}</b>
          </div>
        </div>

        <div className="chips" style={{ marginBottom: '1rem' }}>
          {[
            ['general', 'tab_gen'],
            ['bathrooms', 'tab_bath'],
            ['kitchen', 'tab_kit'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className={`chip ${finTab === k ? 'on' : ''}`}
              style={{ padding: '.6rem 1.2rem' }}
              onClick={() => selectFinTab(k)}
            >
              {t(lbl)}
            </button>
          ))}
        </div>

        {group.rooms.length > 1 && (
          <div className="chips" style={{ marginBottom: '1.1rem' }}>
            {group.rooms.map((r) => (
              <button
                key={r}
                type="button"
                className={`chip gold ${finRoom === r ? 'on' : ''}`}
                onClick={() => selectFinRoom(r)}
              >
                {roomName(r)}
              </button>
            ))}
          </div>
        )}

        <div style={{ display: 'grid', gap: '1rem' }}>
          {group.cats.map((c) => (
            <div key={c.id} className="card" style={{ padding: '1.1rem' }}>
              <h3 style={{ fontSize: '1.05rem' }}>{L(c.t)}</h3>
              <div className="optgrid">
                {c.o.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    className={`opt ${sel[finRoom]?.[c.id] === o.id ? 'on' : ''}`}
                    onClick={() => updateFinish(finRoom, c.id, o.id)}
                  >
                    <span className="sw" style={{ background: o.c }} />
                    <span>
                      <b>{L(o.n)}</b>
                      <small>{L(o.k)}</small>
                    </span>
                    <span className={`pr ${o.p ? '' : 'inc'}`}>
                      {o.p ? `+${egp(o.p)}` : t('inc')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}

          {finTab === 'general' && (
            <div className="card" style={{ padding: '1.1rem' }}>
              <h3 style={{ fontSize: '1.05rem' }}>{t('fin_door')}</h3>
              <div className="optgrid">
                {DOORS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`opt ${sel.living?.door === option.id ? 'on' : ''}`}
                    onClick={() => updateFinish('living', 'door', option.id)}
                  >
                    <span className="sw" style={{ background: option.c }} />
                    <span>
                      <b>{L(option.n)}</b>
                      <small>{L(option.k)}</small>
                    </span>
                    <span className={`pr ${option.p ? '' : 'inc'}`}>
                      {option.p ? `+${egp(option.p)}` : t('inc')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
