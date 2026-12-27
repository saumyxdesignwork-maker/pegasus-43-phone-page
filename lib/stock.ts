import stockList from "../Pegasus 43 size and stock list.json";

export type StockStatus = "in_stock" | "low_stock" | "sold_out";

export type SizeVariant = {
  sku: string;
  style_code: string;
  product_name: string;
  colorway: string;
  price: number;
  size_label: string;
  size_us_men: number;
  size_us_women: number;
  size_eu: string;
  display_order: number;
  in_stock: boolean;
  stock_quantity: number;
  stock_status: StockStatus;
  launch_date: string;
};

/** All sizes, in the order the size grid shows them. */
export const sizes: SizeVariant[] = (stockList as SizeVariant[])
  .slice()
  .sort((a, b) => a.display_order - b.display_order);

// Product-level fields repeat on every row of the stock list.
const first = sizes[0];

export const product = {
  name: first.product_name,
  styleCode: first.style_code,
  colorway: first.colorway,
  price: first.price,
  launchDate: first.launch_date,
};

export function formatPrice(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value);
}

export function formatLaunchDate(isoDate: string) {
  // Parse as UTC so the day never shifts with the viewer's time zone.
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}
