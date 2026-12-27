"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type Props = { src: string; alt: string };

/**
 * The main product photo. It fills the server-rendered main-photo box
 * (position: absolute; inset: 0), so neither the photo nor the fallback can
 * change the box's size. Loaded early, at high priority, never lazy.
 */
export default function MainPhotoImage({ src, alt }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);

  // The photo may fail before JavaScript loads, when onError isn't attached
  // yet. Catch that case once the page becomes interactive.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={`${alt} (photo unavailable)`}
        className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-[#6B6B6B]"
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="9" cy="10" r="1.5" fill="currentColor" />
          <path d="M5 17l5-5 3 3 2-2 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
        <span className="text-[13px] leading-5">Photo unavailable</span>
      </div>
    );
  }

  return (
    <Image
      ref={ref}
      src={src}
      alt={alt}
      fill
      sizes="100vw"
      preload
      loading="eager"
      fetchPriority="high"
      // The illustration is an SVG, which the image optimizer doesn't resize.
      unoptimized
      className="object-contain"
      onError={() => setFailed(true)}
    />
  );
}
