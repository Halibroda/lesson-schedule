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
          <Loader aria-label="Завантаження" />
        </Center>
      );
    case 'signedOut':
      return <SignIn />;
    case 'denied':
      return (
        <Screen title="Немає доступу">
          <Text ta="center">Пошти {access.user.email} немає в списку доступу.</Text>
          <Button onClick={() => signOut(auth)}>Увійти з іншим акаунтом</Button>
        </Screen>
      );
    case 'error':
      return (
        <Screen title="Не вдалося перевірити доступ">
          <Text ta="center">Перевірте з’єднання з інтернетом і спробуйте ще раз.</Text>
          <Button onClick={retry}>Спробувати ще раз</Button>
          <Button variant="subtle" onClick={() => signOut(auth)}>
            Вийти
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
      // Закрите користувачем вікно входу не є помилкою.
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      console.error(error);
      setFailed(true);
    }
  }

  return (
    <Screen title="Розклад уроків">
      <Button onClick={signIn}>Увійти через Google</Button>
      {failed && (
        <Alert color="red">
          Не вдалося увійти. Перевірте, чи браузер не блокує спливні вікна, і спробуйте ще раз.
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
