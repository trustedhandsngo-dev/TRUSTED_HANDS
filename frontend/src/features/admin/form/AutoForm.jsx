import { useId, useMemo, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { CheckboxField, FormField, SelectField, TextAreaField, TextField } from '@/components/forms/Fields';
import { useApi } from '@/hooks/useApi';
import { applyServerError } from '@/utils/forms';
import { cx } from '@/utils/cx';
import { MediaInput } from '../media/MediaPicker';
import { ChoiceList } from './ChoiceList';
import { fromForm, schemaFor, toForm } from './model';

const toOption = (item) => (typeof item === 'string' ? { value: item, label: item } : item);
const errorAt = (errors, path) => path.split('.').reduce((node, key) => node?.[key], errors);
const messageAt = (errors, path) => { const node = errorAt(errors, path); return node?.message ?? node?.root?.message; };
const wide = ['textarea', 'repeater', 'group', 'medialist', 'multirelation', 'multiselect', 'lines', 'section', 'media', 'checkbox'];
const inputTypes = { email: 'email', phone: 'tel', url: 'url', number: 'number', date: 'date', datetime: 'datetime-local', password: 'password' };

/** Options loaded from the API, always including whatever the record already points at. */
function useRelationOptions(field, current) {
  const { data, error } = useApi(field.source, { params: field.params ?? { limit: 100 } });
  return useMemo(() => {
    const label = field.optionLabel ?? ((item) => item.title ?? item.name ?? item.fullName ?? item.participantName);
    const options = (data ?? []).map((item) => ({ value: item._id, label: label(item) }));
    for (const item of [current].flat()) {
      if (item && typeof item === 'object' && item._id && !options.some((o) => o.value === item._id)) options.push({ value: item._id, label: label(item) ?? 'Current selection' });
    }
    return { options, loading: !data && !error, error };
  }, [data, error, current, field]);
}

function Relation({ field, path, form, current }) {
  const { options, loading, error } = useRelationOptions(field, current);
  const message = messageAt(form.formState.errors, path);
  const problem = message ?? (error ? `Options could not be loaded. ${error.message}` : undefined);
  return (
    <Controller control={form.control} name={path} render={({ field: input }) => (field.type === 'relation'
      ? <SelectField label={field.label} required={field.required} hint={field.hint} error={problem} options={options} placeholder={loading ? 'Loading…' : field.placeholder ?? (field.required ? 'Choose one' : 'None')} registration={input} />
      : <ChoiceList label={field.label} required={field.required} hint={field.hint} error={problem} options={options} loading={loading} value={input.value} onChange={input.onChange} />)} />
  );
}

function Repeater({ field, path, form, record }) {
  const { fields: rows, append, remove, move } = useFieldArray({ control: form.control, name: path });
  const [opened, setOpened] = useState(() => new Set());
  const id = useId();
  const values = useWatch({ control: form.control, name: path }) ?? [];
  const failed = errorAt(form.formState.errors, path);
  const noun = field.itemLabel ?? 'entry';
  const toggle = (key) => setOpened((old) => { const next = new Set(old); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  const add = () => { setOpened((old) => new Set(old).add(rows.length)); append(toForm({}, field.fields)); };

  return (
    <fieldset>
      <legend className="label">{field.label}</legend>
      {field.hint && <p className="hint mb-2">{field.hint}</p>}
      <ul className="space-y-2">
        {rows.map((row, index) => {
          const open = opened.has(index) || Boolean(failed?.[index]);
          const value = values[index] ?? {};
          const title = value[field.titleKey ?? field.fields[0].name] || `${noun[0].toUpperCase()}${noun.slice(1)} ${index + 1}`;
          const bodyId = `${id}-${row.id}`;
          return (
            <li key={row.id} className={cx('rounded-brand border', failed?.[index] ? 'border-danger' : 'border-line')}>
              <div className="flex items-center gap-1 pr-1">
                <button type="button" aria-expanded={open} aria-controls={bodyId} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-3 text-left text-sm font-semibold"
                  onClick={() => toggle(index)}>
                  <ChevronDown className={cx('size-4 shrink-0', !open && '-rotate-90')} aria-hidden="true" /><span className="truncate">{String(title)}</span>
                </button>
                <button type="button" className="grid size-9 place-items-center rounded-brand hover:bg-tint disabled:opacity-35" disabled={index === 0} onClick={() => { setOpened(new Set()); move(index, index - 1); }} aria-label={`Move ${noun} ${index + 1} up`}><ArrowUp className="size-4" aria-hidden="true" /></button>
                <button type="button" className="grid size-9 place-items-center rounded-brand hover:bg-tint disabled:opacity-35" disabled={index === rows.length - 1} onClick={() => { setOpened(new Set()); move(index, index + 1); }} aria-label={`Move ${noun} ${index + 1} down`}><ArrowDown className="size-4" aria-hidden="true" /></button>
                <button type="button" className="grid size-9 place-items-center rounded-brand text-danger hover:bg-danger/10" onClick={() => { setOpened(new Set()); remove(index); }} aria-label={`Remove ${noun} ${index + 1}`}><Trash2 className="size-4" aria-hidden="true" /></button>
              </div>
              {open && <div id={bodyId} className="border-t border-line p-3"><Fields fields={field.fields} prefix={`${path}.${index}.`} form={form} record={record?.[index]} /></div>}
            </li>
          );
        })}
      </ul>
      {rows.length < (field.max ?? 100) && <Button variant="secondary" size="sm" icon={Plus} className="mt-2" onClick={add}>Add {noun}</Button>}
      {messageAt(form.formState.errors, path) && <p className="field-error" role="alert">{messageAt(form.formState.errors, path)}</p>}
    </fieldset>
  );
}

function FieldView({ field, path, form, record }) {
  const error = messageAt(form.formState.errors, path);
  const shared = { label: field.label, required: field.required, hint: field.hint, error };
  const current = record?.[field.name];
  switch (field.type) {
    case 'section':
      return <div className="border-t border-line pt-4"><h3 className="text-base">{field.label}</h3>{field.hint && <p className="mt-1 text-sm text-muted">{field.hint}</p>}</div>;
    case 'textarea':
    case 'lines':
      return <TextAreaField {...shared} rows={field.rows ?? 4} maxLength={field.maxLength} hint={field.hint ?? (field.type === 'lines' ? 'One item per line.' : undefined)} registration={form.register(path)} />;
    case 'select':
      return <SelectField {...shared} options={(field.options ?? []).map(toOption)} placeholder={field.placeholder ?? (field.default === undefined || field.default === '' ? 'Choose one' : undefined)} registration={form.register(path)} />;
    case 'checkbox':
      return <CheckboxField label={field.label} hint={field.hint} error={error} registration={form.register(path)} />;
    case 'relation':
    case 'multirelation':
      return <Relation field={field} path={path} form={form} current={current} />;
    case 'multiselect':
      return <Controller control={form.control} name={path} render={({ field: input }) => <ChoiceList {...shared} options={(field.options ?? []).map(toOption)} value={input.value} onChange={input.onChange} />} />;
    case 'media':
    case 'medialist':
      return <Controller control={form.control} name={path} render={({ field: input }) => <MediaInput {...shared} kind={field.kind} multiple={field.type === 'medialist'} value={input.value} onChange={input.onChange} />} />;
    case 'repeater':
      return <Repeater field={field} path={path} form={form} record={current} />;
    case 'group':
      return <fieldset className="rounded-brand border border-line p-3"><legend className="px-1 text-sm font-semibold">{field.label}</legend><Fields fields={field.fields} prefix={`${path}.`} form={form} record={current} /></fieldset>;
    case 'color':
      return <ColorField field={field} path={path} form={form} error={error} />;
    default:
      return (
        <TextField {...shared} label={field.type === 'datetime' ? `${field.label} (India time)` : field.label} type={inputTypes[field.type] ?? 'text'} registration={form.register(path)} maxLength={field.maxLength}
          hint={field.hint ?? (field.type === 'tags' ? 'Separate with commas.' : undefined)} autoComplete={field.type === 'password' ? field.autoComplete ?? 'new-password' : 'off'}
          {...(field.type === 'number' && { min: field.min ?? 0, max: field.max, step: field.step ?? 'any', inputMode: 'decimal' })} />
      );
  }
}

function ColorField({ field, path, form, error }) {
  const value = useWatch({ control: form.control, name: path });
  return (
    <FormField label={field.label} required={field.required} hint={field.hint} error={error}>
      {(a11y) => (
        <div className="flex gap-2">
          <input type="color" aria-label={`${field.label} picker`} className="h-11 w-14 shrink-0 cursor-pointer rounded-brand border border-line bg-white p-1"
            value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => form.setValue(path, e.target.value.toUpperCase(), { shouldDirty: true, shouldValidate: true })} />
          <input className="input" {...a11y} {...form.register(path)} maxLength={7} />
        </div>
      )}
    </FormField>
  );
}

function Fields({ fields, prefix = '', form, record }) {
  const conditional = fields.some((f) => f.show);
  const values = useWatch({ control: form.control, name: prefix ? prefix.slice(0, -1) : undefined, disabled: !conditional });
  const all = useWatch({ control: form.control, disabled: !conditional });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.filter((f) => !f.show || f.show(values ?? {}, all)).map((field) => (
        <div key={field.name} className={cx('min-w-0', (field.span === 2 || (field.span !== 1 && wide.includes(field.type))) && 'sm:col-span-2')}>
          <FieldView field={field} path={`${prefix}${field.name}`} form={form} record={record} />
        </div>
      ))}
    </div>
  );
}

