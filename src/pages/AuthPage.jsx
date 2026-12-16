import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp, useAuth } from '../contexts/hooks';
import { DEMO_UNITS, DEMO_USER } from '../data/property';
import { Icon } from '../components/Icons';

export function AuthPage() {
  const { t, openModal, closeModal, showToast } = useApp();
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('in');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [errors, setErrors] = useState({});
  const [showPw, setShowPw] = useState({ pw: false, pw2: false });
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    unit: '',
    pw: '',
    pw2: '',
    remember: true,
  });

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/portal', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const setField = (name) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [name]: val }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (formError) setFormError('');
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrors({});
    setFormError('');
  };

  const pwStrength = (p) => {
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
    if (/\d/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  };

  const strength = pwStrength(form.pw);
  const strengthColors = ['#b4513f', '#b4513f', '#c48a2c', '#3d8c69', '#3d8c69'];

  const openForgot = (e) => {
    e.preventDefault();
    openModal(
      <div>
        <h3>{t('fg_h')}</h3>
        <p style={{ color: 'var(--muted)', marginBottom: '1rem' }}>{t('fg_p')}</p>
        <label className="field">
          <span>{t('f_email')}</span>
          <input className="inp" type="email" defaultValue={form.email} />
        </label>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn gold"
            onClick={() => {
              closeModal();
              showToast(t('fg_ok'));
            }}
          >
            {t('btn_send')}
          </button>
        </div>
      </div>
    );
  };

  const fillDemo = (e) => {
    e.preventDefault();
    setForm((prev) => ({
      ...prev,
      email: DEMO_USER.email,
      pw: DEMO_USER.password,
    }));
    setErrors({});
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const nextErr = {};
    const emailValid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim());

    if (mode === 'in') {
      if (!emailValid) nextErr.email = t('e_email');
      if (!form.pw) nextErr.pw = t('e_req');
      if (Object.keys(nextErr).length) {
        setErrors(nextErr);
        return;
      }
      setBusy(true);
      const res = await login(form.email, form.pw);
      setBusy(false);
      if (!res.ok) {
        setFormError(t(res.err));
        return;
      }
      navigate('/portal');
    } else {
      if (!form.name.trim()) nextErr.name = t('e_req');
      if (!emailValid) nextErr.email = t('e_email');
      if (!/^[+\d][\d\s\-()]{6,}$/.test(form.phone.trim())) nextErr.phone = t('e_phone');
      const unitCode = form.unit.trim().toUpperCase();
      if (!DEMO_UNITS[unitCode]) nextErr.unit = t('e_unit');
      const pwValid = form.pw.length >= 8 && /[A-Za-z]/.test(form.pw) && /\d/.test(form.pw);
      if (!pwValid) nextErr.pw = t('e_pw');
      if (form.pw !== form.pw2) nextErr.pw2 = t('e_pw2');
      if (Object.keys(nextErr).length) {
        setErrors(nextErr);
        return;
      }
      setBusy(true);
      const res = await register({
        name: form.name.trim(),
        email: form.email,
        phone: form.phone.trim(),
        unit: unitCode,
        pw: form.pw,
      });
      setBusy(false);
      if (!res.ok) {
        setFormError(t(res.err));
        return;
      }
      navigate('/portal');
    }
  };

  const renderPasswordField = (fieldKey, label, autoComplete) => (
    <label className="field">
      <span>{label}</span>
      <div className="pw">
        <input
          className={`inp ${errors[fieldKey] ? 'err' : ''}`}
          name={fieldKey}
          type={showPw[fieldKey] ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={form[fieldKey]}
          onChange={setField(fieldKey)}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Show password"
          onClick={() => setShowPw((prev) => ({ ...prev, [fieldKey]: !prev[fieldKey] }))}
        >
          <Icon name={showPw[fieldKey] ? 'eyeoff' : 'eye'} />
        </button>
      </div>
      <div className="errm">{errors[fieldKey] || ''}</div>
    </label>
  );

  return (
    <div className="auth">
      <div className="auth-art">
        <img src="/img/shores-site1.webp" alt="Shores" />
        <div>
          <span className="eyebrow" style={{ color: 'var(--gold-2)' }}>
            {t('au_e')}
          </span>
          <h2>{t('au_h')}</h2>
          <p style={{ color: '#d3dde8' }}>{t('au_p')}</p>
          <ul>
            {['au_b1', 'au_b2', 'au_b3'].map((k) => (
              <li key={k}>
                <Icon name="check" />
                <span>{t(k)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="auth-form">
        <div className="auth-card">
          <div className="seg" style={{ width: '100%', marginBottom: '1.3rem' }}>
            <button
              type="button"
              style={{ flex: 1 }}
              className={mode === 'in' ? 'on' : ''}
              onClick={() => switchMode('in')}
            >
              {t('au_in')}
            </button>
            <button
              type="button"
              style={{ flex: 1 }}
              className={mode === 'up' ? 'on' : ''}
              onClick={() => switchMode('up')}
            >
              {t('au_up')}
            </button>
          </div>

          {mode === 'in' ? (
            <>
              <h1>{t('au_in')}</h1>
              <p className="sub">{t('au_sub_in')}</p>
              <form onSubmit={handleSubmit} noValidate>
                <label className="field">
                  <span>{t('f_email')}</span>
                  <input
                    className={`inp ${errors.email ? 'err' : ''}`}
                    name="email"
                    type="email"
                    autoComplete="username"
                    value={form.email}
                    onChange={setField('email')}
                  />
                  <div className="errm">{errors.email || ''}</div>
                </label>

                {renderPasswordField('pw', t('f_pw'), 'current-password')}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    margin: '-.2rem 0 1.1rem',
                    fontSize: '.82rem',
                  }}
                >
                  <label className="sw">
                    <input
                      type="checkbox"
                      checked={form.remember}
                      onChange={setField('remember')}
                    />{' '}
                    {t('remember')}
                  </label>
                  <a
                    href="#forgot"
                    onClick={openForgot}
                    style={{ color: '#8a6a2a', fontWeight: 600 }}
                  >
                    {t('forgot')}
                  </a>
                </div>

                <div className="errm" style={{ marginBottom: '.6rem' }}>
                  {formError}
                </div>

                <button
                  className="btn gold"
                  style={{ width: '100%', justifyContent: 'center' }}
                  type="submit"
                  disabled={busy}
                >
                  <Icon name="lock" /> {t('au_in')}
                </button>
              </form>

              <div className="demo-box">
                <Icon name="shield" />
                <div>
                  <b>{t('demo_h')}</b>
                  <br />
                  {t('demo_p')}
                  <br />
                  <a
                    href="#demo"
                    onClick={fillDemo}
                    style={{ fontWeight: 700, textDecoration: 'underline' }}
                  >
                    {t('use_demo')}
                  </a>
                </div>
              </div>
            </>
          ) : (
            <>
              <h1>{t('au_up')}</h1>
              <p className="sub">{t('au_sub_up')}</p>
              <form onSubmit={handleSubmit} noValidate>
                <label className="field">
                  <span>{t('f_name')}</span>
                  <input
                    className={`inp ${errors.name ? 'err' : ''}`}
                    name="name"
                    autoComplete="name"
                    value={form.name}
                    onChange={setField('name')}
                  />
                  <div className="errm">{errors.name || ''}</div>
                </label>

                <label className="field">
                  <span>{t('f_email')}</span>
                  <input
                    className={`inp ${errors.email ? 'err' : ''}`}
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={setField('email')}
                  />
                  <div className="errm">{errors.email || ''}</div>
                </label>

                <label className="field">
                  <span>{t('f_phone')}</span>
                  <input
                    className={`inp ${errors.phone ? 'err' : ''}`}
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={setField('phone')}
                  />
                  <div className="errm">{errors.phone || ''}</div>
                </label>

                <label className="field">
                  <span>{t('f_unit')}</span>
                  <input
                    className={`inp ${errors.unit ? 'err' : ''}`}
                    name="unit"
                    placeholder="SH-A204"
                    style={{ textTransform: 'uppercase' }}
                    value={form.unit}
                    onChange={setField('unit')}
                  />
                  <div className="errm">{errors.unit || ''}</div>
                </label>

                {renderPasswordField('pw', t('f_pw'), 'new-password')}
                <div className="meter" style={{ margin: '-.6rem 0 1rem' }}>
                  <i
                    style={{
                      width: `${strength * 25}%`,
                      background: strengthColors[strength],
                    }}
                  />
                </div>

                {renderPasswordField('pw2', t('f_pw2'), 'new-password')}

                <div className="errm" style={{ marginBottom: '.6rem' }}>
                  {formError}
                </div>

                <button
                  className="btn gold"
                  style={{ width: '100%', justifyContent: 'center' }}
                  type="submit"
                  disabled={busy}
                >
                  <Icon name="user" /> {t('au_up')}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
