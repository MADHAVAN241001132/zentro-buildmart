'use client';

import { useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  preventAutofill?: boolean;
}

export function PasswordInput({
  className = '',
  preventAutofill = false,
  autoComplete,
  onFocus,
  readOnly,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const [unlocked, setUnlocked] = useState(!preventAutofill);

  return (
    <div className="relative flex w-full min-w-0 items-center">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        autoComplete={preventAutofill ? 'new-password' : autoComplete}
        readOnly={preventAutofill ? !unlocked : readOnly}
        onFocus={(e) => {
          if (preventAutofill && !unlocked) setUnlocked(true);
          onFocus?.(e);
        }}
        suppressHydrationWarning
        className={`w-full min-w-0 pr-10 ${className}`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
        className="absolute right-2.5 inline-flex h-7 w-7 items-center justify-center rounded text-ink-muted hover:text-ink focus:outline-none"
      >
        {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
      </button>
    </div>
  );
}
