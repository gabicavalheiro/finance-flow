// src/components/EnvelopeSettingsDialog.tsx — orçamento/envelope com várias
// categorias no mesmo limite (Prioridade 3, item 8 do roteiro).
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, PiggyBank, Plus, Trash2, Pencil, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CATEGORY_CONFIG } from '@/lib/types';
import { useCustomCategories } from '@/contexts/CustomCategoryContext';
import { getEnvelopes, upsertEnvelope, deleteEnvelope, type Envelope } from '@/lib/envelopes';
import type { EnvelopePeriod } from '@/lib/envelopeProgress';
import { toast } from 'sonner';

function fmt(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function parseBRL(raw: string): number {
  const cleaned = raw.replace(/[^\d,]/g, '').replace(',', '.');
  return parseFloat(cleaned) || 0;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

interface FormState {
  id?: string;
  label: string;
  amount: string;
  period: EnvelopePeriod;
  categoryIds: string[];
}

const EMPTY_FORM: FormState = { label: '', amount: '', period: 'monthly', categoryIds: [] };

export default function EnvelopeSettingsDialog({ open, onClose, onSaved }: Props) {
  const [envelopes, setEnvelopes] = useState<Envelope[]>([]);
  const [loading, setLoading]     = useState(false);
  const [form, setForm]           = useState<FormState | null>(null);
  const [saving, setSaving]       = useState(false);

  const { customCategories } = useCustomCategories();
  const availableCategories = [
    ...Object.entries(CATEGORY_CONFIG).map(([id, c]) => ({ id, label: c.label, color: c.color })),
    ...customCategories
      .filter(c => !c.archived && (c.categoryType === 'expense' || c.categoryType === 'both'))
      .map(c => ({ id: c.id, label: c.label, color: c.color })),
  ];

  const load = useCallback(async () => {
    setLoading(true);
    try { setEnvelopes(await getEnvelopes()); }
    catch { toast.error('Erro ao carregar envelopes'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (open) load(); }, [open, load]);

  const startNew  = () => setForm({ ...EMPTY_FORM });
  const startEdit = (e: Envelope) => setForm({
    id: e.id, label: e.label, amount: e.amount.toFixed(2).replace('.', ','),
    period: e.period, categoryIds: [...e.categoryIds],
  });

  const toggleCategory = (id: string) => setForm(f => f && ({
    ...f,
    categoryIds: f.categoryIds.includes(id) ? f.categoryIds.filter(c => c !== id) : [...f.categoryIds, id],
  }));

  async function handleSave() {
    if (!form) return;
    const label  = form.label.trim();
    const amount = parseBRL(form.amount);
    if (!label) { toast.error('Dê um nome ao envelope'); return; }
    if (amount <= 0) { toast.error('Valor deve ser maior que zero'); return; }
    if (form.categoryIds.length < 2) { toast.error('Escolha pelo menos 2 categorias (senão é só um orçamento normal)'); return; }
    setSaving(true);
    try {
      await upsertEnvelope({ id: form.id, label, amount, period: form.period, categoryIds: form.categoryIds });
      toast.success('Envelope salvo!');
      setForm(null);
      await load();
      onSaved?.();
    } catch { toast.error('Erro ao salvar'); }
    finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    try {
      await deleteEnvelope(id);
      toast.success('Envelope removido');
      await load();
      onSaved?.();
    } catch { toast.error('Erro ao remover'); }
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm" onClick={onClose} />

          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 pointer-events-none">
            <motion.div key="dialog"
              initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }} transition={{ type: 'spring', damping: 26, stiffness: 340 }}
              className="w-full max-w-sm pointer-events-auto bg-card border border-white/10 rounded-2xl shadow-2xl flex flex-col max-h-[85dvh]"
            >
              <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-white/8 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center">
                    <PiggyBank size={16} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Envelopes</p>
                    <p className="text-[11px] text-muted-foreground">Um limite pra várias categorias juntas</p>
                  </div>
                </div>
                <button onClick={() => { setForm(null); onClose(); }}
                  className="w-7 h-7 rounded-full bg-white/8 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/15 transition-colors">
                  <X size={14} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-3">
                {form ? (
                  <div className="space-y-3">
                    <input
                      autoFocus
                      value={form.label}
                      onChange={e => setForm({ ...form, label: e.target.value })}
                      placeholder="Nome (ex.: Delivery e saídas do casal)"
                      className="w-full px-3 py-2 text-sm rounded-lg bg-secondary border border-border focus:border-primary outline-none"
                    />

                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">R$</span>
                        <input
                          value={form.amount}
                          onChange={e => setForm({ ...form, amount: e.target.value })}
                          placeholder="0,00"
                          className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-secondary border border-border focus:border-primary outline-none tabular-nums"
                        />
                      </div>
                      <div className="flex rounded-lg border border-border overflow-hidden shrink-0">
                        {(['weekly', 'monthly'] as const).map(p => (
                          <button key={p} type="button"
                            onClick={() => setForm({ ...form, period: p })}
                            className={cn(
                              'px-3 py-2 text-xs font-medium transition-colors',
                              form.period === p ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:bg-secondary/70',
                            )}>
                            {p === 'weekly' ? 'Semanal' : 'Mensal'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] text-muted-foreground mb-1.5">Categorias ({form.categoryIds.length} selecionadas)</p>
                      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                        {availableCategories.map(c => {
                          const selected = form.categoryIds.includes(c.id);
                          return (
                            <button key={c.id} type="button" onClick={() => toggleCategory(c.id)}
                              className={cn(
                                'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors border',
                                selected ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/40',
                              )}>
                              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: `hsl(${c.color})` }} />
                              {c.label}
                              {selected && <Check size={11} />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button onClick={handleSave} disabled={saving}
                        className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50">
                        {saving ? 'Salvando...' : 'Salvar'}
                      </button>
                      <button onClick={() => setForm(null)}
                        className="px-3 py-2 rounded-lg bg-white/5 text-white/50 text-sm hover:bg-white/10 transition-colors">
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {loading ? (
                      <p className="text-xs text-muted-foreground text-center py-8">Carregando...</p>
                    ) : envelopes.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-8">
                        Nenhum envelope ainda.<br />Agrupe categorias que dividem o mesmo limite.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {envelopes.map(e => (
                          <div key={e.id} className="flex items-center gap-2 py-2.5 border-b border-border/60 last:border-0">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{e.label}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {fmt(e.amount)} · {e.period === 'weekly' ? 'semanal' : 'mensal'} · {e.categoryIds.length} categorias
                              </p>
                            </div>
                            <button onClick={() => startEdit(e)}
                              className="w-7 h-7 rounded-lg bg-white/5 text-white/40 hover:bg-primary/20 hover:text-primary flex items-center justify-center transition-colors shrink-0">
                              <Pencil size={12} />
                            </button>
                            <button onClick={() => handleDelete(e.id)}
                              className="w-7 h-7 rounded-lg bg-white/5 text-white/40 hover:bg-red-500/20 hover:text-red-400 flex items-center justify-center transition-colors shrink-0">
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <button onClick={startNew}
                      className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-dashed border-border text-muted-foreground hover:border-primary/50 hover:text-primary hover:bg-primary/5 text-sm transition-all">
                      <Plus size={14} /> Novo envelope
                    </button>
                  </>
                )}
              </div>

              {!form && (
                <div className="px-5 py-4 border-t border-white/8 shrink-0">
                  <button onClick={onClose}
                    className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors">
                    Concluído
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
