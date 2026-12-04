import { useId } from 'react';
import { cx } from '@/utils/cx';

/** Several choices shown as toggles. Each is a real checkbox, so keyboards and screen readers work. */
export function ChipGroup({ legend, options, value = [], onChange, error, required, hint }) {
  const id = useId();
  const toggle = (option) => onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="label">{legend}{required && <span className="text-danger" aria-hidden="true"> *</span>}</legend>
      {hint && <p className="hint !mt-0 mb-2">{hint}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className={cx('inline-flex min-h-10 cursor-pointer items-center rounded-full border px-4 py-1.5 text-sm font-medium has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-secondary',
            value.includes(option) ? 'border-primary bg-primary text-on-primary' : 'border-[#c3c9bd] bg-white hover:border-primary')}>
            <input type="checkbox" className="sr-only" checked={value.includes(option)} onChange={() => toggle(option)} />
            {option}
          </label>
        ))}
      </div>
      {error && <p id={`${id}-error`} className="field-error" role="alert">{error}</p>}
    </fieldset>
  );
}
