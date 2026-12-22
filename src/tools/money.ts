// The tools speak euros and the domain cents, so amounts are converted only here (see docs/adr/0001).
export function eurosToCents(euros: number): number {
  return Math.round(euros * 100);
}

export function centsToEuros(cents: number): number {
  return cents / 100;
}
