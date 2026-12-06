import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Minus, Plus, Trash2, UserPlus, Users, X } from 'lucide-react';
import {
  DOUGH_LABELS,
  SAUCE_LABELS,
  computeCartItemUnitPrice,
  formatPrice,
  getLoyaltyTier,
} from '../utils/format';
import type { CreateOrderInput } from '../data/pizzeriaStore';
import type {
  CartItem,
  Customer,
  FulfillmentType,
  Order,
  PaymentMethod,
} from '../types';

interface CheckoutDrawerProps {
  isOpen: boolean;
  cart: CartItem[];
  customers: Customer[];
  selectedCustomerId: number | null;
  onSelectCustomerId: (id: number | null) => void;
  onClose: () => void;
  onUpdateCartQty: (cartId: string, delta: number) => void;
  onRemoveCartItem: (cartId: string) => void;
  onClearCart: () => void;
  onSubmitOrder: (input: CreateOrderInput) => Promise<Order>;
  onNavigateOrders: () => void;
}

export function CheckoutDrawer({
  isOpen,
  cart,
  customers,
  selectedCustomerId,
  onSelectCustomerId,
  onClose,
  onUpdateCartQty,
  onRemoveCartItem,
  onClearCart,
  onSubmitOrder,
  onNavigateOrders,
}: CheckoutDrawerProps) {
  const [customerMode, setCustomerMode] = useState<'existing' | 'new'>(
    selectedCustomerId ? 'existing' : customers.length > 0 ? 'existing' : 'new'
  );
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [fulfillment, setFulfillment] = useState<FulfillmentType>('delivery');
  const [tableNumber, setTableNumber] = useState('4');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card_online');
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  useEffect(() => {
    if (selectedCustomerId) {
      setCustomerMode('existing');
      const found = customers.find((c) => c.id === selectedCustomerId);
      if (found?.address) {
        setDeliveryAddress(found.address);
      }
    }
  }, [selectedCustomerId, customers]);

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + computeCartItemUnitPrice(item) * item.quantity,
        0
      ),
    [cart]
  );

  const loyaltyInfo = useMemo(() => {
    if (customerMode !== 'existing' || !selectedCustomer) return { label: 'Standard', rate: 0 };
    return getLoyaltyTier(selectedCustomer.orders_count);
  }, [customerMode, selectedCustomer]);

  const discountAmount = useMemo(() => {
    const code = appliedPromo.trim().toUpperCase();
    let promoDisc = 0;
    if (code === 'DODO10') promoDisc = Math.round(subtotal * 0.1);
    else if (code === 'LUNCH15') promoDisc = Math.round(subtotal * 0.15);
    else if (code === 'DODO200' && subtotal >= 1200) promoDisc = 200;

    const loyaltyDisc = Math.round(subtotal * loyaltyInfo.rate);
    return Math.min(subtotal, Math.max(promoDisc, loyaltyDisc));
  }, [appliedPromo, subtotal, loyaltyInfo.rate]);

  const afterDiscount = subtotal - discountAmount;
  const deliveryFee = fulfillment === 'delivery' && cart.length > 0 && afterDiscount < 1500 ? 250 : 0;
  const totalAmount = afterDiscount + deliveryFee;

  if (!isOpen) return null;

  const handleApplyPromo = () => {
    const clean = promoCode.trim().toUpperCase();
    if (!clean) {
      setAppliedPromo('');
      return;
    }
    if (['DODO10', 'LUNCH15', 'DODO200'].includes(clean)) {
      setAppliedPromo(clean);
      setErrorMsg(null);
    } else {
      setErrorMsg('Доступные промокоды: DODO10 (-10%), LUNCH15 (-15%), DODO200 (-200 ₽ от 1200 ₽)');
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setErrorMsg(null);

    if (customerMode === 'existing' && !selectedCustomerId) {
      setErrorMsg('Выберите клиента из списка или переключитесь на регистрацию нового клиента.');
      return;
    }
    if (customerMode === 'new' && (newName.trim().length < 2 || newPhone.trim().length < 6)) {
      setErrorMsg('Укажите имя и телефон нового клиента.');
      return;
    }
    const finalAddress =
      customerMode === 'existing'
        ? deliveryAddress.trim() || selectedCustomer?.address || ''
        : deliveryAddress.trim() || newAddress.trim();

    if (fulfillment === 'delivery' && finalAddress.length < 4) {
      setErrorMsg('Укажите адрес доставки.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await onSubmitOrder({
        customer_id: customerMode === 'existing' ? selectedCustomerId ?? undefined : undefined,
        customer:
          customerMode === 'new'
            ? {
                full_name: newName.trim(),
                phone: newPhone.trim(),
                email: newEmail.trim(),
                address: finalAddress,
              }
            : undefined,
        fulfillment_type: fulfillment,
        table_number: fulfillment === 'dine_in' ? tableNumber.trim() : '',
        delivery_address: finalAddress,
        payment_method: paymentMethod,
        promo_code: appliedPromo,
        notes: orderNotes.trim(),
        items: cart.map((item) => ({
          pizza_id: item.pizza.id,
          size_cm: item.size_cm,
          dough_type: item.dough_type,
          sauce_type: item.sauce_type,
          quantity: item.quantity,
          notes: item.notes,
          added_ingredients: item.addedIngredients.map((sel) => ({
            ingredient_id: sel.ingredient.id,
            quantity: sel.quantity,
          })),
          removed_ingredients: item.removedBaseIngredients,
        })),
      });

      onClearCart();
      setConfirmedOrder(created);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-drawer-title"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-xl bg-white h-full border-l border-zinc-200 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="checkout-drawer-title" className="font-display text-xl font-bold text-zinc-950">
              {confirmedOrder ? `Заказ ${confirmedOrder.order_number} подтверждён` : 'Оформление заказа'}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {confirmedOrder
                ? 'Заказ передан на кухню и добавлен в очередь'
                : 'Состав заказа, привязка клиента и параметры выдачи'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            aria-label="Закрыть корзину"
            className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="p-6 flex-1 overflow-y-auto space-y-6">
            <div className="p-6 bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl flex items-start gap-4">
              <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-base font-semibold text-zinc-950">
                  Заказ {confirmedOrder.order_number} принят в работу
                </p>
                <p className="text-sm text-zinc-700 mt-1">
                  Клиент: {confirmedOrder.customer_name} · Ожидаемое время:{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    ~{confirmedOrder.estimated_minutes} мин
                  </span>
                </p>
              </div>
            </div>

            <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-200">
              <div className="p-4 flex justify-between text-sm">
                <span className="text-zinc-500">Способ получения</span>
                <span className="font-medium text-zinc-900 text-right">{confirmedOrder.delivery_address}</span>
              </div>
              <div className="p-4 space-y-2.5">
                {confirmedOrder.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between text-sm gap-4">
                    <div>
                      <p className="font-medium text-zinc-900">
                        {it.pizza_name} × {it.quantity}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {it.size_cm} см · {DOUGH_LABELS[it.dough_type].label}
                      </p>
                    </div>
                    <span className="font-mono font-medium tabular-nums text-zinc-900 shrink-0">
                      {formatPrice(it.line_total)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="p-4 flex justify-between items-center bg-zinc-50">
                <span className="text-sm font-semibold text-zinc-900">Итого к оплате</span>
                <span className="font-mono text-lg font-bold tabular-nums text-zinc-950">
                  {formatPrice(confirmedOrder.total_amount)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                  onNavigateOrders();
                }}
                className="flex-1 py-2.5 px-4 bg-[#1E2E26] hover:bg-[#A61C1C] text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Открыть очередь заказов
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="py-2.5 px-4 border border-zinc-300 text-zinc-800 text-sm font-medium rounded-lg hover:bg-zinc-50 cursor-pointer"
              >
                Продолжить
              </button>
            </div>
          </div>
        ) : cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <p className="text-base font-semibold text-zinc-900">Корзина заказа пока пуста</p>
            <p className="text-sm text-zinc-500 mt-1.5 max-w-xs">
              Выберите пиццу из меню, настройте диаметр и добавьте дополнительные ингредиенты.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 px-5 py-2.5 bg-[#1E2E26] text-white text-sm font-medium rounded-xl hover:bg-[#A61C1C] transition-colors cursor-pointer"
            >
              Вернуться в меню
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitOrder} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Cart Items */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-zinc-700">Состав заказа ({cart.length})</h3>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-xs text-zinc-500 hover:text-[#B91C1C] cursor-pointer"
                  >
                    Очистить
                  </button>
                </div>

                <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl bg-white">
                  {cart.map((item) => {
                    const unit = computeCartItemUnitPrice(item);
                    return (
                      <div key={item.cartId} className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-zinc-950">{item.pizza.name}</p>
                            <p className="text-xs text-zinc-500 mt-0.5">
                              {item.size_cm} см · {DOUGH_LABELS[item.dough_type].label} ·{' '}
                              {SAUCE_LABELS[item.sauce_type]}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveCartItem(item.cartId)}
                            aria-label={`Удалить ${item.pizza.name}`}
                            className="p-1 text-zinc-400 hover:text-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {item.addedIngredients.length > 0 && (
                          <p className="text-xs text-zinc-700">
                            <span className="text-zinc-500">Добавлено: </span>
                            {item.addedIngredients
                              .map(
                                (a) =>
                                  `${a.ingredient.name}${a.quantity > 1 ? ` ×${a.quantity}` : ''}`
                              )
                              .join(', ')}
                          </p>
                        )}
                        {item.removedBaseIngredients.length > 0 && (
                          <p className="text-xs text-zinc-500">
                            Без: {item.removedBaseIngredients.join(', ')}
                          </p>
                        )}
                        {item.notes && (
                          <p className="text-xs text-zinc-600 italic">Комментарий: {item.notes}</p>
                        )}

                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(item.cartId, -1)}
                              aria-label="Уменьшить количество"
                              className="w-7 h-7 flex items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(item.cartId, 1)}
                              aria-label="Увеличить количество"
                              className="w-7 h-7 flex items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="font-mono text-sm font-semibold tabular-nums text-zinc-950">
                            {formatPrice(unit * item.quantity)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Customer Binding */}
              <div className="space-y-3 pt-2 border-t border-zinc-200">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-zinc-700">Клиент (Customer)</h3>
                  <div className="flex items-center gap-1 p-0.5 bg-zinc-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setCustomerMode('existing')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                        customerMode === 'existing'
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Постоянный</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomerMode('new')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                        customerMode === 'new'
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Новый клиент</span>
                    </button>
                  </div>
                </div>

                {customerMode === 'existing' ? (
                  <div className="space-y-2">
                    <select
                      value={selectedCustomerId ?? ''}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : null;
                        onSelectCustomerId(val);
                      }}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                    >
                      <option value="">Выберите клиента из списка...</option>
                      {customers.map((c) => {
                        const tier = getLoyaltyTier(c.orders_count);
                        return (
                          <option key={c.id} value={c.id}>
                            {c.full_name} · {c.phone} ({tier.label})
                          </option>
                        );
                      })}
                    </select>
                    {selectedCustomer && (
                      <p className="text-xs text-zinc-500">
                        Уровень: {loyaltyInfo.label} · Заказов: {selectedCustomer.orders_count} ·
                        Бонусы: {selectedCustomer.loyalty_points} б.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Имя и фамилия *"
                      required
                      className="px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                    />
                    <input
                      type="tel"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="Телефон *"
                      required
                      className="px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                    />
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="Email (необязательно)"
                      className="px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                    />
                    <input
                      type="text"
                      value={newAddress}
                      onChange={(e) => {
                        setNewAddress(e.target.value);
                        setDeliveryAddress(e.target.value);
                      }}
                      placeholder="Адрес по умолчанию"
                      className="px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                    />
                  </div>
                )}
              </div>

              {/* Fulfillment & Payment */}
              <div className="space-y-4 pt-2 border-t border-zinc-200">
                <div>
                  <p className="text-xs font-semibold text-zinc-700 mb-2">Способ получения</p>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-100 rounded-lg">
                    {(
                      [
                        { id: 'delivery', label: 'Доставка' },
                        { id: 'pickup', label: 'Самовывоз' },
                        { id: 'dine_in', label: 'В зале' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFulfillment(opt.id)}
                        className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          fulfillment === opt.id
                            ? 'bg-white text-zinc-950 shadow-xs'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {fulfillment === 'delivery' && (
                  <div>
                    <label htmlFor="delivery-address" className="block text-xs text-zinc-600 mb-1">
                      Адрес доставки
                    </label>
                    <input
                      id="delivery-address"
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Улица, дом, подъезд, квартира..."
                      className="w-full px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                    />
                  </div>
                )}

                {fulfillment === 'dine_in' && (
                  <div>
                    <label htmlFor="table-number" className="block text-xs text-zinc-600 mb-1">
                      Номер столика
                    </label>
                    <input
                      id="table-number"
                      type="text"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder="Например: 4"
                      className="w-32 px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="payment-method" className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Оплата
                    </label>
                    <select
                      id="payment-method"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                    >
                      <option value="card_online">Картой онлайн</option>
                      <option value="card_courier">Картой при получении</option>
                      <option value="cash">Наличными</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="promo-input" className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Промокод (DODO10)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="promo-input"
                        type="text"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        placeholder="DODO10"
                        className="flex-1 min-w-0 px-3 py-2 text-sm font-mono uppercase bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="px-3 py-2 text-xs font-medium bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-lg cursor-pointer shrink-0"
                      >
                        Ок
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="order-notes" className="block text-xs text-zinc-600 mb-1">
                    Комментарий к заказу
                  </label>
                  <input
                    id="order-notes"
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Пожелания курьеру или по подаче..."
                    className="w-full px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#B91C1C]">
                  {errorMsg}
                </div>
              )}
            </div>

            {/* Summary & Submit */}
            <div className="px-6 py-4 bg-[#F7F5F2] border-t border-[#E7E3DC] space-y-3 shrink-0">
              <div className="space-y-1 text-sm">
                <div className="flex justify-between text-stone-600">
                  <span>Сумма позиций</span>
                  <span className="font-mono tabular-nums">{formatPrice(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <span>
                      Скидка ({appliedPromo ? `промокод ${appliedPromo}` : loyaltyInfo.label})
                    </span>
                    <span className="font-mono tabular-nums">−{formatPrice(discountAmount)}</span>
                  </div>
                )}
                {fulfillment === 'delivery' && (
                  <div className="flex justify-between text-stone-600">
                    <span>Доставка (бесплатно от 1 500 ₽)</span>
                    <span className="font-mono tabular-nums">
                      {deliveryFee === 0 ? 'Бесплатно' : formatPrice(deliveryFee)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[#E7E3DC] text-base font-bold text-[#1E2E26]">
                  <span>Итого</span>
                  <span className="font-mono tabular-nums">{formatPrice(totalAmount)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-5 bg-[#A61C1C] hover:bg-[#8E1616] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
              >
                {submitting ? 'Сохранение заказа...' : `Оформить заказ · ${formatPrice(totalAmount)}`}
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
