"use client";

import { useEffect, useRef } from "react";
import type { OutfitrMediaTag } from "@/lib/types";

// Records the click (for affiliate stats) and opens the product page.
// Shared by the photo tags and the video tag list.
export function openTag(
  tag: OutfitrMediaTag,
  postId: string,
  mediaIndex: number,
) {
  const productUrl = tag.productUrl as string | undefined;
  if (!productUrl) return;

  fetch(`/api/post-click/${postId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      brandId: tag._id,
      mediaIndex,
      metaData: {
        brandName: tag.brandName,
        productName: tag.productName,
        destinationUrl: productUrl,
      },
    }),
  }).catch(() => {});

  window.open(productUrl, "_blank", "noopener,noreferrer");
}

function Tag({
  tag,
  index,
  postId,
  mediaIndex,
}: {
  tag: OutfitrMediaTag;
  index: number;
  postId: string;
  mediaIndex: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Spring pop-in animation on mount — matches the app's spring(friction:6, tension:80)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.opacity = "0";
    el.style.transformOrigin = "top center";
    el.style.transform = "translate(-50%, 0%) scale(0.7)";

    // Stagger each tag slightly
    const delay = index * 60;
    const timer = setTimeout(() => {
      el.style.transition =
        "opacity 180ms ease, transform 380ms cubic-bezier(0.34, 1.56, 0.64, 1)";
      el.style.opacity = "1";
      el.style.transform = "translate(-50%, 0%) scale(1)";
    }, delay);

    return () => clearTimeout(timer);
  }, [index]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    openTag(tag, postId, mediaIndex);
  };

  const x = (tag.x_position as number | undefined) ?? 50;
  const y = (tag.y_position as number | undefined) ?? 50;
  const label = tag.brandName || tag.productName || "Brand";
  const clickable = Boolean(tag.productUrl);

  return (
    <div
      ref={ref}
      style={{
        position: "absolute",
        // The tag is anchored at the exact (x, y) the creator placed. The block
        // hangs BELOW that point (translateY 0%), and the upward caret's tip is
        // at the very top of the block — so the caret tip lands on the anchor.
        left: `${x}%`,
        top: `${y}%`,
        transform: "translate(-50%, 0%) scale(0.7)",
        transformOrigin: "top center",
        zIndex: 20,
        opacity: 0,
      }}
    >
      <button
        type="button"
        disabled={!clickable}
        onClick={handleClick}
        className="flex flex-col items-center disabled:cursor-default"
      >
        {/* Caret pointing up (toward the item) */}
        <div
          style={{
            width: 0,
            height: 0,
            borderLeft: "5px solid transparent",
            borderRight: "5px solid transparent",
            borderBottom: "5px solid rgba(255,255,255,0.35)",
          }}
        />
        {/* Liquid glass tooltip body */}
        <div
          style={{
            background: "rgba(255,255,255,0.04)",
            backdropFilter: "blur(5px)",
            WebkitBackdropFilter: "blur(5px)",
            border: "0.5px solid rgba(255,255,255,0.35)",
            borderRadius: "8px",
            padding: "4px 10px",
            minWidth: 70,
            maxWidth: 220,
            boxShadow: "inset 0 0.5px 0 rgba(255,255,255,0.5), inset 0 -0.5px 0 rgba(0,0,0,0.05)",
          }}
        >
          <span
            style={{
              color: "rgba(255,255,255,0.95)",
              fontSize: "13px",
              fontWeight: 600,
              textShadow: "0 1px 6px rgba(0,0,0,0.7)",
              display: "block",
              textAlign: "left",
              whiteSpace: "normal",
              lineHeight: "1.3",
            }}
          >
            {label}
          </span>
        </div>
      </button>
    </div>
  );
}

export default function TagOverlay({
  tags,
  postId,
  mediaIndex,
}: {
  tags?: OutfitrMediaTag[];
  postId: string;
  mediaIndex: number;
}) {
  if (!tags || tags.length === 0) return null;

  return (
    <>
      {tags.map((tag, index) => (
        <Tag
          key={tag._id || index}
          tag={tag}
          index={index}
          postId={postId}
          mediaIndex={mediaIndex}
        />
      ))}
    </>
  );
}
