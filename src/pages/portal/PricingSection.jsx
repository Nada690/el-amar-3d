import { useMemo } from 'react';
import { useApp, useProperty } from '../../contexts/hooks';
import { finTotal, schedule } from '../../data/property';
import { Icon } from '../../components/Icons';

export function PricingSection({ unit }) {
  const { t, nf, egp, df, openModal, showToast } = useApp();
  const { getFinishes } = useProperty();

  const finishes = getFinishes(unit.code);
  const upg = finTotal(finishes);
  const sc = useMemo(() => schedule(unit, upg), [unit, upg]);

  const payName = (r) =>
    r.k === 'down' ? t('pay_down') : r.k === 'hand' ? t('pay_hand') : t('pay_inst', r.q, r.yr);

  const openReceipt = (r) => {
    openModal(
      <div>
        <h3>{t('rc_h')}</h3>
        <p style={{ color: 'var(--muted)', fontSize: '.8rem', marginBottom: '1rem' }}>
          {t('rc_demo')}
        </p>
        <div className="kv">
          <div>
            <small>{t('rc_no')}</small>
            <b>INS-{String(r.no + 1).padStart(2, '0')}</b>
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
          <small>{payName(r)}</small>
          <b>{egp(r.amt)}</b>
        </div>
      </div>
    );
  };

  const handlePrint = () => {
    try {
      window.print();
    } catch {
      showToast(t('d_dl_demo'));
    }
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
          <h2>{t('pay_h')}</h2>
          <p className="sub" />
        </div>
        <button type="button" className="btn navy" onClick={handlePrint}>
          <Icon name="file" /> {t('pay_print')}
        </button>
      </div>

      <div className="sumcards">
        <div className="card">
          <small>{t('pay_base')}</small>
          <b>{egp(sc.base)}</b>
        </div>
        <div className="card">
          <small>{t('pay_upg')}</small>
          <b>+{egp(upg)}</b>
        </div>
        <div className="card dk">
          <small>{t('pay_tot')}</small>
          <b>{egp(sc.tot)}</b>
        </div>
      </div>

      <div className="tbl">
        <table className="tb">
          <thead>
            <tr>
              <th>{t('th_inst')}</th>
              <th>{t('th_due')}</th>
              <th>{t('th_amt')}</th>
              <th>{t('th_st')}</th>
              <th>{t('th_rc')}</th>
            </tr>
          </thead>
          <tbody>
            {sc.rows.map((r) => (
              <tr key={r.no}>
                <td className="n">{payName(r)}</td>
                <td>{r.date}</td>
                <td className="n">{nf(r.amt)}</td>
                <td>
                  <span
                    className={`pill ${
                      r.st === 'paid' ? 'ok' : r.st === 'up' ? 'warn' : 'gray'
                    }`}
                  >
                    {t('st_' + r.st)}
                  </span>
                </td>
                <td>
                  {r.st === 'paid' && (
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => openReceipt(r)}
                    >
                      {t('rc_view')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
