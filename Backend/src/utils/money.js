/**
 * Monetary utility helpers.
 *
 * All amounts are stored internally as BigInt (integer paise for INR).
 * API responses convert to rupees (divide by 100).
 * Never use floating-point arithmetic for financial calculations.
 */

const MINOR_UNIT = 100n; // 100 paise = ₹1

/**
 * Convert rupees (number/string) to paise (BigInt)
 * @param {number|string} rupees
 * @returns {bigint}
 */
const toPaise = (rupees) => {
  // Round to 2 decimal places first to avoid floating-point issues
  const rounded = Math.round(parseFloat(rupees) * 100);
  return BigInt(rounded);
};

/**
 * Convert paise (BigInt) to rupees string for API response
 * @param {bigint|number} paise
 * @returns {string} e.g. "1000.50"
 */
const toRupees = (paise) => {
  const p = typeof paise === 'bigint' ? paise : BigInt(paise || 0);
  const rupees = p / MINOR_UNIT;
  const remainder = p % MINOR_UNIT;
  return `${rupees}.${String(remainder < 0n ? -remainder : remainder).padStart(2, '0')}`;
};

/**
 * Calculate tax amount from taxable amount and tax rate (%).
 * Uses integer arithmetic to avoid floating-point errors.
 *
 * @param {bigint} taxableAmount - in paise
 * @param {number} taxRate       - percentage, e.g. 18
 * @returns {bigint} tax amount in paise
 */
const calculateTax = (taxableAmount, taxRate) => {
  // taxableAmount * taxRate / 100, rounded to nearest paise
  const rateNum = Math.round(taxRate * 100); // e.g. 18% → 1800
  return (taxableAmount * BigInt(rateNum) + 50n) / 10000n;
};

/**
 * Component-wise payment allocation.
 * Splits a payment proportionally between main amount and tax amount.
 *
 * @param {bigint} payment      - total payment in paise
 * @param {bigint} mainAmount   - bill main amount in paise
 * @param {bigint} taxAmount    - bill tax amount in paise
 * @returns {{ mainAllocated: bigint, taxAllocated: bigint }}
 */
const allocateComponentWise = (payment, mainAmount, taxAmount) => {
  const total = mainAmount + taxAmount;
  if (total === 0n) return { mainAllocated: 0n, taxAllocated: 0n };

  // mainAllocated = payment * mainAmount / total (rounded down)
  const mainAllocated = (payment * mainAmount) / total;
  const taxAllocated = payment - mainAllocated;

  return { mainAllocated, taxAllocated };
};

/**
 * Serialize BigInt fields in an object to strings for JSON responses.
 * Prisma returns BigInt for fields declared as BigInt in schema.
 *
 * @param {object} obj
 * @returns {object}
 */
const serializeBigInt = (obj) => {
  return JSON.parse(
    JSON.stringify(obj, (_, v) => (typeof v === 'bigint' ? v.toString() : v))
  );
};

module.exports = {
  toPaise,
  toRupees,
  calculateTax,
  allocateComponentWise,
  serializeBigInt,
};

