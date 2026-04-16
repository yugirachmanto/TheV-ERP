'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setErrorMsg(error.message);
      setLoading(false);
    } else {
      router.push('/dashboard');
    }
  };

  const handleResetPassword = async (e: React.MouseEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email) {
      setErrorMsg('Please enter your email address above to reset your password.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/update-password`,
    });

    if (error) {
      setErrorMsg(error.message);
    } else {
      setSuccessMsg('Password reset link sent! Check your email.');
    }
    setLoading(false);
  };

  return (
    <div className="login-wrapper">
      <form className="login-card" onSubmit={handleSubmit}>
        <Link href="/" className="login-card__logo" style={{ textDecoration: 'none' }}>dV</Link>
        <h1>Welcome Back</h1>
        <p>Sign in to d&apos;Virtue ERP</p>

        {errorMsg && (
          <div style={{ color: 'var(--danger)', fontSize: '13px', background: 'rgba(239,68,68,0.1)', padding: '10px', borderRadius: '6px', marginBottom: '16px', textAlign: 'center' }}>
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div style={{ color: '#10b981', fontSize: '13px', background: 'rgba(16,185,129,0.1)', padding: '10px', borderRadius: '6px', marginBottom: '16px', textAlign: 'center' }}>
            {successMsg}
          </div>
        )}

        <div className="login-card__field">
          <label htmlFor="email">Email Address</label>
          <input id="email" type="email" placeholder="admin@virtue.co.id" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>

        <div className="login-card__field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>

        <button className="login-card__btn" type="submit" disabled={loading}>
          {loading ? 'Processing…' : 'Sign In'}
        </button>

        <div className="login-card__footer">
          Forgot your password? <a href="#" onClick={handleResetPassword}>Reset it here</a>
        </div>
        <div className="login-card__footer" style={{ marginTop: '8px' }}>
          No account yet? <Link href="/register">Create one →</Link>
        </div>
      </form>
    </div>
  );
}
