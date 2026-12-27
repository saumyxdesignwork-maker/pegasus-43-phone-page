import MainPhotoImage from "./components/MainPhotoImage";
import PurchasePanel from "./components/PurchasePanel";
import Reviews from "./components/Reviews";
import { formatLaunchDate, formatPrice, product, sizes } from "@/lib/stock";

export default function ProductPage() {
  const smallest = sizes[0];
  const largest = sizes[sizes.length - 1];

  return (
    // 80px of padding below the content, so the fixed Add to Bag bar never
    // covers the end of the page.
    <main className="mx-auto w-full max-w-[375px] pb-[calc(80px+env(safe-area-inset-bottom))]">
      {/* Header: 56px */}
      <header className="flex h-14 items-center justify-between border-b border-[#E5E5E5] px-4">
        <span className="text-[15px] font-semibold">Pegasus 43</span>
        <span className="rounded-full bg-[#F5F5F5] px-3 py-1 text-xs text-[#6B6B6B]">
          Prototype · not a real store
        </span>
      </header>

      {/* Name and price: 76px */}
      <section className="h-[76px] px-4 pt-3">
        <div className="flex h-7 items-baseline justify-between gap-3">
          <h1 className="truncate text-xl leading-7 font-semibold">{product.name}</h1>
          <p data-testid="price" className="shrink-0 text-xl leading-7 font-semibold">
            {formatPrice(product.price)}
          </p>
        </div>
        <p className="h-5 truncate text-sm leading-5 text-[#6B6B6B]">
          {product.colorway}
        </p>
      </section>

      {/* Main photo box: full width at 375/281, so 375 x 281px on a 375px
          phone and smaller at 320px. Its size and grey placeholder are in the
          server HTML and CSS, so the space is held before the photo loads. */}
      <div
        data-testid="main-photo"
        className="relative aspect-[375/281] w-full overflow-hidden bg-[#F5F5F5]"
      >
        <MainPhotoImage
          src="/pegasus-43.svg"
          alt={`${product.name} in ${product.colorway}, side view illustration`}
        />
      </div>

      {/* Low-stock line, size heading + message, size grid, Add to Bag bar. */}
      <PurchasePanel sizes={sizes} />

      {/* Tech copy: fixed 184px area below the size grid. */}
      <section
        aria-labelledby="details-heading"
        className="mt-6 h-[184px] overflow-hidden px-4"
      >
        <h2 id="details-heading" className="h-7 text-base leading-7 font-semibold">
          Details
        </h2>
        <p className="text-[13px] leading-5 text-[#6B6B6B]">
          Placeholder copy. Final product copy will come from the product team.
        </p>
        <dl className="mt-3 grid grid-cols-[96px_1fr] gap-y-1 text-sm leading-5">
          <dt className="text-[#6B6B6B]">Colorway</dt>
          <dd>{product.colorway}</dd>
          <dt className="text-[#6B6B6B]">Style</dt>
          <dd>{product.styleCode}</dd>
          <dt className="text-[#6B6B6B]">Launch</dt>
          <dd>{formatLaunchDate(product.launchDate)}</dd>
          <dt className="text-[#6B6B6B]">Sizes</dt>
          <dd>
            M {smallest.size_us_men}–{largest.size_us_men} / W{" "}
            {smallest.size_us_women}–{largest.size_us_women}
          </dd>
        </dl>
      </section>

      {/* Reviews load last and are the only part allowed to grow. */}
      <Reviews />
    </main>
  );
}
