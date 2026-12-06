import type {
  CartItem,
  DoughType,
  FulfillmentType,
  IngredientCategory,
  OrderStatus,
  PaymentMethod,
  PizzaCategory,
  PizzaSizeCm,
  SauceType,
} from '../types';

export const SIZE_MULTIPLIER: Record<PizzaSizeCm, number> = {
  25: 0.85,
  30: 1.0,
  35: 1.3,
};

export const DOUGH_LABELS: Record<DoughType, { label: string; extra: number }> = {
  traditional: { label: 'Традиционное', extra: 0 },
  thin: { label: 'Тонкое римское', extra: 0 },
  sourdough: { label: 'На закваске 48ч', extra: 90 },
  cheese_crust: { label: 'Сырный борт', extra: 160 },
};

export const SAUCE_LABELS: Record<SauceType, string> = {
  tomato: 'Томатный Сан-Марцано',
  cream: 'Сливочный Альфредо',
  pesto: 'Базиликовый песто',
};

export const PIZZA_CATEGORY_LABELS: Record<PizzaCategory, string> = {
  classic: 'Классика',
  meat: 'Мясные',
  cheese: 'Сырные',
  gourmet: 'Гурмэ',
  vegetarian: 'Вегетарианские',
};

export const INGREDIENT_CATEGORY_LABELS: Record<IngredientCategory, string> = {
  cheese: 'Сыры',
  meat: 'Мясо и морепродукты',
  veggies: 'Овощи и грибы',
  sauce_herbs: 'Зелень и соусы',
};

export const FULFILLMENT_LABELS: Record<FulfillmentType, string> = {
  delivery: 'Доставка курьером',
  pickup: 'Самовывоз',
  dine_in: 'В зале',
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  card_online: 'Картой онлайн',
  card_courier: 'Картой при получении',
  cash: 'Наличными',
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; textClass: string; bgClass: string; borderClass: string }
> = {
  new: {
    label: 'Принят',
    textClass: 'text-[#B91C1C]',
    bgClass: 'bg-[#FEF2F2]',
    borderClass: 'border-[#FECACA]',
  },
  preparing: {
    label: 'Готовится',
    textClass: 'text-[#B45309]',
    bgClass: 'bg-[#FFFBEB]',
    borderClass: 'border-[#FDE68A]',
  },
  baking: {
    label: 'В печи',
    textClass: 'text-[#C2410C]',
    bgClass: 'bg-[#FFF7ED]',
    borderClass: 'border-[#FED7AA]',
  },
  delivering: {
    label: 'В доставке',
    textClass: 'text-[#1D4ED8]',
    bgClass: 'bg-[#EFF6FF]',
    borderClass: 'border-[#BFDBFE]',
  },
  completed: {
    label: 'Выполнен',
    textClass: 'text-[#15803D]',
    bgClass: 'bg-[#F0FDF4]',
    borderClass: 'border-[#BBF7D0]',
  },
  cancelled: {
    label: 'Отменён',
    textClass: 'text-zinc-600',
    bgClass: 'bg-zinc-100',
    borderClass: 'border-zinc-200',
  },
};

export function formatPrice(amount: number): string {
  return `${Math.round(amount).toLocaleString('ru-RU')} ₽`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function computeCartItemUnitPrice(item: Omit<CartItem, 'cartId' | 'quantity'>): number {
  const sizeMult = SIZE_MULTIPLIER[item.size_cm] ?? 1.0;
  const doughExtra = DOUGH_LABELS[item.dough_type]?.extra ?? 0;
  const addedSum = item.addedIngredients.reduce(
    (sum, sel) => sum + sel.ingredient.price * sel.quantity,
    0
  );
  return Math.round(item.pizza.base_price * sizeMult + doughExtra + addedSum);
}

export function getLoyaltyTier(ordersCount: number): { label: string; rate: number } {
  if (ordersCount >= 5) return { label: 'Gold · 10%', rate: 0.1 };
  if (ordersCount >= 2) return { label: 'Silver · 5%', rate: 0.05 };
  return { label: 'Standard', rate: 0 };
}
