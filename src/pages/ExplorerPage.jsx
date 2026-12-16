import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/hooks';
import { PROJECTS, ST_COL, getUnits, shortId } from '../data/property';
import { Building3DCanvas } from '../components/Building3DCanvas';
import { LeadFormModal } from '../components/LeadFormModal';
import { Icon } from '../components/Icons';

export function ExplorerPage() {
  const { t, L, nf, egp, navTarget, setNavTarget, openModal } = useApp();
  const navigate = useNavigate();
  const viewerRef = useRef(null);

  const initialProject = PROJECTS[navTarget.project] ? navTarget.project : 'shores';
  const initialBldg = navTarget.bldg || PROJECTS[initialProject].buildings[0];

  const [project, setProject] = useState(initialProject);
  const [bldg, setBldg] = useState(initialBldg);
  const [cut, setCut] = useState(null);
  const [avail, setAvail] = useState(false);
  const [explode, setExplode] = useState(0);
  const [timeOfDay, setTimeOfDay] = useState('day');
  const [selectedId, setSelectedId] = useState(null);

  const P = PROJECTS[project];
  const buildings = useMemo(() => {
    const list = [...P.buildings];
    if (bldg && !list.includes(bldg)) list.push(bldg);
    return list;
  }, [P.buildings, bldg]);

  const units = useMemo(() => getUnits(project, bldg), [project, bldg]);
  const visibleUnits = useMemo(
    () => units.filter((u) => cut == null || u.floor === cut),
    [units, cut]
  );
  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedId) || null,
    [units, selectedId]
  );

  const switchProject = (nextProj) => {
    if (nextProj === project) return;
    const nextB = PROJECTS[nextProj].buildings[0];
    setProject(nextProj);
    setBldg(nextB);
    setCut(null);
    setSelectedId(null);
    setNavTarget((prev) => ({ ...prev, project: nextProj, bldg: nextB }));
  };

  const switchBuilding = (nextB) => {
    if (nextB === bldg) return;
    setBldg(nextB);
    setCut(null);
    setSelectedId(null);
    setNavTarget((prev) => ({ ...prev, project, bldg: nextB }));
  };

  const handleFloorCut = (floor) => {
    setCut(floor);
    if (floor != null) {
      viewerRef.current?.setView('aerial');
    }
  };

  const handleSelectUnitFromList = (id) => {
    setSelectedId(id);
    viewerRef.current?.selectUnit(id);
  };

  const handleEnterUnitTour = () => {
    if (!selectedUnit) return;
    setNavTarget((prev) => ({ ...prev, unit: selectedUnit }));
    navigate('/tour');
  };

  const handleReserve = () => {
    if (!selectedUnit) return;
    openModal(
      <LeadFormModal
        kind="reserve"
        extra={selectedUnit.id}
        title={`${t('reserve_h')} · ${selectedUnit.id}`}
        subtitle={t('reserve_p')}
      />
    );
  };

  const views = [
    ['def', 'v_def'],
    ['front', 'v_front'],
    ['aerial', 'v_aer'],
    ['side', 'v_side'],
    ['back', 'v_back'],
  ];

  const statusHex = (st) => '#' + ST_COL[st].toString(16).padStart(6, '0');

  return (
    <div className="wrap">
      <div className="page-h">
        <span className="eyebrow">{t('nav_explore')}</span>
        <h1>{t('ex_h')}</h1>
        <p>{t('ex_p')}</p>
      </div>

      <div className="shell">
        <aside>
          <div className="panel">
            {selectedUnit ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '.6rem',
                  }}
                >
                  <h3 style={{ margin: 0 }}>{selectedUnit.id}</h3>
                  <span
                    className={`pill ${
                      selectedUnit.status === 'av'
                        ? 'ok'
                        : selectedUnit.status === 'rs'
                        ? 'warn'
                        : 'bad'
                    }`}
                  >
                    <span className="dot" style={{ '--c': statusHex(selectedUnit.status) }} />
                    {t('st_' + selectedUnit.status)}
                  </span>
                </div>

                <div className="kv">
                  <div>
                    <small>{t('f_fl')}</small>
                    <b>{selectedUnit.floor}</b>
                  </div>
                  <div>
                    <small>{t('f_area')}</small>
                    <b>
                      {nf(selectedUnit.area)} {t('sqm')}
                    </b>
                  </div>
                  <div>
                    <small>{t('f_beds')}</small>
                    <b>{selectedUnit.beds}</b>
                  </div>
                  <div>
                    <small>{t('f_baths')}</small>
                    <b>{selectedUnit.baths}</b>
                  </div>
                  <div>
                    <small>{t('f_view')}</small>
                    <b>{t(selectedUnit.view)}</b>
                  </div>
                  {selectedUnit.garden ? (
                    <div>
                      <small>{t('sel_garden')}</small>
                      <b>
                        {nf(selectedUnit.garden)} {t('sqm')}
                      </b>
                    </div>
                  ) : (
                    <div>
                      <small>{t('f_status')}</small>
                      <b>{t('st_' + selectedUnit.status)}</b>
                    </div>
                  )}
                </div>

                <div className="price">
                  <small>{t('price')}</small>
                  <br />
                  {egp(selectedUnit.price)}
                </div>

                <div className="row" style={{ marginTop: '1rem' }}>
                  <button type="button" className="btn navy" onClick={handleEnterUnitTour}>
                    <Icon name="eye" /> {t('btn_enter_unit')}
                  </button>
                  <button
                    type="button"
                    className="btn gold"
                    disabled={selectedUnit.status === 'sd'}
                    onClick={handleReserve}
                  >
                    <Icon name="key" /> {t('btn_reserve')}
                  </button>
                </div>
              </>
            ) : (
              <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>{t('ex_pick')}</p>
            )}
          </div>

          <div className="panel">
            <h3>{t('ex_proj')}</h3>
            <div className="seg" style={{ width: '100%' }}>
              <button
                type="button"
                style={{ flex: 1 }}
                className={project === 'shores' ? 'on' : ''}
                onClick={() => switchProject('shores')}
              >
                {L(PROJECTS.shores.name)}
              </button>
              <button
                type="button"
                style={{ flex: 1 }}
                className={project === 'bella' ? 'on' : ''}
                onClick={() => switchProject('bella')}
              >
                {L(PROJECTS.bella.name)}
              </button>
            </div>

            <h3 style={{ marginTop: '1rem' }}>{t('ex_bldg')}</h3>
            <div className="chips">
              {buildings.map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`chip ${b === bldg ? 'on' : ''}`}
                  onClick={() => switchBuilding(b)}
                >
                  {b}
                </button>
              ))}
            </div>

            <h3 style={{ marginTop: '1rem' }}>{t('ex_floor')}</h3>
            <div className="chips">
              <button
                type="button"
                className={`chip ${cut == null ? 'on' : ''}`}
                onClick={() => handleFloorCut(null)}
              >
                {t('ex_all')}
              </button>
              {Array.from({ length: P.floors }, (_, i) => (
                <button
                  key={i + 1}
                  type="button"
                  className={`chip ${cut === i + 1 ? 'on' : ''}`}
                  onClick={() => handleFloorCut(i + 1)}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            <div style={{ marginTop: '1rem', display: 'grid', gap: '.7rem' }}>
              <label className="sw">
                <input
                  type="checkbox"
                  checked={avail}
                  onChange={(e) => setAvail(e.target.checked)}
                />{' '}
                {t('ex_avail')}
              </label>
              <label className="sw" style={{ display: 'grid', gap: '.3rem' }}>
                <span>{t('ex_expl')}</span>
                <input
                  type="range"
                  min="0"
                  max="1.6"
                  step="0.05"
                  value={explode}
                  onChange={(e) => setExplode(Number(e.target.value))}
                />
              </label>
            </div>

            <div className="legend" style={{ marginTop: '.9rem' }}>
              <span>
                <i style={{ background: '#3d8c69' }} />
                {t('st_av')}
              </span>
              <span>
                <i style={{ background: '#c48a2c' }} />
                {t('st_rs')}
              </span>
              <span>
                <i style={{ background: '#b4513f' }} />
                {t('st_sd')}
              </span>
            </div>
          </div>

          <div className="panel">
            <h3>
              {t('ex_units')}{' '}
              <small style={{ color: 'var(--muted)', fontWeight: 400, fontSize: '.8rem' }}>
                {visibleUnits.length}
              </small>
            </h3>
            <div className="ulist">
              {visibleUnits.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className={`s-${u.status} ${u.id === selectedId ? 'on' : ''}`}
                  style={{ '--c': statusHex(u.status) }}
                  onClick={() => handleSelectUnitFromList(u.id)}
                >
                  {shortId(u)}
                </button>
              ))}
            </div>
            <p style={{ fontSize: '.72rem', color: 'var(--muted)', marginTop: '.7rem' }}>
              {t('sample_note')}
            </p>
          </div>
        </aside>

        <Building3DCanvas
          ref={viewerRef}
          project={project}
          bldg={bldg}
          units={units}
          avail={avail}
          cut={cut}
          explode={explode}
          timeOfDay={timeOfDay}
          onSelect={(u) => setSelectedId(u.id)}
        >
          <div className="hud tl glass" style={{ padding: 4, gap: 2 }}>
            {views.map(([preset, key]) => (
              <button
                key={preset}
                type="button"
                className="hbtn"
                onClick={() => viewerRef.current?.setView(preset)}
              >
                {t(key)}
              </button>
            ))}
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
          <div className="hint">{t('ex_hint')}</div>
        </Building3DCanvas>
      </div>
    </div>
  );
}
