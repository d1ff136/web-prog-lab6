import { createRoot } from 'react-dom/client';
import ProductNotifications from './components/ProductNotifications.jsx';

const container = document.getElementById('product-notifications-root');

if (container) {
  createRoot(container).render(<ProductNotifications />);
}