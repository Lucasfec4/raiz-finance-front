import React, { useCallback, useEffect, useState } from 'react';
import { TrendingUp, PlusCircle, Trash2, ArrowUpRight, DollarSign, Leaf } from 'lucide-react';
import Sidebar from '@/components/Sidebar/Sidebar';
import { formatCurrency, todayIso } from '@/lib/format';
import { categoryService, type Category } from '@/services/categoryService';
import {
  transactionService,
  type CycleType,
  type Transaction,
  type TransactionSummary,
  type TransactionType,
} from '@/services/transactionService';
import { DashBoardCard } from '@/components/Cards/DashboardCard/dashboardCard';


export function Dashboard() {
  const [cycle, setCycle] = useState<CycleType>('monthly');
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<TransactionSummary>({
    total_entradas: 0,
    total_gastos: 0,
    saldo: 0,
  });
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [categoryId, setCategoryId] = useState<string>('');
  const [occurredAt, setOccurredAt] = useState(todayIso());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);



  const loadData = useCallback(async (selectedCycle: CycleType) => {
    setLoading(true);
    setError('');
    try {
      const [loadedCategories, loadedSummary, loadedTransactions] = await Promise.all([
        categoryService.list(),
        transactionService.summary({ cycle: selectedCycle, date: todayIso() }),
        transactionService.list({ cycle: selectedCycle, date: todayIso() }),
      ]);
      setCategories(loadedCategories);
      setSummary(loadedSummary);
      setTransactions(loadedTransactions);
      if (loadedCategories.length > 0) {
        setCategoryId(current => current || String(loadedCategories[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados do dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(cycle);
  }, [cycle, loadData]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !amount) return;

    setError('');
    try {
      const created = await transactionService.create({
        category_id: categoryId ? Number(categoryId) : null,
        type,
        description: description.trim(),
        amount: parseFloat(amount),
        occurred_at: occurredAt,
      });
      setTransactions(prev => [created, ...prev]);
      setDescription('');
      setAmount('');
      const refreshedSummary = await transactionService.summary({ cycle, date: todayIso() });
      setSummary(refreshedSummary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar lançamento.');
    }
  };

  const removeTx = async (id: number) => {
    setError('');
    try {
      await transactionService.remove(id);
      setTransactions(prev => prev.filter(t => t.id !== id));
      const refreshedSummary = await transactionService.summary({ cycle, date: todayIso() });
      setSummary(refreshedSummary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir lançamento.');
    }
  };

  const categoryName = (id: number | null): string => {
    if (id === null) return 'Sem categoria';
    return categories.find(cat => cat.id === id)?.name ?? 'Sem categoria';
  };

  return (

    <div className="min-h-screen bg-bg text-text flex flex-col md:flex-row font-sans selection:bg-g-primary-green selection:text-white">
      <Sidebar />
      <main className="flex-1 px-4 sm:px-8 md:px-12 py-8 overflow-y-auto bg-gradient-to-br from-bg via-[#f2ece1] to-g-forest-soft">
        <div className="max-w-none space-y-8">
          <header className="border-b border-border/60 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-card-foreground">
                Dashboard <span className="text-m-expense">Financeiro</span>
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Monitore seus ciclos semanais, mensais e anuais com clareza e equilíbrio.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {([
                { value: 'weekly', label: 'Semanal' },
                { value: 'monthly', label: 'Mensal' },
                { value: 'annual', label: 'Anual' },
              ] as const).map(option => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setCycle(option.value)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${cycle === option.value
                    ? 'bg-g-primary-green text-white border-g-primary-green'
                    : 'bg-card text-muted-foreground border-border hover:border-g-primary-green'
                    }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </header>
          {error && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm font-medium"
            >
              {error}
            </div>
          )}


          {/* Cards de Resumo */}

          <div className="  grid grid-cols-1 md:grid-cols-3 gap-2 ">
            <DashBoardCard
              title='Entradas'
              value={`R$ ${formatCurrency(summary.total_entradas)}`}
              icon={<TrendingUp className="w-5 h-5 text-g-primary-dark-green" />}
              footer={<span>Total recebido no ciclo</span>}
            />

            <DashBoardCard
              title='Gastos'
              value={`R$ ${formatCurrency(summary.total_gastos)}`}
              valueClassName="text-m-expense"
              icon={<DollarSign className='w-5 h-5 text-m-expense' />}
              footer={<span> Total gasto no ciclo</span>}
            />

            <DashBoardCard
              title='saldo do período'
              value={`R$ ${formatCurrency(summary.saldo)}`}
              icon={<Leaf className="w-5 h-5 text-g-primary-dark-green" />}
              footer={<span> Saldo total do período</span>}
            />

          </div>

          {/* Formulário Rápido */}
          <div className="bg-card border border-border p-6 md:p-8 rounded-xl shadow-xs">
            <h2 className="text-base font-bold text-card-foreground mb-5 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-g-primary-green" /> Registrar Novo Lançamento
            </h2>
            <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-6 gap-4">
              <input
                type="text"
                placeholder="Ex: Supermercado"
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="bg-muted border border-border rounded-lg px-4 py-3 text-sm text-text placeholder-text-light focus:outline-none focus:border-g-primary-green transition"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Valor (R$)"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="bg-muted border border-border rounded-lg px-4 py-3 text-sm text-text placeholder-text-light focus:outline-none focus:border-g-primary-green transition"
              />

              <select
                value={type}
                onChange={e => setType(e.target.value as TransactionType)}
                aria-label="Tipo"
                className="bg-muted border border-border rounded-lg px-4 py-3 text-sm text-text focus:outline-none focus:border-g-primary-green transition"
              >
                <option value="expense">Gasto</option>
                <option value="income">Entrada</option>
              </select>
              <select
                value={categoryId}
                onChange={e => setCategoryId(e.target.value)}
                aria-label="Categoria"
                className="bg-muted border border-border rounded-lg px-4 py-3 text-sm text-text focus:outline-none focus:border-g-primary-green transition"
              >
                <option value="">Sem categoria</option>
                {categories.map(cat => (
                  <option key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={occurredAt}
                onChange={e => setOccurredAt(e.target.value)}
                aria-label="Data"
                className="bg-muted border border-border rounded-lg px-4 py-3 text-sm text-text focus:outline-none focus:border-g-primary-green transition"
              />
              <button
                type="submit"
                className="bg-g-primary-green hover:bg-g-primary-dark-green text-white font-bold py-3 px-6 rounded-lg transition text-sm shadow-xs active:scale-95 cursor-pointer flex items-center justify-center"
              >
                Adicionar
              </button>
            </form>
          </div>

          {/* Tabela de Transações */}
          <div className="bg-card border border-border rounded-xl overflow-hidden shadow-xs">
            <div className="p-6 border-b border-border flex justify-between items-center">
              <h3 className="text-base font-bold text-card-foreground">Lançamentos Recentes</h3>
              <span className="text-xs text-muted-foreground bg-muted px-3.5 py-1 rounded-full border border-border font-medium">
                {loading ? 'Carregando...' : `${transactions.length} registros`}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-muted text-muted-foreground text-xs uppercase tracking-wider border-b border-border">
                    <th className="p-4">Data</th>
                    <th className="p-4">Descrição</th>
                    <th className="p-4">Categoria</th>
                    <th className="p-4 text-right">Valor</th>
                    <th className="p-4 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40 text-sm">
                  {transactions.map(t => (
                    <tr key={t.id} className="hover:bg-muted/50 transition">
                      <td className="p-4 text-muted-foreground text-xs">{t.occurred_at}</td>
                      <td className="p-4 font-semibold text-card-foreground">{t.description ?? 'Sem descrição'}</td>
                      <td className="p-4">
                        <span className="bg-muted text-m-expense text-xs px-3 py-1 rounded-full border border-border font-medium">
                          {categoryName(t.category_id)}
                        </span>
                      </td>
                      <td
                        className={`p-4 text-right font-bold ${t.type === 'income' ? 'text-g-primary-green' : 'text-m-expense'
                          }`}
                      >
                        {t.type === 'income' ? '+ ' : '- '}R$ {formatCurrency(Number(t.amount))}
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => void removeTx(t.id)}
                          className="p-2 hover:bg-rose-50 text-gray-400 hover:text-rose-500 rounded-lg transition cursor-pointer"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
