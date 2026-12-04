"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PostCard, { ratioFor } from "./PostCard";
import type { ExploreResponse, OutfitrPost } from "@/lib/types";

export default function ExploreFeed({
  initialPosts,
  initialNextCursor,
  initialHasMore,
}: {
  initialPosts: OutfitrPost[];
  initialNextCursor: string | null;
  initialHasMore: boolean;
}) {
  const [posts, setPosts] = useState<OutfitrPost[]>(initialPosts);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialNextCursor,
  );
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [isLoading, setIsLoading] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const columnCount = useColumnCount();

  // Split the posts over the columns ourselves instead of using CSS columns:
  // iOS Safari drew the second CSS column only partly, and CSS columns
  // reshuffle every tile when more posts load. Each post goes to the column
  // that is shortest so far (heights known from the tile ratio), so earlier
  // posts never move when new ones are appended.
  const columns = useMemo(() => {
    const cols: OutfitrPost[][] = Array.from({ length: columnCount }, () => []);
    const heights = new Array(columnCount).fill(0);
    for (const post of posts) {
      const [w, h] = ratioFor(post._id).split("/").map(Number);
      let target = 0;
      for (let c = 1; c < columnCount; c++) {
        if (heights[c] < heights[target]) target = c;
      }
      cols[target].push(post);
      heights[target] += h / w;
    }
    return cols;
  }, [posts, columnCount]);

  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore) return;
    setIsLoading(true);
    try {
      const qs = new URLSearchParams({ limit: "12" });
      if (nextCursor) qs.set("cursor", nextCursor);
      const res = await fetch(`/api/explore?${qs.toString()}`);
      const json: ExploreResponse = await res.json();
      const newPosts = json?.data?.posts || [];
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p._id));
        return [...prev, ...newPosts.filter((p) => p._id && !seen.has(p._id))];
      });
      setNextCursor(json?.data?.nextCursor ?? null);
      setHasMore(Boolean(json?.data?.hasMore) && newPosts.length > 0);
    } catch (error) {
      console.error("Failed to load more explore posts", error);
      setHasMore(false);
    } finally {
      setIsLoading(false);
    }
  }, [hasMore, isLoading, nextCursor]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore]);

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-24 text-center">
        <p className="font-display text-xl text-brand-text">
          Nothing to discover yet
        </p>
        <p className="max-w-xs text-sm text-brand-light-text">
          Check back soon, or open the app for the full experience.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="masonry-columns">
        {columns.map((column, c) => (
          <div className="masonry-column" key={c}>
            {column.map((post) => (
              <PostCard key={post._id} post={post} />
            ))}
          </div>
        ))}
      </div>

      <div ref={sentinelRef} className="h-10 w-full" />

      {isLoading && (
        <div className="flex justify-center py-6">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand-secondary border-t-brand-primary" />
        </div>
      )}

      {!hasMore && posts.length > 0 && (
        <p className="py-8 text-center text-xs uppercase tracking-wide text-brand-light-text">
          You&apos;ve seen everything
        </p>
      )}
    </div>
  );
}

// 2 columns on phones, 3 from 640px, 4 from 1024px (same breakpoints as the
// old CSS). Starts at 2 so the server render matches a phone.
function useColumnCount(): number {
  const [count, setCount] = useState(2);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)");
    const mid = window.matchMedia("(min-width: 640px)");
    const update = () => setCount(wide.matches ? 4 : mid.matches ? 3 : 2);
    update();
    wide.addEventListener("change", update);
    mid.addEventListener("change", update);
    return () => {
      wide.removeEventListener("change", update);
      mid.removeEventListener("change", update);
    };
  }, []);
  return count;
}
