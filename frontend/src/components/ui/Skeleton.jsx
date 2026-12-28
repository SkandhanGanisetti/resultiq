export default function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded bg-skeleton ${className}`} aria-hidden="true" />;
}
