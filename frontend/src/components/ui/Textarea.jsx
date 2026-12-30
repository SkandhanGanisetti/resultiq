import { forwardRef, useId } from 'react';

const Textarea = forwardRef(function Textarea({ label, error, helper, className = '', id, rows = 5, ...props }, ref) {
  const autoId = useId();
  const textareaId = id || autoId;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={textareaId} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        ref={ref}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${textareaId}-error` : undefined}
        className={`block w-full resize-y rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 ${
          error
            ? 'border-danger focus:ring-danger/30'
            : 'border-line focus:border-primary focus:ring-primary/30'
        }`}
        {...props}
      />
      {error ? (
        <p id={`${textareaId}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      ) : helper ? (
        <p className="mt-1.5 text-xs text-muted">{helper}</p>
      ) : null}
    </div>
  );
});

export default Textarea;
