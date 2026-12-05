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

Вигадані учні, уроки та платежі для емулятора:

```bash
npm run seed
```

## Перевірки

`npm run lint`, `npm test`, `npm run test:rules`, `npm run build`.

## Деплой

1. У консолі Firebase (тариф Spark): створіть Firestore у режимі Production в європейському регіоні та ввімкніть вхід через Google.
2. Скопіюйте `.env.example` у `.env.production` і заповніть конфігом вебзастосунку.
3. Увійдіть у CLI (`firebase login`) і виконайте, підставивши ID проєкту:

```bash
npm run deploy -- --project <project-id>
```

4. У консолі Firestore створіть колекцію `allowedUsers` і документ, ID якого дорівнює дозволеній пошті малими літерами.
