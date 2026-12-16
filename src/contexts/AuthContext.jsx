import { useCallback, useMemo, useState } from 'react';
import { AuthContext } from './hooks';
import { DEMO_UNITS, DEMO_USER, LS } from '../data/property';

async function hashPassword(pw) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('elamar|' + pw));
    return [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
  } catch {
    return 'x' + btoa(encodeURIComponent(pw));
  }
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const UNIT_KEYS = Object.keys(DEMO_UNITS);

function resolveUnitCode(session) {
  if (!session) return UNIT_KEYS[0];
  const saved = LS.get('unit_' + session.email, null);
  if (saved && DEMO_UNITS[saved]) return saved;
  return (session.units || []).find((c) => DEMO_UNITS[c]) || UNIT_KEYS[0];
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => LS.get('session', null));
  const [unitCode, setUnitCode] = useState(() => resolveUnitCode(LS.get('session', null)));

  const login = useCallback(async (emailInput, pw) => {
    await delay(350);
    const email = emailInput.trim().toLowerCase();
    if (email === DEMO_USER.email && pw === DEMO_USER.password) {
      const s = { email, name: DEMO_USER.name, units: DEMO_USER.units };
      LS.set('session', s);
      setSession(s);
      setUnitCode(resolveUnitCode(s));
      return { ok: true, s };
    }
    const h = await hashPassword(pw);
    const users = LS.get('users', []);
    const u = users.find((x) => x.email === email && x.h === h);
    if (!u) return { ok: false, err: 'e_bad' };
    const s = { email, name: u.name, units: u.units };
    LS.set('session', s);
    setSession(s);
    setUnitCode(resolveUnitCode(s));
    return { ok: true, s };
  }, []);

  const register = useCallback(async ({ name, email: emailInput, phone, unit, pw }) => {
    await delay(400);
    const email = emailInput.trim().toLowerCase();
    const users = LS.get('users', []);
    if (email === DEMO_USER.email || users.some((x) => x.email === email)) {
      return { ok: false, err: 'e_exists' };
    }
    const h = await hashPassword(pw);
    const updated = [...users, { name, email, phone, units: [unit], h }];
    LS.set('users', updated);
    const s = { email, name, units: [unit] };
    LS.set('session', s);
    LS.set('unit_' + email, unit);
    setSession(s);
    setUnitCode(unit);
    return { ok: true, s };
  }, []);

  const logout = useCallback(() => {
    LS.del('session');
    setSession(null);
  }, []);

  const activeUnit = DEMO_UNITS[unitCode] || DEMO_UNITS[UNIT_KEYS[0]];
  const nextUnitCode = UNIT_KEYS[(UNIT_KEYS.indexOf(activeUnit.code) + 1) % UNIT_KEYS.length];

  const switchUnit = useCallback(() => {
    if (!session) return;
    LS.set('unit_' + session.email, nextUnitCode);
    setUnitCode(nextUnitCode);
  }, [session, nextUnitCode]);

  const value = useMemo(
    () => ({
      session,
      isAuthenticated: !!session,
      login,
      register,
      logout,
      activeUnit,
      nextUnitCode,
      switchUnit,
    }),
    [session, login, register, logout, activeUnit, nextUnitCode, switchUnit]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
