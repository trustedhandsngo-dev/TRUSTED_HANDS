import { useId } from 'react';
import { cx } from '@/utils/cx';

/** Label, hint and error wiring shared by every input. `children` receives the accessibility props. */
export function FormField({ label, required, hint, error, className, children }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const message = typeof error === 'string' ? error : error?.message;
  const described = [hint && hintId, message && errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
        {required && <span className="text-danger" aria-hidden="true"> *</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(message) || undefined, 'aria-describedby': described, 'aria-required': required || undefined })}
      {hint && <p id={hintId} className="hint">{hint}</p>}
      {message && <p id={errorId} className="field-error" role="alert">{message}</p>}
    </div>
  );
}

export function TextField({ label, registration, error, hint, required, className, type = 'text', ...props }) {
  return (
    <FormField {...{ label, error, hint, required, className }}>
      {(a11y) => <input type={type} className="input" {...a11y} {...registration} {...props} />}
    </FormField>
  );
}

export function TextAreaField({ label, registration, error, hint, required, className, rows = 4, ...props }) {
  return (
    <FormField {...{ label, error, hint, required, className }}>
      {(a11y) => <textarea rows={rows} className="input" {...a11y} {...registration} {...props} />}
    </FormField>
  );
}

export function SelectField({ label, registration, error, hint, required, className, options = [], placeholder, ...props }) {
  return (
    <FormField {...{ label, error, hint, required, className }}>
      {(a11y) => (
        <select className="input" {...a11y} {...registration} {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => {
            const item = typeof option === 'string' ? { value: option, label: option } : option;
            return <option key={item.value} value={item.value}>{item.label}</option>;
          })}
        </select>
      )}
    </FormField>
  );
}

export function CheckboxField({ label, registration, error, hint, className, ...props }) {
  const id = useId();
  const message = typeof error === 'string' ? error : error?.message;
  return (
    <div className={className}>
      <div className="flex gap-3">
        <input id={id} type="checkbox" className="check" aria-invalid={Boolean(message) || undefined} aria-describedby={cx(hint && `${id}-hint`, message && `${id}-error`) || undefined} {...registration} {...props} />
        <label htmlFor={id} className="text-sm">{label}</label>
      </div>
      {hint && <p id={`${id}-hint`} className="hint pl-7.5">{hint}</p>}
      {message && <p id={`${id}-error`} className="field-error pl-7.5" role="alert">{message}</p>}
    </div>
  );
}

/** A file input kept in component state, because file objects do not belong in form values. */
export function FileField({ label, onSelect, error, hint, required, className, accept, multiple, inputKey, capture }) {
  return (
    <FormField {...{ label, error, hint, required, className }}>
      {(a11y) => (
        <input key={inputKey} type="file" accept={accept} multiple={multiple} capture={capture}
          className="input cursor-pointer py-1.5 file:mr-3 file:cursor-pointer file:rounded-brand file:border-0 file:bg-tint file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-primary"
          {...a11y} onChange={(e) => onSelect(multiple ? [...e.target.files] : e.target.files[0] ?? null)} />
      )}
    </FormField>
  );
}

/** Hidden from people; automated spam tends to fill it, and the API refuses such submissions. */
export function Honeypot({ registration }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
      <label>Leave this field empty<input type="text" tabIndex={-1} autoComplete="off" {...registration} /></label>
    </div>
  );
}

export function PasswordField(props) {
  return <TextField type="password" {...props} />;
}
