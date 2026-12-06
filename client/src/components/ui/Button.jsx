const variants = {
  primary: 'border-transparent bg-sun text-ink hover:bg-sund',
  dark: 'border-transparent bg-ink text-white hover:bg-pine',
  outline: 'bg-transparent border-ink text-ink hover:bg-ink hover:text-white',
  light: 'border-transparent bg-white text-ink hover:bg-sand',
};

export default function Button({ variant = 'primary', small = false, className = '', loading = false, disabled = false, children, ...props }) {
  const size = small ? 'min-h-9 max-[900px]:min-h-10 px-4 text-[13px]' : 'min-h-[46px] px-[22px] text-sm';
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 border rounded-btn font-semibold transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed ${size} ${variants[variant]} ${className}`}
      {...props}
      disabled={loading || disabled}
    >
      {loading ? 'Please wait...' : children}
    </button>
  );
}
