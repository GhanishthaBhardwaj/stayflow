export default function Chip({ active = false, className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`px-3.5 py-2 max-[900px]:min-h-10 rounded-chip border text-[13px] font-medium text-ink transition-colors duration-200 ${
        active ? 'bg-chip border-chipb' : 'bg-transparent border-line hover:bg-sand'
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
