import React, { useCallback, useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar/Sidebar';
import { FileText, Upload, Download, Trash2, Pencil } from 'lucide-react';
import { receiptService, type Receipt } from '@/services/receiptService';

export function Receipts() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [title, setTitle] = useState('');
  const [issuedAt, setIssuedAt] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadReceipts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await receiptService.list();
      setReceipts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar comprovantes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReceipts();
  }, [loadReceipts]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setError('');
    try {
      const created = await receiptService.upload({
        file,
        title: title.trim() || undefined,
        issued_at: issuedAt || undefined,
      });
      setReceipts(prev => [created, ...prev]);
      setTitle('');
      setIssuedAt('');
      setFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar comprovante.');
    }
  };

  const handleSaveEdit = async (id: number) => {
    setError('');
    try {
      const updated = await receiptService.update(id, { title: editingTitle.trim() });
      setReceipts(prev => prev.map(r => (r.id === id ? updated : r)));
      setEditingId(null);
      setEditingTitle('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar comprovante.');
    }
  };

  const handleDownload = async (receipt: Receipt) => {
    setError('');
    try {
      await receiptService.download(receipt.id, receipt.original_name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao baixar comprovante.');
    }
  };

  const handleDelete = async (id: number) => {
    setError('');
    try {
      await receiptService.remove(id);
      setReceipts(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir comprovante.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f9f6f0] text-[#2c3521] flex flex-col md:flex-row font-sans selection:bg-[#3f5231] selection:text-white">
      <Sidebar />
      <main className="flex-1 px-4 sm:px-8 md:px-12 py-8 overflow-y-auto bg-gradient-to-br from-[#f9f6f0] via-[#f2ece1] to-[#e8efe4]">
        <div className="max-w-none space-y-8">
          <header className="border-b border-[#dfcfb9]/60 pb-6">
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#1c241e]">
              Central de <span className="text-[#9e734c]">Comprovantes</span>
            </h1>
            <p className="text-sm text-[#74695d] mt-1">
              Armazene, organize e acompanhe todos os comprovantes financeiros enviados e recebidos.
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

          {/* Formulário de Upload */}
          <form
            onSubmit={handleUpload}
            className="bg-[#fbf9f4] border border-[#dfcfb9] p-6 md:p-8 rounded-xl shadow-xs grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-[#74695d] mb-1">Título</label>
              <input
                type="text"
                placeholder="Título do comprovante"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-4 py-3 text-sm text-[#2c352d] placeholder-[#9e8f7e] focus:outline-none focus:border-[#3f5231] transition"
              />
            </div>

            <div>
              <label htmlFor="receipt-file" className="block text-xs font-semibold text-[#74695d] mb-1">
                Arquivo (PDF, JPG, PNG)
              </label>
              <input
                id="receipt-file"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={e => setFile(e.target.files?.[0] ?? null)}
                className="w-full bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-3 py-2.5 text-sm text-[#2c352d]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#74695d] mb-1">Data</label>
              <input
                type="date"
                value={issuedAt}
                onChange={e => setIssuedAt(e.target.value)}
                className="w-full bg-[#f0ece1] border border-[#dfcfb9] rounded-lg px-4 py-3 text-sm text-[#2c352d] focus:outline-none focus:border-[#3f5231] transition"
              />
            </div>

            <button
              type="submit"
              className="bg-[#3f5231] hover:bg-[#2e3d23] text-white font-bold py-3 px-6 rounded-xl transition text-sm shadow-xs cursor-pointer flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" /> Enviar Comprovante
            </button>
          </form>

          <div className="bg-[#fbf9f4] border border-[#dfcfb9] p-6 md:p-8 rounded-xl shadow-xs space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#dfcfb9] pb-5">
              <div>
                <h2 className="text-lg font-bold text-[#1c241e] flex items-center gap-2.5">
                  <FileText className="w-5 h-5 text-[#3f5231]" /> Comprovantes Recentes
                </h2>
                <p className="text-xs text-[#74695d] mt-1">
                  {loading ? 'Carregando...' : `${receipts.length} comprovantes cadastrados.`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {receipts.map(receipt => (
                <div
                  key={receipt.id}
                  className="bg-[#f0ece1] border border-[#dfcfb9] p-6 rounded-xl space-y-3 group hover:border-[#cbd7b6] transition"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-[#74695d] uppercase tracking-wider font-semibold">
                      Comprovante #{receipt.id}
                    </span>
                    <span className="text-xs bg-[#e5ebd9] text-[#3f5231] px-3 py-1 rounded-full border border-[#cbd7b6] font-medium">
                      {receipt.issued_at ?? 'Sem data'}
                    </span>
                  </div>

                  {editingId === receipt.id ? (
                    <div className="flex gap-2 pt-2">
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={e => setEditingTitle(e.target.value)}
                        className="flex-1 bg-[#fbf9f4] border border-[#dfcfb9] rounded-lg px-3 py-2 text-sm text-[#2c352d]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveEdit(receipt.id)}
                        className="px-4 py-2 bg-[#3f5231] text-white rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        Salvar
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-between items-center pt-2 gap-3">
                      <div>
                        <h3 className="font-semibold text-base text-[#1c241e]">
                          {receipt.title || receipt.original_name}
                        </h3>
                        <p className="text-xs text-[#74695d] mt-1">{receipt.original_name}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(receipt.id);
                            setEditingTitle(receipt.title || receipt.original_name);
                          }}
                          className="p-2.5 bg-[#fbf9f4] hover:bg-[#e5ebd9] text-[#74695d] rounded-lg border border-[#dfcfb9] transition cursor-pointer"
                          title="Editar"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDownload(receipt)}
                          className="p-2.5 bg-[#fbf9f4] hover:bg-[#e5ebd9] text-[#3f5231] rounded-lg border border-[#dfcfb9] transition cursor-pointer"
                          title="Baixar"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(receipt.id)}
                          className="p-2.5 bg-[#fbf9f4] hover:bg-rose-50 text-gray-400 hover:text-rose-500 rounded-lg border border-[#dfcfb9] transition cursor-pointer"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
