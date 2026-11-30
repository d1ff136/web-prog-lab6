import { useCallback, useEffect, useRef, useState } from 'react';
import { requestJson, sendJson } from './api.js';
import DeleteProductModal from './DeleteProductModal.jsx';
import Modal from './Modal.jsx';
import Pagination from './Pagination.jsx';
import ProductForm from './ProductForm.jsx';
import RequestMessage from './RequestMessage.jsx';

const EMPTY_DRAFT = { title: '', slug: '', category_id: '', price: '' };
const FORM_ID = 'product-form';

function ProductRow({ product, onEdit, onDelete }) {
  return (
    <tr className="border-t border-admin-line">
      <td className="px-4 py-3 text-admin-muted">{product.id}</td>
      <td className="px-4 py-3 font-medium">{product.title}</td>
      <td className="px-4 py-3">{product.category}</td>
      <td className="px-4 py-3">{product.operation}</td>
      <td className="whitespace-nowrap px-4 py-3">{product.price} {product.currency}</td>
      <td className="whitespace-nowrap px-4 py-3 text-right">
        <button type="button" onClick={() => onEdit(product)} className="rounded-lg px-3 py-1.5 text-sm hover:bg-admin-line">
          Редагувати
        </button>
        <button type="button" onClick={() => onDelete(product)} className="rounded-lg px-3 py-1.5 text-sm text-admin-danger hover:bg-admin-line">
          Видалити
        </button>
      </td>
    </tr>
  );
}

