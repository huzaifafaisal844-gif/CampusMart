// Money is integer paisa (1/100 rupee) everywhere; never floats.
const fmt = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
export const formatPrice = (cents: number) => `Rs ${fmt.format(Math.round(cents / 100))}`;
export const toCents = (rupees: number) => Math.round(rupees * 100);
export const lineTotal = (items: { unitPriceCents: number; quantity: number }[]) =>
  items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
