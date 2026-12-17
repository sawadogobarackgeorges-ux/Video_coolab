import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

/** Données gardées sur le téléphone (hors ligne d'abord), sous des clés « parolia.… ». */
export async function saveJSON(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(`parolia.${key}`, JSON.stringify(value));
  } catch {
    // Le stockage plein ou indisponible ne doit jamais bloquer la lecture.
  }
}

/** Comme useState, mais la valeur est gardée sur le téléphone. */
export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(`parolia.${key}`)
      .then((raw) => {
        if (!alive) return;
        if (raw) {
          const parsed = JSON.parse(raw);
          setValue(
            Array.isArray(initial) || typeof initial !== 'object' || initial === null
              ? parsed
              : { ...initial, ...parsed },
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) {
          loaded.current = true;
          setReady(true);
        }
      });
    return () => {
      alive = false;
    };
    // La valeur initiale ne sert qu'au premier chargement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        if (loaded.current) saveJSON(key, resolved);
        return resolved;
      });
    },
    [key],
  );

  return [value, update, ready] as const;
}
