export default function Spinner() {
  return (
    <div className="grid place-items-center py-16" role="status" aria-label="Loading">
      <div className="w-8 h-8 rounded-full border-2 border-line border-t-ink animate-spin" />
    </div>
  );
}
