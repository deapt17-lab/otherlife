export function Portal({ className = "", fast = false }: { className?: string; fast?: boolean }) {
  return (
    <div className={`portal ${fast ? "fast" : ""} ${className}`} aria-hidden>
      <div className="ring" />
      <div className="ring" />
      <div className="ring" />
      <div className="core" />
    </div>
  );
}
