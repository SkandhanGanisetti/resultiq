import { LoaderCircle } from 'lucide-react';

const variants = {
  primary: 'bg-primary text-on-primary hover:bg-primary-dark focus-visible:outline-primary',
  secondary: 'border border-line bg-surface text-ink hover:bg-hover focus-visible:outline-primary',
  danger: 'bg-danger text-on-primary hover:bg-danger-dark focus-visible:outline-danger',
};

export default function Button({
  children,
  variant = 'primary',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
