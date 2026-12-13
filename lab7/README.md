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