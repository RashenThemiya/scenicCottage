import { useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { googleScriptEnabled } from '@/config/googleScript';
import { getAdminSession, sessionEvent } from '@/services/adminSession';
import { apiRequest } from '@/services/frontendApi';
import { integrationCopy } from '@/data/integration';

export default function RequireAdmin() {
  const location = useLocation();
  const [status, setStatus] = useState('checking');
  useEffect(() => {
    if (!googleScriptEnabled) return;
    let active = true;
    const changed = () => { if (!getAdminSession()) setStatus('unauthorized'); };
    window.addEventListener(sessionEvent, changed);
    if (!getAdminSession()) setStatus('unauthorized');
    else {
      setStatus('checking');
      apiRequest('/api/admins/session').then(response => {
        if (active) setStatus(response.ok ? 'authenticated' : response.status === 401 ? 'unauthorized' : 'error');
      });
    }
    return () => { active = false; window.removeEventListener(sessionEvent, changed); };
  }, [location.pathname]);
  if (!googleScriptEnabled) return <Outlet />;
  if (status === 'unauthorized') return <Navigate to="/admin/login" replace state={{ returnTo: location.pathname }} />;
  if (status === 'checking') return <div className="min-h-screen grid place-items-center" role="status">{integrationCopy.checkingSession}</div>;
  if (status === 'error') return <div className="min-h-screen grid place-items-center p-6"><div><p>{integrationCopy.sessionError}</p><Link to="/admin/login" className="underline">{integrationCopy.signInHelp}</Link></div></div>;
  return <Outlet />;
}
