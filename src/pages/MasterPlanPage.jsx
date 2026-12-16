import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/hooks';
import { planPlots, statusOf } from '../data/property';
import { MasterPlanSvg } from '../components/MasterPlanSvg';
import { Icon } from '../components/Icons';

export function MasterPlanPage() {
  const { t, openLightbox, setNavTarget } = useApp();
  const navigate = useNavigate();

  const plots = useMemo(() => planPlots(), []);
  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState('type');
  const [official, setOfficial] = useState(false);

  const selectedPlot = useMemo(
    () => plots.find((p) => p.id === selectedId) || null,
    [plots, selectedId]
  );

  const openIn3D = () => {
    if (!selectedPlot || selectedPlot.type === 'villa') return;
    setNavTarget((prev) => ({
      ...prev,
      project: 'bella',
      bldg: selectedPlot.id,
    }));
    navigate('/explore');
  };

  const renderInfoPanel = () => {
    if (!selectedPlot) {
      return (
        <>
          <h3>{t('nav_plan')}</h3>
          <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>{t('mp_sel')}</p>
          <div className="legend" style={{ marginTop: '1rem' }}>
            <span>
              <i style={{ background: '#e6d6b4' }} />
              {t('mp_villa')}
            </span>
            <span>
              <i style={{ background: '#dcc79c' }} />
              {t('mp_chal')}
            </span>
          </div>
        </>
      );
    }

    const st = statusOf('BM-' + selectedPlot.id);
    const isVilla = selectedPlot.type === 'villa';
    const imgSrc = `/img/${isVilla ? 'bella-villa-plan' : 'bella-chalet-plan'}.webp`;

    return (
      <>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>{selectedPlot.id}</h3>
          <span className={`pill ${st === 'av' ? 'ok' : st === 'rs' ? 'warn' : 'bad'}`}>
            {t('st_' + st)}
          </span>
        </div>

        <p style={{ margin: '.6rem 0 .2rem', fontWeight: 600, color: 'var(--navy)' }}>
          {isVilla ? t('mp_villa') : t('mp_chal')}
        </p>
        <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>
          {isVilla ? t('mp_villa_d') : t('mp_chal_d')}
        </p>

        <img
          className="shot"
          src={imgSrc}
          alt={selectedPlot.id}
          style={{
            cursor: 'zoom-in',
            maxHeight: 300,
            width: '100%',
            objectFit: 'cover',
            objectPosition: 'top',
          }}
          onClick={() => openLightbox(imgSrc, isVilla ? t('cap_vi') : t('cap_ch'))}
        />

        {!isVilla && (
          <div className="row" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn gold" onClick={openIn3D}>
              <Icon name="cube" /> {t('mp_open3d')}
            </button>
          </div>
        )}

        <p style={{ fontSize: '.72rem', color: 'var(--muted)', marginTop: '.8rem' }}>
          {t('sample_note')}
        </p>
      </>
    );
  };

  return (
    <div className="wrap">
      <div className="page-h">
        <span className="eyebrow">{t('nav_plan')}</span>
        <h1>{t('mp_h')}</h1>
        <p>{t('mp_p')}</p>
      </div>

      <div className="mp-wrap">
        <div>
          <div className="row" style={{ marginBottom: '.8rem', justifyContent: 'space-between' }}>
            <div className="seg">
              <button
                type="button"
                className={mode === 'type' ? 'on' : ''}
                onClick={() => setMode('type')}
              >
                {t('mp_type')}
              </button>
              <button
                type="button"
                className={mode === 'av' ? 'on' : ''}
                onClick={() => setMode('av')}
              >
                {t('mp_av')}
              </button>
            </div>

            <div className="seg">
              <button
                type="button"
                className={!official ? 'on' : ''}
                onClick={() => setOfficial(false)}
              >
                {t('mp_inter')}
              </button>
              <button
                type="button"
                className={official ? 'on' : ''}
                onClick={() => setOfficial(true)}
              >
                {t('mp_off')}
              </button>
            </div>
          </div>

          <div className="mp-canvas">
            {official ? (
              <img
                src="/img/bella-masterplan.webp"
                alt={t('cap_mp')}
                style={{ maxHeight: '82vh', borderRadius: 12, cursor: 'zoom-in' }}
                onClick={() => openLightbox('/img/bella-masterplan.webp', t('cap_mp'))}
              />
            ) : (
              <MasterPlanSvg mode={mode} selectedId={selectedId} onSelectPlot={setSelectedId} />
            )}
          </div>

          <p style={{ fontSize: '.76rem', color: 'var(--muted)', marginTop: '.6rem' }}>
            {t('mp_note')}
          </p>
        </div>

        <aside className="panel" style={{ position: 'sticky', top: 90 }}>
          {renderInfoPanel()}
        </aside>
      </div>
    </div>
  );
}
