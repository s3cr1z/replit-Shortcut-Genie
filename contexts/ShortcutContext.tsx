import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface ShortcutStep {
  index: number;
  action: string;
  detail: string;
  type: "input" | "process" | "condition" | "output" | "web" | "media" | "system";
}

export interface GeneratedShortcut {
  id: string;
  prompt: string;
  name: string;
  description: string;
  category: string;
  difficulty: string;
  estimatedTime: string;
  steps: ShortcutStep[];
  tips: string[];
  requiredApps: string[];
  scriptableCode?: string;
  createdAt: number;
}

interface ShortcutContextValue {
  history: GeneratedShortcut[];
  addShortcut: (shortcut: GeneratedShortcut) => void;
  deleteShortcut: (id: string) => void;
  clearHistory: () => void;
}

const ShortcutContext = createContext<ShortcutContextValue | null>(null);
const STORAGE_KEY = "shortcut_history_v2";

export function ShortcutProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<GeneratedShortcut[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setHistory(JSON.parse(raw));
        } catch {}
      }
    });
  }, []);

  const save = (items: GeneratedShortcut[]) => {
    setHistory(items);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  };

  const addShortcut = (shortcut: GeneratedShortcut) => {
    save([shortcut, ...history]);
  };

  const deleteShortcut = (id: string) => {
    save(history.filter((s) => s.id !== id));
  };

  const clearHistory = () => {
    save([]);
  };

  const value = useMemo(
    () => ({ history, addShortcut, deleteShortcut, clearHistory }),
    [history]
  );

  return (
    <ShortcutContext.Provider value={value}>
      {children}
    </ShortcutContext.Provider>
  );
}

export function useShortcuts() {
  const ctx = useContext(ShortcutContext);
  if (!ctx) throw new Error("useShortcuts must be used within ShortcutProvider");
  return ctx;
}
