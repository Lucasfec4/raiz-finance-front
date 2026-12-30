import React, { useCallback, useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar/Sidebar';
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
    <div className="min-h-screen bg-bg text-text flex flex-col md:flex-row font-sans selection:bg-g-primary-green selection:text-white">
      <Sidebar />
      <main className="flex-1 px-4 sm:px-8 md:px-12 py-8 overflow-y-auto bg-gradient-to-br from-bg via-[#f2ece1] to-g-forest-soft">
        <div className="max-w-none space-y-8">
          <header className="border-b border-border/60 pb-6">
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-card-foreground">
              Gestão de <span className="text-m-expense">Dívidas</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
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

          <div className="bg-card border border-border p-6 md:p-8 rounded-xl shadow-xs">
            <h2 className="text-base font-bold text-card-foreground mb-5 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-g-primary-green" /> Registrar Nova Dívida / Empréstimo
            </h2>
            <form onSubmit={handleAddDebt} className="grid grid-cols-1 md:grid-cols-6 gap-4">
              <input
                type="text"
                placeholder="Nome da Pessoa"
                value={personName}
                onChange={e => setPersonName(e.target.value)}
                className="bg-muted border border-border rounded-lg px-4 py-3 text-sm text-text placeholder-text-light focus:outline-none focus:border-g-primary-green transition"
              />
              <input
                type="text"
                placeholder="Descrição (ex: Almoço)"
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
                onChange={e => setType(e.target.value as DebtType)}
                className="bg-muted border border-border rounded-lg px-4 py-3 text-sm text-text focus:outline-none focus:border-g-primary-green transition"
              >
                <option value="receivable">Me deve (A receber)</option>
                <option value="payable">Eu devo (A pagar)</option>
              </select>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="bg-muted border border-border rounded-lg px-4 py-3 text-sm text-text focus:outline-none focus:border-g-primary-green transition"
              />
              <button
                type="submit"
                className="bg-g-primary-green hover:bg-g-primary-dark-green text-white font-bold py-3 px-6 rounded-lg transition text-sm shadow-xs active:scale-95 cursor-pointer flex items-center justify-center"
              >
                Adicionar Registro
              </button>
            </form>
          </div>

          <div className="bg-card border border-border p-6 md:p-8 rounded-xl shadow-xs space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-5">
              <h2 className="text-xl font-bold text-card-foreground flex items-center gap-2.5">
                <Users className="w-6 h-6 text-g-primary-green" /> Registros Ativos
                <span className="text-xs font-medium text-muted-foreground">
                  {loading ? '(Carregando...)' : `(${debts.length})`}
                </span>
              </h2>

              <div className="flex flex-wrap gap-3">
                <select
                  aria-label="Filtrar por tipo"
                  value={filterType}
                  onChange={e => setFilterType(e.target.value as DebtType | '')}
                  className="bg-muted border border-border rounded-lg px-3 py-2 text-xs text-text"
                >
                  <option value="">Todos os tipos</option>
                  <option value="receivable">A receber</option>
                  <option value="payable">A pagar</option>
                </select>

                <select
                  aria-label="Filtrar por status"
                  value={filterStatus}
                  onChange={e => setFilterStatus(e.target.value as DebtStatus | '')}
                  className="bg-muted border border-border rounded-lg px-3 py-2 text-xs text-text"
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
                  className="bg-muted border border-border p-6 rounded-xl space-y-4 group hover:border-g-primary-border-green transition"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                      {d.type === 'receivable' ? '🟢 Ela te deve' : '🟠 Você deve'}
                    </span>
                    <span
                      className={`text-xs px-3 py-1 rounded-full border font-medium flex items-center gap-1 ${d.status === 'paid'
                          ? 'bg-g-primary-soft-green text-g-primary-green border-g-primary-border-green'
                          : 'bg-bg text-m-expense border-border'
                        }`}
                    >
                      {d.status === 'paid' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      {d.status === 'paid' ? 'Quitado' : 'Pendente'}
                    </span>
                  </div>

                  <div className="flex justify-between items-end gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-card-foreground">{d.person_name}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">{d.description ?? 'Empréstimo / Dívida'}</p>
                      <p className="text-base font-black text-m-expense mt-2">
                        R$ {formatCurrency(Number(d.amount))}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleStatus(d)}
                        className="px-3.5 py-2 bg-bg hover:bg-g-primary-soft-green text-g-primary-green rounded-lg border border-border text-xs font-semibold transition cursor-pointer shadow-xs"
                      >
                        {d.status === 'paid' ? 'Marcar Pendente' : 'Marcar como Pago'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(d.id)}
                        className="p-2 bg-bg hover:bg-rose-50 text-gray-400 hover:text-rose-500 rounded-lg border border-border transition cursor-pointer"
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
