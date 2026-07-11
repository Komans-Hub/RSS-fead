import styles from './UnreadBadge.module.css';

interface UnreadBadgeProps {
  count: number;
  variant?: 'default' | 'accent';
}

export function UnreadBadge({ count, variant = 'default' }: UnreadBadgeProps) {
  if (count <= 0) return null;
  const label = count > 99 ? '99+' : String(count);
  return (
    <span className={styles.badge} data-variant={variant} aria-label={`${label} unread`}>
      {label}
    </span>
  );
}
