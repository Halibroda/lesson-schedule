import { Alert, Button, Center, Loader, Stack, Text, Title } from '@mantine/core';
import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { useState, type ReactNode } from 'react';
import { auth } from '../lib/firebase';
import { useAccess } from './useAccess';

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

export function AuthGate({ children }: { children: ReactNode }) {
  const { access, retry } = useAccess();

  switch (access.status) {
    case 'loading':
      return (
        <Center mih="100vh">
          <Loader aria-label="Loading" />
        </Center>
      );
    case 'signedOut':
      return <SignIn />;
    case 'denied':
      return (
        <Screen title="No access">
          <Text ta="center">{access.user.email} is not on the access list.</Text>
          <Button onClick={() => signOut(auth)}>Sign in with another account</Button>
        </Screen>
      );
    case 'error':
      return (
        <Screen title="Could not check access">
          <Text ta="center">Check your internet connection and try again.</Text>
          <Button onClick={retry}>Try again</Button>
          <Button variant="subtle" onClick={() => signOut(auth)}>
            Sign out
          </Button>
        </Screen>
      );
    case 'allowed':
      return children;
  }
}

function SignIn() {
  const [failed, setFailed] = useState(false);

  async function signIn() {
    setFailed(false);
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      const code = (error as { code?: string }).code;
      // Closing the sign-in window is not an error.
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      console.error(error);
      setFailed(true);
    }
  }

  return (
    <Screen title="Lesson Schedule">
      <Button onClick={signIn}>Sign in with Google</Button>
      {failed && (
        <Alert color="red">
          Could not sign in. Check that your browser is not blocking pop-ups and try again.
        </Alert>
      )}
    </Screen>
  );
}

function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Center mih="100vh" p="md">
      <Stack align="center" maw={360}>
        <Title order={2} ta="center">
          {title}
        </Title>
        {children}
      </Stack>
    </Center>
  );
}
