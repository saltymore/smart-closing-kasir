import { InputHTMLAttributes, TextareaHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  prefix?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, prefix, className = '', id, ...props }, ref) => {
    const inputId = id || props.name;
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-navy-800 mb-1.5"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {prefix && (
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-500 font-display text-sm pointer-events-none">
              {prefix}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={`
              w-full h-12 rounded-xl border bg-white text-navy-950 font-display
              placeholder:text-navy-500/50 placeholder:font-body
              transition-colors duration-150
              focus:outline-none focus:ring-2 focus:ring-navy-600 focus:border-navy-600
              ${prefix ? 'pl-11' : 'pl-3.5'} pr-3.5
              ${error ? 'border-status-minus' : 'border-navy-100'}
              ${className}
            `}
            {...props}
          />
        </div>
        {hint && !error && <p className="mt-1 text-xs text-navy-500">{hint}</p>}
        {error && <p className="mt-1 text-xs text-status-minus">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ label, error, className = '', id, ...props }, ref) => {
    const inputId = id || props.name;
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-navy-800 mb-1.5"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={`
            w-full rounded-xl border bg-white text-navy-950 px-3.5 py-3
            placeholder:text-navy-500/50
            transition-colors duration-150
            focus:outline-none focus:ring-2 focus:ring-navy-600 focus:border-navy-600
            ${error ? 'border-status-minus' : 'border-navy-100'}
            ${className}
          `}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-status-minus">{error}</p>}
      </div>
    );
  }
);

TextArea.displayName = 'TextArea';
