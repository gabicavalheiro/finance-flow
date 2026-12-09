// src/lib/envelopes.ts — orçamentos com várias categorias no mesmo limite
// (Prioridade 3, item 8 do roteiro: "Casal — delivery, saídas e Uber no
// mesmo limite"). Complementa budgets.ts (que é 1 categoria = 1 limite);
// aqui o limite é compartilhado por um grupo de categorias.

import { getDocs, setDoc, deleteDoc } from 'firebase/firestore';
import { generateId } from './helpers';
import { userCol, userDoc } from './firestorePaths';
import type { EnvelopePeriod } from './envelopeProgress';

export interface Envelope {
  id: string;
  label: string;
  categoryIds: string[];
  amount: number;
  period: EnvelopePeriod;
}

export async function getEnvelopes(): Promise<Envelope[]> {
  try {
    const snap = await getDocs(userCol('envelopes'));
    return snap.docs
      .map(d => d.data() as Envelope)
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
  } catch (err) {
    console.error('getEnvelopes:', err);
    return [];
  }
}

export async function upsertEnvelope(envelope: Omit<Envelope, 'id'> & { id?: string }): Promise<string> {
  const id = envelope.id ?? `env_${generateId()}`;
  const { id: _ignored, ...data } = { ...envelope, id };
  await setDoc(userDoc('envelopes', id), data);
  return id;
}

export async function deleteEnvelope(id: string): Promise<void> {
  await deleteDoc(userDoc('envelopes', id));
}
