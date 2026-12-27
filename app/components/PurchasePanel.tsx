"use client";

import { useEffect, useRef, useState } from "react";
import type { SizeVariant } from "@/lib/stock";

type Props = { sizes: SizeVariant[] };

const ADD_DELAY_MS = 600;

/**
 * Low-stock line, size heading + message line, the size grid and the fixed
 * Add to Bag bar. Everything here is server-rendered into the first HTML; the
 * grid is a plain radio group, so a size can be picked before JavaScript runs.
 * Every block has a fixed height, so no state change can move the grid.
 */
export default function PurchasePanel({ sizes }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [selectedSku, setSelectedSku] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [adding, setAdding] = useState(false);

  const selected = sizes.find((s) => s.sku === selectedSku) ?? null;
  const showLowStock = selected?.stock_status === "low_stock";

  // A shopper may tap a size before JavaScript loads. Pick up that choice
  // from the plain HTML radio group once the page becomes interactive.
  useEffect(() => {
    const checked = formRef.current?.querySelector<HTMLInputElement>(
      'input[name="size"]:checked',
    );
    if (checked) setSelectedSku(checked.value);
  }, []);

  function handleSoldOutTap(size: SizeVariant) {
    // The radio is disabled, so the current selection stays as it is.
    setMessage(`${size.size_label} is unavailable`);
  }

  function handleSelect(size: SizeVariant) {
    setSelectedSku(size.sku);
    setMessage("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (adding) return; // ignore a double tap

    if (!navigator.onLine) {
      setMessage("You're offline. Your size is still selected.");
      return;
    }
    if (!selected) {
      setMessage("Select a size");
      document
        .getElementById("size-heading")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setAdding(true);
    setMessage("");
    window.setTimeout(() => {
      setAdding(false);
      setMessage(`${selected.size_label} added to bag (prototype)`);
    }, ADD_DELAY_MS);
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      {/* Reserved 20px line directly below the image, even when empty. */}
      <p
        className="h-5 px-4 text-[13px] leading-5 font-medium text-[#9E3500]"
        aria-live="polite"
      >
        {showLowStock ? "Only a few left" : ""}
      </p>

      <fieldset className="px-4">
        {/* Heading 28px + message line 20px = 48px, always reserved. */}
        <legend
          id="size-heading"
          className="float-left h-7 w-full text-base leading-7 font-semibold"
        >
          Select size
        </legend>
        <p
          className="clear-both h-5 overflow-hidden text-[13px] leading-5 whitespace-nowrap text-ellipsis text-[#6B6B6B]"
          role="status"
          aria-live="polite"
        >
          {message}
        </p>

        {/* 9 rows x 52px + 8 gaps x 8px = 532px, reserved up front. */}
        <div
          data-testid="size-grid"
          className="grid h-[532px] grid-cols-3 auto-rows-[52px] content-start gap-2">
          {sizes.map((size) => (
            <SizeButton
              key={size.sku}
              size={size}
              onSelect={handleSelect}
              onSoldOutTap={handleSoldOutTap}
            />
          ))}
        </div>
      </fieldset>

      {/* Fixed to the bottom of the screen: 72px bar, 343 x 52px button. */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-[#E5E5E5] bg-white">
        <div className="mx-auto w-full max-w-[375px] px-4 pt-[10px] pb-[max(10px,env(safe-area-inset-bottom))]">
          <button
            type="submit"
            aria-disabled={adding}
            className="h-[52px] w-full rounded-full bg-[#111] text-base font-medium text-white outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#111] active:bg-[#3A3A3A] aria-disabled:bg-[#3A3A3A]"
          >
            {adding ? "Adding…" : "Add to Bag"}
          </button>
        </div>
      </div>
    </form>
  );
}

function SizeButton({
  size,
  onSelect,
  onSoldOutTap,
}: {
  size: SizeVariant;
  onSelect: (size: SizeVariant) => void;
  onSoldOutTap: (size: SizeVariant) => void;
}) {
  const soldOut = size.stock_status === "sold_out";
  const id = `size-${size.sku}`;

  return (
    <label
      htmlFor={id}
      data-testid={soldOut ? "size-button-sold-out" : "size-button"}
      // scroll-mb keeps a focused size clear of the fixed Add to Bag bar.
      className={`relative block h-[52px] min-w-[46px] scroll-mb-[88px] select-none ${soldOut ? "cursor-not-allowed" : "cursor-pointer"}`}
      onClick={soldOut ? () => onSoldOutTap(size) : undefined}
    >
      <input
        id={id}
        type="radio"
        name="size"
        value={size.sku}
        disabled={soldOut}
        onChange={() => onSelect(size)}
        className="peer sr-only"
      />
      {soldOut ? (
        <span className="sold-out-strike flex h-full flex-col items-center justify-center rounded-lg border border-[#E5E5E5] bg-[#F5F5F5] text-[#6B6B6B]">
          <SizeText size={size} />
          <span className="sr-only">, unavailable</span>
        </span>
      ) : (
        // The selected border is drawn inside (1px border + 1px inset shadow),
        // so selecting never changes the button's size.
        <span className="flex h-full flex-col items-center justify-center rounded-lg border border-[#CACACB] bg-white text-[#111] outline-offset-2 active:bg-[#F0F0F0] peer-checked:border-[#111] peer-checked:shadow-[inset_0_0_0_1px_#111] peer-focus-visible:outline-2 peer-focus-visible:outline-[#111]">
          <SizeText size={size} />
        </span>
      )}
    </label>
  );
}

function SizeText({ size }: { size: SizeVariant }) {
  return (
    <>
      <span className="text-sm leading-[18px] font-semibold">
        M {size.size_us_men}
      </span>
      <span className="text-[13px] leading-4">W {size.size_us_women}</span>
    </>
  );
}
