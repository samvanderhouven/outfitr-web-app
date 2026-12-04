"use client";

import type { OutfitrMediaTag } from "@/lib/types";
import { openTag } from "./TagOverlay";

// Tags on a video, shown the way the app does it: a row of product cards
// that slides up over the bottom of the video, instead of pins on the
// picture (a pin would stay put while the item moves in the video).
export default function VideoTagList({
  tags,
  postId,
  mediaIndex,
  visible,
}: {
  tags: OutfitrMediaTag[];
  postId: string;
  mediaIndex: number;
  visible: boolean;
}) {
  return (
    <div
      className="absolute inset-x-0 bottom-0 z-20 px-4 pb-4 pt-10 transition-all duration-300 ease-out"
      style={{
        background:
          "linear-gradient(to top, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.25) 70%, transparent 100%)",
        transform: visible ? "translateY(0)" : "translateY(100%)",
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? "auto" : "none",
      }}
      onClick={(e) => e.stopPropagation()}
      aria-hidden={!visible}
    >
      <div className="mb-3 h-px w-full bg-white/20" />
      <div className="flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tags.map((tag, index) => {
          const image =
            typeof tag.imageUrl === "string" && tag.imageUrl
              ? tag.imageUrl
              : null;
          return (
            <button
              key={tag._id || index}
              type="button"
              disabled={!tag.productUrl}
              onClick={() => openTag(tag, postId, mediaIndex)}
              className="flex w-[23%] min-w-[84px] max-w-[110px] shrink-0 flex-col items-center disabled:cursor-default"
            >
              <span className="block aspect-square w-full overflow-hidden rounded-lg border border-white/20 bg-white/10">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={image}
                    alt={tag.productName || tag.brandName || "Product"}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center px-1 text-center text-[11px] font-semibold text-white/80">
                    {tag.brandName || "Product"}
                  </span>
                )}
              </span>
              <span className="mt-1 w-full truncate text-center text-xs text-white">
                {tag.brandName || "Product"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
