function Field({ id, label, error, hint = null, children }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-admin-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-sm text-admin-danger">{error}</p>}
    </div>
  );
}

const inputClass = 'w-full rounded-lg border border-admin-line bg-white px-3 py-2 text-sm';

export default function ProductForm({ formId, values, errors, generalError, busy, categories, onChange, onSubmit }) {
  const describe = (name) => (errors[name]?.[0] ? `product-${name}-error` : undefined);

  return (
    <form id={formId} onSubmit={onSubmit} className="space-y-4">
      <fieldset disabled={busy} className="space-y-4">
        {generalError && (
          <p role="alert" className="rounded-lg border border-admin-danger p-3 text-sm text-admin-danger">
            {generalError}
          </p>
        )}

        <Field id="product-title" label="Назва" error={errors.title?.[0]}>
          <input
            id="product-title" name="title" type="text" value={values.title} onChange={onChange} required
            aria-invalid={errors.title ? 'true' : 'false'} aria-describedby={describe('title')}
            data-autofocus="" className={inputClass}
          />
        </Field>

        <Field id="product-slug" label="Slug" error={errors.slug?.[0]} hint="Малі латинські літери, цифри та дефіси">
          <input
            id="product-slug" name="slug" type="text" value={values.slug} onChange={onChange} required
            aria-invalid={errors.slug ? 'true' : 'false'} aria-describedby={describe('slug')}
            className={inputClass}
          />
        </Field>

        <Field id="product-category_id" label="Категорія" error={errors.category_id?.[0]}>
          <select
            id="product-category_id" name="category_id" value={values.category_id} onChange={onChange} required
            aria-invalid={errors.category_id ? 'true' : 'false'} aria-describedby={describe('category_id')}
            className={inputClass}
          >
            <option value="">— Оберіть категорію —</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </Field>

        <Field id="product-price" label="Ціна, ₴" error={errors.price?.[0]}>
          <input
            id="product-price" name="price" type="number" min="0" step="0.01" inputMode="decimal"
            value={values.price} onChange={onChange} required
            aria-invalid={errors.price ? 'true' : 'false'} aria-describedby={describe('price')}
            className={inputClass}
          />
        </Field>
      </fieldset>
    </form>
  );
}