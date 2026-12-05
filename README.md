# Розклад уроків

Вебзастосунок для викладача приватних уроків: розклад, проведення й оплата, баланс учнів.

## Запуск локально

Потрібні Node.js 24, Java і Firebase CLI.

```bash
npm install
```

```bash
npm run emulators
```

У другому терміналі:

```bash
npm run dev
```

## Доступ

Увійти можуть лише пошти зі списку `allowedUsers`. Коли емулятори запущені, додайте тестову:

```bash
npm run allow -- teacher@example.com
```

У вікні входу емулятора створіть тестовий акаунт із цією самою поштою.

На справжньому проєкті документ `allowedUsers/<пошта малими літерами>` створюється вручну в консолі Firebase.

## Перевірки

`npm run lint`, `npm test`, `npm run test:rules`, `npm run build`.

## Продакшн

Скопіюйте `.env.example` у `.env.production` і заповніть конфігом свого Firebase-проєкту.
