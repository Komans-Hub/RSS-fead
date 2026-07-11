import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useFeedStore } from '@/stores/feedStore';
import { useItemStore } from '@/stores/feedStore';
import { MOCK_CATEGORIES, MOCK_FEEDS, MOCK_ITEMS } from '@/data/mockData';
import styles from './LandingPage.module.css';

function loadGuestData() {
  useFeedStore.setState({ categories: MOCK_CATEGORIES, feeds: MOCK_FEEDS });
  useItemStore.getState().setItems(MOCK_ITEMS);
}

export function LandingPage() {
  const navigate = useNavigate();
  const { enterGuestMode } = useAuthStore();

  const handleGuestMode = () => {
    enterGuestMode();
    loadGuestData();
    navigate('/dashboard');
  };

  return (
    <div className={styles.page}>
      {/* ── Nav ─────────────────────────────── */}
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <span className={styles.logo}>
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden>
              <rect width="28" height="28" rx="7" fill="var(--color-accent)" />
              <rect x="6" y="8" width="16" height="2.5" rx="1.25" fill="white" />
              <rect x="6" y="12.75" width="11" height="2.5" rx="1.25" fill="white" opacity="0.7" />
              <rect x="6" y="17.5" width="13" height="2.5" rx="1.25" fill="white" opacity="0.5" />
            </svg>
            <span>Frontpage</span>
          </span>
          <div className={styles.navActions}>
            <Link to="/auth/signin" className={styles.navLink}>Sign in</Link>
            <Link to="/auth/signup" className={styles.btnPrimary}>Sign up</Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ────────────────────────────── */}
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroBadge}>RSS & Atom feed reader</div>
          <h1 className={styles.heroHeading}>
            Your personalized<br />
            <span className={styles.heroAccent}>front page.</span>
          </h1>
          <p className={styles.heroSub}>
            Bring every blog, newsletter, and publication you follow into one
            calm, well-organized reading dashboard. No algorithms. No noise.
            Just the content you chose.
          </p>
          <div className={styles.heroCtas}>
            <Link to="/auth/signup" className={styles.ctaPrimary}>
              Create free account
            </Link>
            <button onClick={handleGuestMode} className={styles.ctaSecondary}>
              Try as Guest →
            </button>
          </div>
          <p className={styles.heroNote}>No credit card required. Guest mode has 19 pre-loaded feeds.</p>
        </div>
      </section>

      {/* ── Features ────────────────────────── */}
      <section className={styles.features}>
        <div className={styles.featuresInner}>
          <h2 className={styles.featuresHeading}>Everything in one place</h2>
          <div className={styles.featureGrid}>
            {FEATURES.map((f) => (
              <div key={f.title} className={styles.featureCard}>
                <div className={styles.featureIcon}>{f.icon}</div>
                <h3 className={styles.featureTitle}>{f.title}</h3>
                <p className={styles.featureDesc}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA strip ───────────────────────── */}
      <section className={styles.ctaStrip}>
        <h2>Ready to read better?</h2>
        <div className={styles.heroCtas}>
          <Link to="/auth/signup" className={styles.ctaPrimary}>Get started free</Link>
          <button onClick={handleGuestMode} className={styles.ctaSecondary}>Explore as Guest →</button>
        </div>
      </section>

      <footer className={styles.footer}>
        <span>© 2026 Frontpage</span>
      </footer>
    </div>
  );
}

const FEATURES = [
  { icon: '📡', title: 'RSS & Atom Support', desc: 'Handles RSS 1.0, 2.0, and Atom 1.0 feeds with real-world edge cases, encoding issues, and malformed XML.' },
  { icon: '🗂️', title: 'Custom Categories', desc: 'Organize your feeds into categories that make sense to you. Drag to reorder. Rename anytime.' },
  { icon: '🔍', title: 'Full-Text Search', desc: 'Search across every article from every feed you follow. Filter by source, category, or date range.' },
  { icon: '🔖', title: 'Save for Later', desc: 'Bookmark any article for later reading. Your saved items are always one click away.' },
  { icon: '📥', title: 'OPML Import / Export', desc: 'Migrate from Feedly, Inoreader, or any other reader in seconds. Export at any time.' },
  { icon: '🌗', title: 'Light & Dark Mode', desc: 'Follows your system preference automatically, or pin your preferred theme manually.' },
];
