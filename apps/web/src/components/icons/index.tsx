import { CubeIcon } from "./CubeIcon";

/**
 * Semantic icon set (design.md §11 / D28). Functional glyphs only — escrow states, identity,
 * money and verification concepts that recur in badges/empty-states. Never decorative.
 *
 * Palette ties back to tokens already in globals.css: the neutral triple reuses the secondary
 * button's bevel colors (mist/line), and the status triples are light/mid/dark steps toward each
 * state color (--signal, --lock, --danger) — so a new icon reads as the same object as the
 * buttons and badges it sits next to, not an import.
 */

const NEUTRAL = { top: "#ffffff", left: "#f0f3ee", right: "#dce1da", stroke: "#dce1da" };
const SIGNAL = { top: "#d5f6d7", left: "#6fae8c", right: "#0e5c3f" };
const LOCK = { top: "#f3dfb8", left: "#d1a25a", right: "#b07a1e" };
const DANGER = { top: "#f0c9c5", left: "#c97b72", right: "#a3342a" };
const INK = { top: "#f0f3ee", left: "#575d56", right: "#323432" };

export function LockedIcon(props: { size?: number }) {
  return <CubeIcon {...LOCK} mark="dot" markColor="#080a09" label="Locked" {...props} />;
}

export function FundedIcon(props: { size?: number }) {
  return <CubeIcon {...LOCK} mark="bar" markColor="#080a09" label="Funded" {...props} />;
}

export function ReleasedIcon(props: { size?: number }) {
  return <CubeIcon {...SIGNAL} mark="check" markColor="#0e5c3f" label="Released" {...props} />;
}

export function RefundedIcon(props: { size?: number }) {
  return <CubeIcon {...DANGER} mark="x" markColor="#a3342a" label="Refunded" {...props} />;
}

export function PendingIcon(props: { size?: number }) {
  return <CubeIcon {...NEUTRAL} mark="ring" markColor="#505650" label="Pending" {...props} />;
}

export function WalletIcon(props: { size?: number }) {
  return <CubeIcon {...INK} mark="ring" markColor="#080a09" label="Wallet" {...props} />;
}

export function PasskeyIcon(props: { size?: number }) {
  return <CubeIcon {...INK} mark="key" markColor="#080a09" label="Passkey" {...props} />;
}

export function MilestoneIcon(props: { size?: number }) {
  return <CubeIcon {...NEUTRAL} mark="flag" markColor="#080a09" label="Milestone" {...props} />;
}

export function CredentialIcon(props: { size?: number }) {
  return <CubeIcon {...NEUTRAL} mark="lines" markColor="#080a09" label="Credential" {...props} />;
}

export function VerifyIcon(props: { size?: number }) {
  return <CubeIcon {...SIGNAL} mark="check" markColor="#0e5c3f" label="Verify" {...props} />;
}

export const ICONS = {
  draft: PendingIcon,
  funded: FundedIcon,
  locked: LockedIcon,
  delivered: MilestoneIcon,
  released: ReleasedIcon,
  refunded: RefundedIcon,
  expired: RefundedIcon,
} as const;
