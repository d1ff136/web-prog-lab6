# lab8-setup.ps1 - запускати з кореня lab8 (поруч з artisan)
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
function Load($p) { [System.IO.File]::ReadAllText((Join-Path $PWD.Path $p), $utf8) }
function Save($p, $t) {
    $full = Join-Path $PWD.Path $p
    $dir = Split-Path $full -Parent
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    [System.IO.File]::WriteAllText($full, $t, $utf8)
}
if (-not (Test-Path artisan)) { throw "Запустіть скрипт у корені lab8 (поруч з artisan)" }

# ---------- PHP ----------
Save 'app/Events/ProductCreated.php' @'
<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;
use Illuminate\Foundation\Events\Dispatchable;

/** Публічна подія: до каналу products потрапляють лише id, назва й URL картки. */
class ProductCreated implements ShouldBroadcast, ShouldDispatchAfterCommit
{
    use Dispatchable;

    public function __construct(
        public int $id,
        public string $title,
        public string $slug,
    ) {
    }

    /** @return array<int, Channel> */
    public function broadcastOn(): array
    {
        return [new Channel('products')];
    }

    public function broadcastAs(): string
    {
        return 'product.created';
    }

    public function broadcastQueue(): string
    {
        return 'broadcasts';
    }

    /** @return array<string, mixed> */
    public function broadcastWith(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'url' => route('catalog.show', $this->slug),
        ];
    }
}
'@

Save 'app/Mail/NewProductMail.php' @'
<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** Лише вміст листа; у чергу його ставить Job SendNewProductEmail. */
class NewProductMail extends Mailable
{
    public function __construct(
        public string $title,
        public string $url,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Новий товар: '.$this->title);
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.products.created');
    }
}
'@

Save 'resources/views/mail/products/created.blade.php' @'
<x-mail::message>
# Новий товар у каталозі

У каталозі з’явився новий товар: **{{ $title }}**.

<x-mail::button :url="$url">
Переглянути товар
</x-mail::button>

З повагою,<br>
{{ config('app.name') }}
</x-mail::message>
'@

Save 'app/Jobs/SendNewProductEmail.php' @'
<?php

namespace App\Jobs;

use App\Mail\NewProductMail;
use App\Models\Product;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class SendNewProductEmail implements ShouldQueue
{
    use Queueable;

    /** Кількість спроб; після вичерпання Job потрапляє до failed_jobs. */
    public int $tries = 3;

    /** Менше за timeout worker (60) і retry_after (90), більше за SMTP-timeout (10). */
    public int $timeout = 30;

    public function __construct(public int $productId)
    {
        $this->onQueue('mail');
    }

    /** Пауза між спробами, секунди. */
    public function backoff(): int
    {
        return 5;
    }

    public function handle(): void
    {
        $product = Product::query()->find($this->productId);
        $to = config('mail.new_product_to');

        if ($product === null || empty($to)) {
            Log::warning('Лист про новий товар не надіслано', ['id' => $this->productId]);

            return;
        }

        Mail::to($to)->send(new NewProductMail(
            $product->title,
            route('catalog.show', $product->slug),
        ));
    }

    public function failed(Throwable $exception): void
    {
        Log::error('Не вдалося надіслати лист про новий товар', [
            'id' => $this->productId,
            'error' => $exception->getMessage(),
        ]);
    }
}
'@

Save 'app/Services/ProductService.php' @'
<?php

namespace App\Services;

use App\Events\ProductCreated;
use App\Jobs\SendNewProductEmail;
use App\Models\Product;
use Illuminate\Support\Facades\DB;

class ProductService
{
    public function create(array $data): Product
    {
        $product = DB::transaction(function () use ($data) {
            $product = Product::query()->create($data + [
                'operation' => Product::OPERATIONS[0],
                'currency' => '₴',
                'image' => 'images/item-1.svg',
                'status' => 'available',
                'published_at' => now()->toDateString(),
                'attributes' => [],
                'short_description' => $data['title'],
                'description' => $data['title'],
                'contact_name' => 'Адміністратор',
                'contact_phone' => '+380000000000',
                'contact_email' => 'admin@example.com',
            ]);

            // Лист і подія незалежні; обидва стають у чергу лише після commit.
            SendNewProductEmail::dispatch($product->id)->afterCommit();
            ProductCreated::dispatch($product->id, $product->title, $product->slug);

            return $product;
        });

        return $product->load('category');
    }

    public function update(Product $product, array $data): Product
    {
        $product->update($data);

        return $product->load('category');
    }

    public function delete(Product $product): void
    {
        $product->delete();
    }
}
'@

# ---------- JS ----------
Save 'resources/js/echo.js' @'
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
'@

Save 'resources/js/components/ProductNotifications.jsx' @'
import { useEffect, useRef, useState } from 'react';
import echo from '../echo.js';

const CHANNEL = 'products';
const EVENT = '.product.created';

