import { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import {
  ORDER_STATUS_META,
  formatDateTime,
  formatPrice,
  getLoyaltyTier,
} from '../utils/format';
import type { Customer, Order } from '../types';

interface CustomersViewProps {
  customers: Customer[];
  orders: Order[];
  onCreateCustomer: (payload: {
    full_name: string;
    phone: string;
    email: string;
    address: string;
    notes: string;
  }) => Promise<Customer>;
  onStartOrderForCustomer: (customerId: number) => void;
}

export function CustomersView({
  customers,
  orders,
  onCreateCustomer,
  onStartOrderForCustomer,
}: CustomersViewProps) {
  const [search, setSearch] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const customerOrders = useMemo(() => {
    if (!selectedCustomer) return [];
    return orders.filter((o) => o.customer_id === selectedCustomer.id);
  }, [selectedCustomer, orders]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (fullName.trim().length < 2 || phone.trim().length < 6) {
      setFormError('Заполните имя и номер телефона клиента.');
      return;
    }
    setSaving(true);
    try {
      await onCreateCustomer({
        full_name: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        notes: notes.trim(),
      });
      setFullName('');
      setPhone('');
      setEmail('');
      setAddress('');
      setNotes('');
      setShowNewModal(false);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E7E3DC] pb-5">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1E2E26]">Клиенты</h1>
          <p className="text-sm text-stone-500 mt-1">
            Профили покупателей, история заказов, адреса доставки и программа лояльности
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Имя, телефон, адрес..."
              className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm bg-white border border-[#E7E3DC] rounded-xl focus:outline-none focus:border-[#1E2E26]"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#1E2E26] hover:bg-[#A61C1C] text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Добавить клиента</span>
          </button>
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="bg-white border border-[#E7E3DC] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                <th className="py-3 px-4">Клиент</th>
                <th className="py-3 px-4">Телефон</th>
                <th className="py-3 px-4">Адрес доставки</th>
                <th className="py-3 px-4">Уровень</th>
                <th className="py-3 px-4 text-right">Заказов</th>
                <th className="py-3 px-4 text-right">Сумма покупок</th>
                <th className="py-3 px-4 text-right">Действие</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center text-zinc-500">
                    Клиенты по вашему запросу не найдены.
                  </td>
                </tr>
              ) : (
                filtered.map((customer) => {
                  const tier = getLoyaltyTier(customer.orders_count);
                  return (
                    <tr
                      key={customer.id}
                      onClick={() => setSelectedCustomer(customer)}
                      className="hover:bg-zinc-50/90 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-zinc-950">{customer.full_name}</p>
                        {customer.email && (
                          <p className="text-xs text-zinc-500">{customer.email}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-zinc-700 tabular-nums whitespace-nowrap">
                        {customer.phone}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-zinc-600 max-w-[260px] truncate">
                        {customer.address || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-zinc-800 whitespace-nowrap">
                        {tier.label} ·{' '}
                        <span className="font-mono text-zinc-500 tabular-nums">
                          {customer.loyalty_points} б.
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-zinc-900">
                        {customer.orders_count}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-zinc-950 whitespace-nowrap">
                        {formatPrice(customer.total_spent)}
                      </td>
                      <td
                        className="py-3.5 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onStartOrderForCustomer(customer.id)}
                          className="px-3 py-1.5 text-xs font-medium bg-zinc-100 hover:bg-[#1E2E26] hover:text-white text-zinc-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Новый заказ
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Customer Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowNewModal(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-zinc-200 rounded-xl shadow-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <h2 className="font-display text-xl font-bold text-zinc-950">Новый клиент</h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                aria-label="Закрыть форму"
                className="p-1.5 text-zinc-500 hover:text-zinc-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Имя и фамилия *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Айбек Токтогулов"
                  className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Телефон *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+996 (555) 234-567"
                  className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="client@example.kg"
                  className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Адрес доставки</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Улица, дом, квартира"
                  className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Заметка</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Предпочтения, код домофона..."
                  className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                />
              </div>
            </div>

            {formError && (
              <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] p-2.5 rounded-lg">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 text-sm text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-lg cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Сохранение...' : 'Сохранить'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Customer Profile Drawer */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-zinc-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedCustomer(null)}
        >
          <aside
            className="w-full max-w-md bg-white h-full border-l border-zinc-200 shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-zinc-950">
                  {selectedCustomer.full_name}
                </h2>
                <p className="font-mono text-xs text-zinc-500 mt-0.5 tabular-nums">
                  {selectedCustomer.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Закрыть профиль клиента"
                className="p-2 text-zinc-500 hover:text-zinc-900 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 border border-zinc-200 rounded-xl">
                  <p className="text-xs text-zinc-500">Заказов</p>
                  <p className="font-mono text-xl font-bold text-zinc-950 tabular-nums mt-1">
                    {selectedCustomer.orders_count}
                  </p>
                </div>
                <div className="p-4 border border-zinc-200 rounded-xl">
                  <p className="text-xs text-zinc-500">Потрачено</p>
                  <p className="font-mono text-xl font-bold text-zinc-950 tabular-nums mt-1">
                    {formatPrice(selectedCustomer.total_spent)}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-sm border-t border-zinc-200 pt-4">
                <p>
                  <span className="text-zinc-500">Адрес:</span>{' '}
                  {selectedCustomer.address || 'Не указан'}
                </p>
                <p>
                  <span className="text-zinc-500">Email:</span>{' '}
                  {selectedCustomer.email || 'Не указан'}
                </p>
                <p>
                  <span className="text-zinc-500">Бонусы:</span>{' '}
                  <span className="font-mono tabular-nums">{selectedCustomer.loyalty_points}</span>{' '}
                  ({getLoyaltyTier(selectedCustomer.orders_count).label})
                </p>
                {selectedCustomer.notes && (
                  <p className="text-zinc-600">
                    <span className="text-zinc-500">Заметка:</span> {selectedCustomer.notes}
                  </p>
                )}
              </div>

              <div className="border-t border-zinc-200 pt-4 space-y-3">
                <h3 className="text-xs font-semibold text-zinc-700">
                  История заказов ({customerOrders.length})
                </h3>
                {customerOrders.length === 0 ? (
                  <p className="text-xs text-zinc-500">У клиента пока нет оформленных заказов.</p>
                ) : (
                  <div className="space-y-2.5">
                    {customerOrders.map((ord) => {
                      const st = ORDER_STATUS_META[ord.status];
                      return (
                        <div
                          key={ord.id}
                          className="p-3.5 border border-zinc-200 rounded-xl space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold text-zinc-950 tabular-nums">
                              {ord.order_number}
                            </span>
                            <span className={`text-xs font-medium ${st.textClass}`}>{st.label}</span>
                          </div>
                          <p className="text-xs text-zinc-600">
                            {ord.items.map((i) => `${i.pizza_name} ×${i.quantity}`).join(', ')}
                          </p>
                          <div className="flex items-center justify-between text-xs pt-1">
                            <span className="text-zinc-400 tabular-nums">
                              {formatDateTime(ord.created_at)}
                            </span>
                            <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                              {formatPrice(ord.total_amount)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-zinc-200 bg-zinc-50 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const id = selectedCustomer.id;
                  setSelectedCustomer(null);
                  onStartOrderForCustomer(id);
                }}
                className="w-full py-2.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Оформить новый заказ для клиента
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
