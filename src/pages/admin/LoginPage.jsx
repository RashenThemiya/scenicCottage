import { copy } from "@/data/content/pages/admin/LoginPageData.js";
import { apiRequest } from "@/services/frontendApi";
import { useState } from "react";
import { useRouter } from "@/lib/navigation";
import { googleScriptEnabled } from '@/config/googleScript';
import { integrationCopy } from '@/data/integration';
import { useLocation } from 'react-router-dom';
export default function AdminLogin() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const router = useRouter();
    const location = useLocation();
    const [submitting, setSubmitting] = useState(false);
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);
        try {
        const res = await apiRequest("/api/admins/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
        });
        const data = await res.json();
        if (res.ok) {
            const returnTo = location.state?.returnTo;
            router.replace(typeof returnTo === 'string' && returnTo.startsWith('/admin/') && returnTo !== '/admin/login' ? returnTo : '/admin/dashboard');
        }
        else {
            setError(data.error);
        }
        } catch { setError(integrationCopy.sessionError); }
        finally { setSubmitting(false); }
    };
    return (<div className="flex justify-center items-center h-screen">
      <form onSubmit={handleSubmit} className="p-6 shadow-md rounded-md w-96">
        <h2 className="text-2xl font-bold mb-4">{copy.admin_login}</h2>
        <p className="text-sm text-gray-600 mb-4">{googleScriptEnabled ? integrationCopy.signInHelp : copy.administrator_signin_is_pending_google_apps}</p>
        {error && <p className="text-red-500 mb-2">{error}</p>}
        <input type="text" autoComplete="username" required placeholder={copy.username} value={username} onChange={(e) => setUsername(e.target.value)} className="border p-2 w-full mb-4 rounded"/>
        <input type="password" autoComplete="current-password" required placeholder={copy.password} value={password} onChange={(e) => setPassword(e.target.value)} className="border p-2 w-full mb-4 rounded"/>
        <button type="submit" disabled={submitting} className="bg-blue-500 text-white p-2 w-full rounded disabled:opacity-50">{submitting ? integrationCopy.signingIn : copy.login}</button>
        {!googleScriptEnabled && <button type="button" onClick={() => router.push("/admin/dashboard")} className="border p-2 mt-3 w-full rounded">{copy.open_dashboard_preview}</button>}
      </form>
    </div>);
}
