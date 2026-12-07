/**
 * Sidebar navigation glyphs. Same visual language as the bracket-S mark: solid rects/polygons,
 * monoweight, currentColor — these are never decorative, each names the section it sits beside.
 */

type IconProps = { size?: number };

export function DashboardIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <rect x="2" y="2" width="7" height="7" />
      <rect x="11" y="2" width="7" height="7" />
      <rect x="2" y="11" width="7" height="7" />
      <rect x="11" y="11" width="7" height="7" />
    </svg>
  );
}

export function NewDealIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <rect x="8" y="2" width="4" height="16" />
      <rect x="2" y="8" width="16" height="4" />
    </svg>
  );
}

export function SwapIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <rect x="2" y="5" width="12" height="3" />
      <polygon points="14,3.5 14,10.5 19,7" />
      <rect x="6" y="12" width="12" height="3" />
      <polygon points="6,10.5 6,17.5 1,14" />
    </svg>
  );
}

export function PayoutsIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <rect x="2" y="15" width="16" height="3" />
      <rect x="8.5" y="2" width="3" height="10" />
      <polygon points="5,7 15,7 10,2" />
    </svg>
  );
}

export function IncomeIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <rect x="2" y="12" width="4" height="6" />
      <rect x="8" y="7" width="4" height="11" />
      <rect x="14" y="2" width="4" height="16" />
    </svg>
  );
}
