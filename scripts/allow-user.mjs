// Adds an email to the access list in the LOCAL emulator.
// Usage: npm run allow -- teacher@example.com
const email = process.argv[2]?.trim().toLowerCase();
if (!email?.includes('@')) {
  console.error('Provide an email: npm run allow -- teacher@example.com');
  process.exit(1);
}

const url =
  'http://127.0.0.1:8080/v1/projects/demo-lesson-schedule/databases/(default)/documents/allowedUsers/' +
  encodeURIComponent(email);

try {
  const response = await fetch(url, {
    method: 'PATCH',
    // "owner" bypasses the rules; works only in the emulator.
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: {} }),
  });
  if (!response.ok) throw new Error(await response.text());
  console.log(`Access granted: ${email}`);
} catch (error) {
  console.error('Failed. Are the emulators running (npm run emulators)?', error.message);
  process.exit(1);
}
