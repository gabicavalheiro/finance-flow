// src/lib/categoryOverrides.ts — permite renomear e arquivar categorias PADRÃO
// (CATEGORY_CONFIG / INCOME_CATEGORY_CONFIG), que são constantes do app e não
// podem ser editadas diretamente. Uma categoria personalizada já guarda seu
// próprio rótulo e um `archived` (ver customCategories.ts); isso aqui é só o
// "adesivo" por cima das categorias fixas — mesmo padrão de cache em memória,
// sem localStorage como fallback (ver customCategories.ts).

import { getDocs, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth } from './firebase';
import { userCol, userDoc } from './firestorePaths';

export interface CategoryOverride {
  /** Igual ao id da categoria padrão (ex.: 'food', 'salary'). */
  id: string;
  /** Novo rótulo, se renomeada. Ausente = usa o rótulo original. */
  label?: string;
  /** true = arquivada: some dos seletores de novo lançamento, mas
   *  lançamentos antigos continuam resolvendo normalmente. */
  archived?: boolean;
}

let _cache: Record<string, CategoryOverride> | null = null;

export async function getCategoryOverrides(): Promise<Record<string, CategoryOverride>> {
  if (_cache !== null) return _cache;
  if (!auth.currentUser) return {};

  try {
    const snap = await getDocs(userCol('categoryOverrides'));
    const map: Record<string, CategoryOverride> = {};
    snap.docs.forEach(d => { map[d.id] = d.data() as CategoryOverride; });
    _cache = map;
    return _cache;
  } catch {
    // falha silenciosa — sem localStorage como fallback
  }

  _cache = {};
  return {};
}

export async function saveCategoryOverride(
  id: string,
  patch: Pick<CategoryOverride, 'label' | 'archived'>,
): Promise<void> {
  if (!auth.currentUser) throw new Error('Não autenticado');
  const current = await getCategoryOverrides();
  const next = { ...current[id], ...patch, id };
  await setDoc(userDoc('categoryOverrides', id), { ...next, updatedAt: serverTimestamp() });
  _cache = null;
}

/** Sync — usa o cache em memória, só funciona após um `await getCategoryOverrides()`. */
export function findCategoryOverride(id: string): CategoryOverride | undefined {
  return (_cache ?? {})[id];
}

export function clearCategoryOverrideCache(): void {
  _cache = null;
}
