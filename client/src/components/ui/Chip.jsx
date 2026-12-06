export default function Chip({ active = false, className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`px-3.5 py-2 max-[900px]:min-h-10 rounded-chip border text-[13px] font-semibold transition-colors duration-200 ${
        active ? 'bg-ink border-ink text-white' : 'bg-transparent border-line text-ink hover:bg-white'
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
