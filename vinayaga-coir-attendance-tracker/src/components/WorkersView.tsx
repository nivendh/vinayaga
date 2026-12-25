import { ChangeEvent, FormEvent, useMemo, useRef, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { Worker } from '../types';

interface WorkersViewProps {
  workers: Worker[];
  onAdd: (payload: Partial<Worker>) => Promise<void>;
  onUpdate: (id: string, payload: Partial<Worker>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onImportExcel: (file: File) => Promise<void>;
}

const SHIFT_OPTIONS = ['Morning', 'General', 'Evening', 'Night'];

const EMPTY_FORM = {
  id: '',
  name: '',
  role: '',
  shift: 'General',
  phone: '',
  dailyWage: 700,
  status: 'Active' as 'Active' | 'Inactive',
};

export function WorkersView({
  workers,
  onAdd,
  onUpdate,
  onDelete,
  onImportExcel,
}: WorkersViewProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExcelFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      await onImportExcel(file);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return workers;
    return workers.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.id.toLowerCase().includes(q) ||
        w.role.toLowerCase().includes(q) ||
        (w.shift || '').toLowerCase().includes(q)
    );
  }, [workers, search]);

  const openAdd = () => {
    setEditingWorker(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (w: Worker) => {
    setEditingWorker(w);
    setForm({
      id: w.id,
      name: w.name,
      role: w.role,
      shift: w.shift || 'General',
      phone: w.phone,
      dailyWage: w.dailyWage,
      status: w.status,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Worker name is required.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        name: form.name.trim(),
        role: form.role.trim(),
        shift: form.shift.trim() || 'General',
        phone: form.phone.trim(),
        dailyWage: Number(form.dailyWage) || 0,
        status: form.status,
      };
      if (editingWorker) {
        await onUpdate(editingWorker.id, payload);
      } else {
        await onAdd({ ...payload, id: form.id.trim() || undefined });
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save worker');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (w: Worker) => {
    if (!confirm(`Remove ${w.name} (${w.id}) from the Workers sheet?`)) return;
    await onDelete(w.id);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-coir-950">
            Workers Directory
          </h1>
          <p className="mt-1 text-sm text-coir-600">
            Saved in browser storage · Export to Excel anytime
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleExcelFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-palm-300 bg-palm-50 px-4 py-2 text-sm font-medium text-palm-800 shadow-sm transition hover:bg-palm-100 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {importing ? 'Importing...' : 'Import Excel'}
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 rounded-lg bg-palm-700 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-palm-800"
          >
            <Plus className="h-4 w-4" />
            Add Worker
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-coir-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search ID, name, role or shift..."
          className="w-full rounded-lg border border-coir-300 bg-white py-2 pl-9 pr-3 text-sm shadow-sm focus:border-palm-600 focus:outline-none focus:ring-2 focus:ring-palm-600/20"
        />
      </div>

      {/* Mobile Worker Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-coir-200 bg-white px-4 py-12 text-center text-sm text-coir-600 shadow-sm">
            No workers found.
          </div>
        ) : (
          filtered.map((w) => (
            <div
              key={w.id}
              className="rounded-2xl border border-coir-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-coir-950">
                      {w.name}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-coir-600">
                      {w.id}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-coir-600">
                    {w.role || 'Staff'} · {w.shift || 'General'} Shift
                  </p>
                </div>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    w.status === 'Active'
                      ? 'border-palm-200 bg-palm-50 text-palm-700'
                      : 'border-coir-200 bg-coir-100 text-coir-600'
                  }`}
                >
                  {w.status}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="text-sm">
                  <span className="font-bold text-coir-950">
                    ₹{Number(w.dailyWage || 0).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-coir-600"> / day</span>
                  {w.phone && (
                    <span className="ml-2 text-xs text-coir-600">
                      · {w.phone}
                    </span>
                  )}
                </div>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    onClick={() => openEdit(w)}
                    className="inline-flex items-center gap-1 rounded-lg border border-coir-200 bg-cream-50 px-2.5 py-1.5 text-xs font-medium text-coir-800 active:bg-coir-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(w)}
                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 active:bg-rose-100"
                    aria-label="Delete worker"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-coir-200 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-coir-200 text-sm">
            <thead className="bg-cream-50 text-left text-xs font-semibold uppercase tracking-wide text-coir-600">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Name &amp; Role</th>
                <th className="px-5 py-3">Shift</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Daily Wage</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-coir-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-coir-600">
                    No workers found.
                  </td>
                </tr>
              ) : (
                filtered.map((w) => (
                  <tr key={w.id} className="hover:bg-cream-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-coir-800">
                      {w.id}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-coir-950">{w.name}</div>
                      <div className="text-xs text-coir-600">{w.role || 'Staff'}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-md bg-coir-100 px-2 py-0.5 text-xs font-medium text-coir-800">
                        {w.shift || 'General'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-coir-700">{w.phone || '—'}</td>
                    <td className="px-5 py-3.5 font-medium text-coir-900">
                      ₹{Number(w.dailyWage || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          w.status === 'Active'
                            ? 'border-palm-200 bg-palm-50 text-palm-700'
                            : 'border-coir-200 bg-coir-100 text-coir-600'
                        }`}
                      >
                        {w.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openEdit(w)}
                          className="rounded-md p-1.5 text-coir-600 hover:bg-coir-100 hover:text-palm-700"
                          title="Edit worker"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(w)}
                          className="rounded-md p-1.5 text-coir-600 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete worker"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-coir-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-coir-950">
                {editingWorker ? `Edit Worker (${editingWorker.id})` : 'Add New Worker'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-coir-400 hover:bg-coir-100 hover:text-coir-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              {!editingWorker && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-coir-800">
                    Worker ID (optional — auto-generated if blank)
                  </label>
                  <input
                    type="text"
                    value={form.id}
                    onChange={(e) => setForm({ ...form, id: e.target.value })}
                    placeholder="e.g. W006"
                    className="w-full rounded-lg border border-coir-300 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-coir-800">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Worker full name"
                  className="w-full rounded-lg border border-coir-300 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-coir-800">
                    Role
                  </label>
                  <input
                    type="text"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    placeholder="Operator"
                    className="w-full rounded-lg border border-coir-300 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-coir-800">
                    Shift
                  </label>
                  <select
                    value={form.shift}
                    onChange={(e) => setForm({ ...form, shift: e.target.value })}
                    className="w-full rounded-lg border border-coir-300 bg-white px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
                  >
                    {SHIFT_OPTIONS.map((sh) => (
                      <option key={sh} value={sh}>
                        {sh}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-coir-800">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full rounded-lg border border-coir-300 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-coir-800">
                    Daily Wage (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.dailyWage}
                    onChange={(e) =>
                      setForm({ ...form, dailyWage: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-coir-300 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-coir-800">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as 'Active' | 'Inactive',
                    })
                  }
                  className="w-full rounded-lg border border-coir-300 bg-white px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-coir-300 px-4 py-2 text-sm font-medium text-coir-800 hover:bg-cream-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-palm-700 px-4 py-2 text-sm font-semibold text-white hover:bg-palm-800 disabled:opacity-50"
                >
                  {submitting
                    ? 'Saving...'
                    : editingWorker
                    ? 'Update Worker'
                    : 'Add Worker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
