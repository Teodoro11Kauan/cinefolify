import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Armazenamento chave-valor simples, igual no mobile e no desktop.
 * Cada app registra o seu na inicialização:
 *   mobile  → setKVStorage(AsyncStorage)
 *   desktop → padrão (localStorage)
 */
export interface KVStorage {
  getItem(key: string): Promise<string | null> | string | null;
  setItem(key: string, value: string): Promise<void> | void;
  removeItem(key: string): Promise<void> | void;
}

const memory = new Map<string, string>();
const memoryStorage: KVStorage = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => void memory.set(k, v),
  removeItem: (k) => void memory.delete(k),
};

function defaultStorage(): KVStorage {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    if (ls) {
      return {
        getItem: (k) => ls.getItem(k),
        setItem: (k, v) => ls.setItem(k, v),
        removeItem: (k) => ls.removeItem(k),
      };
    }
  } catch {
    // localStorage bloqueado (modo privado etc.)
  }
  return memoryStorage;
}

let storage: KVStorage = defaultStorage();

export function setKVStorage(next: KVStorage) {
  storage = next;
}

const PREFIX = 'cinefolify:';

export const kv = {
  async get(key: string): Promise<string | null> {
    try {
      return (await storage.getItem(PREFIX + key)) ?? null;
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      await storage.setItem(PREFIX + key, value);
    } catch {
      // cheio ou indisponível: rascunho é conveniência, não pode travar a tela
    }
  },
  async remove(key: string): Promise<void> {
    try {
      await storage.removeItem(PREFIX + key);
    } catch {
      // idem
    }
  },
  async getJSON<T>(key: string): Promise<T | null> {
    const raw = await kv.get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  setJSON(key: string, value: unknown) {
    return kv.set(key, JSON.stringify(value));
  },
};

/**
 * Rascunho com auto-save: carrega ao abrir e grava 800 ms depois da última
 * mudança. `key` null desliga (ex.: editando algo que já foi publicado e não
 * se quer rascunho). `restored` diz se havia rascunho salvo.
 */
export function useDraft<T>(key: string | null, initial: T, delay = 800) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(!key);
  const [restored, setRestored] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirty = useRef(false);

  useEffect(() => {
    let alive = true;
    if (!key) {
      setLoaded(true);
      return;
    }
    setLoaded(false);
    kv.getJSON<{ value: T; at: string }>(`draft:${key}`).then((saved) => {
      if (!alive) return;
      if (saved && saved.value !== undefined) {
        setValue(saved.value);
        setRestored(true);
        setSavedAt(new Date(saved.at));
      }
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!key || !loaded || !dirty.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const at = new Date();
      kv.setJSON(`draft:${key}`, { value, at: at.toISOString() });
      setSavedAt(at);
    }, delay);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [key, value, loaded, delay]);

  const update = useCallback((next: T | ((prev: T) => T)) => {
    dirty.current = true;
    setValue(next);
  }, []);

  const clear = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    dirty.current = false;
    setRestored(false);
    setSavedAt(null);
    if (key) await kv.remove(`draft:${key}`);
  }, [key]);

  return { value, setValue: update, loaded, restored, savedAt, clear };
}

/** Últimas buscas (até 8), da mais recente para a mais antiga. */
export function useRecentSearches(max = 8) {
  const [items, setItems] = useState<string[]>([]);

  useEffect(() => {
    kv.getJSON<string[]>('recent-searches').then((saved) => {
      if (Array.isArray(saved)) setItems(saved.filter((s) => typeof s === 'string').slice(0, max));
    });
  }, [max]);

  const persist = useCallback((next: string[]) => {
    setItems(next);
    kv.setJSON('recent-searches', next);
  }, []);

  const add = useCallback(
    (term: string) => {
      const t = term.trim();
      if (t.length < 2) return;
      setItems((prev) => {
        const next = [t, ...prev.filter((p) => p.toLowerCase() !== t.toLowerCase())].slice(0, max);
        kv.setJSON('recent-searches', next);
        return next;
      });
    },
    [max]
  );

  const remove = useCallback(
    (term: string) => {
      setItems((prev) => {
        const next = prev.filter((p) => p !== term);
        kv.setJSON('recent-searches', next);
        return next;
      });
    },
    []
  );

  const clear = useCallback(() => persist([]), [persist]);

  return { items, add, remove, clear };
}
