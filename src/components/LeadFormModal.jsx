import { useState } from 'react';
import { useApp } from '../contexts/hooks';
import { LS } from '../data/property';
import { Icon } from './Icons';

export function LeadFormModal({ kind = 'callback', extra = '', title, subtitle }) {
  const { t, closeModal, showToast } = useApp();
  const [form, setForm] = useState({ name: '', phone: '', email: '', msg: '' });
  const [errors, setErrors] = useState({});

  const onChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErr = {};
    if (!form.name.trim()) nextErr.name = t('e_req');
    if (!/^[+\d][\d\s\-()]{6,}$/.test(form.phone.trim())) nextErr.phone = t('e_phone');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) nextErr.email = t('e_email');

    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }

    const leads = LS.get('leads', []);
    leads.push({
      kind,
      extra,
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      msg: form.msg.trim(),
      at: new Date().toISOString(),
    });
    LS.set('leads', leads);
    closeModal();
    showToast(t('thanks_lead'));
  };

  return (
    <div>
      <h3>{title}</h3>
      <p style={{ color: 'var(--muted)', marginBottom: '1rem' }}>{subtitle}</p>
      <form onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span>{t('f_name')}</span>
          <input
            className={`inp ${errors.name ? 'err' : ''}`}
            name="name"
            autoComplete="name"
            value={form.name}
            onChange={onChange('name')}
          />
          <div className="errm">{errors.name || ''}</div>
        </label>

        <label className="field">
          <span>{t('f_phone')}</span>
          <input
            className={`inp ${errors.phone ? 'err' : ''}`}
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            value={form.phone}
            onChange={onChange('phone')}
          />
          <div className="errm">{errors.phone || ''}</div>
        </label>

        <label className="field">
          <span>{t('f_email')}</span>
          <input
            className={`inp ${errors.email ? 'err' : ''}`}
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={onChange('email')}
          />
          <div className="errm">{errors.email || ''}</div>
        </label>

        <label className="field">
          <span>{t('f_msg')}</span>
          <textarea
            className="inp"
            name="msg"
            value={form.msg}
            onChange={onChange('msg')}
          />
        </label>

        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="submit" className="btn gold">
            <Icon name="send" /> {t('btn_send')}
          </button>
        </div>
      </form>
    </div>
  );
}
