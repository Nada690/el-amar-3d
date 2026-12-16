import { Link, useLocation } from 'react-router-dom';
import { useApp, useAuth } from '../contexts/hooks';
import { Icon } from './Icons';

export function Footer() {
  const { t } = useApp();
  const { isAuthenticated } = useAuth();
  const { pathname } = useLocation();

  if (pathname.startsWith('/portal') || pathname === '/login' || pathname === '/auth') {
    return null;
  }

  return (
    <footer className="foot">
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
        <span>{t('foot_note')}</span>
        <Link className="btn light sm" to={isAuthenticated ? '/portal' : '/login'}>
          <Icon name="lock" /> {t('nav_portal')}
        </Link>
      </div>
    </footer>
  );
}
