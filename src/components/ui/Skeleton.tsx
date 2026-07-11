import styles from './Skeleton.module.css';

export function ArticleCardSkeleton() {
  return (
    <div className={styles.card}>
      <div className={styles.row}>
        <span className={styles.circle} />
        <span className={styles.line} style={{ width: '100px' }} />
        <span className={styles.line} style={{ width: '50px', marginLeft: 'auto' }} />
      </div>
      <span className={styles.title} />
      <span className={styles.title} style={{ width: '70%' }} />
      <span className={styles.line} style={{ width: '95%' }} />
      <span className={styles.line} style={{ width: '80%' }} />
    </div>
  );
}

export function Skeleton({ width, height = '1em' }: { width?: string; height?: string }) {
  return <span className={styles.base} style={{ width, height }} aria-hidden />;
}
