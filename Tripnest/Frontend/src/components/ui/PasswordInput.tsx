import { useId, useState } from 'react';
import { EyeIcon } from '../tenant/icons';

/**
 * Password field with a show/hide toggle.
 *
 * A reveal toggle existed on exactly one screen (landlord settings) and nowhere else, so
 * signing in, registering, resetting a password and replacing a signature were all
 * type-blind. On a phone keyboard that's where typos come from, and a mistyped password on
 * the *register* form isn't discovered until the confirm field disagrees.
 *
 * Deliberately defaults to hidden and never persists the revealed state — this is for
 * checking what you typed, not for leaving a password on screen.
 */
export default function PasswordInput({
  value,
  onChange,
  placeholder,
  label,
  autoComplete,
  required,
  disabled,
  className = '',
  inputClassName,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Used for the toggle's accessible name, so screen readers say which field. */
  label?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  /** Wrapper classes — pass the same box styling the surrounding inputs use. */
  className?: string;
  /** Overrides for the inner <input> when a page has its own text styling. */
  inputClassName?: string;
}) {
  const [show, setShow] = useState(false);
  const id = useId();
  const what = label ? label.toLowerCase() : 'password';

  return (
    <div
      className={
        className ||
        'flex items-center rounded-lg border border-gray-200 bg-white px-3 focus-within:border-brand'
      }
    >
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        disabled={disabled}
        className={inputClassName ?? 'w-full bg-transparent py-2.5 text-sm text-ink outline-none'}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        disabled={disabled}
        // aria-pressed communicates the toggle state; the label says which field it belongs to.
        aria-pressed={show}
        aria-controls={id}
        aria-label={show ? `Hide ${what}` : `Show ${what}`}
        title={show ? `Hide ${what}` : `Show ${what}`}
        className="shrink-0 pl-2 text-muted transition-colors hover:text-ink disabled:opacity-50"
      >
        <EyeIcon size={16} off={show} />
      </button>
    </div>
  );
}
