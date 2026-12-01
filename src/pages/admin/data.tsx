import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { supabase, type Category, type Group, type Profile, type Role } from "../../lib/supabase";
import { bilderText, passwortZuBildern } from "../../lib/bilder";
import { zugangLink } from "../../lib/zugang";

// Gemeinsame Daten der Verwaltung: einmal laden, alle Seiten lesen daraus.
// Schreiben: Gruppen, Zuordnungen und Kategorien direkt in die Tabellen (RLS: nur Admins),
// Spieler anlegen/löschen/Passwort über die Edge Function "admin-users", Rolle über admin_set_role (RPC).

export const pairKey = (a: string | number, b: string | number) => `${a}|${b}`;

export async function check(p: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await p;
  if (error) throw new Error(error.message);
}

// supabase.functions.invoke schickt das JWT des eingeloggten Admins mit.
export async function callAdmin<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("admin-users", { body });
  if (error) {
    let msg = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) msg = (await ctx.json()).error ?? msg;
    } catch { /* ignore */ }
    throw new Error(msg);
  }
  return data as T;
}

export interface Toast { id: number; text: string; ok: boolean }

interface AdminState {
  loaded: boolean;
  users: Profile[];
  groups: Group[];
  categories: Category[];
  userGroups: Set<string>;            // "userId|groupId"
  gameGroups: Set<string>;            // "gameKey|groupId"
  gameCategory: Map<string, number>;  // gameKey → categoryId
  reload: () => Promise<void>;
  /** Aktion ausführen, danach neu laden; Rückmeldung als Toast. true = geklappt */
  run: (fn: () => Promise<unknown>, okText?: string) => Promise<boolean>;
  toast: (text: string, ok?: boolean) => void;
  toasts: Toast[];
  groupsOf: (userId: string) => Group[];
  membersOf: (groupId: number) => Profile[];
  groupsForGame: (gameKey: string) => Group[];
  setUserGroup: (userId: string, groupId: number, on: boolean) => Promise<boolean>;
  setGameGroups: (gameKeys: string[], groupId: number, on: boolean) => Promise<boolean>;
  setRole: (userId: string, role: Role) => Promise<boolean>;
}

const Ctx = createContext<AdminState | null>(null);

