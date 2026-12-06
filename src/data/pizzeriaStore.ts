import type {
  BootstrapPayload,
  Customer,
  DoughType,
  FulfillmentType,
  Ingredient,
  IngredientCategory,
  Order,
  OrderItem,
  OrderItemIngredient,
  OrderStatus,
  PaymentMethod,
  Pizza,
  PizzaCategory,
  PizzaSizeCm,
  SauceType,
  SystemStats,
} from '../types';
import { DOUGH_LABELS, SIZE_MULTIPLIER } from '../utils/format';

const STORAGE_KEY = 'dodo_pizza_orders_v1';

const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  new: ['preparing', 'cancelled'],
  preparing: ['baking', 'cancelled'],
  baking: ['delivering', 'completed', 'cancelled'],
  delivering: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

interface StoredCustomer {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  loyalty_points: number;
  created_at: string;
}

interface StoreState {
  nextIds: {
    pizzas: number;
    ingredients: number;
    customers: number;
    orders: number;
    order_items: number;
    order_item_ingredients: number;
  };
  pizzas: Pizza[];
  ingredients: Ingredient[];
  customers: StoredCustomer[];
  orders: Order[];
}

export interface CreateOrderInput {
  customer_id?: number;
  customer?: {
    full_name: string;
    phone: string;
    email?: string;
    address?: string;
    notes?: string;
  };
  fulfillment_type: FulfillmentType;
  table_number?: string;
  delivery_address?: string;
  payment_method: PaymentMethod;
  promo_code?: string;
  notes?: string;
  items: Array<{
    pizza_id: number;
    size_cm: PizzaSizeCm;
    dough_type: DoughType;
    sauce_type: SauceType;
    quantity: number;
    notes?: string;
    added_ingredients: Array<{ ingredient_id: number; quantity: number }>;
    removed_ingredients: string[];
  }>;
}

