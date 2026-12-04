import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import { AuthContext } from './AuthContext.js';
import WakeUp from './WakeUp.jsx';

const KEY = 'ct_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(KEY)));
  const [awake, setAwake] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = useCallback(() => setAwake(true), []);

  useEffect(() => {
    const token = localStorage.getItem(KEY);
    if (!awake || !token) return;
    api('/auth/me', { token })
      .then((data) => {
        setUser(data.user);
        setLoading(false);
      })
      .catch((err) => {
        // Only drop the token if the server rejected it; network errors
        // (e.g. a cancelled request on reload) must keep the session.
        if (err.status === 401) {
          localStorage.removeItem(KEY);
          setLoading(false);
        } else {
          setFailed(true);
        }
      });
  }, [awake]);

  const login = useCallback((token, nextUser) => {
    localStorage.setItem(KEY, token);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(KEY);
    setUser(null);
  }, []);

  const getToken = useCallback(() => localStorage.getItem(KEY), []);

  const value = useMemo(
    () => ({ user, loading, login, logout, updateUser: setUser, getToken }),
    [user, loading, login, logout, getToken]
  );

  return (
    <AuthContext.Provider value={value}>
      {awake && !loading ? children : <WakeUp onReady={ready} failed={failed} />}
    </AuthContext.Provider>
  );
}