# Lesson Schedule

A web app for a private tutor: schedule, attendance and payments, student balances.

## Running locally

Requires Node.js 24, Java and the Firebase CLI.

```bash
npm install
```

```bash
npm run emulators
```

In a second terminal:

```bash
npm run dev
```

## Access

Only emails listed in `allowedUsers` can sign in. With the emulators running, add a test one:

```bash
npm run allow -- teacher@example.com
```

In the emulator sign-in window, create a test account with the same email.

In a real project the first `allowedUsers/<lowercase email>` document is created by hand in the Firebase console. After that, anyone on the list can add or remove other emails on the Settings page (but not their own).

Made-up students, lessons and payments for the emulator:

```bash
npm run seed
```

## Checks

`npm run lint`, `npm test`, `npm run test:rules`, `npm run build`.

## Deployment

1. In the Firebase console (Spark plan): create Firestore in Production mode in a European region and enable Google sign-in.
2. Copy `.env.example` to `.env.production` and fill in the web app config.
3. Sign in to the CLI (`firebase login`) and run, with your project ID:

```bash
npm run deploy -- --project <project-id>
```

4. In the Firestore console create the `allowedUsers` collection and a document whose ID is the allowed email in lowercase.
