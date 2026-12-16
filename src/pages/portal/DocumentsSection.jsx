import { useMemo, useState } from 'react';
import { useApp, useProperty } from '../../contexts/hooks';
import { PROJECTS, finOpt, finTotal, schedule } from '../../data/property';
import { Icon } from '../../components/Icons';

const DOCS = [
  ['contract', 'd_contract', 'dk_contract', '2025-03-15', '2.4 MB'],
  ['plan', 'd_plan', 'dk_plan', '2025-03-20', '1.8 MB'],
  ['specs', 'd_specs', 'dk_specs', '2025-04-02', '950 KB'],
  ['rcpt', 'd_rcpt', 'dk_rcpt', '2025-03-15', '420 KB'],
];

export function DocumentsSection({ unit, session }) {
  const { t, L, egp, df, roomName, openModal, showToast } = useApp();
  const { getFinishes } = useProperty();
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () =>
      DOCS.filter((d) =>
        t(d[1]).toLowerCase().includes(query.trim().toLowerCase())
      ),
    [query, t]
  );

  const previewDoc = (key) => {
    const sel = getFinishes(unit.code);
    const upg = finTotal(sel);
    const sc = schedule(unit, upg);
    let body = null;

    if (key === 'plan') {
      const src = `/img/${unit.project === 'bella' ? 'bella-chalet-plan' : 'shores-elev'}.webp`;
      body = (
        <img
          src={src}
          alt={t('d_plan')}
          style={{ borderRadius: 14, maxHeight: '60vh', margin: 'auto' }}
        />
      );
    } else if (key === 'rcpt') {
      const r = sc.rows[0];
      body = (
        <>
          <div className="kv">
            <div>
              <small>{t('rc_no')}</small>
              <b>INS-01</b>
            </div>
            <div>
              <small>{t('th_due')}</small>
              <b>{df(r.date)}</b>
            </div>
            <div>
              <small>{t('u_code')}</small>
              <b>{unit.code}</b>
            </div>
            <div>
              <small>{t('rc_meth')}</small>
              <b>{t('rc_bank')}</b>
            </div>
          </div>
          <div className="total-box">
            <small>{t('pay_down')}</small>
            <b>{egp(r.amt)}</b>
          </div>
        </>
      );
    } else if (key === 'specs') {
      body = (
        <>
          <div className="tbl">
            <table className="tb">
              <tbody>
                {Object.keys(sel).map((r) => (
                  <tr key={r}>
                    <td className="n">{roomName(r)}</td>
                    <td style={{ fontSize: '.82rem', color: 'var(--muted)' }}>
                      {Object.entries(sel[r])
                        .map(([c, o]) => {
                          const op = finOpt(r, c).find((x) => x.id === o);
                          return op ? L(op.n) : '';
                        })
                        .filter(Boolean)
                        .join(' · ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ marginTop: '.8rem' }}>
            <b>{t('pay_upg')}:</b> {egp(upg)}
          </p>
        </>
      );
    } else {
      body = (
        <div className="kv" style={{ gridTemplateColumns: '1fr' }}>
          <div>
            <small>{t('d_seller')}</small>
            <b>El Amar Group</b>
          </div>
          <div>
            <small>{t('d_buyer')}</small>
            <b>{session.name}</b>
          </div>
          <div>
            <small>{t('u_code')}</small>
            <b>
              {unit.code} — {L(PROJECTS[unit.project].name)}
            </b>
          </div>
          <div>
            <small>{t('d_price')}</small>
            <b>{egp(sc.tot)}</b>
          </div>
          <div>
            <small>{t('d_paypl')}</small>
            <b>{t('d_plan_v')}</b>
          </div>
          <div>
            <small>{t('d_hand')}</small>
            <b>{df(unit.handover)}</b>
          </div>
        </div>
      );
    }

    openModal(
      <div>
        <h3>{t(`d_${key}`)}</h3>
        <p style={{ color: 'var(--muted)', fontSize: '.8rem', marginBottom: '1rem' }}>
          {t('d_sample')}
        </p>
        {body}
      </div>,
      { wide: key === 'plan' }
    );
  };

  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
        }}
      >
        <div>
          <h2>{t('doc_h')}</h2>
          <p className="sub" />
        </div>
        <input
          className="inp"
          placeholder={t('doc_search')}
          style={{ maxWidth: 300 }}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="grid g2">
        {filtered.map(([key, nameKey, kindKey, date, size]) => (
          <div key={key} className="doc">
            <div>
              <span className="k">{t(kindKey)}</span>
              <b>{t(nameKey)}</b>
              <small>
                {date} • {size}
              </small>
            </div>
            <span style={{ flex: 1 }} />
            <button type="button" className="btn ghost sm" onClick={() => previewDoc(key)}>
              <Icon name="eye" /> {t('d_view')}
            </button>
            <button
              type="button"
              className="btn navy sm"
              onClick={() => showToast(t('d_dl_demo'))}
            >
              <Icon name="download" /> {t('d_dl')}
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
