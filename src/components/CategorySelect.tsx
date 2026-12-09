// src/components/CategorySelect.tsx
import { useRef, useEffect, useLayoutEffect, useState, useCallback } from 'react';
import { Check, ChevronDown, Plus, Trash2 } from 'lucide-react';
import { CATEGORY_CONFIG, INCOME_CATEGORY_CONFIG } from '@/lib/types';
import { resolveCategoryInfo, CustomCategory, deleteCustomCategory } from '@/lib/customCategories';
import { useCustomCategories } from '@/contexts/CustomCategoryContext';
import CreateCategoryDialog from '@/components/CreateCategoryDialog';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface Props {
  type: 'expense' | 'income';
  value: string;
  onChange: (v: string) => void;
  className?: string;
}

export default function CategorySelect({ type, value, onChange, className }: Props) {
  const [open, setOpen]             = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [dropUp, setDropUp]         = useState(false);
  const [listMaxHeight, setListMaxHeight] = useState(216);
  // Posição/largura do painel (px). Em telas pequenas o painel é centralizado
  // no modal (ou na tela) em vez de ficar preso à largura do botão.
  const [panelStyle, setPanelStyle] = useState<React.CSSProperties>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedRef  = useRef<HTMLButtonElement>(null);

  const { customCategories, categoryOverrides, reload } = useCustomCategories();

  // Arquivadas somem do seletor de novo lançamento (mas resolveCategoryInfo
  // continua resolvendo elas normalmente pros lançamentos antigos).
  const customCats = customCategories.filter(
    c => (c.categoryType === 'both' || c.categoryType === type) && !c.archived
  );

  const standardEntries = type === 'expense'
    ? Object.entries(CATEGORY_CONFIG)        as [string, { label: string; color: string }][]
    : Object.entries(INCOME_CATEGORY_CONFIG) as [string, { label: string; color: string }][];

  const standardItems = standardEntries
    .filter(([id]) => !categoryOverrides[id]?.archived)
    .map(([id, cfg]) => ({
      id, label: categoryOverrides[id]?.label ?? cfg.label, color: cfg.color, isCustom: false,
    }));

  const customItems = customCats.map(c => ({
    id: c.id, label: c.label, color: c.color, isCustom: true,
  }));

  // Se o valor atual é uma categoria arquivada, mantém ela na lista (só não
  // aparece pra quem está escolhendo uma categoria nova do zero).
  const selectedArchivedStandard = standardEntries.find(
    ([id]) => id === value && categoryOverrides[id]?.archived,
  );
  const selectedArchivedCustom = customCategories.find(c => c.id === value && c.archived);

  const allStandard = selectedArchivedStandard && !standardItems.some(i => i.id === value)
    ? [...standardItems, {
        id: value, label: categoryOverrides[value]?.label ?? selectedArchivedStandard[1].label,
        color: selectedArchivedStandard[1].color, isCustom: false,
      }]
    : standardItems;
  const allCustom = selectedArchivedCustom && !customItems.some(i => i.id === value)
    ? [...customItems, { id: selectedArchivedCustom.id, label: selectedArchivedCustom.label, color: selectedArchivedCustom.color, isCustom: true }]
    : customItems;

  const selectedInfo = resolveCategoryInfo(value);

  // Fecha ao clicar/tocar fora
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  // Scroll até item selecionado ao abrir
  useEffect(() => {
    if (open) setTimeout(() => selectedRef.current?.scrollIntoView({ block: 'nearest' }), 60);
  }, [open]);

  // Decide se o dropdown abre pra baixo ou pra cima, quanto de altura tem
  // disponível e — no mobile — centraliza o painel dentro do modal (ou da
  // tela), com largura confortável, em vez de herdar a meia coluna do grid.
  useLayoutEffect(() => {
    if (!open || !containerRef.current) return;

    const place = () => {
      const el   = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vv   = window.visualViewport;
      const vh   = vv?.height ?? window.innerHeight;
      const vw   = vv?.width  ?? window.innerWidth;

      const FOOTER     = 56; // botão "criar nova categoria" + bordas
      const MARGIN     = 12;
      const spaceBelow = vh - rect.bottom - MARGIN;
      const spaceAbove = rect.top - MARGIN;
      const preferUp   = spaceBelow < 220 && spaceAbove > spaceBelow;
      setDropUp(preferUp);
      const available  = (preferUp ? spaceAbove : spaceBelow) - FOOTER;
      setListMaxHeight(Math.max(120, Math.min(260, available)));

      const isMobile = vw < 640;
      if (!isMobile) { setPanelStyle({}); return; }

      // limites: o modal aberto (se houver) ou a tela inteira
      const dialog   = el.closest('[role="dialog"]') as HTMLElement | null;
      const bounds   = dialog ? dialog.getBoundingClientRect() : { left: 0, width: vw };
      const SIDE     = 12;
      const width    = Math.min(bounds.width - SIDE * 2, 380, vw - SIDE * 2);
      let   left     = bounds.left + (bounds.width - width) / 2;
      left = Math.max(SIDE, Math.min(left, vw - width - SIDE));
      setPanelStyle({ left: left - rect.left, right: 'auto', width });
    };

    place();
    window.addEventListener('resize', place);
    window.visualViewport?.addEventListener('resize', place);
    return () => {
      window.removeEventListener('resize', place);
      window.visualViewport?.removeEventListener('resize', place);
    };
  }, [open]);

  const handleSelect = useCallback((id: string) => {
    onChange(id);
    setOpen(false);
  }, [onChange]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    setDeletingId(id);
    try {
      await deleteCustomCategory(id);
      await reload();
      if (value === id) onChange(type === 'expense' ? 'other' : 'other_income');
      toast.success('Categoria removida');
    } catch {
      toast.error('Erro ao remover');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCreated = async (cat: CustomCategory) => {
    await reload();
    onChange(cat.id);
    setOpen(false);
  };

  return (
    <>
      <div ref={containerRef} className="relative w-full">

        {/* ── Trigger ── */}
        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          className={cn(
            'flex h-10 w-full items-center justify-between rounded-xl border border-border/60 bg-secondary px-3 py-2 text-sm',
            'hover:border-border transition-colors focus:outline-none focus:ring-2 focus:ring-ring/40',
            open && 'border-primary/60 ring-2 ring-ring/30',
            className,
          )}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: `hsl(${selectedInfo.color})` }} />
            <span className="truncate">{selectedInfo.label}</span>
          </span>
          <ChevronDown size={14} className={cn('text-muted-foreground shrink-0 ml-1 transition-transform duration-200', open && 'rotate-180')} />
        </button>

        {/* ── Dropdown sem Radix — scroll nativo ── */}
        {open && (
          <div
            style={panelStyle}
            className={cn(
              'absolute left-0 right-0 z-[9999] flex flex-col overflow-hidden rounded-2xl border border-border bg-popover shadow-2xl',
              dropUp ? 'bottom-full mb-1' : 'top-full mt-1',
            )}
          >

            {/* Lista */}
            <div
              className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              style={{ overflowY: 'auto', maxHeight: listMaxHeight, WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain', touchAction: 'pan-y' }}
            >
              <div className="p-1.5 space-y-0.5">

                {/* Padrão */}
                {allCustom.length > 0 && (
                  <p className="px-3 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Padrão</p>
                )}
                {allStandard.map(item => (
                  <button
                    key={item.id}
                    ref={item.id === value ? selectedRef : undefined}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition-colors',
                      item.id === value ? 'bg-primary/10 font-medium text-foreground' : 'text-foreground/80 hover:bg-secondary/60 active:bg-secondary',
                    )}
                  >
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: `hsl(${item.color})` }} />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.id === value && <Check size={13} className="shrink-0 text-primary" />}
                  </button>
                ))}

                {/* Personalizadas */}
                {allCustom.length > 0 && (
                  <>
                    <p className="px-3 pt-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Personalizadas</p>
                    {allCustom.map(item => (
                      <div
                        key={item.id}
                        className={cn(
                          'flex w-full items-center gap-1 rounded-xl px-3 py-2 text-sm transition-colors group',
                          item.id === value ? 'bg-primary/10' : 'hover:bg-secondary/60',
                        )}
                      >
                        <button
                          ref={item.id === value ? selectedRef : undefined}
                          type="button"
                          onClick={() => handleSelect(item.id)}
                          className="flex flex-1 min-w-0 items-center gap-2.5 text-left"
                        >
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: `hsl(${item.color})` }} />
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.id === value && <Check size={13} className="shrink-0 text-primary" />}
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={e => handleDelete(e, item.id)}
                          aria-label={`Remover categoria ${item.label}`}
                          className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground opacity-60 transition-all hover:bg-destructive/10 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 disabled:opacity-40"
                        >
                          {deletingId === item.id
                            ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                            : <Trash2 size={12} />}
                        </button>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* ── Criar nova — sempre visível, funciona para expense E income ── */}
            <div className="shrink-0 border-t border-border p-1">
              <button
                type="button"
                onClick={() => { setOpen(false); setCreateOpen(true); }}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-secondary/60 active:bg-secondary"
              >
                <Plus size={14} />
                Criar nova categoria
              </button>
            </div>
          </div>
        )}
      </div>

      <CreateCategoryDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultType={type}
        onCreated={handleCreated}
      />
    </>
  );
}