function createInitialState(): StoreState {
  const now = Date.now();
  const iso = (minsAgo: number) => new Date(now - minsAgo * 60_000).toISOString();

  const pizzas: Pizza[] = [
    {
      id: 1,
      name: 'Маргарита Сан-Марцано',
      name_en: 'Margherita San Marzano',
      category: 'classic',
      description: 'Нежная основа долгой ферментации, перетёртые томаты Сан-Марцано, моцарелла фьор ди латте, свежий базилик и оливковое масло.',
      description_en: 'Slow-fermented crust, crushed San Marzano tomatoes, fior di latte mozzarella, fresh basil and extra virgin olive oil.',
      base_price: 690,
      prep_minutes: 12,
      weight_grams: 450,
      calories: 860,
      image_url: '/src/assets/images/pizza_margherita_1796573742659.jpg',
      default_ingredients: ['Соус Сан-Марцано', 'Моцарелла фьор ди латте', 'Свежий базилик', 'Оливковое масло'],
      is_available: true,
      is_signature: true,
      created_at: iso(1440),
    },
    {
      id: 2,
      name: 'Дьявола с острой салями',
      name_en: 'Diavola Piccante',
      category: 'meat',
      description: 'Хрустящая пряная салями с лёгким жгучим финишем, томатный соус, моцарелла, хлопья чили и орегано.',
      description_en: 'Crispy spicy salami, San Marzano tomato sauce, melted mozzarella, crushed red chili flakes and wild oregano.',
      base_price: 840,
      prep_minutes: 14,
      weight_grams: 495,
      calories: 1080,
      image_url: '/src/assets/images/pizza_diavola_1796573742822.jpg',
      default_ingredients: ['Соус Сан-Марцано', 'Острая салями', 'Моцарелла фьор ди латте', 'Хлопья чили'],
      is_available: true,
      is_signature: true,
      created_at: iso(1440),
    },
    {
      id: 3,
      name: 'Кватро Формаджи',
      name_en: 'Quattro Formaggi',
      category: 'cheese',
      description: 'Четыре выдержанных сыра на сливочном соусе: горгонзола пиканте, фонтина, пармиджано реджано 24 мес. и нежная моцарелла.',
      description_en: 'Four artisanal cheeses on a velvety cream sauce: gorgonzola piccante, fontina, 24-month Parmigiano Reggiano and fior di latte.',
      base_price: 890,
      prep_minutes: 13,
      weight_grams: 470,
      calories: 1120,
      image_url: '/src/assets/images/pizza_quattro_formaggi_1796573742285.jpg',
      default_ingredients: ['Сливочный соус', 'Моцарелла', 'Горгонзола', 'Пармезан 24 мес.', 'Чёрный перец'],
      is_available: true,
      is_signature: false,
      created_at: iso(1440),
    },
    {
      id: 4,
      name: 'Прошутто э Фунги',
      name_en: 'Prosciutto e Funghi',
      category: 'meat',
      description: 'Запечённые лесные и королевские шампиньоны, выдержанная ветчина прошутто крудо, свежий тимьян и моцарелла.',
      description_en: 'Roasted wild mushrooms, thinly sliced prosciutto crudo, melted mozzarella and fresh thyme over golden crust.',
      base_price: 920,
      prep_minutes: 15,
      weight_grams: 510,
      calories: 1020,
      image_url: '/src/assets/images/pizza_prosciutto_funghi_1796573743598.jpg',
      default_ingredients: ['Соус Сан-Марцано', 'Прошутто крудо', 'Запечённые грибы', 'Моцарелла', 'Тимьян'],
      is_available: true,
      is_signature: true,
      created_at: iso(1440),
    },
    {
      id: 5,
      name: 'Тартуфо и Буррата',
      name_en: 'Tartufo e Burrata',
      category: 'gourmet',
      description: 'Цельная сливочная буррата в центре, ароматная паста из чёрного трюфеля, слайсы свежего трюфеля и дикая рукола.',
      description_en: 'Creamy whole burrata heart, black truffle paste, shaved truffle and peppery wild arugula on golden crust.',
      base_price: 1150,
      prep_minutes: 16,
      weight_grams: 520,
      calories: 1040,
      image_url: '/src/assets/images/pizza_tartufo_burrata_1796573743820.jpg',
      default_ingredients: ['Сливочный соус', 'Буррата', 'Чёрный трюфель', 'Рукола', 'Моцарелла'],
      is_available: true,
      is_signature: true,
      created_at: iso(1440),
    },
    {
      id: 6,
      name: 'Ортолана из печи',
      name_en: 'Ortolana Rostita',
      category: 'vegetarian',
      description: 'Печёные баклажаны, сладкий перец рамиро, артишоки, маслины каламата и соус песто из базилика на тонком тесте.',
      description_en: 'Roasted eggplant, sweet Ramiro peppers, marinated artichokes, Kalamata olives and fresh basil pesto.',
      base_price: 760,
      prep_minutes: 14,
      weight_grams: 485,
      calories: 790,
      image_url: '',
      default_ingredients: ['Соус Сан-Марцано', 'Печёные овощи', 'Артишоки', 'Маслины', 'Моцарелла'],
      is_available: true,
      is_signature: false,
      created_at: iso(1440),
    },
  ];

  const ingredients: Ingredient[] = [
    { id: 1, name: 'Двойная моцарелла', name_en: 'Extra Mozzarella', category: 'cheese', price: 140, calories: 160, weight_grams: 60, is_available: true },
    { id: 2, name: 'Сыр Буррата (100 г)', name_en: 'Fresh Burrata (100g)', category: 'cheese', price: 240, calories: 220, weight_grams: 100, is_available: true },
    { id: 3, name: 'Горгонзола пиканте', name_en: 'Gorgonzola Piccante', category: 'cheese', price: 150, calories: 140, weight_grams: 40, is_available: true },
    { id: 4, name: 'Пармезан 24 мес.', name_en: 'Parmigiano 24m', category: 'cheese', price: 130, calories: 110, weight_grams: 30, is_available: true },
    { id: 5, name: 'Острая салями Дьявола', name_en: 'Spicy Calabrian Salami', category: 'meat', price: 170, calories: 190, weight_grams: 45, is_available: true },
    { id: 6, name: 'Прошутто крудо', name_en: 'Prosciutto Crudo', category: 'meat', price: 210, calories: 135, weight_grams: 45, is_available: true },
    { id: 7, name: 'Копчёный бекон панчетта', name_en: 'Smoked Pancetta', category: 'meat', price: 160, calories: 210, weight_grams: 50, is_available: true },
    { id: 8, name: 'Тигровые креветки', name_en: 'Tiger Prawns', category: 'meat', price: 260, calories: 95, weight_grams: 70, is_available: true },
    { id: 9, name: 'Запечённые шампиньоны', name_en: 'Roasted Mushrooms', category: 'veggies', price: 110, calories: 35, weight_grams: 60, is_available: true },
    { id: 10, name: 'Артишоки на гриле', name_en: 'Grilled Artichokes', category: 'veggies', price: 150, calories: 45, weight_grams: 50, is_available: true },
    { id: 11, name: 'Вяленые томаты', name_en: 'Sun-dried Tomatoes', category: 'veggies', price: 120, calories: 65, weight_grams: 40, is_available: true },
    { id: 12, name: 'Маслины Каламата', name_en: 'Kalamata Olives', category: 'veggies', price: 95, calories: 70, weight_grams: 35, is_available: true },
    { id: 13, name: 'Халапеньо маринованный', name_en: 'Pickled Jalapeno', category: 'veggies', price: 80, calories: 15, weight_grams: 25, is_available: true },
    { id: 14, name: 'Дикая рукола', name_en: 'Wild Arugula', category: 'sauce_herbs', price: 90, calories: 12, weight_grams: 25, is_available: true },
    { id: 15, name: 'Трюфельное масло и паста', name_en: 'Black Truffle Paste', category: 'sauce_herbs', price: 190, calories: 85, weight_grams: 20, is_available: true },
    { id: 16, name: 'Мёд с перцем чили', name_en: 'Hot Chili Honey', category: 'sauce_herbs', price: 85, calories: 60, weight_grams: 25, is_available: true },
  ];

  const customers: StoredCustomer[] = [
    {
      id: 1,
      full_name: 'Нурбек Бекболотов',
      phone: '+996 (555) 442-189',
      email: 'n.bekbolotov@example.kg',
      address: 'г. Бишкек, пр. Чуй, д. 128, кв. 14',
      notes: 'Домофон 14, любит острую салями и тонкое тесто.',
      loyalty_points: 420,
      created_at: iso(4320),
    },
    {
      id: 2,
      full_name: 'Айгуль Асанова',
      phone: '+996 (700) 709-331',
      email: 'a.asanova@example.kg',
      address: 'г. Бишкек, ул. Абдрахманова, д. 170, кв. 8',
      notes: 'Без лука в заказах.',
      loyalty_points: 680,
      created_at: iso(7200),
    },
    {
      id: 3,
      full_name: 'Темирлан Сыдыков',
      phone: '+996 (772) 811-540',
      email: 't.sydykov@example.kg',
      address: 'г. Бишкек, ул. Исанова, д. 42, офис 305',
      notes: 'Заказывает на обед в офис.',
      loyalty_points: 190,
      created_at: iso(2880),
    },
  ];

  const orders: Order[] = [
    {
      id: 1,
      order_number: 'DD-1041',
      customer_id: 2,
      customer_name: 'Айгуль Асанова',
      customer_phone: '+996 (700) 709-331',
      fulfillment_type: 'delivery',
      table_number: '',
      delivery_address: 'г. Бишкек, ул. Абдрахманова, д. 170, кв. 8',
      payment_method: 'card_online',
      status: 'completed',
      promo_code: '',
      subtotal: 1990,
      discount_amount: 100,
      delivery_fee: 0,
      total_amount: 1890,
      estimated_minutes: 25,
      notes: 'Позвонить за 5 минут до приезда курьера.',
      created_at: iso(190),
      updated_at: iso(150),
      items: [
        {
          id: 1,
          order_id: 1,
          pizza_id: 5,
          pizza_name: 'Тартуфо и Буррата',
          size_cm: 30,
          dough_type: 'sourdough',
          sauce_type: 'cream',
          quantity: 1,
          unit_price: 1240,
          line_total: 1240,
          notes: '',
          ingredients: [
            { id: 1, order_item_id: 1, ingredient_id: 14, ingredient_name: 'Дикая рукола', action_type: 'add', quantity: 1, unit_price: 90 },
          ],
        },
        {
          id: 2,
          order_id: 1,
          pizza_id: 1,
          pizza_name: 'Маргарита Сан-Марцано',
          size_cm: 30,
          dough_type: 'traditional',
          sauce_type: 'tomato',
          quantity: 1,
          unit_price: 750,
          line_total: 750,
          notes: '',
          ingredients: [
            { id: 2, order_item_id: 2, ingredient_id: 4, ingredient_name: 'Пармезан 24 мес.', action_type: 'add', quantity: 1, unit_price: 130 },
          ],
        },
      ],
    },
    {
      id: 2,
      order_number: 'DD-1042',
      customer_id: 1,
      customer_name: 'Нурбек Бекболотов',
      customer_phone: '+996 (555) 442-189',
      fulfillment_type: 'delivery',
      table_number: '',
      delivery_address: 'г. Бишкек, пр. Чуй, д. 128, кв. 14',
      payment_method: 'card_courier',
      status: 'baking',
      promo_code: 'DODO10',
      subtotal: 1220,
      discount_amount: 122,
      delivery_fee: 250,
      total_amount: 1348,
      estimated_minutes: 18,
      notes: 'Хорошо пропечь бортики.',
      created_at: iso(14),
      updated_at: iso(5),
      items: [
        {
          id: 3,
          order_id: 2,
          pizza_id: 2,
          pizza_name: 'Дьявола с острой салями',
          size_cm: 35,
          dough_type: 'thin',
          sauce_type: 'tomato',
          quantity: 1,
          unit_price: 1220,
          line_total: 1220,
          notes: 'Двойной чили',
          ingredients: [
            { id: 3, order_item_id: 3, ingredient_id: 13, ingredient_name: 'Халапеньо маринованный', action_type: 'add', quantity: 1, unit_price: 80 },
            { id: 4, order_item_id: 3, ingredient_id: 16, ingredient_name: 'Мёд с перцем чили', action_type: 'add', quantity: 1, unit_price: 85 },
          ],
        },
      ],
    },
    {
      id: 3,
      order_number: 'DD-1043',
      customer_id: 3,
      customer_name: 'Темирлан Сыдыков',
      customer_phone: '+996 (772) 811-540',
      fulfillment_type: 'pickup',
      table_number: '',
      delivery_address: 'Самовывоз: г. Бишкек, пр. Эркиндик, 24',
      payment_method: 'card_online',
      status: 'new',
      promo_code: '',
      subtotal: 1810,
      discount_amount: 0,
      delivery_fee: 0,
      total_amount: 1810,
      estimated_minutes: 22,
      notes: 'Заберёт в 19:30, порезать на 8 кусков.',
      created_at: iso(3),
      updated_at: iso(3),
      items: [
        {
          id: 4,
          order_id: 3,
          pizza_id: 4,
          pizza_name: 'Прошутто э Фунги',
          size_cm: 30,
          dough_type: 'traditional',
          sauce_type: 'tomato',
          quantity: 1,
          unit_price: 920,
          line_total: 920,
          notes: '',
          ingredients: [],
        },
        {
          id: 5,
          order_id: 3,
          pizza_id: 3,
          pizza_name: 'Кватро Формаджи',
          size_cm: 30,
          dough_type: 'traditional',
          sauce_type: 'cream',
          quantity: 1,
          unit_price: 890,
          line_total: 890,
          notes: '',
          ingredients: [],
        },
      ],
    },
  ];

  return {
    nextIds: {
      pizzas: 7,
      ingredients: 17,
      customers: 4,
      orders: 4,
      order_items: 6,
      order_item_ingredients: 5,
    },
    pizzas,
    ingredients,
    customers,
    orders,
  };
}

