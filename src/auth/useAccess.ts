import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDocFromServer } from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
import { auth, db } from '../lib/firebase';

export type Access =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'allowed'; user: User }
  | { status: 'denied'; user: User }
  | { status: 'error'; user: User };

// The UI only reflects access. Data is protected by Firestore Security Rules.
async function checkAccess(user: User): Promise<Access> {
  if (!user.email) return { status: 'denied', user };
  try {
    const entry = await getDocFromServer(doc(db, 'allowedUsers', user.email));
    return { status: entry.exists() ? 'allowed' : 'denied', user };
  } catch (error) {
    if ((error as { code?: string }).code === 'permission-denied') {
      return { status: 'denied', user };
    }
    console.error(error);
    return { status: 'error', user };
  }
}

export function useAccess() {
  const [access, setAccess] = useState<Access>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let latest = 0;
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const current = ++latest;
      if (!user) {
        setAccess({ status: 'signedOut' });
        return;
      }
      setAccess({ status: 'loading' });
      const result = await checkAccess(user);
      // The response may be stale if the user signed out or switched accounts meanwhile.
      if (active && current === latest) setAccess(result);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { access, retry };
}
