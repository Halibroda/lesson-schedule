import { onSnapshot, type DocumentData, type Query, type QueryDocumentSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';

export interface QueryData<T> {
  data: T[] | null;
  failed: boolean;
}

/** Live query result. query and convert must be stable (useMemo, module function). */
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

  // Until the new query responds, do not show data of the previous one (another student).
  return state.query === query ? state : { data: null, failed: false };
}
