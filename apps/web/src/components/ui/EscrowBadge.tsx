import { ICONS } from "@/components/icons";

const LABELS: Record<string, string> = {
  draft: "Draft",
  funded: "Funded",
  paying: "Paying",
  locked: "Locked",
  delivered: "Delivered",
  releasing: "Releasing",
  released: "Released",
  refunding: "Refunding",
  refunded: "Refunded",
  expired: "Expired",
};

/** Transient states share the colour of the state they're heading for. */
const TONE: Record<string, string> = {
  draft: "draft",
  funded: "funded",
  paying: "funded",
  locked: "locked",
  delivered: "delivered",
  releasing: "released",
  released: "released",
  refunding: "refunded",
  refunded: "refunded",
  expired: "expired",
};

export function EscrowBadge({ state }: { state: string }) {
  const tone = TONE[state] ?? "draft";
  const Icon = ICONS[tone as keyof typeof ICONS];
  return (
    <span className="badge" data-state={tone}>
      {Icon ? <Icon size={14} /> : null}
      {LABELS[state] ?? state}
    </span>
  );
}
