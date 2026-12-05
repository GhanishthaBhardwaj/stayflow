const fieldClass =
  'block w-full mt-1.5 border border-line rounded-md px-3.5 py-3 text-[15px] font-medium text-ink bg-white focus:outline-2 focus:outline-pine focus:outline-offset-1';

function Field({ label, error, hint, className, children }) {
  return (
    <label className={`block text-xs font-semibold text-mut ${className}`}>
      {label}
      {children}
      {hint && !error && <span className="text-[13px] font-medium text-ok">{hint}</span>}
      {error && <span className="block text-[13px] font-medium text-no mt-1">{error}</span>}
    </label>
  );
}

export default function Input({ label, error, hint, className = '', ref, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      <input ref={ref} className={fieldClass} {...props} />
    </Field>
  );
}

export function Textarea({ label, error, hint, className = '', ref, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      <textarea ref={ref} rows={4} className={fieldClass} {...props} />
    </Field>
  );
}

export function Select({ label, error, hint, className = '', ref, children, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      <select ref={ref} className={fieldClass} {...props}>{children}</select>
    </Field>
  );
}
