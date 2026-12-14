import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

window.Pusher = Pusher;

// Журнал клієнтської бібліотеки лише в режимі розробки.
if (import.meta.env.DEV) {
  Pusher.logToConsole = true;
}

const key = import.meta.env.VITE_PUSHER_APP_KEY;
const cluster = import.meta.env.VITE_PUSHER_APP_CLUSTER;

// У браузер потрапляють лише публічний key і cluster.
const echo =
  key && cluster
    ? new Echo({ broadcaster: 'pusher', key, cluster, forceTLS: true })
    : null;

if (!echo) {
  console.warn('Pusher не налаштовано: задайте PUSHER_APP_KEY і PUSHER_APP_CLUSTER та перезберіть фронтенд.');
}

export default echo;