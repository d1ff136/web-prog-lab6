import { createRoot } from 'react-dom/client';
import CategoryIndex from './admin/CategoryIndex.jsx';
import Dashboard from './admin/Dashboard.jsx';
import ProductIndex from './admin/ProductIndex.jsx';

const screens = {
  overview: Dashboard,
  products: ProductIndex,
  categories: CategoryIndex,
};

const container = document.getElementById('admin-content');
const Screen = screens[container.dataset.screen];

createRoot(container).render(<Screen />);