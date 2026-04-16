'use client';

import { useState, FormEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function UpdatePasswordPage() {
  const router = useRouter();
  const supabase = createClient();

  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Check if we have a session (user is authenticated via the password reset link)
  useEffect(() => {
    const initSession = async () => {
      // 1. Support PKCE flow by exchanging code if present
      const url = new URL(window.location.href);
      const code = url.searchParams.get('code');

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        // Remove code from URL to prevent trying to exchange it again
        url.searchParams.delete('code');
        window.history.replaceState({}, document.title, url.toString());
      }

      // 2. Check for session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setErrorMsg('Invalid or expired reset link. Please request a new one from the login page.');
      }
    };

    initSession();
  }, [supabase]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      setLoading(false);
      return;
    }

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setErrorMsg(error.message);
    } else {
      setSuccessMsg('Password successfully updated! Redirecting to login...');
      setTimeout(() => {
        router.push('/');
      }, 3000);
    }
    setLoading(false);
  };

  return (
    <div className="login-wrapper">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="login-card__logo">dV</div>
        <h1>Update Password</h1>
        <p>Enter your new password below</p>

        {errorMsg && (
          <div style={{ color: 'var(--danger)', fontSize: '13px', background: 'rgba(239, 68, 68, 0.1)', padding: '10px', borderRadius: '6px', marginBottom: '16px', textAlign: 'center' }}>
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div style={{ color: '#10b981', fontSize: '13px', background: 'rgba(16, 185, 129, 0.1)', padding: '10px', borderRadius: '6px', marginBottom: '16px', textAlign: 'center' }}>
            {successMsg}
          </div>
        )}

        <div className="login-card__field">
          <label htmlFor="password">New Password</label>
          <input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button className="login-card__btn" type="submit" disabled={loading || !!successMsg}>
          {loading ? 'Updating…' : 'Update Password'}
        </button>
        
        <div className="login-card__footer" style={{ marginTop: '16px' }}>
          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/'); }}>Back to Login</a>
        </div>
      </form>
    </div>
  );
}
