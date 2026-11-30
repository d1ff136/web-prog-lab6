function Field({ label, name, value, error, onChange, autoFocus = false, hint = null }) {
  const inputId = `category-${name}`;

  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-sm font-medium">{label}</label>
      <input
        id={inputId}
        name={name}
        type="text"
        value={value}
        onChange={onChange}
        required
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${inputId}-error` : undefined}
        data-autofocus={autoFocus ? '' : undefined}
        className="w-full rounded-lg border border-admin-line bg-white px-3 py-2 text-sm"
      />
      {hint && !error && <p className="text-xs text-admin-muted">{hint}</p>}
      {error && <p id={`${inputId}-error`} className="text-sm text-admin-danger">{error}</p>}
    </div>
  );
}

export default function CategoryForm({ formId, values, errors, generalError, busy, onChange, onSubmit }) {
  return (
    <form id={formId} onSubmit={onSubmit} className="space-y-4">
      <fieldset disabled={busy} className="space-y-4">
        {generalError && (
          <p role="alert" className="rounded-lg border border-admin-danger p-3 text-sm text-admin-danger">
            {generalError}
          </p>
        )}
        <Field label="Назва" name="name" value={values.name} error={errors.name?.[0]} onChange={onChange} autoFocus />
        <Field
          label="Slug"
          name="slug"
          value={values.slug}
          error={errors.slug?.[0]}
          onChange={onChange}
          hint="Малі латинські літери, цифри та дефіси, наприклад kholodylnyky"
        />
      </fieldset>
    </form>
  );
}