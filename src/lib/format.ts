export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function todayIso(): string {
  return new Date().toISOString().split('T')[0]
}
