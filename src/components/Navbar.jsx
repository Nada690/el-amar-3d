import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useApp, useAuth } from '../contexts/hooks';
import { Icon } from './Icons';

export function Navbar() {
  const { t, toggleLang } = useApp();
  const { isAuthenticated } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  if (pathname.startsWith('/portal')) return null;

  const links = [
    { to: '/', label: t('nav_home'), active: pathname === '/' || pathname === '/home' },
    { to: '/projects', label: t('nav_projects'), active: pathname === '/projects' },
    { to: '/explore', label: t('nav_explore'), active: pathname === '/explore' },
    { to: '/tour', label: t('nav_tour'), active: pathname === '/tour' },
    { to: '/masterplan', label: t('nav_plan'), active: pathname === '/masterplan' },
  ];

  return (
    <nav className="nav">
      <div className="wrap">
        <Link className="logo" to="/" onClick={() => setMenuOpen(false)}>
          <span className="logo-mark">
            <Icon name="home" />
          </span>
          <span>
            <b>El Amar Group</b>
            <small>{t('brand_ar')}</small>
          </span>
        </Link>

        <div className={`links ${menuOpen ? 'open' : ''}`} id="links">
          {links.map((lk) => (
            <NavLink
              key={lk.to}
              to={lk.to}
              className={lk.active ? 'on' : ''}
              onClick={() => setMenuOpen(false)}
            >
              {lk.label}
            </NavLink>
          ))}
        </div>

        <div className="nav-r">
          <button type="button" className="lang" onClick={toggleLang} aria-label="Language">
            {t('nav_lang')}
          </button>
          <Link
            className="btn gold sm nav-portal"
            to={isAuthenticated ? '/portal' : '/login'}
            aria-label={isAuthenticated ? t('nav_portal') : t('nav_signin')}
          >
            <Icon name="user" />
            <span className="nav-portal-label">
              {isAuthenticated ? t('nav_portal') : t('nav_signin')}
            </span>
          </Link>
          <button
            type="button"
            className="burger"
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls="links"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Icon name={menuOpen ? 'x' : 'menu'} />
          </button>
        </div>
      </div>
    </nav>
  );
}
