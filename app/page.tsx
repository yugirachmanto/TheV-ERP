'use client';

import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import * as THREE from 'three';
import { useTheme } from '@/components/ThemeProvider';

type DottedSurfaceProps = Omit<React.ComponentProps<'div'>, 'ref'>;

function DottedSurface({ className, ...props }: DottedSurfaceProps) {
	const { theme } = useTheme();

	const containerRef = useRef<HTMLDivElement>(null);
	const sceneRef = useRef<{
		scene: THREE.Scene;
		camera: THREE.PerspectiveCamera;
		renderer: THREE.WebGLRenderer;
		particles: THREE.Points[];
		animationId: number;
		count: number;
	} | null>(null);

	useEffect(() => {
		if (!containerRef.current) return;

		const SEPARATION = 150;
		const AMOUNTX = 40;
		const AMOUNTY = 60;

		// Scene setup
		const scene = new THREE.Scene();
		scene.fog = new THREE.Fog(0xffffff, 2000, 10000);

		const camera = new THREE.PerspectiveCamera(
			60,
			window.innerWidth / window.innerHeight,
			1,
			10000,
		);
		camera.position.set(0, 355, 1220);

		const renderer = new THREE.WebGLRenderer({
			alpha: true,
			antialias: true,
		});
		renderer.setPixelRatio(window.devicePixelRatio);
		renderer.setSize(window.innerWidth, window.innerHeight);
		renderer.setClearColor(scene.fog.color, 0);

		containerRef.current.appendChild(renderer.domElement);

		// Create particles
		const particles: THREE.Points[] = [];
		const positions: number[] = [];
		const colors: number[] = [];

		// Create geometry for all particles
		const geometry = new THREE.BufferGeometry();

		for (let ix = 0; ix < AMOUNTX; ix++) {
			for (let iy = 0; iy < AMOUNTY; iy++) {
				const x = ix * SEPARATION - (AMOUNTX * SEPARATION) / 2;
				const y = 0; // Will be animated
				const z = iy * SEPARATION - (AMOUNTY * SEPARATION) / 2;

				positions.push(x, y, z);
				
                // The landing page is always a dark, space-like background.
                // We'll use bright, glowing colors. Using normalized [0, 1] for WebGL.
                // Creating a mix of white and brand purple: #7c3aed
                if ((ix + iy) % 3 === 0) {
                    colors.push(0.48, 0.22, 0.93); // Purple accent
                } else {
                    colors.push(0.85, 0.85, 1.0); // Bright off-white/blue
                }
			}
		}

		geometry.setAttribute(
			'position',
			new THREE.Float32BufferAttribute(positions, 3),
		);
		geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

		// Create material
		const material = new THREE.PointsMaterial({
			size: 8,
			vertexColors: true,
			transparent: true,
			opacity: 0.8,
			sizeAttenuation: true,
		});

		// Create points object
		const points = new THREE.Points(geometry, material);
		scene.add(points);

		let count = 0;
		let animationId: number;

		// Animation function
		const animate = () => {
			animationId = requestAnimationFrame(animate);

			const positionAttribute = geometry.attributes.position;
			const positions = positionAttribute.array as Float32Array;

			let i = 0;
			for (let ix = 0; ix < AMOUNTX; ix++) {
				for (let iy = 0; iy < AMOUNTY; iy++) {
					const index = i * 3;

					// Animate Y position with sine waves
					positions[index + 1] =
						Math.sin((ix + count) * 0.3) * 50 +
						Math.sin((iy + count) * 0.5) * 50;

					i++;
				}
			}

			positionAttribute.needsUpdate = true;

			renderer.render(scene, camera);
			count += 0.1;
		};

		// Handle window resize
		const handleResize = () => {
			camera.aspect = window.innerWidth / window.innerHeight;
			camera.updateProjectionMatrix();
			renderer.setSize(window.innerWidth, window.innerHeight);
		};

		window.addEventListener('resize', handleResize);

		// Start animation
		animate();

		// Store references
		sceneRef.current = {
			scene,
			camera,
			renderer,
			particles: [points],
			animationId,
			count,
		};

		// Cleanup function
		return () => {
			window.removeEventListener('resize', handleResize);

			if (sceneRef.current) {
				cancelAnimationFrame(sceneRef.current.animationId);

				// Clean up Three.js objects
				sceneRef.current.scene.traverse((object) => {
					if (object instanceof THREE.Points) {
						object.geometry.dispose();
						if (Array.isArray(object.material)) {
							object.material.forEach((material) => material.dispose());
						} else {
							object.material.dispose();
						}
					}
				});

				sceneRef.current.renderer.dispose();

				if (containerRef.current && sceneRef.current.renderer.domElement) {
					containerRef.current.removeChild(
						sceneRef.current.renderer.domElement,
					);
				}
			}
		};
	}, [theme]);

	return (
		<div
			ref={containerRef}
			style={{ pointerEvents: 'none', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 }}
			className={className}
			{...props}
		/>
	);
}