/**
 * A validated form generated from field definitions (see model.js). `onSubmit` receives the API
 * payload and may throw; field errors from the server appear beside their inputs and everything the
 * person typed is kept. `children` renders below the fields.
 */
export function AutoForm({ fields, record, onSubmit, submitLabel = 'Save', onCancel, formId, hideActions = false, resetOnSuccess = false, children }) {
  const schema = useMemo(() => schemaFor(fields), [fields]);
  const form = useForm({ resolver: zodResolver(schema), defaultValues: toForm(record, fields), mode: 'onTouched' });
  const [failure, setFailure] = useState('');
  const { isSubmitting, errors, submitCount } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setFailure('');
    try {
      await onSubmit(fromForm(values, fields), values);
      if (resetOnSuccess) form.reset(toForm({}, fields));
    } catch (error) {
      const parsed = applyServerError(error, form.setError, { silent: true });
      setFailure(parsed.fields.length ? `${parsed.message}. ${parsed.fields.map((f) => (f.field ? `${f.field}: ${f.message}` : f.message)).slice(0, 4).join('. ')}` : parsed.message);
    }
  });

  return (
    <form id={formId} onSubmit={submit} noValidate className="space-y-4">
      <Fields fields={fields} form={form} record={record} />
      {children}
      {submitCount > 0 && Object.keys(errors).length > 0 && !failure && <Notice tone="danger">Check the highlighted fields and try again.</Notice>}
      {failure && <Notice tone="danger">{failure}</Notice>}
      {!hideActions && (
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {onCancel && <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>Cancel</Button>}
          <Button type="submit" loading={isSubmitting}>{submitLabel}</Button>
        </div>
      )}
    </form>
  );
}
