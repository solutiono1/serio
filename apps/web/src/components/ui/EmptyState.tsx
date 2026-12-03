import Link from "next/link";
import type { ComponentType } from "react";

export function EmptyState({
  title,
  body,
  ctaHref,
  ctaLabel,
  icon: Icon,
}: {
  title: string;
  body: string;
  ctaHref?: string;
  ctaLabel?: string;
  icon?: ComponentType<{ size?: number }>;
}) {
  return (
    <div className="empty-state">
      {Icon ? <Icon size={32} /> : null}
      <h3 style={{ fontSize: 20, fontWeight: 400, letterSpacing: "-0.02em" }}>{title}</h3>
      <p>{body}</p>
      {ctaHref && ctaLabel ? (
        <Link href={ctaHref} className="raised small">
          <span className="raised-face">{ctaLabel}</span>
        </Link>
      ) : null}
    </div>
  );
}
