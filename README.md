# Nest.js RabbitMQ + Telegram Microservices

Микросервисный проект на `Nest.js`, который демонстрирует:

- `producer` сервис: HTTP API для публикации событий в RabbitMQ;
- `consumer` сервис: получение и обработка событий из RabbitMQ;
- `telegram` сервис: отправка уведомлений в Telegram Bot API;
- Swagger-документацию API;
- unit и e2e тесты (Jest).

## Архитектура

1. `producer` принимает `POST /events`, формирует событие с `eventId` (UUID) и отправляет в очередь `events.queue`.
2. `consumer` читает `events.queue`, логирует успешную/ошибочную обработку, при успехе подтверждает (`ack`) и пересылает событие в `telegram.queue`.
3. `telegram` читает `telegram.queue` и отправляет сообщение через Telegram Bot API (`sendMessage`).

В проекте предусмотрены:

- сериализация сообщений в JSON;
- идемпотентность producer по `eventId` (дедупликация в `IDEMPOTENCY_TTL_MS` окне);
- подтверждение обработки (`ack/nack`);
- ретраи на отправку в producer при временных ошибках;
- повторная обработка (`nack` с `requeue=true`) при ошибках consumer/telegram;
- DLQ для основных очередей (`events.queue.dlq`, `telegram.queue.dlq`);
- TTL сообщений через `QUEUE_MESSAGE_TTL_MS`.

## Требования

- Node.js 20+
- Docker + Docker Compose (для запуска всех сервисов)

## Переменные окружения

Скопируйте `.env.example` в `.env` и заполните значения:

```bash
RABBITMQ_URL=amqp://localhost:5672
PORT=3000
QUEUE_MESSAGE_TTL_MS=60000
IDEMPOTENCY_TTL_MS=3600000
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
```

## Локальный запуск (без Docker)

```bash
npm install
npm run build
```

Запуск producer:

```bash
node dist/src/main.js producer
```

Запуск consumer:

```bash
node dist/src/main.js consumer
```

Запуск telegram:

```bash
node dist/src/main.js telegram
```

## Запуск через Docker Compose

```bash
docker compose up --build
```

Сервисы:

- Producer API: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api/docs`
- RabbitMQ UI: `http://localhost:15672` (guest/guest)

## Swagger API

Swagger включен в producer-сервисе:

- `GET /api/docs` — UI документация
- `POST /events` — публикация события в RabbitMQ

Пример запроса:

```json
{
  "type": "invoice.created",
  "payload": {
    "invoiceId": "inv-1",
    "amount": 120.55
  }
}
```

## Тесты

```bash
npm test
npm run test:e2e
```

## CI

Добавлен workflow GitHub Actions: `.github/workflows/ci.yml`

Пайплайн выполняет:

- `npm ci`
- `npm run build`
- `npm test`
- `npm run test:e2e`

## Структура

```text
src/
  common/
  producer/
  consumer/
  telegram/
  main.ts
test/
  producer.e2e-spec.ts
```
