import { useCallback, useEffect, useRef, useState } from 'react';
import { requestJson, sendJson } from './api.js';
import CategoryForm from './CategoryForm.jsx';
import Modal from './Modal.jsx';
import RequestMessage from './RequestMessage.jsx';

const EMPTY_DRAFT = { name: '', slug: '' };
const FORM_ID = 'category-form';

function CategoryRow({ category, onEdit }) {
  return (
    <tr className="border-t border-admin-line">
      <td className="px-4 py-3 text-admin-muted">{category.id}</td>
      <td className="px-4 py-3 font-medium">{category.name}</td>
      <td className="px-4 py-3 text-admin-muted">{category.slug}</td>
      <td className="px-4 py-3">{category.products_count}</td>
      <td className="px-4 py-3 text-right">
        <button
          type="button"
          onClick={() => onEdit(category)}
          className="rounded-lg px-3 py-1.5 text-sm hover:bg-admin-line"
        >
          Редагувати
        </button>
      </td>
    </tr>
  );
}

export default function CategoryIndex() {
  const headingRef = useRef(null);
  const savingRef = useRef(false);

  const [state, setState] = useState({ status: 'loading', categories: [], error: null });
  const [refreshError, setRefreshError] = useState(null);
  const [modal, setModal] = useState(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (signal, isRefresh = false) => {
    if (!isRefresh) {
      setState((previous) => ({ ...previous, status: 'loading', error: null }));
    }

    try {
      const body = await requestJson('/api/categories', signal);
      if (signal?.aborted) return false;

      setState({ status: body.data.length ? 'ready' : 'empty', categories: body.data, error: null });
      setRefreshError(null);
      return true;
    } catch (error) {
      if (signal?.aborted) return false;

      if (isRefresh) {
        setRefreshError(error);
      } else {
        setState({ status: 'error', categories: [], error });
      }
      return false;
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  function openModal(mode, values, id = null) {
    setDraft(values);
    setErrors({});
    setSubmitError(null);
    setModal({ mode, id });
  }

  function openCreate() {
    openModal('create', EMPTY_DRAFT);
  }

  function openEdit(category) {
    openModal('edit', { name: category.name, slug: category.slug }, category.id);
  }

  function closeModal() {
    if (savingRef.current) return;
    setModal(null);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setDraft((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (savingRef.current) return;

    savingRef.current = true;
    setSaving(true);
    setErrors({});
    setSubmitError(null);

    try {
      if (modal.mode === 'create') {
        await sendJson('POST', '/api/categories', draft);
      } else {
        await sendJson('PATCH', `/api/categories/${modal.id}`, draft);
      }
    } catch (error) {
      savingRef.current = false;
      setSaving(false);

      if (error.status === 422 && error.errors) {
        setErrors(error.errors);
      } else {
        setSubmitError(error.message);
      }
      return;
    }

    savingRef.current = false;
    setSaving(false);
    setModal(null);
    await load(undefined, true);
  }

  const title = modal?.mode === 'edit' ? 'Редагування категорії' : 'Нова категорія';

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold outline-none">
          Список категорій
        </h2>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-admin-ink px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Створити категорію
        </button>
      </div>

      {refreshError && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-admin-danger bg-white p-3 text-sm text-admin-danger">
          <span>Зміни збережено, але список не вдалося оновити. Оновіть його, щоб побачити актуальні дані.</span>
          <button type="button" onClick={() => load(undefined, true)} className="rounded-lg bg-admin-ink px-3 py-1.5 text-white">
            Оновити список
          </button>
        </div>
      )}

      {state.status === 'loading' && <RequestMessage status="loading" />}

      {state.status === 'error' && (
        <div className="space-y-3">
          <RequestMessage status="error" message={state.error?.message} />
          <button type="button" onClick={() => load()} className="rounded-lg bg-admin-ink px-4 py-2 text-sm text-white">
            Повторити
          </button>
        </div>
      )}

      {state.status === 'empty' && <RequestMessage status="empty" message="Категорій поки немає. Створіть першу." />}

      {state.status === 'ready' && (
        <div className="overflow-x-auto rounded-xl bg-admin-surface shadow-sm">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <caption className="sr-only">Категорії каталогу</caption>
            <thead className="text-admin-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">ID</th>
                <th scope="col" className="px-4 py-3 font-medium">Назва</th>
                <th scope="col" className="px-4 py-3 font-medium">Slug</th>
                <th scope="col" className="px-4 py-3 font-medium">Позицій</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Дії</span></th>
              </tr>
            </thead>
            <tbody>
              {state.categories.map((category) => (
                <CategoryRow key={category.id} category={category} onEdit={openEdit} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <Modal
          title={title}
          onClose={closeModal}
          busy={saving}
          restoreFocusRef={headingRef}
          footer={(
            <>
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg px-4 py-2 text-sm hover:bg-admin-line disabled:opacity-40"
              >
                Скасувати
              </button>
              <button
                type="submit"
                form={FORM_ID}
                disabled={saving}
                className="rounded-lg bg-admin-ink px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {saving ? 'Збереження…' : 'Зберегти'}
              </button>
            </>
          )}
        >
          <CategoryForm
            formId={FORM_ID}
            values={draft}
            errors={errors}
            generalError={submitError}
            busy={saving}
            onChange={handleChange}
            onSubmit={handleSubmit}
          />
        </Modal>
      )}
    </section>
  );
}