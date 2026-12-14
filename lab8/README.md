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

## Лабораторна робота 8. Фонові завдання та сповіщення про нові товари

Після створення товару окремий Job надсилає лист через Mailpit (черга `mail`), а подія `ProductCreated` через Pusher Channels оновлює React-компонент у шапці публічних сторінок (черга `broadcasts`). Черга працює на драйвері `database`, кожну чергу обробляє свій worker.

### Pusher

- Застосунок Channels: **ВСТАВТЕ_НАЗВУ_ЗАСТОСУНКУ**, кластер **eu**.
- `PUSHER_APP_ID`, `PUSHER_APP_KEY`, `PUSHER_APP_SECRET`, `PUSHER_APP_CLUSTER` задаються лише в `.env` (у `.env.example` вони порожні). Серверний secret не додається до змінних `VITE_` і до репозиторію.

### Порядок запуску

1. Скопіювати `.env.example` в `.env` і заповнити `PUSHER_*`, `EDITOR_PASSWORD`, `VIEWER_PASSWORD`. `QUEUE_CONNECTION=database`, `BROADCAST_CONNECTION=pusher`, `MAIL_HOST=mailpit`, `MAIL_PORT=1025`.
2. Встановити залежності: `composer install`, `npm install`.
3. Запустити веб-застосунок, базу й Mailpit: `docker compose up -d --build`.
4. Згенерувати ключ і підготувати базу (у контейнері):
   `docker compose exec app php artisan key:generate`
   `docker compose exec app php artisan migrate`
   `docker compose exec app php artisan db:seed`
   `docker compose exec app php artisan db:seed --class=UserSeeder`
5. Зібрати фронтенд (значення `VITE_*` вшиваються в збірку): `npm run build`.
6. У двох окремих терміналах запустити worker:
   `docker compose exec app php artisan queue:work --queue=mail --tries=3 --backoff=5 --timeout=60`
   `docker compose exec app php artisan queue:work --queue=broadcasts --tries=3 --backoff=5 --timeout=60`
7. Відкрити застосунок `http://localhost:8083` і Mailpit `http://127.0.0.1:8025`.
8. Зупинка: `Ctrl+C` у терміналах worker, потім `docker compose stop`.

Після зміни PHP-коду worker потрібно перезапустити.

### Перевірка

| Сценарій | Очікується |
|---|---|
| Створення товару в адмінці | лічильник у шапці `/catalog` без перезавантаження, лист у Mailpit |
| Worker `mail` зупинено | товар зберігається (201), сповіщення є, у `jobs` рядок `mail`; лист надходить після запуску worker |
| Помилка валідації (422) | товару, листа й сповіщення немає |
| Редагування товару | ні листа, ні сповіщення |
| Збій SMTP (`MAIL_PORT=9999`) | 3 спроби, потім `php artisan queue:failed`; після виправлення `php artisan queue:retry <id>` |

Корисні команди: `docker compose exec mysql mysql -ucatalog -pcatalog_local web_catalog -e "SELECT id, queue, attempts FROM jobs;"`, `docker compose exec app php artisan queue:failed`.