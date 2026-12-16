import { Link } from 'react-router-dom';
import { useApp, useAuth } from '../contexts/hooks';
import { PROJECTS } from '../data/property';
import { Icon } from '../components/Icons';
import { LeadFormModal } from '../components/LeadFormModal';

export function HomePage() {
  const { t, L, nf, setNavTarget, openModal, openLightbox } = useApp();
  const { isAuthenticated } = useAuth();

  const openCallback = () => {
    openModal(<LeadFormModal kind="callback" title={t('callback_h')} subtitle={t('callback_p')} />);
  };

  const openGalleryItem = (src, caption) => (event) => {
    if (!event.key || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault?.();
      openLightbox(src, caption);
    }
  };

  const features = [
    ['cube', 'ft1'],
    ['key', 'ft2'],
    ['eye', 'ft3'],
    ['map', 'ft4'],
    ['palette', 'ft5'],
    ['shield', 'ft6'],
  ];

  const portalItems = [
    ['home', 'pt_unit'],
    ['palette', 'pt_fin'],
    ['eye', 'pt_live'],
    ['card', 'pt_pay'],
    ['build', 'pt_con'],
    ['file', 'pt_doc'],
    ['wrench', 'pt_mnt'],
    ['chat', 'pt_msg'],
  ];

  const galleryItems = [
    { src: '/img/home/resort-aerial.jpg', caption: 'cap_pool', className: 'w2 h2' },
    { src: '/img/home/tower.png', caption: 'cap_elev', className: '' },
    { src: '/img/home/interior.png', caption: 'cap_clay', className: 'h2' },
    { src: '/img/home/villas.png', caption: 'cap_photo', className: 'w2' },
  ];

  return (
    <div className="home-page">
      <section className="hero hero-luxe">
        <div className="hero-backdrop" aria-hidden="true">
          <img src="/img/home/tower.png" alt="" />
        </div>
        <div className="wrap">
          <div className="hero-copy">
            <span className="eyebrow">{t('hero_eye')}</span>
            <h1 dangerouslySetInnerHTML={{ __html: t('hero_h') }} />
            <p className="lead">{t('hero_p')}</p>
            <div className="cta">
              <Link className="btn gold" to="/explore">
                <Icon name="cube" /> {t('btn_explore3d')}
              </Link>
              <Link className="btn ghost" to="/masterplan">
                <Icon name="map" /> {t('btn_masterplan')}
              </Link>
            </div>
            <div className="stats">
              <div>
                <b>2</b>
                <span>{t('s_resorts')}</span>
              </div>
              <div>
                <b>
                  {nf(162)} {t('sqm')}
                </b>
                <span>{t('s_chalet')}</span>
              </div>
              <div>
                <b>
                  {nf(370)} {t('sqm')}
                </b>
                <span>{t('s_villa')}</span>
              </div>
              <div>
                <b>360°</b>
                <span>{t('s_tour')}</span>
              </div>
            </div>
          </div>

          <div className="hero-art">
            <img
              className="main"
              src="/img/home/resort-aerial.jpg"
              alt={t('cap_aer')}
              fetchPriority="high"
            />
            <div className="hero-image-caption">
              <span className="ic"><Icon name="pin" /></span>
              <span>
                <b>Bella Mera</b>
                <small>{t('fl2_s')}</small>
              </span>
            </div>
            <div className="float f1">
              <span className="ic">
                <Icon name="cube" />
              </span>
              <div>
                <b>{t('fl1_t')}</b>
                {t('fl1_s')}
              </div>
            </div>
            <div className="float f2">
              <span className="ic">
                <Icon name="waves" />
              </span>
              <div>
                <b>{t('s_resorts')}</b>
                {t('loc_nc')}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="sec-h">
            <span className="eyebrow">{t('sec_proj_e')}</span>
            <h2>{t('sec_proj_h')}</h2>
            <p>{t('sec_proj_p')}</p>
          </div>
          <div className="grid g2">
            {['shores', 'bella'].map((id) => {
              const p = PROJECTS[id];
              return (
                <article key={id} className="proj">
                  <img
                    src={id === 'bella' ? '/img/home/villas.png' : '/img/home/tower.png'}
                    alt={L(p.name)}
                    loading="lazy"
                  />
                  <div className="in">
                    <span className="eyebrow" style={{ color: 'var(--gold-2)' }}>
                      {L(p.sub)}
                    </span>
                    <h3>{L(p.name)}</h3>
                    <p>{L(p.desc)}</p>
                    <div className="tags">
                      {L(p.tags).map((x) => (
                        <span key={x} className="tag">
                          {x}
                        </span>
                      ))}
                    </div>
                    <div className="row">
                      <Link
                        className="btn gold sm"
                        to="/projects"
                        onClick={() => setNavTarget((prev) => ({ ...prev, focusProject: id }))}
                      >
                        {t('view_details')}
                      </Link>
                      <Link
                        className="btn light sm"
                        to="/explore"
                        onClick={() =>
                          setNavTarget((prev) => ({
                            ...prev,
                            project: id,
                            bldg: PROJECTS[id].buildings[0],
                          }))
                        }
                      >
                        <Icon name="cube" /> {t('btn_explore3d')}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="sec dark">
        <div className="wrap">
          <div className="sec-h">
            <span className="eyebrow">{t('sec_ft_e')}</span>
            <h2>{t('sec_ft_h')}</h2>
            <p>{t('sec_ft_p')}</p>
          </div>
          <div className="grid g3">
            {features.map(([icon, k]) => (
              <div key={k} className="feat">
                <div className="fi">
                  <Icon name={icon} />
                </div>
                <h4>{t(`${k}_h`)}</h4>
                <p>{t(`${k}_p`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="sec-h">
            <span className="eyebrow">{t('sec_g_e')}</span>
            <h2>{t('sec_g_h')}</h2>
          </div>
          <div className="gallery home-gallery">
            {galleryItems.map(({ src, caption, className }) => (
              <figure
                key={src}
                className={className}
                onClick={() => openLightbox(src, t(caption))}
                onKeyDown={openGalleryItem(src, t(caption))}
                role="button"
                tabIndex={0}
              >
                <img src={src} alt={t(caption)} loading="lazy" />
                <figcaption>{t(caption)}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="sec dark" style={{ paddingTop: 0 }}>
        <div className="wrap" style={{ paddingTop: 'clamp(3.5rem, 8vw, 6rem)' }}>
          <div className="grid g2" style={{ alignItems: 'center', gap: '3rem' }}>
            <div>
              <span className="eyebrow">{t('portal_e')}</span>
              <h2
                style={{
                  fontSize: 'clamp(1.8rem, 3.4vw, 2.7rem)',
                  margin: '.6rem 0 1rem',
                  color: '#fff',
                }}
              >
                {t('portal_h')}
              </h2>
              <p style={{ color: '#a9b8c9', marginBottom: '1.6rem' }}>{t('portal_p')}</p>
              <Link className="btn gold" to={isAuthenticated ? '/portal' : '/login'}>
                <Icon name="lock" /> {isAuthenticated ? t('nav_portal') : t('btn_signin')}
              </Link>
            </div>
            <div className="grid g2" style={{ gap: '.8rem' }}>
              {portalItems.map(([icon, k]) => (
                <div
                  key={k}
                  className="feat"
                  style={{
                    padding: '1rem 1.1rem',
                    display: 'flex',
                    gap: '.8rem',
                    alignItems: 'center',
                  }}
                >
                  <span
                    className="fi"
                    style={{ width: 40, height: 40, margin: 0, borderRadius: 12 }}
                  >
                    <Icon name={icon} />
                  </span>
                  <b style={{ fontWeight: 600 }}>{t(k)}</b>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="sec" style={{ paddingTop: '2rem' }}>
        <div className="wrap">
          <div className="cta-band">
            <h2>{t('cta_h')}</h2>
            <div className="row" style={{ position: 'relative' }}>
              <button type="button" className="btn gold" onClick={openCallback}>
                <Icon name="phone" /> {t('cta_b')}
              </button>
              <Link className="btn light" to="/tour">
                <Icon name="eye" /> {t('btn_tour')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
