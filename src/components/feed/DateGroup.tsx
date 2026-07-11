import { ArticleCard } from './ArticleCard';
import type { FeedItem } from '@/types';
import styles from './DateGroup.module.css';

interface DateGroupProps {
  label: string;
  items: FeedItem[];
  layout: 'list' | 'grid';
  selectedId?: string;
}

export function DateGroup({ label, items, layout, selectedId }: DateGroupProps) {
  return (
    <section className={styles.group}>
      <h3 className={styles.label}>{label}</h3>
      <div className={styles.items} data-layout={layout}>
        {items.map(item => (
          <ArticleCard
            key={item.id}
            item={item}
            layout={layout}
            isSelected={item.id === selectedId}
          />
        ))}
      </div>
    </section>
  );
}
