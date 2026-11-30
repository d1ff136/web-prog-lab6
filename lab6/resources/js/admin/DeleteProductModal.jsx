import Modal from './Modal.jsx';

export default function DeleteProductModal({ product, error, busy, restoreFocusRef, onCancel, onConfirm }) {
  return (
    <Modal
      title="Видалення позиції"
      onClose={onCancel}
      busy={busy}
      restoreFocusRef={restoreFocusRef}
      footer={(
        <>
          <button
            type="button"
            data-autofocus=""
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg px-4 py-2 text-sm hover:bg-admin-line disabled:opacity-40"
          >
            Скасувати
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="rounded-lg bg-admin-danger px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {busy ? 'Видалення…' : 'Видалити'}
          </button>
        </>
      )}
    >
      {error && (
        <p role="alert" className="mb-3 rounded-lg border border-admin-danger p-3 text-sm text-admin-danger">
          {error}
        </p>
      )}
      <p className="text-sm">
        Видалити позицію <strong>«{product.title}»</strong>? Цю дію не можна скасувати.
      </p>
    </Modal>
  );
}