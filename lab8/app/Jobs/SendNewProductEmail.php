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