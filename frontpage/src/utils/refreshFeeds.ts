import { useFeedStore, useItemStore } from '@/stores/feedStore';
import { useUIStore } from '@/stores/uiStore';
import { parseFeedFromUrl } from './feedParser';
import { stableItemId } from './index';
import type { Feed } from '@/types';

/**
 * Fetch one or more feeds and write results directly into the stores.
 * Intentionally standalone so both FeedView (on demand) and OPMLModal
 * (post-import background sync) can call the exact same logic.
 *
 * @param feedsToRefresh - the Feed objects to fetch; caller decides the scope.
 * @param onProgress     - optional callback after each feed completes/errors.
 * @returns total number of new articles added across all feeds.
 */
export async function refreshFeeds(
  feedsToRefresh: Feed[],
  onProgress?: (feedId: string, added: number, error?: string) => void,
): Promise<number> {
  const { categories, updateFeed, setFeedStatus } = useFeedStore.getState();
  const { addItems } = useItemStore.getState();

  let totalAdded = 0;

  // Batch into groups of 5 to avoid hammering the CORS proxy
  const batches: Feed[][] = [];
  for (let i = 0; i < feedsToRefresh.length; i += 5) {
    batches.push(feedsToRefresh.slice(i, i + 5));
  }

  for (const batch of batches) {
    await Promise.allSettled(
      batch.map(async (feed) => {
        try {
          const parsed = await parseFeedFromUrl(feed.url);
          const now = new Date();
          const categoryName = feed.categoryId
            ? categories.find(c => c.id === feed.categoryId)?.name
            : undefined;

          const newItems = parsed.items.map((pi) => ({
            id: stableItemId(pi.guid, feed.id),
            feedId: feed.id,
            userId: 'local',
            guid: pi.guid,
            title: pi.title,
            url: pi.url,
            excerpt: pi.excerpt,
            content: pi.content,
            author: pi.author,
            imageUrl: pi.imageUrl,
            publishedAt: pi.publishedAt,
            fetchedAt: now,
            isRead: false,
            isBookmarked: false,
            feedTitle: feed.title,
            feedFaviconUrl: feed.faviconUrl,
            categoryId: feed.categoryId,
            categoryName,
          }));

          // Snapshot before/after from live store to avoid stale-closure races
          const before = useItemStore.getState().items.filter(i => i.feedId === feed.id).length;
          addItems(newItems);
          const after  = useItemStore.getState().items.filter(i => i.feedId === feed.id).length;
          const added  = after - before;
          totalAdded  += added;

          updateFeed(feed.id, {
            title: parsed.meta.title || feed.title,
            status: 'active',
            lastFetchedAt: now,
            lastSuccessAt: now,
            unreadCount: feed.unreadCount + added,
          });

          onProgress?.(feed.id, added);
        } catch (err) {
          const msg = (err as Error).message;
          setFeedStatus(feed.id, 'error', msg);
          onProgress?.(feed.id, 0, msg);
        }
      })
    );
  }

  return totalAdded;
}
