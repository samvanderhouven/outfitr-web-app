"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { OutfitrPost } from "@/lib/types";
import { formatCount, getInitial, getPostUser } from "@/lib/post-utils";
import { profilePath } from "@/lib/profile-utils";
import {
  BookmarkIcon,
  ChatIcon,
  ChevronLeft,
  ChevronRight,
  HeartIcon,
  PlayIcon,
  ShareIcon,
  TagIcon,
} from "./icons";
import TagOverlay from "./TagOverlay";
import VideoTagList from "./VideoTagList";
import { APP_DOWNLOAD_URL } from "@/lib/config";

export default function PostDetailView({
  post,
  /**
   * Handle of the profile the visitor arrived from, taken from `?from=` on the
   * post URL. When set, the back button returns to that profile instead of
   * Explore — so opening an outfit from a profile feels like a push/pop rather
   * than a jump out of the creator's page.
   */
  fromProfile,
}: {
  post: OutfitrPost;
  fromProfile?: string;
}) {
  const router = useRouter();
  const user = getPostUser(post);
  const userProfilePath = profilePath(user);
  const backHref = fromProfile ? `/profile/${fromProfile}` : "/explore";
  const backLabel = fromProfile ? "Profile" : "Explore";
  const media = post.media || [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [showSharePrompt, setShowSharePrompt] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const [liked, setLiked] = useState(Boolean(post.isLikedByCurrentUser));
  const [saved, setSaved] = useState(
    Boolean(post.isSavedByCurrentUser ?? post.savedByCurrentUser),
  );
  const [showTags, setShowTags] = useState(true);
  const clickedRef = useRef(false);
  const lastTapRef = useRef<number>(0);
  const doubleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const initials = getInitial(user?.fullName || user?.username);
  const currentMedia = media[activeIndex];
  const isVideo = currentMedia?.mediaType === "video";
  const videoTags = isVideo ? currentMedia?.tags ?? [] : [];
  // Video tags start hidden, like in the app; the tag button shows them.
  const [showVideoTags, setShowVideoTags] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const formattedDate = post.createdAt
    ? new Date(post.createdAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
      })
    : null;

  useEffect(() => {
    if (clickedRef.current) return;
    clickedRef.current = true;
    fetch(`/api/post-click/${post._id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mediaIndex: 0,
        referrer: typeof document !== "undefined" ? document.referrer : "",
      }),
    }).catch(() => {});
  }, [post._id]);

  const triggerLikeAnimation = useCallback(() => {
    setShowHeart(true);
    window.setTimeout(() => setShowHeart(false), 700);
  }, []);

  const triggerLike = useCallback(() => {
    if (!liked) triggerLikeAnimation();
    setLiked((v) => !v);
    setShowSharePrompt(true);
  }, [liked, triggerLikeAnimation]);

  const handleImageTap = useCallback(() => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      if (doubleTapTimerRef.current) {
        clearTimeout(doubleTapTimerRef.current);
        doubleTapTimerRef.current = null;
      }
      if (!liked) {
        triggerLikeAnimation();
        setLiked(true);
        setShowSharePrompt(true);
      }
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
      doubleTapTimerRef.current = setTimeout(() => {
        const video = videoRef.current;
        if (isVideo && video) {
          if (video.paused) video.play().catch(() => {});
          else video.pause();
        } else {
          setShowTags((v) => !v);
        }
        doubleTapTimerRef.current = null;
      }, DOUBLE_TAP_DELAY);
    }
  }, [isVideo, liked, triggerLikeAnimation]);

  const handleSave = () => {
    setSaved((v) => !v);
    setShowSharePrompt(true);
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share) {
      try {
        await navigator.share({ title: "OutfitR", text: "Check out this outfit on OutfitR", url });
        return;
      } catch { /* cancelled */ }
    }
    try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
    setShowSharePrompt(true);
  };

  return (
    <div className="relative mx-auto w-full max-w-md bg-white sm:max-w-lg">

      {/* ── WHITE TOP BAR — like the app: "← Explore" ── */}
      <div className="flex items-center gap-2 bg-white px-4 py-3"
        style={{ paddingTop: "max(12px, env(safe-area-inset-top))" }}>
        <button
          type="button"
          aria-label={`Back to ${backLabel}`}
          onClick={() => router.push(backHref)}
          className="flex items-center gap-1 text-gray-900 active:opacity-70"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
            className="h-5 w-5">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          <span className="text-base font-semibold">{backLabel}</span>
        </button>
      </div>

      {/* ── MEDIA with floating user header overlay ── */}
      <div
        className="relative w-full overflow-hidden bg-black"
        style={{ aspectRatio: "3/4", touchAction: "manipulation" }}
        onClick={handleImageTap}
      >
        {currentMedia?.mediaUrl ? (
          isVideo ? (
            <video
              ref={videoRef}
              key={currentMedia.mediaUrl}
              src={currentMedia.mediaUrl}
              className="absolute inset-0 h-full w-full object-cover"
              playsInline autoPlay muted loop
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={currentMedia.mediaUrl}
              alt={post.description || "OutfitR post"}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white/60">
            No media available
          </div>
        )}

        {/* Multi-image dots + arrows */}
        {media.length > 1 && (
          <>
            {activeIndex > 0 && (
              <button type="button" aria-label="Previous"
                onClick={(e) => { e.stopPropagation(); setActiveIndex((i) => Math.max(0, i - 1)); }}
                className="absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm">
                <ChevronLeft />
              </button>
            )}
            {activeIndex < media.length - 1 && (
              <button type="button" aria-label="Next"
                onClick={(e) => { e.stopPropagation(); setActiveIndex((i) => Math.min(media.length - 1, i + 1)); }}
                className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm">
                <ChevronRight />
              </button>
            )}
            <div className="absolute top-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
              {media.map((m, i) => (
                <span key={m._id || i}
                  className={`h-1.5 rounded-full transition-all ${i === activeIndex ? "w-5 bg-white" : "w-1.5 bg-white/40"}`}
                />
              ))}
            </div>
          </>
        )}

        {isVideo && (
          <span className="pointer-events-none absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/40 text-white">
            <PlayIcon className="h-3.5 w-3.5" />
          </span>
        )}

        {/* Photo tags: pins on the picture. Video tags: a product row that
            slides up from the bottom, as in the app. */}
        {showTags && !isVideo && (
          <TagOverlay tags={currentMedia?.tags} postId={post._id} mediaIndex={activeIndex} />
        )}
        {videoTags.length > 0 && (
          <>
            <VideoTagList
              tags={videoTags}
              postId={post._id}
              mediaIndex={activeIndex}
              visible={showVideoTags}
            />
            <button
              type="button"
              aria-label={showVideoTags ? "Hide tags" : "Show tags"}
              onClick={(e) => {
                e.stopPropagation();
                setShowVideoTags((v) => !v);
              }}
              className="absolute right-4 z-30 flex h-10 w-10 items-center justify-center gap-0.5 rounded-full border border-white/40 bg-white/10 text-white backdrop-blur-md transition-all duration-300"
              style={{ bottom: showVideoTags ? "10.5rem" : "1rem" }}
            >
              <TagIcon className="h-4 w-4" />
              <span className="text-[11px] font-semibold">{videoTags.length}</span>
            </button>
          </>
        )}

        {/* Heart burst on double-tap */}
        {showHeart && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
            <HeartIcon filled className="h-20 w-20 animate-heart-pop text-brand-secondary drop-shadow-lg" />
          </div>
        )}

        {/* ── FLOATING HEADER — username + date over photo ── */}
        <div
          className="absolute inset-x-0 top-0 z-20 flex items-center gap-3 px-4 py-3"
          style={{
            background: "linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, transparent 100%)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Avatar + username — the whole block links to the creator's
              public profile, so the picture and the name are both tappable. */}
          <CreatorLink
            href={userProfilePath}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            {user?.profilePicture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.profilePicture}
                alt={user.username || "User"}
                className="h-9 w-9 shrink-0 rounded-full border-2 border-white/70 object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#4b5e70] to-[#a1b8c4] text-sm font-semibold text-white">
                {initials}
              </div>
            )}

            {/* Username + date */}
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold text-white drop-shadow-sm">
                {user?.username || "OutfitR user"}
              </span>
              {formattedDate && (
                <span className="text-xs text-white/70">{formattedDate}</span>
              )}
            </div>
          </CreatorLink>

          {/* Three dots */}
          <button
            type="button"
            aria-label="More options"
            onClick={() => setShowSharePrompt(true)}
            className="flex h-8 w-8 items-center justify-center text-white/80"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
              <circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>
            </svg>
          </button>
        </div>
      </div>

      {/* ── BOTTOM ACTIONS ── */}
      <div className="flex items-center justify-between bg-white px-4 py-3">
        <div className="flex items-center gap-5">
          <button type="button" aria-label="Like" onClick={triggerLike}
            className="flex items-center gap-1.5">
            <HeartIcon filled={liked}
              className={liked ? "h-6 w-6 text-red-500" : "h-6 w-6 text-gray-800"} />
            <span className="text-sm font-medium text-gray-800">
              {formatCount(Math.max(0, (post.likeCount || 0) + (liked ? 1 : 0) - (post.isLikedByCurrentUser ? 1 : 0)))}
            </span>
          </button>

          <button type="button" aria-label="Comments"
            onClick={() => setShowSharePrompt(true)}
            className="flex items-center gap-1.5">
            <ChatIcon className="h-6 w-6 text-gray-800" />
            <span className="text-sm font-medium text-gray-800">
              {formatCount(post.commentCount)}
            </span>
          </button>

          <button type="button" aria-label="Share" onClick={handleShare}>
            <ShareIcon className="h-6 w-6 text-gray-800" />
          </button>
        </div>

        <button type="button" aria-label="Save" onClick={handleSave}>
          <BookmarkIcon filled={saved}
            className={saved ? "h-6 w-6 text-brand-primary" : "h-6 w-6 text-gray-800"} />
        </button>
      </div>

      {/* Caption — the leading username also links to the profile */}
      {post.description && (
        <div className="bg-white px-4 pb-3">
          <p className="text-sm leading-relaxed text-gray-900">
            <CreatorLink href={userProfilePath} className="font-semibold hover:underline">
              {user?.username || "user"}
            </CreatorLink>{" "}
            {post.description}
          </p>
        </div>
      )}

      {/* Affiliate label */}
      <div className="flex justify-end bg-white px-4 pb-4">
        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-500">
          Affiliate/Sponsored
        </span>
      </div>

      {/* Nudge prompt */}
      {showSharePrompt && (
        <div
          className="fixed inset-x-0 bottom-[140px] z-50 mx-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-white/15 bg-[#10161d]/95 p-4 text-center shadow-xl backdrop-blur-md sm:max-w-lg"
          role="dialog"
        >
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
            <Image src="/brand/logo-mark.png" alt="OutfitR" width={28} height={28} className="rounded-md" />
          </div>
          <p className="text-sm font-medium text-white">
            Open the app to like, comment and save
          </p>
          <div className="mt-3 flex justify-center gap-2">
            <a href={APP_DOWNLOAD_URL} target="_blank" rel="noopener noreferrer"
              className="rounded-full bg-brand-secondary px-4 py-2 text-sm font-semibold text-brand-primary-dark">
              Open app
            </a>
            <button type="button" onClick={() => setShowSharePrompt(false)}
              className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80">
              Not now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Renders its children as a link to a creator's profile, or as a plain span
 * when the post's author could not be resolved (the API sometimes returns
 * `userId` as a bare id string rather than a populated user).
 */
function CreatorLink({
  href,
  className,
  children,
}: {
  href: string | null;
  className?: string;
  children: React.ReactNode;
}) {
  if (!href) {
    return <span className={className}>{children}</span>;
  }
  return (
    <Link href={href} className={className} onClick={(e) => e.stopPropagation()}>
      {children}
    </Link>
  );
}
