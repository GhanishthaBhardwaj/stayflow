export default function Input({ label, error, hint, className = '', ref, ...props }) {
  return (
    <label className={`block text-xs font-semibold text-mut ${className}`}>
      {label}
      <input
        ref={ref}
        className="block w-full mt-1.5 border border-line rounded-md px-3.5 py-3 text-[15px] font-medium text-ink bg-white focus:outline-2 focus:outline-pine focus:outline-offset-1"
        {...props}
      />
      {hint && !error && <span className="text-[13px] font-medium text-ok">{hint}</span>}
      {error && <span className="block text-[13px] font-medium text-no mt-1">{error}</span>}
    </label>
  );
}
