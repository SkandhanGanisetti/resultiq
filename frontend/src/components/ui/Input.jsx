import { forwardRef, useId } from 'react';

const Input = forwardRef(function Input(
  { label, error, helper, rightElement, className = '', id, ...props },
  ref
) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          ref={ref}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={`block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 ${
            error
              ? 'border-danger focus:ring-danger/30'
              : 'border-line focus:border-primary focus:ring-primary/30'
          } ${rightElement ? 'pr-11' : ''}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">{rightElement}</div>
        )}
      </div>
      {error ? (
        <p id={`${inputId}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      ) : helper ? (
        <p className="mt-1.5 text-xs text-muted">{helper}</p>
      ) : null}
    </div>
  );
});

export default Input;
