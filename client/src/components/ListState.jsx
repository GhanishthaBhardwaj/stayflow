import Button from './ui/Button';

export function SkeletonGrid({ count = 4, height = 340, min = 270 }) {
  return (
    <div className="grid gap-7" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))` }} role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className="skeleton rounded-photo" style={{ height }} />
          <div className="skeleton rounded h-3 w-1/3 mt-4" />
          <div className="skeleton rounded h-4 w-2/3 mt-3" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonRows({ count = 3 }) {
  return (
    <div className="grid gap-4" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton rounded-card h-[88px]" />
      ))}
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="card p-10 text-center">
      <h2 className="serif text-[22px]">{title}</h2>
      {text && <p className="text-mut mt-2 max-w-md mx-auto">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card p-10 text-center">
      <h2 className="serif text-[22px]">Could not load this</h2>
      <p className="text-mut mt-2">{message}</p>
      {onRetry && (
        <div className="mt-6"><Button variant="outline" small onClick={onRetry}>Try again</Button></div>
      )}
    </div>
  );
}
