import { useEffect, useState } from 'react';
import { useApp } from '../../contexts/hooks';
import { overallOf } from '../../data/property';

export function ConstructionSection({ unit }) {
  const { t, df, openLightbox } = useApp();

  const [readyCode, setReadyCode] = useState(null);
  useEffect(() => {
    const id = setTimeout(() => setReadyCode(unit.code), 60);
    return () => clearTimeout(id);
  }, [unit.code]);
  const barReady = readyCode === unit.code;

  const P = unit.prog;
  const rows = [
    ['c_struct', P.struct],
    ['c_ext', P.ext],
    ['c_int', P.int],
    ['c_util', P.util],
    ['c_land', P.land],
  ];
  const ov = overallOf(unit);
  const milestones = [
    ['m1', 100],
    ['m2', P.struct],
    ['m3', P.ext],
    ['m4', (P.int + P.util) / 2],
    ['m5', P.land],
    ['m6', 0],
  ];
  const photos =
    unit.project === 'bella'
      ? [
          ['bella-photo', 'ph1'],
          ['bella-cover', 'ph2'],
          ['bella-chalet-plan', 'ph3'],
        ]
      : [
          ['shores-site2', 'ph2'],
          ['shores-clay', 'ph3'],
          ['shores-aerial', 'ph1'],
        ];

  return (
    <>
      <h2>{t('con_h')}</h2>
      <p className="sub" />

      <div className="two">
        <div className="card">
          <div
            style={{
              display: 'flex',
              gap: '1.6rem',
              alignItems: 'center',
              flexWrap: 'wrap',
              marginBottom: '1.2rem',
            }}
          >
            <div className="ring" style={{ '--p': ov }}>
              <div>{ov}%</div>
            </div>
            <div>
              <h3 style={{ margin: 0 }}>{t('con_over')}</h3>
              <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>
                {t('k_hand')}: <b style={{ color: 'var(--navy)' }}>{df(unit.handover)}</b>
              </p>
            </div>
          </div>

          {rows.map(([k, v]) => (
            <div key={k}>
              <div className="brow">
                <span>{t(k)}</span>
                <span>{v}%</span>
              </div>
              <div className="bar">
                <i style={{ width: barReady ? `${v}%` : '0%' }} />
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <h3>{t('con_tl')}</h3>
          <div className="tl">
            {milestones.map(([k, v], i) => (
              <div key={k} className={v >= 100 ? 'done' : ''}>
                <b>{t(k)}</b>
                <small>{i === 5 ? df(unit.handover) : v >= 100 ? '✓' : `${Math.round(v)}%`}</small>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.2rem' }}>
        <h3>{t('con_ph')}</h3>
        <div className="grid g3" style={{ gap: '.9rem' }}>
          {photos.map(([imgName, capKey]) => (
            <figure
              key={imgName}
              className="gl"
              style={{
                height: 200,
                borderRadius: 14,
                overflow: 'hidden',
                position: 'relative',
                cursor: 'zoom-in',
              }}
              onClick={() => openLightbox(`/img/${imgName}.webp`, t(capKey))}
            >
              <img
                src={`/img/${imgName}.webp`}
                alt={t(capKey)}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <figcaption
                style={{
                  position: 'absolute',
                  insetInline: 0,
                  bottom: 0,
                  padding: '.5rem .8rem',
                  color: '#fff',
                  fontSize: '.78rem',
                  background: 'linear-gradient(transparent, rgba(20, 40, 61, 0.85))',
                }}
              >
                {t(capKey)}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </>
  );
}
