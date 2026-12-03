export function ErrorNote({
  children,
  onRetry,
}: {
  children: React.ReactNode;
  onRetry?: () => void;
}) {
  return (
    <div className="error-note" role="alert">
      <span>{children}</span>
      {onRetry ? <button onClick={onRetry}>Retry</button> : null}
    </div>
  );
}

export function PendingNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="pending-note" role="status">
      {children}
    </div>
  );
}
