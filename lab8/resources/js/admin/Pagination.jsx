export default function Pagination({ page, lastPage, onChange }) {
  if (lastPage <= 1) {
    return null;
  }

  return (
    <nav aria-label="Сторінки" className="mt-4 flex items-center justify-between gap-3">
      <button
        type="button"
        className="rounded-lg bg-admin-surface px-3 py-2 text-sm hover:bg-admin-line disabled:opacity-40"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        ← Назад
      </button>
      <span className="text-sm text-admin-muted">Сторінка {page} з {lastPage}</span>
      <button
        type="button"
        className="rounded-lg bg-admin-surface px-3 py-2 text-sm hover:bg-admin-line disabled:opacity-40"
        disabled={page >= lastPage}
        onClick={() => onChange(page + 1)}
      >
        Далі →
      </button>
    </nav>
  );
}