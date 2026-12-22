import React, { useCallback, useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import { formatCurrency } from '@/lib/format';
import { Users, PlusCircle, CheckCircle2, Clock, Trash2 } from 'lucide-react';
import { debtService, type Debt, type DebtStatus, type DebtType } from '@/services/debtService';

export function Debts() {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [personName, setPersonName] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<DebtType>('receivable');
  const [dueDate, setDueDate] = useState('');
  const [filterType, setFilterType] = useState<DebtType | ''>('');
  const [filterStatus, setFilterStatus] = useState<DebtStatus | ''>('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadDebts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await debtService.list({ type: filterType, status: filterStatus });
      setDebts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dívidas.');
    } finally {
      setLoading(false);
    }
  }, [filterType, filterStatus]);

  useEffect(() => {
    void loadDebts();
  }, [loadDebts]);

  const handleAddDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personName.trim() || !amount) return;

    setError('');
    try {
      const created = await debtService.create({
        person_name: personName.trim(),
        description: description.trim() || undefined,
        amount: parseFloat(amount),
        type,
        due_date: dueDate || undefined,
      });
      setDebts(prev => [created, ...prev]);
      setPersonName('');
      setDescription('');
      setAmount('');
      setDueDate('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar dívida.');
    }
  };

  const toggleStatus = async (debt: Debt) => {
    setError('');
    const nextStatus: DebtStatus = debt.status === 'pending' ? 'paid' : 'pending';
    try {
      const updated = await debtService.updateStatus(debt.id, nextStatus);
      setDebts(prev => prev.map(d => (d.id === debt.id ? updated : d)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar status.');
    }
  };

  const handleDelete = async (id: number) => {
    setError('');
    try {
      await debtService.remove(id);
      setDebts(prev => prev.filter(d => d.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir dívida.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f9f6f0] text-[#2c3521] flex flex-col md:flex-row font-sans selection:bg-[#3f5231] selection:text-white">
      <Sidebar />
      <main className="flex-1 px-4 sm:px-8 md:px-12 py-8 overflow-y-auto bg-gradient-to-br from-[#f9f6f0] via-[#f2ece1] to-[#e8efe4]">
        <div className="max-w-none space-y-8">
          <header className="border-b border-[#dfcfb9]/60 pb-6">
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#1c241e]">
              Gestão de <span className="text-[#9e734c]">Dívidas</span>
            </h1>
            <p className="text-sm text-[#74695d] mt-1">
              Acompanhe empréstimos, quem te deve e o que você deve a terceiros.
            </p>
          </header>

          {error && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm font-medium"
            >
              {error}
            </div>
          )}

          <div className="bg-[#fbf9f4] border border-[#dfcfb9] p-6 md:p-8 rounded-xl shadow-xs">
            <h2 className="text-base font-bold text-[#1c241e] mb-5 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-[#3f5231]" /> Registrar Nova Dívida / Empréstimo
            </h2>
            <form onSubmit={handleAddDebt} className="grid grid-cols-1 md:grid-cols-6 gap-4">
              <input
                type="text"
                placeholder="Nome da Pessoa"
                value={personName}
                onChange={e => setPersonName(e.target.value)}
                className="bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-4 py-3 text-sm text-[#2c352d] placeholder-[#9e8f7e] focus:outline-none focus:border-[#3f5231] transition"
              />
              <input
                type="text"
                placeholder="Descrição (ex: Almoço)"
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
                onChange={e => setType(e.target.value as DebtType)}
                className="bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-4 py-3 text-sm text-[#2c352d] focus:outline-none focus:border-[#3f5231] transition"
              >
                <option value="receivable">Me deve (A receber)</option>
                <option value="payable">Eu devo (A pagar)</option>
              </select>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-4 py-3 text-sm text-[#2c352d] focus:outline-none focus:border-[#3f5231] transition"
              />
              <button
                type="submit"
                className="bg-[#3f5231] hover:bg-[#2e3d23] text-white font-bold py-3 px-6 rounded-lg transition text-sm shadow-xs active:scale-95 cursor-pointer flex items-center justify-center"
              >
                Adicionar Registro
              </button>
            </form>
          </div>

          <div className="bg-[#fbf9f4] border border-[#dfcfb9] p-6 md:p-8 rounded-xl shadow-xs space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#dfcfb9] pb-5">
              <h2 className="text-xl font-bold text-[#1c241e] flex items-center gap-2.5">
                <Users className="w-6 h-6 text-[#3f5231]" /> Registros Ativos
                <span className="text-xs font-medium text-[#74695d]">
                  {loading ? '(Carregando...)' : `(${debts.length})`}
                </span>
              </h2>

              <div className="flex flex-wrap gap-3">
                <select
                  aria-label="Filtrar por tipo"
                  value={filterType}
                  onChange={e => setFilterType(e.target.value as DebtType | '')}
                  className="bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-3 py-2 text-xs text-[#2c352d]"
                >
                  <option value="">Todos os tipos</option>
                  <option value="receivable">A receber</option>
                  <option value="payable">A pagar</option>
                </select>

                <select
                  aria-label="Filtrar por status"
                  value={filterStatus}
                  onChange={e => setFilterStatus(e.target.value as DebtStatus | '')}
                  className="bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-3 py-2 text-xs text-[#2c352d]"
                >
                  <option value="">Todos os status</option>
                  <option value="pending">Pendente</option>
                  <option value="paid">Quitado</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {debts.map(d => (
                <div
                  key={d.id}
                  className="bg-[#f0ece1] border border-[#dfcfb9] p-6 rounded-xl space-y-4 group hover:border-[#cbd7b6] transition"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-[#74695d] uppercase tracking-wider font-semibold">
                      {d.type === 'receivable' ? '🟢 Ela te deve' : '🟠 Você deve'}
                    </span>
                    <span
                      className={`text-xs px-3 py-1 rounded-full border font-medium flex items-center gap-1 ${
                        d.status === 'paid'
                          ? 'bg-[#e5ebd9] text-[#3f5231] border-[#cbd7b6]'
                          : 'bg-[#f9f6f0] text-[#9e734c] border-[#dfcfb9]'
                      }`}
                    >
                      {d.status === 'paid' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      {d.status === 'paid' ? 'Quitado' : 'Pendente'}
                    </span>
                  </div>

                  <div className="flex justify-between items-end gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-[#1c241e]">{d.person_name}</h3>
                      <p className="text-xs text-[#74695d] mt-0.5">{d.description ?? 'Empréstimo / Dívida'}</p>
                      <p className="text-base font-black text-[#9e734c] mt-2">
                        R$ {formatCurrency(Number(d.amount))}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleStatus(d)}
                        className="px-3.5 py-2 bg-[#f9f6f0] hover:bg-[#e5ebd9] text-[#3f5231] rounded-lg border border-[#dfcfb9] text-xs font-semibold transition cursor-pointer shadow-xs"
                      >
                        {d.status === 'paid' ? 'Marcar Pendente' : 'Marcar como Pago'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(d.id)}
                        className="p-2 bg-[#f9f6f0] hover:bg-rose-50 text-gray-400 hover:text-rose-500 rounded-lg border border-[#dfcfb9] transition cursor-pointer"
                        title="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
