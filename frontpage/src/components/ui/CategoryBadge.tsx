import styles from './CategoryBadge.module.css';

const CATEGORY_COLORS: Record<string, string> = {
  'cat-frontend':  '#dbeafe|#1d4ed8',
  'cat-design':    '#fce7f3|#be185d',
  'cat-backend':   '#dcfce7|#15803d',
  'cat-general':   '#fff7ed|#c2410c',
  'cat-ai':        '#f3e8ff|#7e22ce',
};

const FALLBACK = '#f1f5f9|#475569';

interface CategoryBadgeProps {
  name: string;
  categoryId?: string;
}

export function CategoryBadge({ name, categoryId }: CategoryBadgeProps) {
  const colors = (categoryId && CATEGORY_COLORS[categoryId]) || FALLBACK;
  const [bg, text] = colors.split('|');

  return (
    <span className={styles.badge} style={{ backgroundColor: bg, color: text }}>
      {name}
    </span>
  );
}
