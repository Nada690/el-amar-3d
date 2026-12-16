import { useCallback, useMemo, useState } from 'react';
import { PropertyContext } from './hooks';
import { DEMO_UNITS, LS, getSavedFinishes } from '../data/property';

function loadAllFinishes() {
  const map = {};
  Object.keys(DEMO_UNITS).forEach((code) => {
    map[code] = getSavedFinishes(code);
  });
  return map;
}

function defaultTickets() {
  return [
    { id: 'TK-104', k: 'tk1', cat: 'cat_plumb', d: '2026-10-12', s: 'res' },
    { id: 'TK-118', k: 'tk2', cat: 'cat_elec', d: '2026-11-28', s: 'prog' },
  ];
}

function loadAllTickets() {
  const map = {};
  Object.keys(DEMO_UNITS).forEach((code) => {
    let saved = LS.get('tk_' + code, null);
    if (!saved) {
      saved = defaultTickets();
      LS.set('tk_' + code, saved);
    }
    map[code] = saved;
  });
  return map;
}

function loadAllChats() {
  const map = {};
  Object.keys(DEMO_UNITS).forEach((code) => {
    let saved = LS.get('ch_' + code, null);
    if (!saved) {
      saved = [{ me: 0, k: 'ms_w', t: '10:00' }];
      LS.set('ch_' + code, saved);
    }
    map[code] = saved;
  });
  return map;
}

export function PropertyProvider({ children }) {
  const [finishesByUnit, setFinishesByUnit] = useState(loadAllFinishes);
  const [ticketsByUnit, setTicketsByUnit] = useState(loadAllTickets);
  const [chatsByUnit, setChatsByUnit] = useState(loadAllChats);

  const getFinishes = useCallback(
    (code) => finishesByUnit[code] || getSavedFinishes(code),
    [finishesByUnit]
  );

  const setRoomFinish = useCallback((code, room, cat, optId) => {
    setFinishesByUnit((prev) => {
      const current = prev[code] || getSavedFinishes(code);
      const updated = {
        ...current,
        [room]: {
          ...current[room],
          [cat]: optId,
        },
      };
      LS.set('fin_' + code, updated);
      return { ...prev, [code]: updated };
    });
  }, []);

  const saveFinishes = useCallback(
    (code) => {
      const current = finishesByUnit[code] || getSavedFinishes(code);
      LS.set('fin_' + code, current);
    },
    [finishesByUnit]
  );

  const getTickets = useCallback(
    (code) => ticketsByUnit[code] || defaultTickets(),
    [ticketsByUnit]
  );

  const addTicket = useCallback((code, { subj, cat }) => {
    setTicketsByUnit((prev) => {
      const list = prev[code] || defaultTickets();
      const maxNum = list.reduce((acc, x) => Math.max(acc, Number(x.id.split('-')[1]) || 100), 100);
      const next = [
        {
          id: 'TK-' + (maxNum + 1),
          subj,
          cat,
          d: new Date().toISOString().slice(0, 10),
          s: 'open',
        },
        ...list,
      ];
      LS.set('tk_' + code, next);
      return { ...prev, [code]: next };
    });
  }, []);

  const getChat = useCallback(
    (code) => chatsByUnit[code] || [{ me: 0, k: 'ms_w', t: '10:00' }],
    [chatsByUnit]
  );

  const appendChat = useCallback((code, msg) => {
    setChatsByUnit((prev) => {
      const list = prev[code] || [{ me: 0, k: 'ms_w', t: '10:00' }];
      const next = [...list, msg];
      LS.set('ch_' + code, next);
      return { ...prev, [code]: next };
    });
  }, []);

  const value = useMemo(
    () => ({
      getFinishes,
      setRoomFinish,
      saveFinishes,
      getTickets,
      addTicket,
      getChat,
      appendChat,
    }),
    [getFinishes, setRoomFinish, saveFinishes, getTickets, addTicket, getChat, appendChat]
  );

  return <PropertyContext.Provider value={value}>{children}</PropertyContext.Provider>;
}
