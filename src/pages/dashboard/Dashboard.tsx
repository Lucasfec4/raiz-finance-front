import React, { useCallback, useEffect, useState } from 'react';
import { TrendingUp, PlusCircle, Trash2, ArrowUpRight, DollarSign, Leaf } from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import { categoryService, type Category } from '@/services/categoryService';
import {
  transactionService,
  type CycleType,
  type Transaction,
  type TransactionSummary,
  type TransactionType,
} from '@/services/transactionService';

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function todayIso(): string {
  return new Date().toISOString().split('T')[0];
}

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
    <div className="min-h-screen bg-[#f9f6f0] text-[#2c3521] flex flex-col md:flex-row font-sans selection:bg-[#3f5231] selection:text-white">
      <Sidebar />
      <main className="flex-1 px-4 sm:px-8 md:px-12 py-8 overflow-y-auto bg-gradient-to-br from-[#f9f6f0] via-[#f2ece1] to-[#e8efe4]">
        <div className="max-w-none space-y-8">
          <header className="border-b border-[#dfcfb9]/60 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#1c241e]">
                Dashboard <span className="text-[#9e734c]">Financeiro</span>
              </h1>
              <p className="text-sm text-[#74695d] mt-1">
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
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    cycle === option.value
                      ? 'bg-[#3f5231] text-white border-[#3f5231]'
                      : 'bg-[#fbf9f4] text-[#74695d] border-[#dfcfb9] hover:border-[#3f5231]'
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#fbf9f4] border border-[#dfcfb9] p-6 rounded-xl shadow-xs relative overflow-hidden group hover:border-[#cbd7b6] transition">
              <div className="flex justify-between items-start">
                <span className="text-xs font-semibold text-[#74695d] uppercase tracking-wider">Entradas</span>
                <span className="p-2.5 bg-[#e5ebd9] rounded-lg text-[#3f5231] border border-[#cbd7b6]">
                  <TrendingUp className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-4">
                <span className="text-3xl font-black text-[#1c241e]">R$ {formatCurrency(summary.total_entradas)}</span>
              </div>
              <p className="text-xs text-[#3f5231] mt-2 flex items-center gap-1 font-semibold">
                <ArrowUpRight className="w-3.5 h-3.5 text-[#3f5231]" /> Total recebido no ciclo
              </p>
            </div>

            <div className="bg-[#fbf9f4] border border-[#dfcfb9] p-6 rounded-xl shadow-xs relative overflow-hidden group hover:border-[#cbd7b6] transition">
              <div className="flex justify-between items-start">
                <span className="text-xs font-semibold text-[#74695d] uppercase tracking-wider">Gastos</span>
                <span className="p-2.5 bg-[#e5ebd9] rounded-lg text-[#9e734c] border border-[#cbd7b6]">
                  <DollarSign className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-4">
                <span className="text-3xl font-black text-[#9e734c]">R$ {formatCurrency(summary.total_gastos)}</span>
              </div>
              <p className="text-xs text-[#74695d] mt-2">Total gasto no ciclo</p>
            </div>

            <div className="bg-[#fbf9f4] border border-[#dfcfb9] p-6 rounded-xl shadow-xs relative overflow-hidden group hover:border-[#cbd7b6] transition">
              <div className="flex justify-between items-start">
                <span className="text-xs font-semibold text-[#74695d] uppercase tracking-wider">Saldo do Período</span>
                <span className="p-2.5 bg-[#e5ebd9] rounded-lg text-[#3f5231] border border-[#cbd7b6]">
                  <Leaf className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-4">
                <span className="text-3xl font-black text-[#1c241e]">R$ {formatCurrency(summary.saldo)}</span>
              </div>
              <p className="text-xs text-[#74695d] mt-2">Entradas menos gastos</p>
            </div>
          </div>

          {/* Formulário Rápido */}
          <div className="bg-[#fbf9f4] border border-[#dfcfb9] p-6 md:p-8 rounded-xl shadow-xs">
            <h2 className="text-base font-bold text-[#1c241e] mb-5 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-[#3f5231]" /> Registrar Novo Lançamento
            </h2>
            <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-6 gap-4">
              <input
                type="text"
                placeholder="Ex: Supermercado"
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-4 py-3 text-sm text-[#2c352d] placeholder-[#9e8f7e] focus:outline-none focus:border-[#3f5231] transition"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Valor (R$)"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-4 py-3 text-sm text-[#2c352d] placeholder-[#9e8f7e] focus:outline-none focus:border-[#3f5231] transition"
              />
              <select
                value={type}
                onChange={e => setType(e.target.value as TransactionType)}
                aria-label="Tipo"
                className="bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-4 py-3 text-sm text-[#2c352d] focus:outline-none focus:border-[#3f5231] transition"
              >
                <option value="expense">Gasto</option>
                <option value="income">Entrada</option>
              </select>
              <select
                value={categoryId}
                onChange={e => setCategoryId(e.target.value)}
                aria-label="Categoria"
                className="bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-4 py-3 text-sm text-[#2c352d] focus:outline-none focus:border-[#3f5231] transition"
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
                className="bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-4 py-3 text-sm text-[#2c352d] focus:outline-none focus:border-[#3f5231] transition"
              />
              <button
                type="submit"
                className="bg-[#3f5231] hover:bg-[#2e3d23] text-white font-bold py-3 px-6 rounded-lg transition text-sm shadow-xs active:scale-95 cursor-pointer flex items-center justify-center"
              >
                Adicionar
              </button>
            </form>
          </div>

          {/* Tabela de Transações */}
          <div className="bg-[#fbf9f4] border border-[#dfcfb9] rounded-xl overflow-hidden shadow-xs">
            <div className="p-6 border-b border-[#dfcfb9] flex justify-between items-center">
              <h3 className="text-base font-bold text-[#1c241e]">Lançamentos Recentes</h3>
              <span className="text-xs text-[#74695d] bg-[#f0ece1] px-3.5 py-1 rounded-full border border-[#dfcfb9] font-medium">
                {loading ? 'Carregando...' : `${transactions.length} registros`}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f0ece1] text-[#74695d] text-xs uppercase tracking-wider border-b border-[#dfcfb9]">
                    <th className="p-4">Data</th>
                    <th className="p-4">Descrição</th>
                    <th className="p-4">Categoria</th>
                    <th className="p-4 text-right">Valor</th>
                    <th className="p-4 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfcfb9]/40 text-sm">
                  {transactions.map(t => (
                    <tr key={t.id} className="hover:bg-[#f0ece1]/50 transition">
                      <td className="p-4 text-[#74695d] text-xs">{t.occurred_at}</td>
                      <td className="p-4 font-semibold text-[#1c241e]">{t.description ?? 'Sem descrição'}</td>
                      <td className="p-4">
                        <span className="bg-[#f0ece1] text-[#9e734c] text-xs px-3 py-1 rounded-full border border-[#dfcfb9] font-medium">
                          {categoryName(t.category_id)}
                        </span>
                      </td>
                      <td
                        className={`p-4 text-right font-bold ${
                          t.type === 'income' ? 'text-[#3f5231]' : 'text-[#9e734c]'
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
