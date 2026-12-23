import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCurrentMonth } from './useCurrentMonth';
describe('useCurrentMonth', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });
    it('atualiza o mês automaticamente na virada de ano', () => {
        // Arrange: congela em 31/12/2026 às 23:59:30
        // (no JS, mês começa em 0 -> 11 = Dezembro)
        vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 30));

        // Act: monta o hook
        const { result } = renderHook(() => useCurrentMonth());

        // Assert: começa em Dezembro
        expect(result.current).toBe('Dezembro de 2026');

        // Act: avança 60 segundos (vira 01/01/2027 00:00:30)
        act(() => {
            vi.advanceTimersByTime(60_000);
        });

        // Assert: mudou sozinho para Janeiro
        expect(result.current).toBe('Janeiro de 2027');
    });
});