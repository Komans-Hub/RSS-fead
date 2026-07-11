import { useState } from 'react';
import { getInitials, getAvatarColor, googleFaviconUrl } from '@/utils';
import styles from './FeedFavicon.module.css';

interface FeedFaviconProps {
  title: string;
  faviconUrl?: string;
  size?: 'sm' | 'md';
}
// Three-stage favicon resolution:
//   stage 0: stored faviconUrl  →  stage 1: Google CDN  →  stage 2: letter avatar

export function FeedFavicon({ title, faviconUrl, size = 'sm' }: FeedFaviconProps) {
  // stage 0: stored url  stage 1: google  stage 2: letter avatar
  const [stage, setStage] = useState<0 | 1 | 2>(faviconUrl ? 0 : 1);
  const initials = getInitials(title);
  const color    = getAvatarColor(title);

  const px = size === 'sm' ? 16 : 20;

  if (stage === 2) {
    return (
      <span
        className={styles.fallback}
        data-size={size}
        style={{ backgroundColor: color }}
        aria-hidden
      >
        {initials}
      </span>
    );
  }

  // Determine which src to use for the current stage
  const src = stage === 0
    ? faviconUrl!
    : googleFaviconUrl(faviconUrl ?? '');  // use stored url's domain for google lookup

  const handleError = () => {
    if (stage === 0) setStage(1);      // stored url failed → try google
    else             setStage(2);      // google failed → letter avatar
  };

  // If google favicon url can't be built (bad stored url + no domain), skip to avatar
  if (!src) return (
    <span className={styles.fallback} data-size={size} style={{ backgroundColor: color }} aria-hidden>
      {initials}
    </span>
  );

  return (
    <img
      src={src}
      alt=""
      className={styles.favicon}
      data-size={size}
      onError={handleError}
      loading="lazy"
      width={px}
      height={px}
    />
  );
}
