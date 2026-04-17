'use client';

import { useState, FormEvent, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { SmokeyBackground } from '@/components/SmokeyBackground';
import authStyles from '@/components/auth.module.css';

type PlanTier = 'free' | 'pro';

export default function RegisterPage() {
  const supabase = createClient();

  // Navigation state
  const [step, setStep] = useState(1);

  // Form State
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    company: '',
    size: '',
    industry: ''
  });
  const [plan, setPlan] = useState<PlanTier>('free');
  const [selectedMods, setSelectedMods] = useState<string[]>(['finance']);
  
  // Submission validation limits
  const MAX_FREE_MODS = 2;
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Handle Input Changes
  const handleInput = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  // --- Step logic ---
  const goNext = () => {
    if (step === 1) {
        if (!formData.firstName || !formData.email || !formData.password || formData.password.length < 8) {
            setErrorMsg('Please complete required fields & use an 8+ character password');
            return;
        }
    }
    setErrorMsg('');
    setStep(s => s + 1);
  };
  const goBack = () => {
    setErrorMsg('');
    setStep(s => Math.max(1, s - 1));
  };

  // --- Plan selection ---
  const selectPlan = (p: PlanTier) => {
    setPlan(p);
    // If switching back to free, trim modules
    if (p === 'free') {
        const freeModsOnly = selectedMods.filter(m => m === 'finance' || m === 'hr');
        setSelectedMods(freeModsOnly.length ? freeModsOnly : ['finance']);
    } else {
        // If pro, they implicitly get everything unlocked, but we can leave selectedMods as is, or select all
        setSelectedMods(['finance', 'hr', 'inventory', 'crm', 'procurement', 'projects', 'analytics', 'assets', 'docs']);
    }
  };

  // --- Module toggle ---
  const toggleMod = (mod: string, isFreeOnly: boolean) => {
    if (plan === 'free' && !isFreeOnly) return; // Locked

    if (selectedMods.includes(mod)) {
        if (selectedMods.length <= 1) return; // Keep at least one
        setSelectedMods(selectedMods.filter(m => m !== mod));
    } else {
        if (plan === 'free' && selectedMods.length >= MAX_FREE_MODS) return;
        setSelectedMods([...selectedMods, mod]);
    }
  };

  // --- Final Launch ---
  const handleLaunch = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            email: formData.email,
            password: formData.password,
            fullName: `${formData.firstName} ${formData.lastName}`.trim(),
            company: formData.company,
            size: formData.size,
            industry: formData.industry,
            plan,
            modules: selectedMods
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setErrorMsg(data.error || 'Failed to register account');
        setLoading(false);
      } else {
        // Log in immediately
        const { error: signInError } = await supabase.auth.signInWithPassword({ 
            email: formData.email, 
            password: formData.password 
        });
        
        if (signInError) {
           setErrorMsg('Account created, but automatic login failed. Please sign in manually.');
           setLoading(false);
        } else {
           window.location.href = '/dashboard';
        }
      }
    } catch (e) {
      console.error(e);
      setErrorMsg('An unexpected network error occurred.');
      setLoading(false);
    }
  };

  // Utilities
  const trialEndDate = new Date();
  trialEndDate.setDate(trialEndDate.getDate() + 14);

  return (
    <div className={`${authStyles.wrapper} onboard-page`} style={{ minHeight: '100vh', padding: '2rem 1rem', background: 'transparent' }}>
      <SmokeyBackground color="#101538" />
      <div 
        className="card" 
        style={{ 
          position: 'relative', 
          zIndex: 10, 
          backdropFilter: 'blur(24px)', 
          background: 'rgba(255, 255, 255, 0.05)', 
          borderRadius: '1.5rem', 
          border: '1px solid rgba(255,255,255,0.15)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
        }}
      >
        <div className="badge">
            <span className="badge-dot"></span> ERP SYSTEM — ONBOARDING
        </div>

        <div className="progress">
          {[1,2,3,4].map(idx => (
             <div key={idx} className={`pip ${idx < step ? 'done' : idx === step ? 'active' : ''}`} />
          ))}
        </div>

        {errorMsg && (
          <div style={{ color: 'var(--danger)', fontSize: '13px', background: 'rgba(239,68,68,0.1)', padding: '10px', borderRadius: '6px', marginBottom: '16px', textAlign: 'center' }}>
            {errorMsg}
          </div>
        )}

        {/* ── STEP 1: Account ── */}
        {step === 1 && (
            <div className="screen active">
                <h2>Create your account</h2>
                <p className="sub">Step 1 of 4 — Who&apos;s setting this up?</p>

                <div className="form-grid">
                    <div>
                        <label>First name *</label>
                        <input type="text" id="firstName" value={formData.firstName} onChange={handleInput} placeholder="Alex" />
                    </div>
                    <div>
                        <label>Last name</label>
                        <input type="text" id="lastName" value={formData.lastName} onChange={handleInput} placeholder="Morgan" />
                    </div>
                    <div className="form-full">
                        <label>Work email *</label>
                        <input type="email" id="email" value={formData.email} onChange={handleInput} placeholder="alex@company.com" />
                    </div>
                    <div className="form-full">
                        <label>Password *</label>
                        <input type="password" id="password" value={formData.password} onChange={handleInput} placeholder="Min. 8 characters" />
                    </div>
                    <div>
                        <label>Company name</label>
                        <input type="text" id="company" value={formData.company} onChange={handleInput} placeholder="Acme Corp" />
                    </div>
                    <div>
                        <label>Company size</label>
                        <select id="size" value={formData.size} onChange={handleInput}>
                            <option value="">Select size</option>
                            <option>1–10 employees</option>
                            <option>11–50 employees</option>
                            <option>51–200 employees</option>
                            <option>200+ employees</option>
                        </select>
                    </div>
                    <div className="form-full">
                        <label>Industry</label>
                        <select id="industry" value={formData.industry} onChange={handleInput}>
                            <option value="">Select industry</option>
                            <option>Manufacturing</option>
                            <option>Retail & E-commerce</option>
                            <option>Professional Services</option>
                            <option>Healthcare</option>
                            <option>Logistics & Supply Chain</option>
                            <option>Technology</option>
                            <option>Other</option>
                        </select>
                    </div>
                </div>

                <div className="btn-row" style={{ gridTemplateColumns: 'min-content 1fr', alignItems: 'center' }}>
                     <Link href="/login" style={{ color: 'var(--text-muted)', fontSize: '13px', textDecoration: 'none', whiteSpace: 'nowrap', paddingRight: '16px' }}>Sign in instead</Link>
                     <button className="ob-btn ob-btn-primary" onClick={goNext}>Continue →</button>
                </div>
            </div>
        )}

        {/* ── STEP 2: Plan ── */}
        {step === 2 && (
            <div className="screen active">
                <h2>Choose your plan</h2>
                <p className="sub">Step 2 of 4 — Start free, upgrade anytime</p>

                <div className="trial-banner">
                    <span className="trial-icon">⏱</span>
                    <div className="trial-text">
                        <strong>14-day full trial on all plans.</strong> No credit card required.
                        Every plan starts with complete Pro access — your account auto-configures to your chosen tier when the trial ends.
                    </div>
                </div>

                <div className="plan-grid">
                    <div className={`plan-card ${plan === 'free' ? 'selected' : ''}`} onClick={() => selectPlan('free')}>
                        <div className="plan-label">Starter</div>
                        <div className="plan-price">$0 <span>/mo</span></div>
                        <div className="plan-desc">2 modules, 500 records/month, 1 seat. After trial ends.</div>
                        <div className="feat-list">
                            <div className="feat-item"><span className="feat-dot"></span>2 modules</div>
                            <div className="feat-item"><span className="feat-dot"></span>500 records / month</div>
                            <div className="feat-item"><span className="feat-dot"></span>1 user seat</div>
                            <div className="feat-item off"><span className="feat-dot off"></span>No API access</div>
                            <div className="feat-item off"><span className="feat-dot off"></span>No custom reports</div>
                        </div>
                    </div>

                    <div className={`plan-card ${plan === 'pro' ? 'selected pro' : ''}`} onClick={() => selectPlan('pro')}>
                        <div className="rec-tag">RECOMMENDED</div>
                        <div className="plan-label" style={{ color: 'var(--accent-gold)' }}>Pro</div>
                        <div className="plan-price" style={{ color: 'var(--accent-gold)' }}>$49 <span>/mo</span></div>
                        <div className="plan-desc">All 9 modules, unlimited records, 25 seats. After trial ends.</div>
                        <div className="feat-list">
                            <div className="feat-item"><span className="feat-dot"></span>All 9 modules</div>
                            <div className="feat-item"><span className="feat-dot"></span>Unlimited records</div>
                            <div className="feat-item"><span className="feat-dot"></span>Up to 25 seats</div>
                            <div className="feat-item"><span className="feat-dot"></span>Full API access</div>
                            <div className="feat-item"><span className="feat-dot"></span>Custom reporting</div>
                        </div>
                    </div>
                </div>

                <div className="btn-row">
                    <button className="ob-btn ob-btn-ghost" onClick={goBack}>← Back</button>
                    <button className={`ob-btn ob-btn-primary ${plan === 'pro' ? 'gold' : ''}`} onClick={goNext}>
                        {plan === 'pro' ? 'Start Pro trial →' : 'Start 14-day trial →'}
                    </button>
                </div>
            </div>
        )}

        {/* ── STEP 3: Modules ── */}
        {step === 3 && (
            <div className="screen active">
                <h2>Select your modules</h2>
                <p className="sub">
                    {plan === 'pro' ? 'Step 3 of 4 — All modules active during your Pro trial' : 'Step 3 of 4 — Pick up to 2 for your Starter plan'}
                </p>

                <div className="module-grid">
                    {[
                        { id: 'finance', icon: '💰', name: 'Finance', free: true },
                        { id: 'hr', icon: '👥', name: 'HR & Payroll', free: true },
                        { id: 'inventory', icon: '📦', name: 'Inventory', free: false },
                        { id: 'crm', icon: '🤝', name: 'CRM', free: false },
                        { id: 'procurement', icon: '🛒', name: 'Procurement', free: false },
                        { id: 'projects', icon: '📋', name: 'Projects', free: false },
                        { id: 'analytics', icon: '📊', name: 'Analytics', free: false },
                        { id: 'assets', icon: '🏭', name: 'Asset Mgmt', free: false },
                        { id: 'docs', icon: '📄', name: 'Documents', free: false },
                    ].map(mod => {
                        const isLocked = plan === 'free' && !mod.free;
                        const isSelected = selectedMods.includes(mod.id) || plan === 'pro';
                        return (
                            <div 
                                key={mod.id}
                                className={`mod-card ${isSelected ? 'selected' : ''} ${isLocked ? 'locked' : ''}`}
                                onClick={() => !isLocked && toggleMod(mod.id, mod.free)}
                            >
                                <div className="mod-icon">{mod.icon}</div>
                                <div className="mod-name">{mod.name}</div>
                                <div className={`mod-tag ${plan === 'pro' && !mod.free ? 'trial' : mod.free ? 'free' : 'pro'}`}>
                                    {plan === 'pro' && !mod.free ? 'TRIAL' : mod.free ? 'FREE' : 'PRO'}
                                </div>
                            </div>
                        )
                    })}
                </div>

                {plan === 'free' && (
                    <div className="lock-note">
                        <span>⚡</span> Upgrade to Pro to unlock all 9 modules
                    </div>
                )}

                <div className="btn-row">
                    <button className="ob-btn ob-btn-ghost" onClick={goBack}>← Back</button>
                    <button className={`ob-btn ob-btn-primary ${plan === 'pro' ? 'gold' : ''}`} onClick={goNext}>Set up workspace →</button>
                </div>
            </div>
        )}

        {/* ── STEP 4: Done ── */}
        {step === 4 && (
            <div className="screen active">
                <div className="done-top">
                    <div className="check-ring">✓</div>
                    <h2>You&apos;re in.</h2>
                    <p className="sub" style={{ marginBottom: 0 }}>Your 14-day trial starts now. Explore everything — no limits.</p>
                </div>

                <div className="summary-grid">
                    <div className="summary-card">
                        <div className="summary-lbl">Plan</div>
                        <div className="summary-val">{plan === 'pro' ? 'Pro (Trial)' : 'Starter (Trial)'}</div>
                    </div>
                    <div className="summary-card">
                        <div className="summary-lbl">Trial ends</div>
                        <div className="summary-val">{trialEndDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                    </div>
                    <div className="summary-card">
                        <div className="summary-lbl">Modules active</div>
                        <div className="summary-val">{plan === 'pro' ? '9 of 9' : `${selectedMods.length} of 9`}</div>
                    </div>
                    <div className="summary-card">
                        <div className="summary-lbl">Seats</div>
                        <div className="summary-val">{plan === 'pro' ? '1 / 25' : '1 / 1'}</div>
                    </div>
                </div>

                <div className="trial-bar-wrap">
                    <div className="trial-bar-fill" style={{ width: '100%' }} />
                </div>
                <p className="trial-hint">14 days remaining in trial</p>

                <button 
                  className={`ob-btn ob-btn-primary ${plan === 'pro' ? 'gold' : ''}`} 
                  onClick={handleLaunch}
                  disabled={loading}
                >
                    {loading ? 'Provisioning Account...' : 'Launch dashboard →'}
                </button>
            </div>
        )}

      </div>
    </div>
  );
}
