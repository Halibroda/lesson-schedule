import { onSnapshot, type DocumentData, type Query, type QueryDocumentSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';

export interface QueryData<T> {
  data: T[] | null;
  failed: boolean;
}

/** Живий результат запиту. query та convert мають бути стабільними (useMemo, функція модуля). */
export function useQueryData<T>(
  query: Query,
  convert: (snapshot: QueryDocumentSnapshot<DocumentData>) => T,
): QueryData<T> {
  const [state, setState] = useState<QueryData<T> & { query?: Query }>({
    data: null,
    failed: false,
  });

  useEffect(
    () =>
      onSnapshot(
        query,
        (snapshot) => setState({ query, data: snapshot.docs.map(convert), failed: false }),
        (error) => {
          console.error(error);
          setState({ query, data: null, failed: true });
        },
      ),
    [query, convert],
  );

  // Поки новий запит не відповів, не показуємо дані попереднього (іншого учня).
  return state.query === query ? state : { data: null, failed: false };
}
