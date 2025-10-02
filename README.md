# 🧠 Психологический бот (Psych Bot)

Полнофункциональная система для психологической поддержки пользователей с автоматической рассылкой упражнений через Telegram бота и веб-интерфейсом для управления.

## 📋 Содержание

- [Обзор системы](#обзор-системы)
- [Архитектура](#архитектура)
- [Технологии](#технологии)
- [Быстрый старт](#быстрый-старт)
- [Конфигурация](#конфигурация)
- [API документация](#api-документация)
- [Telegram бот](#telegram-бот)
- [Веб-интерфейс](#веб-интерфейс)
- [Развертывание](#развертывание)
- [Разработка](#разработка)

## 🎯 Обзор системы

**Psych Bot** — это комплексная система для психологической поддержки, которая:

- 🤖 **Автоматически отправляет** психологические упражнения пользователям через Telegram
- 📊 **Отслеживает прогресс** выполнения заданий
- 🎨 **Предоставляет современный интерфейс** с inline кнопками в Telegram
- 🌐 **Включает веб-панель** для администрирования
- 📈 **Ведет статистику** активности пользователей

### Ключевые возможности

- ⏰ Ежедневная автоматическая рассылка в 09:00
- 👥 Управление пользователями и упражнениями
- 📱 Современный Telegram интерфейс с кнопками
- 🔐 Система ролей (пользователь/администратор)
- 📊 Детальная статистика выполнения
- 🎯 Ручная рассылка заданий

## 🏗 Архитектура

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Telegram Bot  │    │   Web Frontend  │    │   PostgreSQL    │
│   (Node.js)     │    │   (Next.js)     │    │   Database      │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 │
                    ┌─────────────┴───────────┐
                    │    Backend API          │
                    │    (Express.js)         │
                    │                         │
                    │  • Authentication       │
                    │  • Task Management      │
                    │  • User Management      │
                    │  • Exercise Management  │
                    └─────────────────────────┘
```

### Компоненты системы

1. **Backend API** (Express.js) - REST API для всех операций
2. **Telegram Bot** (node-telegram-bot-api) - интерфейс для пользователей
3. **Web Frontend** (Next.js) - административная панель
4. **PostgreSQL** - база данных
5. **Cron Scheduler** - автоматическая рассылка

## 🛠 Технологии

### Backend

- **Node.js** 18+ - серверная платформа
- **Express.js** - веб-фреймворк
- **Sequelize** - ORM для работы с БД
- **PostgreSQL** - реляционная база данных
- **JWT** - аутентификация
- **bcrypt** - хеширование паролей
- **node-cron** - планировщик задач
- **node-telegram-bot-api** - Telegram Bot API

### Frontend

- **Next.js** 13.5+ - React фреймворк
- **React** 18+ - пользовательский интерфейс
- **CSS** - стилизация

### DevOps

- **Docker** - контейнеризация
- **Docker Compose** - оркестрация контейнеров

## 🚀 Быстрый старт

### Предварительные требования

- [Docker](https://docs.docker.com/get-docker/) 20.10+
- [Docker Compose](https://docs.docker.com/compose/install/) 2.0+
- Telegram Bot Token (получить у [@BotFather](https://t.me/botfather))

### 1. Клонирование репозитория

```bash
git clone <repository-url>
cd psych-bot
```

### 2. Создание файла конфигурации

Создайте файл `.env` в корне проекта:

```bash
cp .env.example .env
```

Отредактируйте `.env` файл:

```env
# Database
DATABASE_URL=postgres://postgres:postgres@postgres:5432/psychbot

# Telegram Bot
TELEGRAM_BOT_TOKEN=YOUR_TELEGRAM_BOT_TOKEN_HERE
TELEGRAM_ADMIN_CODE=admin123

# JWT Security
JWT_SECRET_KEY=your-super-secret-jwt-key-change-in-production

# Admin Credentials
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin-password

# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:4000

# Ports
BACKEND_PORT=4000
FRONTEND_PORT=3000
BOT_PORT=3001
```

### 3. Запуск системы

```bash
# Запуск всех сервисов
docker-compose up --build

# Или в фоновом режиме
docker-compose up -d --build
```

### 4. Проверка работы

- **Web интерфейс**: http://localhost:3000
- **API**: http://localhost:4000/health
- **Админ панель**: http://localhost:3000/admin
- **База данных**: localhost:5432

## ⚙️ Конфигурация

### Переменные окружения

| Переменная            | Описание                         | По умолчанию                                          | Обязательная |
| --------------------- | -------------------------------- | ----------------------------------------------------- | ------------ |
| `DATABASE_URL`        | URL подключения к PostgreSQL     | `postgres://postgres:postgres@postgres:5432/psychbot` | ✅           |
| `TELEGRAM_BOT_TOKEN`  | Токен Telegram бота              | -                                                     | ✅           |
| `TELEGRAM_ADMIN_CODE` | Код для получения админских прав | `admin123`                                            | ❌           |
| `JWT_SECRET_KEY`      | Секретный ключ для JWT           | -                                                     | ✅           |
| `ADMIN_EMAIL`         | Email администратора             | `admin@example.com`                                   | ✅           |
| `ADMIN_PASSWORD`      | Пароль администратора            | -                                                     | ✅           |
| `NEXT_PUBLIC_API_URL` | URL API для frontend             | `http://localhost:4000`                               | ✅           |
| `BACKEND_PORT`        | Порт backend сервера             | `4000`                                                | ❌           |
| `FRONTEND_PORT`       | Порт frontend сервера            | `3000`                                                | ❌           |

### Получение Telegram Bot Token

1. Найдите [@BotFather](https://t.me/botfather) в Telegram
2. Отправьте команду `/newbot`
3. Следуйте инструкциям для создания бота
4. Скопируйте полученный токен в `.env` файл

## 📡 API документация

### Аутентификация

| Метод  | Endpoint             | Описание                 | Авторизация |
| ------ | -------------------- | ------------------------ | ----------- |
| `POST` | `/api/auth/register` | Регистрация пользователя | -           |
| `POST` | `/api/auth/login`    | Вход в систему           | -           |
| `POST` | `/api/auth/logout`   | Выход из системы         | -           |

### Пользователи

| Метод | Endpoint        | Описание                          | Авторизация |
| ----- | --------------- | --------------------------------- | ----------- |
| `GET` | `/api/users/me` | Информация о текущем пользователе | User        |
| `GET` | `/api/users`    | Список всех пользователей         | Admin       |

### Упражнения

| Метод    | Endpoint             | Описание            | Авторизация |
| -------- | -------------------- | ------------------- | ----------- |
| `GET`    | `/api/exercises`     | Список упражнений   | User        |
| `POST`   | `/api/exercises`     | Создание упражнения | Admin       |
| `DELETE` | `/api/exercises/:id` | Удаление упражнения | Admin       |

### Задания

| Метод  | Endpoint                  | Описание                     | Авторизация |
| ------ | ------------------------- | ---------------------------- | ----------- |
| `GET`  | `/api/tasks/today`        | Задание на сегодня           | User        |
| `GET`  | `/api/tasks/history`      | История заданий              | User        |
| `GET`  | `/api/tasks/progress`     | Статистика прогресса         | User        |
| `POST` | `/api/tasks/complete/:id` | Отметить задание выполненным | User        |
| `POST` | `/api/tasks/create`       | Создать новое задание        | User        |
| `POST` | `/api/tasks/sendall`      | Разослать задания всем       | Admin       |

### Примеры запросов

#### Регистрация

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","password":"password123"}'
```

#### Вход в систему

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin-password"}'
```

## 🤖 Telegram бот

### Возможности бота

- 🎨 **Современный интерфейс** с inline кнопками
- 🏠 **Главное меню** для быстрой навигации
- ✅ **Простое выполнение заданий** одним нажатием
- 📊 **Статистика прогресса** с красивым форматированием
- 👑 **Админские функции** для управления

### Команды бота

#### Основные команды

- `/start` - Регистрация и главное меню
- `/help` - Помощь и главное меню
- `/today` - Показать сегодняшнее задание
- `/gettask` - Получить новое задание
- `/progress` - Показать статистику
- `/link <email>` - Связать Telegram с веб-аккаунтом

#### Админские команды

- `/admin <код>` - Получить права администратора
- `/sendall` - Разослать задания всем пользователям

### Интерфейс бота

#### Главное меню

```
🏠 Главное меню

Привет, Имя! Выбери действие:

[📋 Сегодняшнее задание] [🎯 Новое задание]
[📊 Мой прогресс] [❓ Помощь]
[👑 Разослать всем] (для админов)
```

#### Задание с кнопками

```
🎯 Ваше задание на сегодня

📝 Медитация 5 минут: сядь удобно, закрой глаза, дыши глубоко.

[✅ Выполнено] [📊 Прогресс]
[📋 Главное меню]
```

### Автоматическая рассылка

- ⏰ **Время**: каждый день в 09:00 (Europe/Amsterdam)
- 🎯 **Алгоритм**: случайное упражнение из базы
- 👥 **Получатели**: все зарегистрированные пользователи с Telegram ID
- 📱 **Формат**: красивое сообщение с inline кнопками

## 🌐 Веб-интерфейс

### Страницы системы

#### Публичные страницы

- **/** - Главная (перенаправляет в dashboard)
- **/login** - Вход в систему
- **/register** - Регистрация

#### Защищенные страницы

- **/dashboard** - Личный кабинет пользователя
- **/admin** - Административная панель (только для админов)

### Функции админ панели

#### Рассылка заданий

- 📤 **Мгновенная рассылка** всем пользователям
- ✅ **Подтверждение действия** перед отправкой
- 📊 **Статистика результатов** (отправлено/ошибки)
- 🎨 **Красивые уведомления** об успехе/ошибке

#### Управление пользователями

- 👥 **Просмотр списка** всех пользователей
- 📱 **Индикация Telegram** пользователей
- 🏷️ **Отображение ролей** (пользователь/админ)

#### Управление упражнениями

- ➕ **Добавление новых** упражнений
- 🗑️ **Удаление упражнений**
- 📝 **Просмотр всех** упражнений

#### Связывание аккаунтов

- 🔗 **Telegram + Веб** - единый аккаунт для обеих платформ
- 📧 **По email** - связывание через команду `/link <email>`
- 📊 **Общая история** - все задания в одном месте
- 🎯 **Получение заданий** - как в Telegram, так и на сайте

### Навигация

- 🏠 **Header с навигацией** на всех страницах
- 👤 **Информация о пользователе** в header
- 🚪 **Кнопка выхода** с подтверждением
- 🔄 **Автоматические перенаправления** при отсутствии прав

## 🚢 Развертывание

### Production развертывание

#### 1. Подготовка сервера

```bash
# Установка Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Установка Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

#### 2. Конфигурация для production

```bash
# Создание production .env
cp .env.example .env.production

# Редактирование конфигурации
nano .env.production
```

Важные изменения для production:

```env
# Сильный JWT ключ
JWT_SECRET_KEY=very-strong-random-key-here

# Сильный пароль админа
ADMIN_PASSWORD=strong-admin-password

# Секретный код для админов
TELEGRAM_ADMIN_CODE=secret-admin-code

# Production URL
NEXT_PUBLIC_API_URL=https://your-domain.com/api
```

#### 3. Запуск в production

```bash
# Использование production конфигурации
docker-compose --env-file .env.production up -d --build

# Проверка статуса
docker-compose ps

# Просмотр логов
docker-compose logs -f
```

### Мониторинг

#### Проверка здоровья сервисов

```bash
# Статус всех контейнеров
docker-compose ps

# Логи конкретного сервиса
docker-compose logs backend
docker-compose logs bot
docker-compose logs frontend

# Мониторинг в реальном времени
docker-compose logs -f --tail=100
```

#### Health checks

- **Backend**: `GET /health` - должен возвращать `{"ok": true}`
- **Database**: автоматический health check в docker-compose
- **Frontend**: доступность на порту 3000

### Backup и восстановление

#### Backup базы данных

```bash
# Создание backup
docker-compose exec postgres pg_dump -U postgres psychbot > backup_$(date +%Y%m%d_%H%M%S).sql

# Или с использованием docker
docker exec psych-bot_postgres_1 pg_dump -U postgres psychbot > backup.sql
```

#### Восстановление базы данных

```bash
# Восстановление из backup
docker-compose exec -T postgres psql -U postgres psychbot < backup.sql
```

## 👨‍💻 Разработка

### Локальная разработка

#### Требования

- Node.js 18+
- PostgreSQL 15+
- Telegram Bot Token

#### Настройка окружения

```bash
# Клонирование репозитория
git clone <repository-url>
cd psych-bot

# Установка зависимостей backend
cd backend
npm install

# Установка зависимостей frontend
cd ../frontend
npm install
```

#### Запуск в режиме разработки

```bash
# Запуск только базы данных
docker-compose up postgres -d

# Backend в режиме разработки
cd backend
npm run dev

# Frontend в режиме разработки
cd frontend
npm run dev

# Bot в режиме разработки
cd backend
node src/bot/bot.js
```

### Структура проекта

```
psych-bot/
├── backend/                    # Backend приложение
│   ├── src/
│   │   ├── bot/               # Telegram бот
│   │   │   └── bot.js         # Основной файл бота
│   │   ├── config/            # Конфигурация
│   │   │   └── db.js          # Подключение к БД
│   │   ├── data/              # Начальные данные
│   │   │   └── exercises.seed.json
│   │   ├── middlewares/       # Middleware
│   │   │   ├── auth.js        # Аутентификация
│   │   │   └── role.js        # Проверка ролей
│   │   ├── models/            # Модели данных
│   │   │   ├── User.js        # Модель пользователя
│   │   │   ├── Task.js        # Модель задания
│   │   │   └── Exercise.js    # Модель упражнения
│   │   ├── routes/            # API маршруты
│   │   │   ├── auth.js        # Аутентификация
│   │   │   ├── users.js       # Пользователи
│   │   │   ├── tasks.js       # Задания
│   │   │   └── exercises.js   # Упражнения
│   │   ├── services/          # Бизнес-логика
│   │   │   ├── userService.js
│   │   │   └── taskService.js
│   │   ├── utils/             # Утилиты
│   │   │   └── jwt.js         # JWT токены
│   │   └── index.js           # Точка входа
│   ├── Dockerfile
│   └── package.json
├── frontend/                   # Frontend приложение
│   ├── components/            # React компоненты
│   │   └── Header.js          # Навигационный header
│   ├── pages/                 # Next.js страницы
│   │   ├── _app.js           # Корневой компонент
│   │   ├── index.js          # Главная страница
│   │   ├── login.js          # Страница входа
│   │   ├── register.js       # Страница регистрации
│   │   ├── dashboard.js      # Личный кабинет
│   │   └── admin.js          # Админ панель
│   ├── styles/               # Стили
│   │   └── globals.css
│   ├── next.config.js        # Конфигурация Next.js
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml          # Docker Compose конфигурация
├── .env.example               # Пример конфигурации
└── README.md                  # Документация
```

### База данных

#### Схема данных

**Users (Пользователи)**

```sql
- id (UUID, PK)
- telegram_id (String, Unique) - ID в Telegram
- name (String) - Имя пользователя
- email (String, Unique) - Email
- password_hash (String, Nullable) - Хеш пароля
- role (Enum: 'user', 'admin') - Роль пользователя
- registration_step (Integer, Nullable) - Шаг регистрации в Telegram
```

**Exercises (Упражнения)**

```sql
- id (UUID, PK)
- text (Text) - Текст упражнения
```

**Tasks (Задания)**

```sql
- id (UUID, PK)
- user_id (UUID, FK -> Users.id) - ID пользователя
- text (Text) - Текст задания
- date_sent (Date) - Дата отправки
- status (Enum: 'pending', 'completed') - Статус выполнения
```

#### Миграции

Система использует Sequelize с автоматической синхронизацией схемы:

```javascript
await sequelize.sync(); // Создает таблицы при запуске
```

### Тестирование

#### Ручное тестирование

**API endpoints:**

```bash
# Health check
curl http://localhost:4000/health

# Регистрация
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'

# Вход
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin-password"}'
```

**Telegram бот:**

1. Найдите вашего бота в Telegram
2. Отправьте `/start` для регистрации
3. Проверьте все команды и кнопки
4. Протестируйте админские функции с кодом

### Отладка

#### Логи

```bash
# Все логи
docker-compose logs

# Логи конкретного сервиса
docker-compose logs backend
docker-compose logs bot
docker-compose logs frontend
docker-compose logs postgres

# Следить за логами в реальном времени
docker-compose logs -f backend
```

#### Подключение к базе данных

```bash
# Подключение к PostgreSQL
docker-compose exec postgres psql -U postgres -d psychbot

# Полезные SQL запросы
SELECT * FROM users;
SELECT * FROM exercises;
SELECT * FROM tasks;
```

## 🤝 Участие в разработке

1. Fork репозитория
2. Создайте feature branch (`git checkout -b feature/amazing-feature`)
3. Commit изменения (`git commit -m 'Add amazing feature'`)
4. Push в branch (`git push origin feature/amazing-feature`)
5. Создайте Pull Request

## 📄 Лицензия

Этот проект распространяется под лицензией MIT. См. файл `LICENSE` для подробностей.

## 🆘 Поддержка

Если у вас возникли вопросы или проблемы:

1. Проверьте [документацию](#-содержание)
2. Посмотрите [логи](#отладка) для диагностики
3. Создайте Issue в репозитории