export function BackgroundPaths({
    title = "Background Paths",
}: {
    title?: string;
}) {
    const words = title.split(" ");

    return (
        <div className="hero">
            <DottedSurface />

            <div style={{ position: 'relative', zIndex: 10, maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 2 }}
                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%' }}
                >
                    <div className="hero__eyebrow">
                        <span className="hero__eyebrow-dot" />
                        Enterprise Resource Planning
                    </div>

                    <h1 className="hero__title" style={{ marginTop: '24px' }}>
                        {words.map((word, wordIndex) => (
                            <span
                                key={wordIndex}
                                style={{ display: 'inline-block', marginRight: wordIndex === words.length - 1 ? 0 : '16px' }}
                            >
                                {word.split("").map((letter, letterIndex) => (
                                    <motion.span
                                        key={`${wordIndex}-${letterIndex}`}
                                        initial={{ y: 100, opacity: 0 }}
                                        animate={{ y: 0, opacity: 1 }}
                                        transition={{
                                            delay:
                                                wordIndex * 0.1 +
                                                letterIndex * 0.03,
                                            type: "spring",
                                            stiffness: 150,
                                            damping: 25,
                                        }}
                                        className="hero__title-gradient"
                                        style={{ display: 'inline-block' }}
                                    >
                                        {letter}
                                    </motion.span>
                                ))}
                            </span>
                        ))}
                    </h1>

                    <p className="hero__subtitle">
                        Unify your Finance, Manufacturing, Procurement and Sales in one
                        beautifully integrated platform — built for speed, compliance, and scale.
                    </p>

                    <div className="hero__actions">
                        <Link href="/register" className="hero__cta-primary">
                            <span>Discover Excellence</span>
                            <span style={{ marginLeft: '8px' }}>→</span>
                        </Link>
                        <Link href="/login" className="hero__cta-secondary">
                            Sign In to Dashboard
                        </Link>
                    </div>

                    <div className="hero__stat-strip" style={{ marginTop: '64px' }}>
                        <div className="hero__stat"><span className="hero__stat-value">16+</span><span className="hero__stat-label">Core Modules</span></div>
                        <div className="hero__stat"><span className="hero__stat-value">100%</span><span className="hero__stat-label">Double-Entry GL</span></div>
                        <div className="hero__stat"><span className="hero__stat-value">Real-Time</span><span className="hero__stat-label">Financial Data</span></div>
                        <div className="hero__stat"><span className="hero__stat-value">Role-Based</span><span className="hero__stat-label">Access Control</span></div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}

const features = [
    {
        icon: '📊',
        title: 'General Ledger',
        body: 'Automated double-entry journal entries, real-time trial balance, and enforced debit/credit balance rules — no manual reconciliation needed.',
        tagline: 'Complete financial visibility, in real time.',
        highlights: [
            'Chart of Accounts with hierarchical categories (Asset, Liability, Equity, Revenue, Expense)',
            'Every journal entry is validated for debit = credit before posting',
            'Automated entries triggered by manufacturing and procurement events',
            'Full audit trail — every line item is timestamped and user-attributed',
            'Real-time trial balance and ledger summary dashboards',
        ],
        badge: 'Finance',
        badgeColor: '#7c3aed',
    },
    {
        icon: '🏭',
        title: 'Manufacturing Control',
        body: 'Full work order lifecycle from BOM to finished goods, with automated WIP cost absorption for material, labor, and overhead.',
        tagline: 'From raw material to finished goods, fully automated.',
        highlights: [
            'Bill of Materials (BOM) builder with multi-level component nesting',
            'Work orders with status transitions: Planned → In Progress → Completed',
            'Material issue automatically posts Debit WIP / Credit Raw Materials to GL',
            'Production completion absorbs labor and overhead into finished goods cost',
            'Real-time stock shortage alerts per component before production starts',
        ],
        badge: 'Manufacturing',
        badgeColor: '#b45309',
    },
    {
        icon: '🛒',
        title: 'Smart Procurement',
        body: 'End-to-end purchase order management, multi-vendor tracking, and real-time inventory valuation with FIFO-accurate unit costs.',
        tagline: 'Buy smarter. Track everything.',
        highlights: [
            'Create and manage Purchase Orders with line-item detail and vendor assignment',
            'Vendor registration and profile management with contact records',
            'Inventory catalog with SKU tracking, unit-of-measure, and reorder points',
            'GRN (Goods Receipt Note) workflow updates stock-on-hand on receipt',
            'Cost history per item for accurate financial valuation reporting',
        ],
        badge: 'Procurement',
        badgeColor: '#0e7490',
    },
    {
        icon: '🔐',
        title: 'Role-Based Access',
        body: 'Granular permissions enforced on both frontend and API layers. Admin, Manager, and Staff roles with module-level visibility control.',
        tagline: 'The right data, for the right person.',
        highlights: [
            'Three built-in roles: Super Admin, Manager, Staff — each with distinct permissions',
            'Module-level access control: Finance, Procurement, Manufacturing, HR, and more',
            'Server-side API enforcement prevents unauthorized access even via direct URL',
            'Admin can invite new users and assign roles from the Users & Roles dashboard',
            'Audit log captures all sensitive actions with user identity and timestamp',
        ],
        badge: 'Security',
        badgeColor: '#be123c',
    },
    {
        icon: '📈',
        title: 'Sales & CRM',
        body: 'Create and manage customer orders, track fulfillment status, and link sales pipelines to finance for seamless revenue recognition.',
        tagline: 'Your sales pipeline, meets your balance sheet.',
        highlights: [
            'Sales Order creation with line-item breakdown by product and quantity',
            'Customer management with contact history and order summary',
            'Fulfillment status tracking: Draft → Confirmed → Shipped → Delivered',
            'Revenue recognition triggers: link fulfilled orders to AR journal entries',
            'CRM pipeline view for tracking leads and conversion stages',
        ],
        badge: 'Sales',
        badgeColor: '#047857',
    },
    {
        icon: '🏗️',
        title: 'Project Management',
        body: 'Track project budgets, timelines, and deliverables alongside your operational ERP data — all in one unified platform.',
        tagline: 'Projects and finances, always in sync.',
        highlights: [
            'Project creation with budget allocation and target delivery date',
            'Task board with status tracking and team member assignment',
            'Project discussions module for real-time internal communication',
            'Budget vs actuals tracking linked to GL cost centers',
            'Milestone-based progress reports for stakeholder visibility',
        ],
        badge: 'Projects',
        badgeColor: '#6d28d9',
    },
];

const modules = [
    'Chart of Accounts', 'Journal Entries', 'Accounts Payable', 'Accounts Receivable',
    'Bill of Materials', 'Work Orders', 'Inventory Valuation', 'Purchase Orders',
    'Vendor Management', 'Sales Orders', 'CRM Pipeline', 'HR & Payroll',
    'Asset Management', 'Project Tracking', 'Audit Logs', 'Multi-Role Access',
];

type Feature = typeof features[0];

function FeatureModal({ feature, onClose }: { feature: Feature; onClose: () => void }) {
    // Close on Escape
    useEffect(() => {
        const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [onClose]);

    return (
        <div className="fc-overlay" onClick={onClose} role="dialog" aria-modal="true">
            <div
                className="fc-modal"
                onClick={e => e.stopPropagation()}
                style={{ '--badge-color': feature.badgeColor } as React.CSSProperties}
            >
                {/* Close button */}
                <button className="fc-modal__close" onClick={onClose} aria-label="Close">✕</button>

                {/* Top stripe accent */}
                <div className="fc-modal__stripe" style={{ background: `linear-gradient(90deg, ${feature.badgeColor}, transparent)` }} />

                {/* Header */}
                <div className="fc-modal__header">
                    <div className="fc-modal__icon">{feature.icon}</div>
                    <div>
                        <span className="fc-modal__badge" style={{ color: feature.badgeColor, background: `${feature.badgeColor}22`, border: `1px solid ${feature.badgeColor}44` }}>
                            {feature.badge}
                        </span>
                        <h2 className="fc-modal__title">{feature.title}</h2>
                        <p className="fc-modal__tagline">{feature.tagline}</p>
                    </div>
                </div>

                {/* Divider */}
                <div className="fc-modal__divider" />

                {/* Body */}
                <div className="fc-modal__body">
                    {/* Description */}
                    <div className="fc-modal__section">
                        <p className="fc-modal__desc">{feature.body}</p>
                    </div>

                    {/* Highlights */}
                    <div className="fc-modal__section">
                        <p className="fc-modal__section-label">What&apos;s included</p>
                        <ul className="fc-modal__list">
                            {feature.highlights.map((h, i) => (
                                <li key={i} className="fc-modal__list-item">
                                    <span className="fc-modal__check" style={{ color: feature.badgeColor, borderColor: `${feature.badgeColor}66`, background: `${feature.badgeColor}18` }}>✓</span>
                                    <span>{h}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* Footer CTA */}
                <div className="fc-modal__footer">
                    <Link href="/register" className="hero__cta-primary" style={{ fontSize: '14px', padding: '11px 26px' }}>
                        Get Started with {feature.title} →
                    </Link>
                    <button className="hero__cta-secondary" onClick={onClose} style={{ fontSize: '14px', padding: '11px 20px', border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', cursor: 'pointer', fontFamily: 'inherit' }}>
                        Back
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function LandingPage() {
    const [activeFeature, setActiveFeature] = useState<Feature | null>(null);

    // Prevent body scroll when modal is open
    useEffect(() => {
        document.body.style.overflow = activeFeature ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [activeFeature]);

    return (
        <div className="landing-page">
            {/* Feature Modal */}
            {activeFeature && (
                <FeatureModal feature={activeFeature} onClose={() => setActiveFeature(null)} />
            )}

            {/* Navbar */}
            <nav className="landing-nav">
                <Link href="/" className="landing-nav__brand">
                    <div className="landing-nav__logo">dV</div>
                    <span className="landing-nav__name">d&apos;Virtue ERP</span>
                </Link>
                <div className="landing-nav__actions">
                    <Link href="/login" className="landing-btn-ghost">Sign In</Link>
                    <Link href="/register" className="landing-btn-primary">Get Started</Link>
                </div>
            </nav>

            {/* Animated Hero */}
            <BackgroundPaths title="Intelligent ERP" />

            {/* Features Grid */}
            <section className="features-section">
                <div className="features-section__header">
                    <span className="features-section__label">Core Capabilities</span>
                    <h2 className="features-section__title">Everything your business needs</h2>
                    <p className="features-section__sub">
                        From raw material to finished goods, from purchase order to general ledger — every process is connected.
                    </p>
                    <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.3)', marginTop: '12px' }}>
                        Click any card to explore the feature ↗
                    </p>
                </div>

                <div className="feature-grid">
                    {features.map((f) => (
                        <button
                            key={f.title}
                            className="feature-card feature-card--clickable"
                            onClick={() => setActiveFeature(f)}
                            aria-label={`Learn more about ${f.title}`}
                        >
                            <div className="feature-card__icon">{f.icon}</div>
                            <h3 className="feature-card__title">{f.title}</h3>
                            <p className="feature-card__body">{f.body}</p>
                            <div className="feature-card__cta-hint">
                                Learn more ↗
                            </div>
                        </button>
                    ))}
                </div>
            </section>

            {/* All Modules Strip */}
            <section className="modules-section">
                <div className="modules-inner">
                    <span className="features-section__label">Full Module Coverage</span>
                    <h2 className="features-section__title" style={{ marginBottom: '8px' }}>One platform, fully integrated</h2>
                    <p className="features-section__sub">No disconnected spreadsheets. No double data entry.</p>
                    <div className="module-pill-grid">
                        {modules.map((m) => (
                            <div key={m} className="module-pill">
                                <span className="module-pill__dot" />
                                {m}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Banner */}
            <section className="cta-banner">
                <h2 className="cta-banner__title">Ready to get started?</h2>
                <p className="cta-banner__sub">Create your account in seconds. No credit card required.</p>
                <div className="cta-banner__actions">
                    <Link href="/register" className="hero__cta-primary">Create Free Account →</Link>
                    <Link href="/login" className="hero__cta-secondary">Already have an account</Link>
                </div>
            </section>

            {/* Footer */}
            <footer className="landing-footer">
                <span className="landing-footer__copy">© {new Date().getFullYear()} d&apos;Virtue ERP. All rights reserved.</span>
                <div className="landing-footer__links">
                    <Link href="/login" className="landing-footer__link">Sign In</Link>
                    <Link href="/register" className="landing-footer__link">Register</Link>
                </div>
            </footer>
        </div>
    );
}