function loadState(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as StoreState;
    }
  } catch {
    // ignore corrupted storage
  }
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

function saveState(state: StoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

function enrichCustomers(state: StoreState): Customer[] {
  return [...state.customers]
    .sort((a, b) => b.id - a.id)
    .map((c) => {
      const custOrders = state.orders.filter(
        (o) => o.customer_id === c.id && o.status !== 'cancelled'
      );
      return {
        ...c,
        orders_count: custOrders.length,
        total_spent: Math.round(custOrders.reduce((s, o) => s + o.total_amount, 0)),
      };
    });
}

function computeStats(orders: Order[], customerCount: number): SystemStats {
  const activeStatuses: OrderStatus[] = ['new', 'preparing', 'baking', 'delivering'];
  const nonCancelled = orders.filter((o) => o.status !== 'cancelled');
  const completedRevenue = nonCancelled.reduce((sum, o) => sum + Number(o.total_amount), 0);
  return {
    total_orders: orders.length,
    active_orders: orders.filter((o) => activeStatuses.includes(o.status)).length,
    completed_revenue: Math.round(completedRevenue),
    average_check: nonCancelled.length > 0 ? Math.round(completedRevenue / nonCancelled.length) : 0,
    total_customers: customerCount,
  };
}

export function getBootstrapData(): BootstrapPayload {
  const state = loadState();
  const pizzas = [...state.pizzas].sort(
    (a, b) => Number(b.is_signature) - Number(a.is_signature) || a.id - b.id
  );
  const ingredients = [...state.ingredients];
  const customers = enrichCustomers(state);
  const orders = [...state.orders].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const stats = computeStats(orders, customers.length);
  return { pizzas, ingredients, customers, orders, stats };
}

export function createCustomerRecord(input: {
  full_name: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
}): Customer {
  const state = loadState();
  const cleanPhone = input.phone.trim();
  const existing = state.customers.find((c) => c.phone === cleanPhone);
  if (existing) {
    existing.full_name = input.full_name.trim();
    if (input.email !== undefined) existing.email = input.email.trim();
    if (input.address !== undefined) existing.address = input.address.trim();
    if (input.notes !== undefined) existing.notes = input.notes.trim();
    saveState(state);
    return enrichCustomers(state).find((c) => c.id === existing.id)!;
  }

  const created: StoredCustomer = {
    id: state.nextIds.customers++,
    full_name: input.full_name.trim(),
    phone: cleanPhone,
    email: input.email?.trim() || '',
    address: input.address?.trim() || '',
    notes: input.notes?.trim() || '',
    loyalty_points: 0,
    created_at: new Date().toISOString(),
  };
  state.customers.push(created);
  saveState(state);
  return { ...created, orders_count: 0, total_spent: 0 };
}

export function createPizzaRecord(input: {
  name: string;
  category: PizzaCategory;
  description: string;
  base_price: number;
  prep_minutes: number;
  weight_grams: number;
  default_ingredients: string[];
}): Pizza {
  const state = loadState();
  const pizza: Pizza = {
    id: state.nextIds.pizzas++,
    name: input.name,
    name_en: input.name,
    category: input.category,
    description: input.description || 'Авторский рецепт DoDo Pizza.',
    description_en: input.description || 'DoDo Pizza recipe.',
    base_price: Math.round(input.base_price),
    prep_minutes: Math.min(Math.max(5, Math.round(input.prep_minutes)), 60),
    weight_grams: Math.min(Math.max(200, Math.round(input.weight_grams)), 1500),
    calories: 920,
    image_url: '',
    default_ingredients: input.default_ingredients,
    is_available: true,
    is_signature: false,
    created_at: new Date().toISOString(),
  };
  state.pizzas.push(pizza);
  saveState(state);
  return pizza;
}

export function togglePizzaAvailability(id: number, is_available: boolean): void {
  const state = loadState();
  const target = state.pizzas.find((p) => p.id === id);
  if (!target) throw new Error('Пицца не найдена');
  target.is_available = is_available;
  saveState(state);
}

export function createIngredientRecord(input: {
  name: string;
  category: IngredientCategory;
  price: number;
  weight_grams: number;
  calories: number;
}): Ingredient {
  const state = loadState();
  const ing: Ingredient = {
    id: state.nextIds.ingredients++,
    name: input.name,
    name_en: input.name,
    category: input.category,
    price: Math.round(input.price),
    weight_grams: Math.min(Math.max(5, Math.round(input.weight_grams)), 500),
    calories: Math.min(Math.max(0, Math.round(input.calories)), 1000),
    is_available: true,
  };
  state.ingredients.push(ing);
  saveState(state);
  return ing;
}

export function toggleIngredientAvailability(id: number, is_available: boolean): void {
  const state = loadState();
  const target = state.ingredients.find((i) => i.id === id);
  if (!target) throw new Error('Ингредиент не найден');
  target.is_available = is_available;
  saveState(state);
}

export function createOrderRecord(input: CreateOrderInput): Order {
  const state = loadState();
  const pizzaMap = new Map(state.pizzas.map((p) => [p.id, p]));
  const ingMap = new Map(state.ingredients.map((i) => [i.id, i]));

  let subtotal = 0;
  let maxPrepMinutes = 12;
  const computedItems: OrderItem[] = [];

  for (const reqItem of input.items) {
    const pizza = pizzaMap.get(reqItem.pizza_id);
    if (!pizza || !pizza.is_available) {
      throw new Error('Выбранная пицца сейчас недоступна');
    }
    const sizeMult = SIZE_MULTIPLIER[reqItem.size_cm] ?? 1.0;
    const doughExtra = DOUGH_LABELS[reqItem.dough_type]?.extra ?? 0;
    maxPrepMinutes = Math.max(maxPrepMinutes, pizza.prep_minutes);

    const itemIngs: OrderItemIngredient[] = [];
    let addedIngPrice = 0;

    for (const addReq of reqItem.added_ingredients || []) {
      const ing = ingMap.get(addReq.ingredient_id);
      if (!ing || !ing.is_available) continue;
      const qty = Math.min(Math.max(1, Math.floor(addReq.quantity)), 3);
      addedIngPrice += ing.price * qty;
      itemIngs.push({
        id: state.nextIds.order_item_ingredients++,
        ingredient_id: ing.id,
        ingredient_name: ing.name,
        action_type: 'add',
        quantity: qty,
        unit_price: ing.price,
      });
    }

    for (const remName of reqItem.removed_ingredients || []) {
      const cleanName = String(remName).trim().slice(0, 100);
      if (cleanName) {
        itemIngs.push({
          id: state.nextIds.order_item_ingredients++,
          ingredient_id: 0,
          ingredient_name: cleanName,
          action_type: 'remove',
          quantity: 1,
          unit_price: 0,
        });
      }
    }

    const qty = Math.min(Math.max(1, Math.floor(reqItem.quantity)), 25);
    const unit_price = Math.round(pizza.base_price * sizeMult + doughExtra + addedIngPrice);
    const line_total = unit_price * qty;
    subtotal += line_total;

    const itemId = state.nextIds.order_items++;
    computedItems.push({
      id: itemId,
      pizza_id: pizza.id,
      pizza_name: pizza.name,
      size_cm: reqItem.size_cm,
      dough_type: reqItem.dough_type,
      sauce_type: reqItem.sauce_type,
      quantity: qty,
      unit_price,
      line_total,
      notes: (reqItem.notes || '').trim().slice(0, 240),
      ingredients: itemIngs.map((ing) => ({ ...ing, order_item_id: itemId })),
    });
  }

  let resolvedCustomer: Customer;
  if (input.customer_id) {
    const found = enrichCustomers(state).find((c) => c.id === input.customer_id);
    if (!found) throw new Error('Выбранный клиент не найден');
    resolvedCustomer = found;
  } else if (input.customer) {
    resolvedCustomer = createCustomerRecord(input.customer);
  } else {
    throw new Error('Необходимо выбрать или создать клиента');
  }

  // Reload state after potential createCustomerRecord call
  const freshState = loadState();

  const promo = (input.promo_code || '').trim().toUpperCase();
  let promoDiscount = 0;
  if (promo === 'DODO10') promoDiscount = Math.round(subtotal * 0.1);
  else if (promo === 'LUNCH15') promoDiscount = Math.round(subtotal * 0.15);
  else if (promo === 'DODO200' && subtotal >= 1200) promoDiscount = 200;

  let loyaltyRate = 0;
  if (resolvedCustomer.orders_count >= 5) loyaltyRate = 0.1;
  else if (resolvedCustomer.orders_count >= 2) loyaltyRate = 0.05;
  const loyaltyDiscount = Math.round(subtotal * loyaltyRate);

  const discount_amount = Math.min(subtotal, Math.max(promoDiscount, loyaltyDiscount));
  const afterDiscount = subtotal - discount_amount;
  const delivery_fee = input.fulfillment_type === 'delivery' && afterDiscount < 1500 ? 250 : 0;
  const total_amount = afterDiscount + delivery_fee;

  const activeKitchenCount = freshState.orders.filter((o) =>
    ['new', 'preparing', 'baking'].includes(o.status)
  ).length;
  const fulfillmentExtra = input.fulfillment_type === 'delivery' ? 14 : 4;
  const estimated_minutes = maxPrepMinutes + activeKitchenCount * 4 + fulfillmentExtra;

  const deliveryAddress =
    input.fulfillment_type === 'delivery'
      ? (input.delivery_address || resolvedCustomer.address || '').trim()
      : input.fulfillment_type === 'pickup'
      ? 'Самовывоз: г. Бишкек, пр. Эркиндик, 24'
      : `В зале · Столик ${input.table_number || '1'}`;

  const nowIso = new Date().toISOString();
  const orderId = freshState.nextIds.orders++;
  const order_number = `DD-${1040 + orderId}`;

  const newOrder: Order = {
    id: orderId,
    order_number,
    customer_id: resolvedCustomer.id,
    customer_name: resolvedCustomer.full_name,
    customer_phone: resolvedCustomer.phone,
    fulfillment_type: input.fulfillment_type,
    table_number: (input.table_number || '').trim().slice(0, 16),
    delivery_address: deliveryAddress,
    payment_method: input.payment_method,
    status: 'new',
    promo_code: promo,
    subtotal,
    discount_amount,
    delivery_fee,
    total_amount,
    estimated_minutes,
    notes: (input.notes || '').trim().slice(0, 500),
    created_at: nowIso,
    updated_at: nowIso,
    items: computedItems.map((it) => ({ ...it, order_id: orderId })),
  };

  freshState.orders.unshift(newOrder);
  freshState.nextIds = state.nextIds;
  freshState.nextIds.orders = orderId + 1;
  saveState(freshState);
  return newOrder;
}

export function transitionOrderStatus(orderId: number, nextStatus: OrderStatus): Order {
  const state = loadState();
  const target = state.orders.find((o) => o.id === orderId);
  if (!target) throw new Error('Заказ не найден');

  const allowed = ALLOWED_STATUS_TRANSITIONS[target.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new Error(`Недопустимый переход статуса: ${target.status} -> ${nextStatus}`);
  }

  target.status = nextStatus;
  target.updated_at = new Date().toISOString();
  if (nextStatus === 'completed') {
    const cust = state.customers.find((c) => c.id === target.customer_id);
    if (cust) {
      cust.loyalty_points += Math.round(target.total_amount * 0.05);
    }
  }
  saveState(state);
  return target;
}
