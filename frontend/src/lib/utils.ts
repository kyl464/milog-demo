/**
 * Returns the scholarly rank based on the user's level
 */
export function getRank(level: number): string {
  if (level < 5) return 'Novice';
  if (level < 10) return 'Pro';
  if (level < 20) return 'Elite';
  if (level < 50) return 'Master';
  return 'Legend';
}

/**
 * Formats a calorie value with tabular-nums consistency
 */
export function formatKcal(val: number): string {
  return val.toLocaleString();
}
