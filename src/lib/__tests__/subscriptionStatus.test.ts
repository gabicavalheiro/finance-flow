import { describe, it, expect } from 'vitest';
import { resolveSubscriptionStatus, activeFromStatus, chargesInMonth } from '../subscriptionStatus';

describe('resolveSubscriptionStatus', () => {
  it('usa o campo status quando presente', () => {
    expect(resolveSubscriptionStatus({ active: true, status: 'cancelada' })).toBe('cancelada');
  });
  it('cai pro active legado quando status ausente', () => {
    expect(resolveSubscriptionStatus({ active: true })).toBe('ativa');
    expect(resolveSubscriptionStatus({ active: false })).toBe('pausada');
  });
});

describe('activeFromStatus', () => {
  it('ativa e trial contam como active=true', () => {
    expect(activeFromStatus('ativa')).toBe(true);
    expect(activeFromStatus('trial')).toBe(true);
  });
  it('pausada e cancelada contam como active=false', () => {
    expect(activeFromStatus('pausada')).toBe(false);
    expect(activeFromStatus('cancelada')).toBe(false);
  });
});

describe('chargesInMonth', () => {
  it('ativa sempre cobra', () => {
    expect(chargesInMonth({ active: true, status: 'ativa' }, '2027-06')).toBe(true);
  });
  it('trial sempre cobra (mesma regra de ativa)', () => {
    expect(chargesInMonth({ active: true, status: 'trial' }, '2027-06')).toBe(true);
  });
  it('pausada nunca cobra', () => {
    expect(chargesInMonth({ active: false, status: 'pausada' }, '2026-12')).toBe(false);
  });
  it('cancelada cobra até o mês de accessUntil, não depois', () => {
    const sub = { active: false, status: 'cancelada' as const, accessUntil: '2026-12-20' };
    expect(chargesInMonth(sub, '2026-12')).toBe(true);
    expect(chargesInMonth(sub, '2027-01')).toBe(false);
    expect(chargesInMonth(sub, '2026-11')).toBe(true); // mês anterior ao cancelamento, já contava
  });
  it('cancelada sem accessUntil não cobra mais', () => {
    expect(chargesInMonth({ active: false, status: 'cancelada' }, '2026-12')).toBe(false);
  });
  it('legado: active=true sem status cobra como ativa', () => {
    expect(chargesInMonth({ active: true }, '2026-12')).toBe(true);
  });
  it('legado: active=false sem status não cobra (equivalente a pausada)', () => {
    expect(chargesInMonth({ active: false }, '2026-12')).toBe(false);
  });
});
