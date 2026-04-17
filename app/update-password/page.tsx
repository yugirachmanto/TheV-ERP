'use client';

import { useState, FormEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function UpdatePasswordPage() {
  const router = useRouter();
  const supabase = createClient();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Check if we have a session (user is authenticated via the invitation/reset link)
  useEffect(() => {
    const initSession = async () => {
      // 1. Support PKCE flow by exchanging code if present
      const url = new URL(window.location.href);
      const code = url.searchParams.get('code');

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setErrorMsg('Invalid or expired link. Please ask your admin to resend the invitation.');
          return;
        }
        // Remove code from URL to prevent trying to exchange it again
        url.searchParams.delete('code');
        window.history.replaceState({}, document.title, url.toString());
      }

      // 2. Check for session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setErrorMsg('No active session. Please use the link from your invitation email, or ask your admin to resend it.');
      } else {
        setReady(true);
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

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      setLoading(false);
      return;
    }

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setErrorMsg(error.message);
    } else {
      // Mark user as active in profiles
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Use a fetch call to let the server handle the profile update
        await fetch('/api/admin/activate-user', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user.id }),
        });
      }

      setSuccessMsg('Password set successfully! Redirecting to dashboard...');
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
    }
    setLoading(false);
  };

  return (
    <div className="login-wrapper">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="login-card__logo">dV</div>
        <h1>Set Your Password</h1>
        <p>Welcome to d&apos;Virtue ERP! Create a password to complete your account setup.</p>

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
            disabled={!ready}
          />
        </div>

        <div className="login-card__field">
          <label htmlFor="confirm-password">Confirm Password</label>
          <input
            id="confirm-password"
            type="password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            disabled={!ready}
          />
        </div>

        <button className="login-card__btn" type="submit" disabled={loading || !!successMsg || !ready}>
          {loading ? 'Setting up…' : 'Set Password & Continue'}
        </button>
        
        <div className="login-card__footer" style={{ marginTop: '16px' }}>
          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/login'); }}>Already have a password? Sign in</a>
        </div>
      </form>
    </div>
  );
}
