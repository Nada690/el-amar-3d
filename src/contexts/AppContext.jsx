import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppContext } from './hooks';
import { LS } from '../data/property';
import { formatDate, formatEgp, formatNum, getRoomName, pickLang, translate } from '../data/i18n';

export function AppProvider({ children }) {
  const [lang, setLang] = useState(() => LS.get('lang', 'en'));
  const [navTarget, setNavTarget] = useState({
    project: 'shores',
    bldg: 'A',
    unit: null,
    focusProject: null,
  });
  const [modalState, setModalState] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);
  const toastTimer = useRef(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    LS.set('lang', lang);
  }, [lang]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  }, []);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const openModal = useCallback((content, opts = {}) => {
    setModalState({ content, wide: !!opts.wide });
  }, []);

  const closeModal = useCallback(() => {
    setModalState(null);
  }, []);

  const openLightbox = useCallback((src, caption = '') => {
    setModalState({
      wide: true,
      content: (
        <div>
          <img
            src={src}
            alt={caption}
            style={{
              borderRadius: 14,
              width: '100%',
              maxHeight: '72vh',
              objectFit: 'contain',
              background: '#fff',
            }}
          />
          {caption && (
            <p style={{ marginTop: '.7rem', color: 'var(--muted)', fontSize: '.88rem' }}>{caption}</p>
          )}
        </div>
      ),
    });
  }, []);

  const value = useMemo(() => {
    const t = (key, ...args) => translate(lang, key, ...args);
    const L = (obj) => pickLang(lang, obj);
    const nf = (n) => formatNum(lang, n);
    const egp = (n) => formatEgp(lang, n);
    const df = (iso) => formatDate(lang, iso);
    const roomName = (id) => getRoomName(lang, id);

    return {
      lang,
      toggleLang,
      t,
      L,
      nf,
      egp,
      df,
      roomName,
      navTarget,
      setNavTarget,
      modalState,
      openModal,
      closeModal,
      openLightbox,
      toastMsg,
      showToast,
    };
  }, [lang, toggleLang, navTarget, modalState, openModal, closeModal, openLightbox, toastMsg, showToast]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
