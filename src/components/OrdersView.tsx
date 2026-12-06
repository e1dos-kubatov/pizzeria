import { useMemo, useState } from 'react';
import { Printer, Search, X } from 'lucide-react';
import {
  DOUGH_LABELS,
  FULFILLMENT_LABELS,
  ORDER_STATUS_META,
  PAYMENT_LABELS,
  SAUCE_LABELS,
  formatDateTime,
  formatPrice,
} from '../utils/format';
import type { Order, OrderStatus } from '../types';

interface OrdersViewProps {
  orders: Order[];
  onTransitionStatus: (orderId: number, nextStatus: OrderStatus) => Promise<void>;
  onCreateOrderShortcut: () => void;
}

const STATUS_FILTERS: Array<{ id: 'all' | OrderStatus; label: string }> = [
  { id: 'all', label: 'Все заказы' },
  { id: 'new', label: 'Приняты' },
  { id: 'preparing', label: 'Готовятся' },
  { id: 'baking', label: 'В печи' },
  { id: 'delivering', label: 'В доставке' },
  { id: 'completed', label: 'Выполнены' },
  { id: 'cancelled', label: 'Отменены' },
];

function getNextStageAction(order: Order): { status: OrderStatus; label: string } | null {
  switch (order.status) {
    case 'new':
      return { status: 'preparing', label: 'Передать на кухню' };
    case 'preparing':
      return { status: 'baking', label: 'Поставить в печь' };
    case 'baking':
      return order.fulfillment_type === 'delivery'
        ? { status: 'delivering', label: 'Передать курьеру' }
        : { status: 'completed', label: 'Выдать заказ' };
    case 'delivering':
      return { status: 'completed', label: 'Завершить доставку' };
    default:
      return null;
  }
}

