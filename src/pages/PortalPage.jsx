import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp, useAuth } from '../contexts/hooks';
import { LS } from '../data/property';
import { Icon } from '../components/Icons';
import { UnitSection } from './portal/UnitSection';
import { FinishingSection } from './portal/FinishingSection';
import { LivePreviewSection } from './portal/LivePreviewSection';
import { PricingSection } from './portal/PricingSection';
import { ConstructionSection } from './portal/ConstructionSection';
import { DocumentsSection } from './portal/DocumentsSection';
import { MaintenanceSection } from './portal/MaintenanceSection';
import { MessagesSection } from './portal/MessagesSection';

const SECTIONS = [
  ['unit', 'home', 'sec_unit'],
  ['fin', 'palette', 'sec_fin'],
  ['live', 'eye', 'sec_live'],
  ['pay', 'card', 'sec_pay'],
  ['con', 'build', 'sec_con'],
  ['doc', 'file', 'sec_doc'],
  ['mnt', 'wrench', 'sec_mnt'],
  ['msg', 'chat', 'sec_msg'],
];

const SECTION_MAP = {
  unit: UnitSection,
  fin: FinishingSection,
  live: LivePreviewSection,
  pay: PricingSection,
  con: ConstructionSection,
  doc: DocumentsSection,
  mnt: MaintenanceSection,
  msg: MessagesSection,
};

export function PortalPage() {
  const { t, L, nf, toggleLang } = useApp();
  const { session, isAuthenticated, activeUnit, nextUnitCode, switchUnit, logout } = useAuth();
  const { section } = useParams();
  const navigate = useNavigate();

  const savedSection = LS.get('psec', 'unit');
  const activeKey = section && SECTION_MAP[section] ? section : SECTION_MAP[savedSection] ? savedSection : 'unit';

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    LS.set('psec', activeKey);
  }, [activeKey]);

  if (!isAuthenticated || !session) return null;

  const ActiveSection = SECTION_MAP[activeKey];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="portal-shell">
      <header className="ptop">
        <div className="wrap">
          <Link className="logo" to="/">
            <span className="logo-mark">
              <Icon name="home" />
            </span>
            <span>
              <b>El Amar Group</b>
              <small>{t('brand_ar')}</small>
            </span>
          </Link>
          <span className="sp" />
          <div className="ptop-actions">
            <button type="button" className="pbtn pbtn-switch" onClick={switchUnit} title={`${t('p_switch')} (${nextUnitCode})`}>
              <span className="pbtn-full">{t('p_switch')} · </span>
              <span>{nextUnitCode}</span>
            </button>
            <button type="button" className="pbtn" onClick={toggleLang}>
              {t('nav_lang')}
            </button>
            <button type="button" className="pbtn gold" onClick={handleLogout}>
              {t('btn_signout')}
            </button>
          </div>
        </div>
      </header>

      <div className="psub">
        <div className="wrap">
          <span className="ubadge">{activeUnit.code}</span>
          <div>
            <b>{L(activeUnit.name)}</b>
            <small>
              {nf(activeUnit.area)} {t('sqm')} • {t('u_beds', activeUnit.beds)} •{' '}
              {t('u_baths', activeUnit.baths)}
            </small>
          </div>
          <span style={{ flex: 1 }} />
          <span className="pill">{t('p_inprog')}</span>
        </div>
      </div>

      <div className="pbody">
        <nav className="side">
          {SECTIONS.map(([key, icon, labelKey]) => (
            <button
              key={key}
              type="button"
              className={activeKey === key ? 'on' : ''}
              onClick={() => {
                navigate(`/portal/${key}`);
                window.scrollTo({ top: 0 });
              }}
            >
              <Icon name={icon} />
              <span>{t(labelKey)}</span>
            </button>
          ))}
        </nav>

        <div className="pmain">
          <ActiveSection unit={activeUnit} session={session} />
        </div>
      </div>
    </div>
  );
}
