<x-mail::message>
# Новий товар у каталозі

У каталозі з’явився новий товар: **{{ $title }}**.

<x-mail::button :url="$url">
Переглянути товар
</x-mail::button>

З повагою,<br>
{{ config('app.name') }}
</x-mail::message>