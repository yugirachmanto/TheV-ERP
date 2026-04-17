'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { User, Lock, ArrowRight } from 'lucide-react';
import { SmokeyBackground } from '@/components/SmokeyBackground';
import styles from '@/components/auth.module.css';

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
      setErrorMsg('Please enter your email above to reset password.');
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
    <div className={styles.wrapper}>
      <SmokeyBackground color="#101538" />
      
      <div className={styles.container}>
        <div className={styles.title}>Welcome Back</div>
        <p className={styles.subtitle}>Sign in to continue</p>
        
        {errorMsg && <div className={styles.alertError}>{errorMsg}</div>}
        {successMsg && <div className={styles.alertSuccess}>{successMsg}</div>}

        <form className={styles.form} onSubmit={handleSubmit}>
          {/* Email Input */}
          <div className={styles.inputGroup}>
            <input
              type="email"
              id="email"
              className={styles.input}
              placeholder=" "
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <label htmlFor="email" className={styles.label}>
              <User size={16} className={styles.icon} />
              Email Address
            </label>
          </div>
          
          {/* Password Input */}
          <div className={styles.inputGroup}>
            <input
              type="password"
              id="password"
              className={styles.input}
              placeholder=" "
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <label htmlFor="password" className={styles.label}>
              <Lock size={16} className={styles.icon} />
              Password
            </label>
          </div>

          <div className={styles.forgotPassword}>
             <Link href="/" className={styles.footerLink} style={{ fontWeight: 'normal', fontSize: '0.75rem' }}>← Home</Link>
             <a href="#" onClick={handleResetPassword}>Forgot Password?</a>
          </div>
          
          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? 'Processing...' : 'Sign In'}
            {!loading && <ArrowRight className={styles.arrowIcon} />}
          </button>

          {/* Google Login removed as requested */}

        </form>
         <p className={styles.footerText}>
          Don&apos;t have an account? <Link href="/register" className={styles.footerLink}>Sign Up</Link>
        </p>
      </div>
    </div>
  );
}
