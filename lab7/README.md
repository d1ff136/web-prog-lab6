# Лабораторна робота 6 — Модальні форми та композиція компонентів у React

- **Студент:** Могилін Владислав Олександрович, група 6.1224
- **Стек:** Laravel 13, PHP 8.3, MySQL 8.4, Docker Compose, React, Vite, Tailwind CSS 4

## Запуск

    cp .env.example .env              # у PowerShell: Copy-Item .env.example .env
    docker compose up -d
    docker compose exec --user application app sh
    # у контейнері:
    composer install
    php artisan key:generate
    php artisan migrate --seed
    exit
    # в основній системі:
    npm install
    npm run build

Сайт: http://localhost:8083 (порт задається в `.env`). Адмінка:

- http://localhost:8083/admin — огляд
- http://localhost:8083/admin/products — позиції (створення, редагування, видалення)
- http://localhost:8083/admin/categories — категорії (створення, редагування)

## Що реалізовано

- `Modal` на елементі `dialog` із порталом у `#modal-root`, слотами `children` та `footer`, Escape, блокуванням закриття під час запиту та поверненням фокуса.
- Презентаційні форми `CategoryForm`, `ProductForm` і контейнери `CategoryIndex`, `ProductIndex` (POST, PATCH, обробка 422, помилок мережі та помилки оновлення списку).
- `DeleteProductModal` із підтвердженням, обробкою 204 та переходом на доступну сторінку після видалення останнього рядка.

## Зупинка

    docker compose stop      # дані MySQL зберігаються в томі lab6_mysql-data

`docker compose down -v` видаляє том разом із даними.

## Лабораторна робота 7. Аутентифікація та авторизація

Вхід і вихід через Laravel Fortify, API-запити React авторизуються сесією через Sanctum, доступ до адмінки й адміністративного API обмежено правилом `manage-catalog` (роль `editor`).

### Запуск

1. Скопіювати `.env.example` в `.env` і задати `EDITOR_PASSWORD`, `VIEWER_PASSWORD` (паролі в репозиторій не потрапляють). `SANCTUM_STATEFUL_DOMAINS=localhost:8083`.
2. Встановити залежності й зібрати фронтенд:
   `composer install`, `npm install`, `npm run build`
3. Запустити контейнери: `docker compose up -d --build`
4. Згенерувати ключ і виконати міграції:
   `docker compose exec app php artisan key:generate`
   `docker compose exec app php artisan migrate`
5. Створити тестові облікові записи (паролі беруться з `.env`):
   `docker compose exec app php artisan db:seed --class=UserSeeder`
6. Відкрити `http://localhost:8083` (усі перевірки виконуються на одному хості й порту).

### Облікові записи

| Роль | Email | Пароль |
|---|---|---|
| editor | editor@example.test | значення `EDITOR_PASSWORD` |
| viewer | viewer@example.test | значення `VIEWER_PASSWORD` |

### Очікувані статуси

| Стан | Запит | Статус |
|---|---|---|
| Гість | GET /catalog | 200 |
| Гість | GET /admin | 302 на /login |
| Гість | GET /api/categories (Accept: application/json) | 401 |
| Editor | PATCH /api/products/{id} (форма адмінки, X-CSRF-TOKEN) | 200 |
| Viewer | GET /api/categories | 403 |
| Viewer | GET /admin | 403 |
| Після виходу | GET /api/categories | 401 |