import { useState } from 'react';
import { useApp, useProperty } from '../../contexts/hooks';

const CATS = ['cat_plumb', 'cat_elec', 'cat_carp', 'cat_ac', 'cat_paint', 'cat_other'];

export function MaintenanceSection({ unit }) {
  const { t, showToast } = useApp();
  const { getTickets, addTicket } = useProperty();

  const [cat, setCat] = useState(CATS[0]);
  const [subj, setSubj] = useState('');
  const [desc, setDesc] = useState('');
  const [errors, setErrors] = useState({});

  const tickets = getTickets(unit.code);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErr = {};
    if (!subj.trim()) nextErr.subj = t('e_req');
    if (!desc.trim()) nextErr.desc = t('e_req');
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    addTicket(unit.code, { subj: subj.trim(), cat });
    setSubj('');
    setDesc('');
    setErrors({});
    showToast(t('mn_ok'));
  };

  return (
    <div className="two eq">
      <div className="card">
        <h3 style={{ fontSize: '1.5rem' }}>{t('mn_new')}</h3>
        <form onSubmit={handleSubmit} noValidate>
          <label className="field">
            <select className="inp" value={cat} onChange={(e) => setCat(e.target.value)}>
              {CATS.map((c) => (
                <option key={c} value={c}>
                  {t(c)}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <input
              className={`inp ${errors.subj ? 'err' : ''}`}
              placeholder={t('mn_subj')}
              value={subj}
              onChange={(e) => {
                setSubj(e.target.value);
                if (errors.subj) setErrors((p) => ({ ...p, subj: '' }));
              }}
            />
            <div className="errm">{errors.subj || ''}</div>
          </label>

          <label className="field">
            <textarea
              className={`inp ${errors.desc ? 'err' : ''}`}
              placeholder={t('mn_desc')}
              value={desc}
              onChange={(e) => {
                setDesc(e.target.value);
                if (errors.desc) setErrors((p) => ({ ...p, desc: '' }));
              }}
            />
            <div className="errm">{errors.desc || ''}</div>
          </label>

          <button
            className="btn gold"
            style={{ width: '100%', justifyContent: 'center', padding: '1rem' }}
            type="submit"
          >
            {t('mn_submit')}
          </button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ fontSize: '1.5rem' }}>{t('mn_my')}</h3>
        <div>
          {tickets.map((x) => (
            <div key={x.id} className="tk">
              <div>
                <b>
                  {x.id} — {x.k ? t(x.k) : x.subj}
                </b>
                <small>
                  {t(x.cat)} • {x.d}
                </small>
              </div>
              <span className={`pill ${x.s === 'res' ? '' : 'warn'}`}>
                {t(x.s === 'res' ? 'tk_res' : x.s === 'prog' ? 'tk_prog' : 'tk_open')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
