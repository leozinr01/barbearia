import { describe, expect, it } from 'vitest';
import { formatBRL, parseBRLToCents, initials } from './utils';

describe('formatBRL', () => {
  it('formata centavos como BRL', () => {
    expect(formatBRL(3000)).toBe('R$ 30,00');
    expect(formatBRL(500)).toBe('R$ 5,00');
    expect(formatBRL(10990)).toBe('R$ 109,90');
  });
  it('trata nulo como zero', () => {
    expect(formatBRL(null)).toBe('R$ 0,00');
  });
});

describe('parseBRLToCents', () => {
  it('converte string e número em centavos', () => {
    expect(parseBRLToCents('30,00')).toBe(3000);
    expect(parseBRLToCents('R$ 109,90')).toBe(10990);
    expect(parseBRLToCents(35)).toBe(3500);
  });
});

describe('initials', () => {
  it('extrai iniciais', () => {
    expect(initials('João Silva')).toBe('JS');
    expect(initials('Maria')).toBe('M');
    expect(initials(null)).toBe('?');
  });
});
