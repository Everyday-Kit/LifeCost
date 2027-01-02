import { plus, type Fraction } from "./money.ts";
export function project(
  net: Fraction,
  days: number,
  actual: number,
  extra: bigint,
  recovery: bigint,
  target?: bigint,
) {
  if (
    !Number.isSafeInteger(days) ||
    days < actual ||
    actual < 1 ||
    net.d <= 0n ||
    extra < 0n ||
    recovery < 0n ||
    (target !== undefined && target <= 0n)
  )
    throw RangeError("scenario");
  const total = plus(net, { n: extra - recovery, d: 1n });
  const daily = { n: total.n, d: total.d * BigInt(days) };
  // Solve n / (d * days) <= target in minor units without display rounding.
  const bound = target ? target * total.d : undefined;
  const required = bound
    ? total.n <= 0n
      ? 1n
      : (total.n + bound - 1n) / bound
    : undefined;
  return {
    total,
    daily,
    required,
    remaining:
      required && required > BigInt(actual) ? required - BigInt(actual) : 0n,
  };
}
