// src/components/ResponsavelField.tsx
// Campo "Responsável" + divisão (Prioridade 1, item 3 do roteiro de melhorias).
// Usado junto com o hook `useResponsavel`.
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import NumberStepper from '@/components/ui/number-stepper';
import CurrencyInput from '@/components/CurrencyInput';
import { Responsavel, RESPONSAVEL_CONFIG } from '@/lib/types';

interface Props {
  responsavel: Responsavel;
  onResponsavelChange: (r: Responsavel) => void;
  gabrielaPercent: number;
  onGabrielaPercentChange: (n: number) => void;
  reimbursedCents: number;
  onReimbursedCentsChange: (n: number) => void;
  /** Valor do lançamento em centavos — só pra mostrar a prévia de quanto é de cada um. */
  amountCents?: number;
  className?: string;
}

export default function ResponsavelField({
  responsavel, onResponsavelChange,
  gabrielaPercent, onGabrielaPercentChange,
  reimbursedCents, onReimbursedCentsChange,
  amountCents,
  className = 'space-y-1.5',
}: Props) {
  return (
    <div className={className}>
      <Label className="text-xs text-muted-foreground">Responsável</Label>
      <Select value={responsavel} onValueChange={v => onResponsavelChange(v as Responsavel)}>
        <SelectTrigger className="bg-secondary border-border">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.entries(RESPONSAVEL_CONFIG) as [Responsavel, { label: string }][]).map(([k, cfg]) => (
            <SelectItem key={k} value={k}>{cfg.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {responsavel === 'ambos' && (
        <div className="rounded-xl bg-secondary/60 p-3 space-y-2.5 mt-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">% da Gabriela</span>
            <NumberStepper value={gabrielaPercent} min={0} max={100} onChange={onGabrielaPercentChange} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">Já reembolsado (R$)</span>
            <CurrencyInput
              value={reimbursedCents ? String(reimbursedCents / 100) : ''}
              onChange={raw => onReimbursedCentsChange(raw ? Math.round(parseFloat(raw) * 100) : 0)}
              className="bg-background border-border h-9 w-28 text-right"
            />
          </div>
          {amountCents != null && amountCents > 0 && (
            <p className="text-[10px] text-muted-foreground">
              Gabriela: R$ {((amountCents * gabrielaPercent / 100) / 100).toFixed(2).replace('.', ',')}
              {' · '}Luan: R$ {((amountCents * (100 - gabrielaPercent) / 100) / 100).toFixed(2).replace('.', ',')}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