export default function ProductIndex() {
  const headingRef = useRef(null);
  const savingRef = useRef(false);

  const [page, setPage] = useState(1);
  const [state, setState] = useState({ status: 'loading', products: [], lastPage: 1, error: null });
  const [refreshError, setRefreshError] = useState(null);
  const [categories, setCategories] = useState([]);
  const [categoriesError, setCategoriesError] = useState(null);

  const [modal, setModal] = useState(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (targetPage, signal, isRefresh = false) => {
    if (!isRefresh) {
      setState((previous) => ({ ...previous, status: 'loading', error: null }));
    }

    try {
      const body = await requestJson(`/api/products?page=${targetPage}`, signal);
      if (signal?.aborted) return false;

      // сторінка спорожніла (наприклад, після видалення): переходимо на доступну
      if (body.data.length === 0 && targetPage > 1) {
        setPage(Math.max(1, Math.min(targetPage - 1, body.meta.last_page)));
        return true;
      }

      setState({
        status: body.data.length ? 'ready' : 'empty',
        products: body.data,
        lastPage: body.meta.last_page,
        error: null,
      });
      setRefreshError(null);
      return true;
    } catch (error) {
      if (signal?.aborted) return false;

      if (isRefresh) {
        setRefreshError(error);
      } else {
        setState({ status: 'error', products: [], lastPage: 1, error });
      }
      return false;
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(page, controller.signal);
    return () => controller.abort();
  }, [load, page]);

  useEffect(() => {
    const controller = new AbortController();

    requestJson('/api/categories', controller.signal)
      .then((body) => {
        if (!controller.signal.aborted) setCategories(body.data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setCategoriesError(error);
      });

    return () => controller.abort();
  }, []);

  function openModal(next, values = EMPTY_DRAFT) {
    setDraft(values);
    setErrors({});
    setSubmitError(null);
    setModal(next);
  }

  function openCreate() {
    openModal({ mode: 'create' });
  }

  function openEdit(product) {
    openModal(
      { mode: 'edit', id: product.id },
      { title: product.title, slug: product.slug, category_id: String(product.category_id), price: product.price },
    );
  }

  function openDelete(product) {
    openModal({ mode: 'delete', product });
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

  function startSaving() {
    savingRef.current = true;
    setSaving(true);
    setErrors({});
    setSubmitError(null);
  }

  function stopSaving() {
    savingRef.current = false;
    setSaving(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (savingRef.current) return;

    startSaving();

    const payload = {
      title: draft.title,
      slug: draft.slug,
      category_id: draft.category_id === '' ? null : Number(draft.category_id),
      price: draft.price,
    };

    try {
      if (modal.mode === 'create') {
        await sendJson('POST', '/api/products', payload);
      } else {
        await sendJson('PATCH', `/api/products/${modal.id}`, payload);
      }
    } catch (error) {
      stopSaving();

      if (error.status === 422 && error.errors) {
        setErrors(error.errors);
      } else {
        setSubmitError(error.message);
      }
      return;
    }

    stopSaving();
    setModal(null);
    await load(page, undefined, true);
  }

  async function handleDelete() {
    if (savingRef.current) return;

    startSaving();

    try {
      await sendJson('DELETE', `/api/products/${modal.product.id}`);
    } catch (error) {
      stopSaving();
      setSubmitError(error.message);
      return;
    }

    stopSaving();
    // вікно закриваємо після оновлення списку: кнопки видаленого рядка вже немає,
    // тому фокус перейде на заголовок списку
    await load(page, undefined, true);
    setModal(null);
  }

  const isForm = modal && modal.mode !== 'delete';
  const formTitle = modal?.mode === 'edit' ? 'Редагування позиції' : 'Нова позиція';

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold outline-none">
          Список позицій
        </h2>
        <button type="button" onClick={openCreate} className="rounded-lg bg-admin-ink px-4 py-2 text-sm font-medium text-white hover:opacity-90">
          Створити позицію
        </button>
      </div>

      {refreshError && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-admin-danger bg-white p-3 text-sm text-admin-danger">
          <span>Зміни збережено, але список не вдалося оновити. Оновіть його, щоб побачити актуальні дані.</span>
          <button type="button" onClick={() => load(page, undefined, true)} className="rounded-lg bg-admin-ink px-3 py-1.5 text-white">
            Оновити список
          </button>
        </div>
      )}

      {state.status === 'loading' && <RequestMessage status="loading" />}

      {state.status === 'error' && (
        <div className="space-y-3">
          <RequestMessage status="error" message={state.error?.message} />
          <button type="button" onClick={() => load(page)} className="rounded-lg bg-admin-ink px-4 py-2 text-sm text-white">
            Повторити
          </button>
        </div>
      )}

      {state.status === 'empty' && <RequestMessage status="empty" message="Позицій поки немає. Створіть першу." />}

      {state.status === 'ready' && (
        <>
          <div className="overflow-x-auto rounded-xl bg-admin-surface shadow-sm">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <caption className="sr-only">Позиції каталогу</caption>
              <thead className="text-admin-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">ID</th>
                  <th scope="col" className="px-4 py-3 font-medium">Назва</th>
                  <th scope="col" className="px-4 py-3 font-medium">Категорія</th>
                  <th scope="col" className="px-4 py-3 font-medium">Операція</th>
                  <th scope="col" className="px-4 py-3 font-medium">Ціна</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Дії</span></th>
                </tr>
              </thead>
              <tbody>
                {state.products.map((product) => (
                  <ProductRow key={product.id} product={product} onEdit={openEdit} onDelete={openDelete} />
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} lastPage={state.lastPage} onChange={setPage} />
        </>
      )}

      {isForm && (
        <Modal
          title={formTitle}
          onClose={closeModal}
          busy={saving}
          restoreFocusRef={headingRef}
          footer={(
            <>
              <button type="button" onClick={closeModal} disabled={saving} className="rounded-lg px-4 py-2 text-sm hover:bg-admin-line disabled:opacity-40">
                Скасувати
              </button>
              <button type="submit" form={FORM_ID} disabled={saving} className="rounded-lg bg-admin-ink px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
                {saving ? 'Збереження…' : 'Зберегти'}
              </button>
            </>
          )}
        >
          <ProductForm
            formId={FORM_ID}
            values={draft}
            errors={errors}
            generalError={submitError ?? (categoriesError ? 'Не вдалося завантажити категорії.' : null)}
            busy={saving}
            categories={categories}
            onChange={handleChange}
            onSubmit={handleSubmit}
          />
        </Modal>
      )}

      {modal?.mode === 'delete' && (
        <DeleteProductModal
          product={modal.product}
          error={submitError}
          busy={saving}
          restoreFocusRef={headingRef}
          onCancel={closeModal}
          onConfirm={handleDelete}
        />
      )}
    </section>
  );
}