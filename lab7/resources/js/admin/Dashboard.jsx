import { useEffect, useState } from 'react';
import { requestJson } from './api.js';
import RequestMessage from './RequestMessage.jsx';

function MetricCard({ label, value }) {
  return (
    <article className="rounded-xl bg-admin-surface p-5 shadow-sm">
      <p className="text-sm text-admin-muted">{label}</p>
      <p className="mt-2 text-4xl font-semibold">{value}</p>
    </article>
  );
}

export default function Dashboard() {
  const [state, setState] = useState({ status: 'loading', products: 0, categories: 0, error: null });

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      requestJson('/api/products', controller.signal),
      requestJson('/api/categories', controller.signal),
    ])
      .then(([products, categories]) => {
        if (controller.signal.aborted) return;
        setState({ status: 'ready', products: products.meta.total, categories: categories.data.length, error: null });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ status: 'error', products: 0, categories: 0, error });
      });

    return () => controller.abort();
  }, []);

  if (state.status !== 'ready') {
    return <RequestMessage status={state.status} message={state.error?.message} />;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <MetricCard label="Усього позицій" value={state.products} />
      <MetricCard label="Категорій" value={state.categories} />
    </div>
  );
}