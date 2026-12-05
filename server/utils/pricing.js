const BAG_MULTIPLIERS = {
  '250g': 1,
  '500g': 1.85,
  '1kg': 3.4,
  '250ml': 1,
  '500ml': 1.65,
  '1L': 2.9,
  Standard: 1,
  'Single Unit': 1,
};

export const FREE_SHIPPING_THRESHOLD = 50;
export const STANDARD_SHIPPING_FEE = 6.5;
export const TAX_RATE = 0.08;

export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function getVariantPrice(basePrice, bagSize = '250g') {
  const multiplier = BAG_MULTIPLIERS[bagSize] ?? 1;
  return roundMoney(Number(basePrice) * multiplier);
}

export function calculateOrderTotals(items) {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + Number(item.unitPrice) * Number(item.quantity), 0)
  );
  const tax = roundMoney(subtotal * TAX_RATE);
  const shippingFee =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const totalAmount = roundMoney(subtotal + tax + shippingFee);
  return { subtotal, tax, shippingFee, totalAmount };
}
