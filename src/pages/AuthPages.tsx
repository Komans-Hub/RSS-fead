import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader } from 'lucide-react';
import { useAuthStore, registerUser, loginUser } from '@/stores/authStore';
import { useFeedStore, useItemStore } from '@/stores/feedStore';
import { MOCK_CATEGORIES, MOCK_FEEDS, MOCK_ITEMS } from '@/data/mockData';
import styles from './AuthPages.module.css';

function loadGuestData() {
  useFeedStore.setState({ categories: MOCK_CATEGORIES, feeds: MOCK_FEEDS });
  useItemStore.setState({ items: MOCK_ITEMS });
}

// -- Sign In ------------------------------------

export function SignInPage() {
  const navigate = useNavigate();
  const { signInFromCred } = useAuthStore();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    const result = await loginUser(email, password);
    setLoading(false);

    if (!result.ok) {
      // Deliberately vague: don't reveal whether the email exists
      setError('Incorrect email or password.');
      return;
    }

    signInFromCred(result.user);
    navigate('/dashboard');
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your Frontpage account">
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        {error && <p className={styles.error} role="alert">{error}</p>}

        <label className={styles.label}>
          Email
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className={styles.input}
            placeholder="you@example.com"
            autoComplete="email"
            autoFocus
            disabled={loading}
          />
        </label>

        <label className={styles.label}>
          Password
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className={styles.input}
            placeholder="••••••••"
            autoComplete="current-password"
            disabled={loading}
          />
        </label>

        <button type="submit" className={styles.submit} disabled={loading}>
          {loading ? <><Loader size={14} className={styles.spinner} /> Signing in…</> : 'Sign in'}
        </button>

        <p className={styles.switch}>
          Don't have an account? <Link to="/auth/signup">Sign up</Link>
        </p>
        <p className={styles.orDivider}>or</p>
        <GuestButton disabled={loading} />
      </form>
    </AuthLayout>
  );
}

// -- Sign Up ------------------------------------

export function SignUpPage() {
  const navigate = useNavigate();
  const { signInFromCred } = useAuthStore();
  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Client-side pre-checks (fast, no async needed)
    if (!name.trim() || !email.trim() || !password || !confirm) {
      setError('Please fill in all fields.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    const result = await registerUser(email, password, name);
    setLoading(false);

    if (!result.ok) {
      switch (result.error) {
        case 'email_taken':
          setError('An account with this email already exists. Try signing in instead.');
          break;
        case 'invalid_email':
          setError('Please enter a valid email address.');
          break;
        case 'weak_password':
          setError('Password must be at least 8 characters.');
          break;
      }
      return;
    }

    signInFromCred(result.user);
    navigate('/dashboard');
  };

  return (
    <AuthLayout title="Create your account" subtitle="Start your personalized reading dashboard">
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        {error && <p className={styles.error} role="alert">{error}</p>}

        <label className={styles.label}>
          Name
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            className={styles.input}
            placeholder="Your name"
            autoComplete="name"
            autoFocus
            disabled={loading}
          />
        </label>

        <label className={styles.label}>
          Email
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className={styles.input}
            placeholder="you@example.com"
            autoComplete="email"
            disabled={loading}
          />
        </label>

        <label className={styles.label}>
          Password
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className={styles.input}
            placeholder="At least 8 characters"
            autoComplete="new-password"
            disabled={loading}
          />
        </label>

        <label className={styles.label}>
          Confirm password
          <input
            type="password"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            className={styles.input}
            placeholder="Repeat your password"
            autoComplete="new-password"
            disabled={loading}
          />
        </label>

        <button type="submit" className={styles.submit} disabled={loading}>
          {loading
            ? <><Loader size={14} className={styles.spinner} /> Creating account…</>
            : 'Create account'}
        </button>

        <p className={styles.switch}>
          Already have an account? <Link to="/auth/signin">Sign in</Link>
        </p>
        <p className={styles.orDivider}>or</p>
        <GuestButton disabled={loading} />
      </form>
    </AuthLayout>
  );
}

// -- Shared -------------------------------------

function GuestButton({ disabled }: { disabled?: boolean }) {
  const navigate = useNavigate();
  const { enterGuestMode } = useAuthStore();

  const handleGuest = () => {
    enterGuestMode();
    loadGuestData();
    navigate('/dashboard');
  };

  return (
    <button
      type="button"
      onClick={handleGuest}
      className={styles.guestBtn}
      disabled={disabled}
    >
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
