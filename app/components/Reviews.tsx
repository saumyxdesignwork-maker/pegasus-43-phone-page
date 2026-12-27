"use client";

import { useEffect, useRef, useState } from "react";

type Review = {
  id: string;
  reviewer: string;
  rating: number;
  title: string;
  body: string;
  size_bought: string;
};

type State =
  | { kind: "waiting" }
  | { kind: "loaded"; reviews: Review[] }
  | { kind: "failed" };

/**
 * Reviews load last: only when the shopper scrolls near them. They sit at the
 * very bottom with a reserved minimum height, and nothing below them can be
 * pushed, so this is the only part of the page allowed to grow.
 */
export default function Reviews() {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<State>({ kind: "waiting" });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        fetch("/reviews.json")
          .then((res) => {
            if (!res.ok) throw new Error(String(res.status));
            return res.json() as Promise<Review[]>;
          })
          .then((reviews) => !cancelled && setState({ kind: "loaded", reviews }))
          .catch(() => !cancelled && setState({ kind: "failed" }));
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(node);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);

  return (
    <section
      ref={ref}
      aria-labelledby="reviews-heading"
      className="mt-6 min-h-[480px] px-4"
    >
      <h2 id="reviews-heading" className="h-7 text-base leading-7 font-semibold">
        Reviews
      </h2>
      <p className="h-10 text-[13px] leading-5 text-[#6B6B6B]">
        Sample reviews written for this prototype, not from real customers.
      </p>

      {state.kind === "waiting" && <ReviewSkeleton />}
      {state.kind === "failed" && (
        <p className="mt-4 text-sm text-[#6B6B6B]">
          Reviews are unavailable right now.
        </p>
      )}
      {state.kind === "loaded" && (
        <ul className="mt-2 divide-y divide-[#E5E5E5]">
          {state.reviews.map((r) => (
            <li key={r.id} className="py-4">
              <p className="text-sm" aria-label={`${r.rating} out of 5 stars`}>
                <span aria-hidden="true">
                  {"★".repeat(r.rating)}
                  <span className="text-[#CACACB]">{"★".repeat(5 - r.rating)}</span>
                </span>
              </p>
              <p className="mt-1 text-[15px] leading-5 font-semibold">{r.title}</p>
              <p className="mt-1 text-sm leading-5 text-[#3A3A3A]">{r.body}</p>
              <p className="mt-2 text-[13px] leading-5 text-[#6B6B6B]">
                {r.reviewer} · bought {r.size_bought}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ReviewSkeleton() {
  return (
    <div aria-hidden="true" className="mt-2 space-y-6 pt-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 w-20 rounded bg-[#F0F0F0]" />
          <div className="h-5 w-48 rounded bg-[#F0F0F0]" />
          <div className="h-10 w-full rounded bg-[#F0F0F0]" />
        </div>
      ))}
    </div>
  );
}
