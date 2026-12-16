import { useApp } from '../../contexts/hooks';
import { PROJECTS } from '../../data/property';
import { Icon } from '../../components/Icons';

function UnitFloorPlan({ t }) {
  return (
    <svg
      className="unit-floor-plan"
      viewBox="0 0 480 300"
      role="img"
      aria-label={t('u_floorplan')}
    >
      <rect x="1" y="1" width="478" height="298" rx="18" fill="#f7f9fb" stroke="#d7e0e8" strokeWidth="2" />
      <g fill="#fff" stroke="#9eacb8" strokeWidth="1.5">
        <rect x="40" y="34" width="220" height="128" />
        <rect x="272" y="34" width="168" height="82" />
        <rect x="272" y="124" width="82" height="38" />
        <rect x="362" y="124" width="78" height="38" />
        <rect x="40" y="174" width="160" height="92" />
        <rect x="212" y="174" width="104" height="92" />
        <rect x="328" y="174" width="112" height="92" />
      </g>
      <g textAnchor="middle" fill="#24384b" fontFamily="Arial, sans-serif">
        <text x="150" y="92" fontSize="13" fontWeight="600">{t('room_living')}</text>
        <text x="150" y="110" fontSize="11" fill="#718093">6.0 × 4.5 m</text>
        <text x="356" y="72" fontSize="13" fontWeight="600">{t('room_kitchen')}</text>
        <text x="356" y="91" fontSize="11" fill="#718093">3.5 × 3.0 m</text>
        <text x="313" y="142" fontSize="9" fontWeight="600">{t('room_bath_main')}</text>
        <text x="313" y="154" fontSize="8" fill="#718093">2.5 × 2.0 m</text>
        <text x="401" y="142" fontSize="9" fontWeight="600">{t('room_bath_2')}</text>
        <text x="401" y="154" fontSize="8" fill="#718093">2.2 × 1.8 m</text>
        <text x="120" y="214" fontSize="12" fontWeight="600">{t('room_master')}</text>
        <text x="120" y="232" fontSize="11" fill="#718093">4.5 × 4.0 m</text>
        <text x="264" y="214" fontSize="11" fontWeight="600">{t('room_bed_2')}</text>
        <text x="264" y="232" fontSize="10" fill="#718093">3.6 × 3.4 m</text>
        <text x="384" y="214" fontSize="11" fontWeight="600">{t('room_bed_3')}</text>
        <text x="384" y="232" fontSize="10" fill="#718093">3.5 × 3.2 m</text>
      </g>
    </svg>
  );
}

export function UnitSection({ unit }) {
  const { t, L, nf } = useApp();
  const projectName = L(PROJECTS[unit.project].name);
  const projectLocation = unit.project === 'shores' ? t('north_coast') : t('bella_location');
  const unitType = t('unit_type', unit.beds);
  const floor = unit.floor === 2 ? t('floor_2') : t('floor_label', unit.floor);
  const zoneBuilding = t('zone_building', unit.zone, unit.n);

  const progress = [
    ['c_struct', unit.prog.struct],
    ['c_ext', unit.prog.ext],
    ['c_int', unit.prog.int],
    ['c_util', unit.prog.util],
    ['c_land', unit.prog.land],
  ];

  const details = [
    ['u_number', unit.code],
    ['u_type', unitType],
    ['u_proj', `${projectName} – ${projectLocation}`],
    ['u_zone_building', zoneBuilding],
    ['u_floor', floor],
    ['u_area', `${nf(unit.area)} ${t('sqm')}`],
    ['u_bedrooms', unit.beds],
    ['u_bathrooms', unit.baths],
  ];

  return (
    <div className="unit-dashboard">
      <section className="card">
        <div className="portal-card-heading">
          <span className="portal-icon"><Icon name="map" /></span>
          <h3>{t('u_loc')}</h3>
        </div>
        <div className="mini-map">
          <svg viewBox="0 0 458 300" role="img" aria-label={t('u_loc')}>
            <rect width="458" height="300" rx="18" fill="#eef6f8" stroke="#d5e6ea" />
            <rect x="62" y="48" width="334" height="190" rx="95" fill="#bfeaee" stroke="#86d0d8" strokeWidth="2" />
            <text x="229" y="148" textAnchor="middle" fontSize="15" fontWeight="600" fill="#2d6f7a">{t('lagoon')}</text>
            <rect x="22" y="22" width="68" height="44" rx="8" fill="#c8cfdb" stroke="#9ba5b6" />
            <rect x="368" y="30" width="68" height="44" rx="8" fill="#c8cfdb" stroke="#9ba5b6" />
            <rect x="366" y="232" width="68" height="44" rx="8" fill="#c8cfdb" stroke="#9ba5b6" />
            {unit.zone === 'A' ? (
              <rect x="22" y="232" width="76" height="44" rx="8" fill="#c4a15e" stroke="#8a6a2a" strokeWidth="2" />
            ) : (
              <rect x="354" y="26" width="84" height="48" rx="8" fill="#c4a15e" stroke="#8a6a2a" strokeWidth="2" />
            )}
            <text x={unit.zone === 'A' ? 60 : 396} y={unit.zone === 'A' ? 259 : 55} textAnchor="middle" fontSize="12" fontWeight="700" fill="#14283d">{unit.code}</text>
            <text x="26" y="86" fontSize="12" fontWeight="700" fill="#14283d">{t('zA')}</text>
            <text x="372" y="96" fontSize="12" fontWeight="700" fill="#14283d">{t('zB')}</text>
          </svg>
        </div>
        {unit.project === 'shores' && (
          <div className="legend unit-map-legend">
            <span><i style={{ background: '#c4a15e' }} />{t('u_you')}</span>
            <span><i style={{ background: '#c8cfdb' }} />{t('u_bld')}</span>
            <span><i style={{ background: '#bfeaee' }} />{t('u_fac')}</span>
          </div>
        )}
      </section>

      <section className="card">
        <div className="portal-card-heading">
          <span className="portal-icon"><Icon name="door" /></span>
          <h3>{t('u_floorplan')}</h3>
        </div>
        <UnitFloorPlan t={t} />
      </section>

      <section className="card">
        <div className="portal-card-heading">
          <span className="portal-icon"><Icon name="home" /></span>
          <h3>{t('u_details')}</h3>
        </div>
        <div className="kv unit-details">
          {details.map(([label, value]) => (
            <div key={label}>
              <small>{t(label)}</small>
              <b>{value}</b>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="portal-card-heading">
          <span className="portal-icon"><Icon name="build" /></span>
          <h3>{t('u_progress')}</h3>
        </div>
        <div className="unit-progress">
          {progress.map(([label, value]) => (
            <div key={label}>
              <div className="brow"><span>{t(label)}</span><b>{value}%</b></div>
              <div className="bar gold"><i style={{ width: `${value}%` }} /></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
