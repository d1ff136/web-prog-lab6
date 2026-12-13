<!doctype html>
<html lang="uk">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Вхід</title>
</head>
<body>
<main>
    <h1>Вхід до адмінпанелі</h1>

    @if ($errors->any())
        <p role="alert">Невірний email або пароль.</p>
    @endif

    <form method="POST" action="/login">
        @csrf
        <label>Email
            <input type="email" name="email" value="{{ old('email') }}" required autofocus>
        </label>
        <label>Пароль
            <input type="password" name="password" required>
        </label>
        <button type="submit">Увійти</button>
    </form>
</main>
</body>
</html>