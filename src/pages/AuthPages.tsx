import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useFeedStore, useItemStore } from '@/stores/feedStore';
import { MOCK_CATEGORIES, MOCK_FEEDS, MOCK_ITEMS } from '@/data/mockData';
import styles from './AuthPages.module.css';

function loadGuestData() {
  useFeedStore.setState({ categories: MOCK_CATEGORIES, feeds: MOCK_FEEDS });
  useItemStore.setState({ items: MOCK_ITEMS });
}

// ── Sign In ────────────────────────────────────

export function SignInPage() {
  const navigate = useNavigate();
  const { signInMock } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { setError('Please fill in all fields.'); return; }
    const name = email.split('@')[0].replace(/[._-]/g, ' ');
    signInMock(email, name.charAt(0).toUpperCase() + name.slice(1));
    navigate('/dashboard');
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your Frontpage account">
      <form onSubmit={handleSubmit} className={styles.form}>
        {error && <p className={styles.error}>{error}</p>}
        <label className={styles.label}>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            className={styles.input} placeholder="you@example.com" autoFocus />
        </label>
        <label className={styles.label}>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            className={styles.input} placeholder="••••••••" />
        </label>
        <button type="submit" className={styles.submit}>Sign in</button>
        <p className={styles.switch}>
          Don't have an account? <Link to="/auth/signup">Sign up</Link>
        </p>
        <p className={styles.orDivider}>or</p>
        <GuestButton />
      </form>
    </AuthLayout>
  );
}

// ── Sign Up ────────────────────────────────────

export function SignUpPage() {
  const navigate = useNavigate();
  const { signInMock } = useAuthStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) { setError('Please fill in all fields.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    signInMock(email, name);
    navigate('/dashboard');
  };

  return (
    <AuthLayout title="Create your account" subtitle="Start your personalized reading dashboard">
      <form onSubmit={handleSubmit} className={styles.form}>
        {error && <p className={styles.error}>{error}</p>}
        <label className={styles.label}>
          Name
          <input type="text" value={name} onChange={(e) => setName(e.target.value)}
            className={styles.input} placeholder="Your name" autoFocus />
        </label>
        <label className={styles.label}>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            className={styles.input} placeholder="you@example.com" />
        </label>
        <label className={styles.label}>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            className={styles.input} placeholder="At least 6 characters" />
        </label>
        <button type="submit" className={styles.submit}>Create account</button>
        <p className={styles.switch}>
          Already have an account? <Link to="/auth/signin">Sign in</Link>
        </p>
        <p className={styles.orDivider}>or</p>
        <GuestButton />
      </form>
    </AuthLayout>
  );
}

// ── Shared ─────────────────────────────────────

function GuestButton() {
  const navigate = useNavigate();
  const { enterGuestMode } = useAuthStore();
  const handleGuest = () => {
    enterGuestMode();
    loadGuestData();
    navigate('/dashboard');
  };
  return (
    <button type="button" onClick={handleGuest} className={styles.guestBtn}>
      Continue as Guest
    </button>
  );
}

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <Link to="/" className={styles.logoLink}>
          <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden>
            <rect width="28" height="28" rx="7" fill="var(--color-accent)" />
            <rect x="6" y="8" width="16" height="2.5" rx="1.25" fill="white" />
            <rect x="6" y="12.75" width="11" height="2.5" rx="1.25" fill="white" opacity="0.7" />
            <rect x="6" y="17.5" width="13" height="2.5" rx="1.25" fill="white" opacity="0.5" />
          </svg>
          <span>Frontpage</span>
        </Link>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
