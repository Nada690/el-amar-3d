import { useEffect, useRef, useState } from 'react';
import { useApp, useProperty } from '../../contexts/hooks';

export function MessagesSection({ unit }) {
  const { t, lang } = useApp();
  const { getChat, appendChat } = useProperty();
  const [input, setInput] = useState('');
  const logRef = useRef(null);
  const timerRef = useRef(null);

  const messages = getChat(unit.code);
  const announcements =
    unit.project === 'bella'
      ? [
          ['an3_p', 'an3_t', 'an3_b'],
          ['an2_p', 'an2_t', 'an2_b'],
        ]
      : [
          ['an1_p', 'an1_t', 'an1_b'],
          ['an2_p', 'an2_t', 'an2_b'],
        ];

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages.length, unit.code]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const nowTime = () =>
    new Date().toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

  const handleSubmit = (e) => {
    e.preventDefault();
    const v = input.trim();
    if (!v) return;
    appendChat(unit.code, { me: 1, x: v, t: nowTime() });
    setInput('');

    const q = v.toLowerCase();
    const replyKey = /pay|install|قسط|دفع|سداد|فلوس/.test(q)
      ? 'r_pay'
      : /finish|floor|paint|kitchen|تشطيب|أرضي|دهان|مطبخ/.test(q)
      ? 'r_fin'
      : /maint|repair|leak|صيان|تسريب|عطل/.test(q)
      ? 'r_mnt'
      : /hand|key|استلام|تسليم|مفتاح/.test(q)
      ? 'r_hand'
      : 'r_def';

    const code = unit.code;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      appendChat(code, { me: 0, k: replyKey, t: nowTime() });
    }, 900);
  };

  return (
    <div className="two eq">
      <div className="card">
        <h3 style={{ fontSize: '1.4rem' }}>{t('ms_h')}</h3>
        <div className="chat">
          <div className="log" ref={logRef}>
            {messages.map((x, idx) => (
              <div key={idx} className={`msg ${x.me ? 'me' : ''}`}>
                {x.k ? t(x.k) : x.x}
                <small>{x.t}</small>
              </div>
            ))}
          </div>
          <form onSubmit={handleSubmit}>
            <input
              className="inp"
              placeholder={t('ms_ph')}
              autoComplete="off"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button className="btn gold" type="submit">
              {t('btn_send')}
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: '1.4rem' }}>{t('ms_ann')}</h3>
        {announcements.map(([p, ti, b]) => (
          <div key={ti} className="ann">
            <small>{t(p)}</small>
            <b>{t(ti)}</b>
            <p>{t(b)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
