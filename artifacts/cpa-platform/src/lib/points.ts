/** $1 = 1000 points */
export const POINTS_PER_DOLLAR = 1000;

/** Convert dollars to points */
export function toPoints(dollars: number): number {
  return Math.round(dollars * POINTS_PER_DOLLAR);
}

/** Convert points to dollars */
export function toDollars(points: number): number {
  return points / POINTS_PER_DOLLAR;
}

/** Format a dollar amount as points with commas e.g. 12,500 pts */
export function formatPoints(dollars: number): string {
  const pts = toPoints(dollars);
  return pts.toLocaleString("en-US") + " pts";
}

/** Format points without the 'pts' suffix */
export function formatPointsRaw(dollars: number): string {
  return toPoints(dollars).toLocaleString("en-US");
}
