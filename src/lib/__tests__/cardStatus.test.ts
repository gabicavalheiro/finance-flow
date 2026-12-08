import { describe, it, expect } from 'vitest';
import { resolveCardStatus, isSelectableForNewExpense, activeFromStatus } from '../cardStatus';

describe('resolveCardStatus', () => {
  it('usa o status quando presente', () => {
    expect(resolveCardStatus({ status: 'em_extincao', active: true })).toBe('em_extincao');
  });
  it('cartão legado ativo vira "ativo"', () => {
    expect(resolveCardStatus({ active: true })).toBe('ativo');
  });
  it('cartão legado bloqueado (active=false) vira "bloqueado"', () => {
    expect(resolveCardStatus({ active: false })).toBe('bloqueado');
  });
});

describe('isSelectableForNewExpense', () => {
  it('principal e ativo são selecionáveis', () => {
    expect(isSelectableForNewExpense({ status: 'principal', active: true })).toBe(true);
    expect(isSelectableForNewExpense({ status: 'ativo', active: true })).toBe(true);
  });
  it('em extinção, bloqueado e encerrado não são selecionáveis', () => {
    expect(isSelectableForNewExpense({ status: 'em_extincao', active: true })).toBe(false);
    expect(isSelectableForNewExpense({ status: 'bloqueado', active: true })).toBe(false);
    expect(isSelectableForNewExpense({ status: 'encerrado', active: true })).toBe(false);
  });
  it('cartão legado bloqueado não é selecionável', () => {
    expect(isSelectableForNewExpense({ active: false })).toBe(false);
  });
});

describe('activeFromStatus', () => {
  it('só principal e ativo mantêm active=true', () => {
    expect(activeFromStatus('principal')).toBe(true);
    expect(activeFromStatus('ativo')).toBe(true);
    expect(activeFromStatus('em_extincao')).toBe(false);
    expect(activeFromStatus('bloqueado')).toBe(false);
    expect(activeFromStatus('encerrado')).toBe(false);
  });
});