export function useAdmin() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAdmin außerhalb von AdminProvider");
  return c;
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [users, setUsers] = useState<Profile[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [userGroups, setUserGroups] = useState<Set<string>>(new Set());
  const [gameGroups, setGameGroupsState] = useState<Set<string>>(new Set());
  const [gameCategory, setGameCategory] = useState<Map<string, number>>(new Map());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const toast = useCallback((text: string, ok = true) => {
    const id = nextId.current++;
    setToasts((t) => [...t.slice(-2), { id, text, ok }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ok ? 2600 : 5000);
  }, []);

  const reload = useCallback(async () => {
    try {
      const [{ users }, g, ug, gg, c, gc] = await Promise.all([
        callAdmin<{ users: Profile[] }>({ action: "list" }),
        supabase.from("groups").select("id, name").order("name"),
        supabase.from("user_groups").select("user_id, group_id"),
        supabase.from("game_groups").select("game_key, group_id"),
        supabase.from("categories").select("id, name, emoji, sort_order").order("sort_order").order("name"),
        supabase.from("game_categories").select("game_key, category_id"),
      ]);
      const err = g.error ?? ug.error ?? gg.error ?? c.error ?? gc.error;
      if (err) throw new Error(err.message);
      setUsers([...(users ?? [])].sort((a, b) => a.username.localeCompare(b.username, "de")));
      setGroups((g.data ?? []) as Group[]);
      setUserGroups(new Set((ug.data ?? []).map((r) => pairKey(r.user_id, r.group_id))));
      setGameGroupsState(new Set((gg.data ?? []).map((r) => pairKey(r.game_key, r.group_id))));
      setCategories((c.data ?? []) as Category[]);
      setGameCategory(new Map((gc.data ?? []).map((r) => [r.game_key as string, r.category_id as number])));
    } catch (e) {
      toast((e as Error).message, false);
    } finally {
      setLoaded(true);
    }
  }, [toast]);

  useEffect(() => { void reload(); }, [reload]);

  const run = useCallback(async (fn: () => Promise<unknown>, okText?: string) => {
    try {
      await fn();
      if (okText) toast(okText);
      await reload();
      return true;
    } catch (e) {
      toast((e as Error).message, false);
      await reload();
      return false;
    }
  }, [reload, toast]);

  // Schalter: sofort umstellen (fühlt sich schnell an), bei einem Fehler lädt run() den echten Stand neu.
  const setUserGroup = useCallback((userId: string, groupId: number, on: boolean) => {
    setUserGroups((s) => { const n = new Set(s); if (on) n.add(pairKey(userId, groupId)); else n.delete(pairKey(userId, groupId)); return n; });
    return run(() => check(on
      ? supabase.from("user_groups").insert({ user_id: userId, group_id: groupId })
      : supabase.from("user_groups").delete().eq("user_id", userId).eq("group_id", groupId)));
  }, [run]);

  const setGameGroups = useCallback((gameKeys: string[], groupId: number, on: boolean) => {
    const keys = gameKeys.filter((k) => gameGroups.has(pairKey(k, groupId)) !== on);
    if (!keys.length) return Promise.resolve(true);
    setGameGroupsState((s) => { const n = new Set(s); keys.forEach((k) => (on ? n.add(pairKey(k, groupId)) : n.delete(pairKey(k, groupId)))); return n; });
    return run(() => check(on
      ? supabase.from("game_groups").insert(keys.map((game_key) => ({ game_key, group_id: groupId })))
      : supabase.from("game_groups").delete().eq("group_id", groupId).in("game_key", keys)));
  }, [run, gameGroups]);

  const setRole = useCallback((userId: string, role: Role) =>
    run(() => check(supabase.rpc("admin_set_role", { p_user: userId, p_role: role })),
      role === "admin" ? "Ist jetzt Admin" : "Ist jetzt Spieler"), [run]);

  const value = useMemo<AdminState>(() => ({
    loaded, users, groups, categories, userGroups, gameGroups, gameCategory, reload, run, toast, toasts,
    groupsOf: (id) => groups.filter((g) => userGroups.has(pairKey(id, g.id))),
    membersOf: (gid) => users.filter((u) => userGroups.has(pairKey(u.id, gid))),
    groupsForGame: (key) => groups.filter((g) => gameGroups.has(pairKey(key, g.id))),
    setUserGroup, setGameGroups, setRole,
  }), [loaded, users, groups, categories, userGroups, gameGroups, gameCategory, reload, run, toast, toasts, setUserGroup, setGameGroups, setRole]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// ---------- Passwort-Vorschlag für Kinder: zwei Wörter + zwei Ziffern, gut zu merken und zu tippen ----------
const WOERTER = [
  "Tiger", "Wolke", "Drache", "Sonne", "Pirat", "Rakete", "Biber", "Komet", "Stern", "Ritter", "Fuchs", "Pinguin",
  "Apfel", "Blitz", "Delfin", "Eule", "Hase", "Insel", "Kaktus", "Löwe", "Mond", "Panda", "Robbe", "Zebra",
].map((w) => w.replace("ö", "oe"));

export function kindPasswort() {
  const r = new Uint32Array(3);
  crypto.getRandomValues(r);
  const a = WOERTER[r[0] % WOERTER.length];
  let b = WOERTER[r[1] % WOERTER.length];
  if (b === a) b = WOERTER[(r[1] + 1) % WOERTER.length];
  return `${a}${b}${String(10 + (r[2] % 90))}`;
}

// ---------- Zugang teilen: Teilen-Menü (iPhone/iPad/Android), sonst in die Zwischenablage ----------
export async function zugangTeilen(username: string, password: string): Promise<"geteilt" | "kopiert" | "abgebrochen" | "fehler"> {
  const link = `Direkt anmelden: ${zugangLink(username, password)}`;
  const bilder = passwortZuBildern(password);
  const zugang = bilder ? `Deine Bilder: ${bilderText(bilder)} (in dieser Reihenfolge antippen)` : `Passwort: ${password}`;
  const text = `Dein Zugang für Game-Test:\nName: ${username}\n${zugang}\n${link}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: "Game-Test Zugang", text });
      return "geteilt";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "abgebrochen";
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return "kopiert";
  } catch {
    return "fehler";
  }
}
