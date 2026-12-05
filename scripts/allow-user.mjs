// Додає пошту до списку доступу в ЛОКАЛЬНОМУ емуляторі.
// Використання: npm run allow -- teacher@example.com
const email = process.argv[2]?.trim().toLowerCase();
if (!email?.includes('@')) {
  console.error('Вкажіть пошту: npm run allow -- teacher@example.com');
  process.exit(1);
}

const url =
  'http://127.0.0.1:8080/v1/projects/demo-lesson-schedule/databases/(default)/documents/allowedUsers/' +
  encodeURIComponent(email);

try {
  const response = await fetch(url, {
    method: 'PATCH',
    // "owner" обходить правила; працює лише в емуляторі.
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: {} }),
  });
  if (!response.ok) throw new Error(await response.text());
  console.log(`Доступ надано: ${email}`);
} catch (error) {
  console.error('Не вдалося. Чи запущені емулятори (npm run emulators)?', error.message);
  process.exit(1);
}
