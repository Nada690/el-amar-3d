import { useMemo, useRef, useState } from 'react';
import { useApp, useProperty } from '../../contexts/hooks';
import { DOORS, FIN_GROUPS, finTotal, roomGroup } from '../../data/property';
import { Interior3DCanvas } from '../../components/Interior3DCanvas';
import { Icon } from '../../components/Icons';

export function FinishingSection({ unit }) {
  const { t, L, egp, roomName, showToast } = useApp();
  const { getFinishes, setRoomFinish, saveFinishes } = useProperty();
  const viewerRef = useRef(null);

  const [tab, setTab] = useState('general');
  const [room, setRoom] = useState('living');
  const [timeOfDay, setTimeOfDay] = useState('day');

  const sel = getFinishes(unit.code);
  const allRooms = useMemo(
    () => Object.values(FIN_GROUPS).flatMap((g) => g.rooms),
    []
  );
  const group = FIN_GROUPS[tab];
  const totalUpgrades = finTotal(sel);

  const selectRoom = (nextRoom) => {
    setRoom(nextRoom);
    setTab(roomGroup(nextRoom));
    viewerRef.current?.goRoom(nextRoom);
  };

  const selectTab = (nextTab) => {
    setTab(nextTab);
    const firstRoom = FIN_GROUPS[nextTab].rooms[0];
    setRoom(firstRoom);
    viewerRef.current?.goRoom(firstRoom);
  };

  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '1rem',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2>{t('fin_h')}</h2>
          <p className="sub">{t('fin_p')}</p>
        </div>
        <button
          type="button"
          className="btn gold"
          onClick={() => {
            saveFinishes(unit.code);
            showToast(t('fin_saved'));
          }}
        >
          {t('fin_save')}
        </button>
      </div>

      <div className="two">
        <div>
          <div className="chips" style={{ marginBottom: '1rem' }}>
            {[
              ['general', 'tab_gen'],
              ['bathrooms', 'tab_bath'],
              ['kitchen', 'tab_kit'],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`chip ${tab === k ? 'on' : ''}`}
                style={{ padding: '.6rem 1.2rem' }}
                onClick={() => selectTab(k)}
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
                  className={`chip gold ${room === r ? 'on' : ''}`}
                  onClick={() => selectRoom(r)}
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
                      className={`opt ${sel[room]?.[c.id] === o.id ? 'on' : ''}`}
                      onClick={() => setRoomFinish(unit.code, room, c.id, o.id)}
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
            {tab === 'general' && (
              <div className="card" style={{ padding: '1.1rem' }}>
                <h3 style={{ fontSize: '1.05rem' }}>{t('fin_door')}</h3>
                <div className="optgrid">
                  {DOORS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={`opt ${sel.living?.door === option.id ? 'on' : ''}`}
                      onClick={() => setRoomFinish(unit.code, 'living', 'door', option.id)}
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
        </div>

        <div className="card" style={{ position: 'sticky', top: 90 }}>
          <h3>{t('fin_prev')}</h3>
          <select
            className="inp"
            style={{ marginBottom: '.8rem' }}
            value={room}
            onChange={(e) => selectRoom(e.target.value)}
          >
            {allRooms.map((r) => (
              <option key={r} value={r}>
                {roomName(r)}
              </option>
            ))}
          </select>

          <Interior3DCanvas
            ref={viewerRef}
            sel={sel}
            initialRoom={room}
            timeOfDay={timeOfDay}
            showMarkers={false}
            style={{ height: 300, minHeight: 260, borderRadius: 16 }}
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
          </Interior3DCanvas>

          <div className="total-box" style={{ marginTop: '1rem' }}>
            <small>{t('fin_tot')}</small>
            <b>{egp(totalUpgrades)}</b>
          </div>
        </div>
      </div>
    </>
  );
}
