@php
    $menu = [
        'overview' => ['Огляд', route('admin.overview')],
        'products' => ['Позиції', route('admin.products')],
        'categories' => ['Категорії', route('admin.categories')],
    ];
@endphp
<!doctype html>
<html lang="uk">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ $title }} — Адмінка «Гардероб»</title>
    @viteReactRefresh
    @vite(['resources/css/admin.css', 'resources/js/admin.jsx'])
</head>
<body class="admin-shell min-h-screen bg-admin-bg text-admin-ink antialiased">
    <div class="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 p-4 md:flex-row md:p-6">
        <aside class="shrink-0 md:w-60">
            <a href="{{ route('home') }}" class="block text-lg font-semibold">Гардероб · адмінка</a>
            <nav aria-label="Меню адмінки" class="mt-4 flex flex-wrap gap-2 md:flex-col">
                @foreach ($menu as $key => [$label, $url])
                    <a href="{{ $url }}"
                       @if ($screen === $key) aria-current="page" @endif
                       class="rounded-lg px-3 py-2 text-sm font-medium {{ $screen === $key ? 'bg-admin-ink text-white' : 'bg-admin-surface hover:bg-admin-line' }}">
                        {{ $label }}
                    </a>
                @endforeach
                <a href="{{ route('catalog.index') }}" class="rounded-lg px-3 py-2 text-sm text-admin-muted hover:bg-admin-line">
                    Публічний каталог ↗
                </a>
            </nav>
            <form method="POST" action="/logout" class="mt-4">
                @csrf
                <button type="submit" class="w-full rounded-lg bg-admin-surface px-3 py-2 text-left text-sm font-medium hover:bg-admin-line">Вийти</button>
            </form>
        </aside>

        <main class="min-w-0 flex-1">
            <header class="mb-6">
                <h1 class="text-2xl font-semibold">{{ $title }}</h1>
                <p class="mt-1 text-sm text-admin-muted">{{ $description }}</p>
            </header>
            <div id="admin-content" data-screen="{{ $screen }}"></div>
        </main>
    </div>
    <div id="modal-root"></div>
</body>
</html>