export function OrdersView({
  orders,
  onTransitionStatus,
  onCreateOrderShortcut,
}: OrdersViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        o.delivery_address.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, search]);

  const handleStatusChange = async (orderId: number, nextStatus: OrderStatus) => {
    setBusyId(orderId);
    setActionError(null);
    try {
      await onTransitionStatus(orderId, nextStatus);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E7E3DC] pb-5">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1E2E26]">
            Управление заказами и кухня
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Контроль этапов приготовления, детализация ингредиентов и печать чеков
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
              placeholder="Номер заказа, клиент, телефон..."
              className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm bg-white border border-[#E7E3DC] rounded-xl focus:outline-none focus:border-[#1E2E26]"
            />
          </div>
          <button
            type="button"
            onClick={onCreateOrderShortcut}
            className="px-4 py-2 bg-[#A61C1C] hover:bg-[#8E1616] text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            Новый заказ
          </button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE6] rounded-xl w-fit max-w-full">
        {STATUS_FILTERS.map((tab) => {
          const active = statusFilter === tab.id;
          const count =
            tab.id === 'all'
              ? orders.length
              : orders.filter((o) => o.status === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                active
                  ? 'bg-white text-[#1E2E26] shadow-xs'
                  : 'text-stone-600 hover:text-[#1E2E26]'
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      {actionError && (
        <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-sm text-[#B91C1C]">
          {actionError}
        </div>
      )}

      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-12 text-center">
          <p className="text-base font-semibold text-zinc-900">Заказы не найдены</p>
          <p className="text-sm text-zinc-500 mt-1">
            В выбранном статусе пока нет заказов. Оформите новый заказ из меню.
          </p>
          <button
            type="button"
            onClick={onCreateOrderShortcut}
            className="mt-4 px-4 py-2 text-sm font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 cursor-pointer"
          >
            Перейти в меню
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const statusMeta = ORDER_STATUS_META[order.status];
            const nextAction = getNextStageAction(order);
            const isBusy = busyId === order.id;

            return (
              <article
                key={order.id}
                className="bg-white border border-[#E7E3DC] rounded-2xl p-5 sm:p-6 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  {/* Left: Identity & Customer */}
                  <div className="lg:w-[270px] shrink-0 space-y-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-base font-bold text-zinc-950 tabular-nums">
                        {order.order_number}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 text-xs font-semibold rounded-md border ${statusMeta.bgClass} ${statusMeta.textClass} ${statusMeta.borderClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-500 tabular-nums">
                      {formatDateTime(order.created_at)} · ~{order.estimated_minutes} мин
                    </p>

                    <div className="pt-2 border-t border-zinc-100 space-y-0.5">
                      <p className="text-sm font-semibold text-zinc-900">{order.customer_name}</p>
                      <p className="font-mono text-xs text-zinc-600 tabular-nums">
                        {order.customer_phone}
                      </p>
                      <p className="text-xs text-zinc-500 pt-1">
                        {FULFILLMENT_LABELS[order.fulfillment_type]} · {order.delivery_address}
                      </p>
                    </div>
                  </div>

                  {/* Center: Kitchen Itemized Breakdown */}
                  <div className="flex-1 min-w-0 space-y-2.5 lg:border-l lg:border-zinc-100 lg:pl-6">
                    <p className="text-xs font-semibold text-zinc-500">
                      Позиции и модификации ингредиентов
                    </p>
                    <div className="divide-y divide-zinc-100">
                      {order.items.map((item, idx) => {
                        const added = item.ingredients.filter((i) => i.action_type === 'add');
                        const removed = item.ingredients.filter((i) => i.action_type === 'remove');
                        return (
                          <div key={idx} className="py-2 first:pt-0 last:pb-0 flex justify-between gap-4">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-zinc-950">
                                {item.pizza_name}{' '}
                                <span className="font-mono text-zinc-600 tabular-nums">
                                  × {item.quantity}
                                </span>
                              </p>
                              <p className="text-xs text-zinc-500">
                                {item.size_cm} см · {DOUGH_LABELS[item.dough_type].label} ·{' '}
                                {SAUCE_LABELS[item.sauce_type]}
                              </p>
                              {added.length > 0 && (
                                <p className="text-xs text-zinc-700 mt-0.5">
                                  +{' '}
                                  {added
                                    .map(
                                      (a) =>
                                        `${a.ingredient_name}${a.quantity > 1 ? ` ×${a.quantity}` : ''}`
                                    )
                                    .join(', ')}
                                </p>
                              )}
                              {removed.length > 0 && (
                                <p className="text-xs text-zinc-500 mt-0.5">
                                  Без: {removed.map((r) => r.ingredient_name).join(', ')}
                                </p>
                              )}
                              {item.notes && (
                                <p className="text-xs text-[#B91C1C] mt-0.5">
                                  Примечание: {item.notes}
                                </p>
                              )}
                            </div>
                            <span className="font-mono text-sm font-medium tabular-nums text-zinc-900 shrink-0">
                              {formatPrice(item.line_total)}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {order.notes && (
                      <p className="text-xs text-zinc-600 pt-2 border-t border-zinc-100">
                        Комментарий к заказу: {order.notes}
                      </p>
                    )}
                  </div>

                  {/* Right: Total & Pipeline Actions */}
                  <div className="lg:w-[230px] shrink-0 flex flex-col justify-between gap-4 lg:border-l lg:border-zinc-100 lg:pl-6">
                    <div>
                      <p className="text-xs text-zinc-500">
                        {PAYMENT_LABELS[order.payment_method]}
                      </p>
                      <p className="font-mono text-xl font-bold text-zinc-950 tabular-nums mt-0.5">
                        {formatPrice(order.total_amount)}
                      </p>
                      {order.discount_amount > 0 && (
                        <p className="text-xs text-[#15803D] tabular-nums">
                          Скидка: −{formatPrice(order.discount_amount)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      {nextAction && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(order.id, nextAction.status)}
                          className="w-full px-3.5 py-2 bg-[#1E2E26] hover:bg-[#A61C1C] disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {isBusy ? 'Обновление...' : nextAction.label}
                        </button>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReceiptOrder(order)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Чек</span>
                        </button>

                        {order.status !== 'completed' && order.status !== 'cancelled' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(order.id, 'cancelled')}
                            className="px-3 py-1.5 border border-zinc-200 hover:border-[#FECACA] hover:text-[#B91C1C] text-zinc-500 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            Отменить
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Printable Kitchen / Customer Receipt Modal */}
      {receiptOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setReceiptOrder(null)}
        >
          <div
            className="w-full max-w-md bg-white border border-zinc-200 rounded-xl shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-zinc-200 pb-4">
              <div>
                <p className="font-display text-lg font-bold text-zinc-950">DoDo Pizza</p>
                <p className="font-mono text-xs text-zinc-500 mt-0.5">
                  Чек заказа {receiptOrder.order_number} · {formatDateTime(receiptOrder.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                aria-label="Закрыть чек"
                className="p-1.5 text-zinc-500 hover:text-zinc-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-zinc-600 space-y-1">
              <p>
                <span className="text-zinc-400">Клиент:</span> {receiptOrder.customer_name} (
                {receiptOrder.customer_phone})
              </p>
              <p>
                <span className="text-zinc-400">Получение:</span> {receiptOrder.delivery_address}
              </p>
              <p>
                <span className="text-zinc-400">Оплата:</span>{' '}
                {PAYMENT_LABELS[receiptOrder.payment_method]}
              </p>
            </div>

            <div className="border-t border-b border-dashed border-zinc-300 py-3 space-y-2.5 text-xs">
              {receiptOrder.items.map((it, idx) => (
                <div key={idx} className="space-y-0.5">
                  <div className="flex justify-between font-medium text-zinc-900">
                    <span>
                      {it.pizza_name} ({it.size_cm} см) × {it.quantity}
                    </span>
                    <span className="font-mono tabular-nums">{formatPrice(it.line_total)}</span>
                  </div>
                  {it.ingredients.length > 0 && (
                    <p className="text-zinc-500">
                      {it.ingredients
                        .map((i) =>
                          i.action_type === 'add'
                            ? `+ ${i.ingredient_name}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`
                            : `− ${i.ingredient_name}`
                        )
                        .join('; ')}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>Подытог</span>
                <span className="font-mono tabular-nums">{formatPrice(receiptOrder.subtotal)}</span>
              </div>
              {receiptOrder.discount_amount > 0 && (
                <div className="flex justify-between text-[#15803D]">
                  <span>Скидка</span>
                  <span className="font-mono tabular-nums">
                    −{formatPrice(receiptOrder.discount_amount)}
                  </span>
                </div>
              )}
              {receiptOrder.delivery_fee > 0 && (
                <div className="flex justify-between text-zinc-600">
                  <span>Доставка</span>
                  <span className="font-mono tabular-nums">
                    {formatPrice(receiptOrder.delivery_fee)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-zinc-950 pt-2 border-t border-zinc-200">
                <span>ИТОГО</span>
                <span className="font-mono tabular-nums">
                  {formatPrice(receiptOrder.total_amount)}
                </span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2 bg-[#1E2E26] text-white text-xs font-semibold rounded-lg hover:bg-[#A61C1C] cursor-pointer"
              >
                Печать чека
              </button>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="px-4 py-2 border border-zinc-200 text-xs font-medium text-zinc-700 rounded-lg hover:bg-zinc-50 cursor-pointer"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