/** Дозволено лише сторінки каталогу свого застосунку. */
function safePath(raw) {
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin || !url.pathname.startsWith('/catalog/')) {
      return null;
    }
    return url.pathname;
  } catch {
    return null;
  }
}

export default function ProductNotifications() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!echo) {
      return undefined;
    }

    const channel = echo.channel(CHANNEL);

    const handleCreated = (event) => {
      const href = safePath(event?.url);
      if (!href || event?.id == null) {
        return;
      }

      setItems((prev) =>
        prev.some((item) => item.id === event.id)
          ? prev
          : [{ id: event.id, title: String(event.title ?? ''), href }, ...prev],
      );
    };

    channel.listen(EVENT, handleCreated);

    return () => {
      channel.stopListening(EVENT, handleCreated);
      echo.leave(CHANNEL);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open]);

  return (
    <div className="notification-menu" ref={rootRef}>
      <button
        type="button"
        className="notification-menu__trigger"
        aria-expanded={open}
        aria-controls="product-notifications-panel"
        aria-label={`Сповіщення, отримано: ${items.length}`}
        onClick={() => setOpen((value) => !value)}
      >
        <svg className="notification-menu__icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </svg>
        {items.length > 0 && <span className="notification-menu__badge">{items.length}</span>}
      </button>

      {open && (
        <div className="notification-menu__panel" id="product-notifications-panel">
          <div className="notification-menu__header">
            <div>
              <p className="notification-menu__eyebrow">Останні події</p>
              <h2 className="notification-menu__title">Сповіщення</h2>
            </div>
          </div>
          <ul className="notification-menu__list" aria-live="polite">
            {items.length === 0 ? (
              <li className="notification-menu__empty">Нових сповіщень немає.</li>
            ) : (
              items.map((item) => (
                <li key={item.id} className="notification-menu__item notification-menu__item--unread">
                  <span className="notification-menu__dot" aria-hidden="true"></span>
                  <div>
                    <strong>Новий товар</strong>
                    <p>
                      <a className="notification-menu__link" href={item.href}>
                        {item.title}
                      </a>
                    </p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
'@

Save 'resources/js/public.jsx' @'
import { createRoot } from 'react-dom/client';
import ProductNotifications from './components/ProductNotifications.jsx';

const container = document.getElementById('product-notifications-root');

if (container) {
  createRoot(container).render(<ProductNotifications />);
}
'@

# ---------- Vite, шапка, стилі ----------
$c = Load 'vite.config.js'
if ($c -notmatch 'public\.jsx') {
    $c = $c.Replace("'resources/js/admin.jsx',", "'resources/js/admin.jsx',`n                'resources/js/public.jsx',")
    Save 'vite.config.js' $c
}

$p = 'resources/views/layouts/app.blade.php'
$c = Load $p
if ($c -notmatch 'public\.jsx') {
    $old = '<script src="{{ asset(''js/partners.js'') }}" defer></script>'
    $new = $old + "`n    @viteReactRefresh`n    @vite(['resources/js/public.jsx'])"
    $c = $c.Replace($old, $new)
}
$c = [regex]::Replace($c, '<x-notification-center\s*/>', '<div id="product-notifications-root"></div>')
$c = $c.Replace('Лабораторна робота 6', 'Лабораторна робота 8')
Save $p $c
Remove-Item 'resources/views/components/notification-center.blade.php' -ErrorAction SilentlyContinue

$css = @'

/* Сповіщення про нові товари (React) */
.notification-menu { position: relative; }
.notification-menu__trigger { font: inherit; color: inherit; cursor: pointer; }
.notification-menu .notification-menu__panel { display: block; z-index: 20; }
.notification-menu__list { margin: 0; padding: 0; list-style: none; }
.notification-menu__link { color: inherit; font-weight: 600; text-decoration: underline; }
'@
if ((Load 'public/css/styles.css') -notmatch 'Сповіщення про нові товари') {
    [System.IO.File]::AppendAllText((Join-Path $PWD.Path 'public/css/styles.css'), $css, $utf8)
}

Write-Host ''
Write-Host '=== Перевірка ===' -ForegroundColor Cyan
foreach ($f in 'app/Events/ProductCreated.php','app/Jobs/SendNewProductEmail.php','app/Mail/NewProductMail.php','resources/views/mail/products/created.blade.php','resources/js/echo.js','resources/js/components/ProductNotifications.jsx','resources/js/public.jsx') {
    '{0,-6} {1}' -f (Test-Path $f), $f
}
Select-String -Path vite.config.js -Pattern 'public.jsx' | ForEach-Object { 'vite.config.js: ' + $_.Line.Trim() }
Select-String -Path resources/views/layouts/app.blade.php -Pattern 'public.jsx|product-notifications-root' | ForEach-Object { 'app.blade.php: ' + $_.Line.Trim() }
Write-Host 'Готово. Далі: optimize:clear, npm run build.' -ForegroundColor Green
