// Payments: [{ date: 'YYYY-MM', total, paid }, …]. This goal always has two.
export function paidTotal(payments = []) {
  return payments.filter(p => p.paid).reduce((sum, p) => sum + p.total, 0);
}

const monthIndex = key => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(key || '')) return null;
  const [year, month] = key.split('-').map(Number);
  return year * 12 + month - 1;
};

export function carPaymentPlan(balance, share, payments, now = new Date()) {
  if (payments?.length !== 2) return null;
  const [firstPayment, finalPayment] = payments;
  const firstPaid = Boolean(firstPayment.paid);
  const start = now.getFullYear() * 12 + now.getMonth();
  const first = monthIndex(firstPayment.date);
  const final = monthIndex(finalPayment.date);
  if (first == null || final == null || final <= first) return null;
  const available = balance == null ? null : Math.max(0, balance);
  const firstAmount = firstPayment.total * share;
  const finalAmount = finalPayment.total * share;
  // A paid first payment is already settled, so it takes nothing from the balance.
  const firstReserved = available == null ? null : firstPaid ? firstAmount : Math.min(available, firstAmount);
  const finalReserved = available == null ? null
    : Math.min(Math.max(0, firstPaid ? available : available - firstAmount), finalAmount);
  // Once the first payment is reserved, saving for the final payment can start now.
  const finalStart = firstReserved === firstAmount ? start : Math.max(first, start);
  return [
    { amount: firstAmount, reserved: firstReserved, months: Math.max(0, first - start) },
    { amount: finalAmount, reserved: finalReserved, months: Math.max(0, final - finalStart) },
  ].map(payment => ({ ...payment, missing: payment.reserved == null ? null : payment.amount - payment.reserved,
    monthly: payment.reserved == null || payment.months === 0 ? null : Math.ceil((payment.amount - payment.reserved) / payment.months) }));
}
