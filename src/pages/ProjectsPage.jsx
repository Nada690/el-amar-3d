import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../contexts/hooks';
import { PROJECTS } from '../data/property';
import { Icon } from '../components/Icons';

export function ProjectsPage() {
  const { t, L, navTarget, setNavTarget, openLightbox } = useApp();

  useEffect(() => {
    if (!navTarget.focusProject) return undefined;
    const id = navTarget.focusProject;
    const timer = setTimeout(() => {
      const el = document.getElementById('p-' + id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setNavTarget((prev) => ({ ...prev, focusProject: null }));
    }, 60);
    return () => clearTimeout(timer);
  }, [navTarget.focusProject, setNavTarget]);

  const shores = PROJECTS.shores;
  const bella = PROJECTS.bella;

  return (
    <>
      <div className="wrap">
        <div className="page-h">
          <span className="eyebrow">{t('sec_proj_e')}</span>
          <h1>{t('sec_proj_h')}</h1>
          <p>{t('sec_proj_p')}</p>
        </div>
      </div>

      <div className="wrap" style={{ display: 'grid', gap: '3.2rem', paddingBottom: '4rem' }}>
        <article id="p-shores" className="grid g2" style={{ alignItems: 'center', gap: '2.4rem' }}>
          <div>
            <img
              src="/img/shores-site1.webp"
              alt="Shores"
              style={{ borderRadius: 26, boxShadow: 'var(--shadow)', width: '100%' }}
            />
          </div>
          <div>
            <span className="eyebrow">{L(shores.sub)}</span>
            <h2 style={{ fontSize: '2.4rem', color: 'var(--navy)', margin: '.4rem 0 .8rem' }}>
              {L(shores.name)}
            </h2>
            <p style={{ color: 'var(--muted)' }}>{L(shores.desc)}</p>
            <div className="tags" style={{ margin: '1.1rem 0' }}>
              {L(shores.tags).map((x) => (
                <span
                  key={x}
                  className="tag"
                  style={{
                    background: 'var(--gold-soft)',
                    color: '#6d5522',
                    borderColor: 'transparent',
                  }}
                >
                  {x}
                </span>
              ))}
            </div>
            <div className="row">
              <Link
                className="btn gold"
                to="/explore"
                onClick={() =>
                  setNavTarget((prev) => ({
                    ...prev,
                    project: 'shores',
                    bldg: shores.buildings[0],
                  }))
                }
              >
                <Icon name="cube" /> {t('btn_explore3d')}
              </Link>
              <Link className="btn ghost" to="/tour">
                <Icon name="eye" /> {t('btn_tour')}
              </Link>
            </div>
          </div>

          <div className="grid g3" style={{ gridColumn: '1 / -1', gap: '.9rem' }}>
            <figure className="gl" onClick={() => openLightbox('/img/shores-elev.webp', t('cap_elev'))}>
              <img src="/img/shores-elev.webp" alt={t('cap_elev')} loading="lazy" />
            </figure>
            <figure className="gl" onClick={() => openLightbox('/img/shores-side.webp', t('cap_side'))}>
              <img src="/img/shores-side.webp" alt={t('cap_side')} loading="lazy" />
            </figure>
            <figure className="gl" onClick={() => openLightbox('/img/shores-clay.webp', t('cap_clay'))}>
              <img src="/img/shores-clay.webp" alt={t('cap_clay')} loading="lazy" />
            </figure>
          </div>
        </article>

        <article id="p-bella" className="grid g2" style={{ alignItems: 'center', gap: '2.4rem' }}>
          <div style={{ order: 2 }}>
            <img
              src="/img/bella-photo.webp"
              alt="Bella Mera"
              style={{
                borderRadius: 26,
                boxShadow: 'var(--shadow)',
                maxHeight: 560,
                width: '100%',
                objectFit: 'cover',
              }}
            />
          </div>
          <div>
            <span className="eyebrow">{L(bella.sub)}</span>
            <h2 style={{ fontSize: '2.4rem', color: 'var(--navy)', margin: '.4rem 0 .8rem' }}>
              {L(bella.name)}
            </h2>
            <p style={{ color: 'var(--muted)' }}>{L(bella.desc)}</p>
            <div className="tags" style={{ margin: '1.1rem 0' }}>
              {L(bella.tags).map((x) => (
                <span
                  key={x}
                  className="tag"
                  style={{
                    background: 'var(--gold-soft)',
                    color: '#6d5522',
                    borderColor: 'transparent',
                  }}
                >
                  {x}
                </span>
              ))}
            </div>
            <div className="row">
              <Link
                className="btn gold"
                to="/explore"
                onClick={() =>
                  setNavTarget((prev) => ({
                    ...prev,
                    project: 'bella',
                    bldg: bella.buildings[0],
                  }))
                }
              >
                <Icon name="cube" /> {t('btn_explore3d')}
              </Link>
              <Link className="btn ghost" to="/masterplan">
                <Icon name="map" /> {t('btn_masterplan')}
              </Link>
            </div>
          </div>

          <div className="grid g3" style={{ gridColumn: '1 / -1', gap: '.9rem' }}>
            <figure
              className="gl"
              onClick={() => openLightbox('/img/bella-chalet-plan.webp', t('cap_ch'))}
            >
              <img src="/img/bella-chalet-plan.webp" alt={t('cap_ch')} loading="lazy" />
            </figure>
            <figure
              className="gl"
              onClick={() => openLightbox('/img/bella-villa-plan.webp', t('cap_vi'))}
            >
              <img src="/img/bella-villa-plan.webp" alt={t('cap_vi')} loading="lazy" />
            </figure>
            <figure
              className="gl"
              onClick={() => openLightbox('/img/bella-masterplan.webp', t('cap_mp'))}
            >
              <img
                src="/img/bella-masterplan.webp"
                alt={t('cap_mp')}
                loading="lazy"
                style={{ objectPosition: 'top' }}
              />
            </figure>
          </div>
        </article>
      </div>
    </>
  );
}
