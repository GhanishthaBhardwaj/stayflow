import Chip from './ui/Chip';

export default function Pagination({ pagination, onChange }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages } = pagination;

  return (
    <nav className="flex justify-center flex-wrap gap-1.5 mt-2" aria-label="Pagination">
      <Chip disabled={page === 1} onClick={() => onChange(page - 1)} className="disabled:opacity-50">Previous</Chip>
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <Chip key={n} active={n === page} className="min-w-10" onClick={() => onChange(n)}>{n}</Chip>
      ))}
      <Chip disabled={page === pages} onClick={() => onChange(page + 1)} className="disabled:opacity-50">Next</Chip>
    </nav>
  );
}
