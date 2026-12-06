export type PizzaCategory = 'classic' | 'meat' | 'cheese' | 'gourmet' | 'vegetarian';

export type IngredientCategory = 'cheese' | 'meat' | 'veggies' | 'sauce_herbs';

export type PizzaSizeCm = 25 | 30 | 35;

export type DoughType = 'traditional' | 'thin' | 'sourdough' | 'cheese_crust';

export type SauceType = 'tomato' | 'cream' | 'pesto';

export type FulfillmentType = 'delivery' | 'pickup' | 'dine_in';

export type PaymentMethod = 'card_online' | 'card_courier' | 'cash';

export type OrderStatus =
  | 'new'
  | 'preparing'
  | 'baking'
  | 'delivering'
  | 'completed'
  | 'cancelled';

export interface Pizza {
  id: number;
  name: string;
  name_en: string;
  category: PizzaCategory;
  description: string;
  description_en: string;
  base_price: number;
  prep_minutes: number;
  weight_grams: number;
  calories: number;
  image_url: string;
  default_ingredients: string[];
  is_available: boolean;
  is_signature: boolean;
  created_at: string;
}

export interface Ingredient {
  id: number;
  name: string;
  name_en: string;
  category: IngredientCategory;
  price: number;
  calories: number;
  weight_grams: number;
  is_available: boolean;
}

export interface Customer {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  loyalty_points: number;
  orders_count: number;
  total_spent: number;
  created_at: string;
}

export interface OrderItemIngredient {
  id?: number;
  order_item_id?: number;
  ingredient_id: number;
  ingredient_name: string;
  action_type: 'add' | 'remove';
  quantity: number;
  unit_price: number;
}

export interface OrderItem {
  id?: number;
  order_id?: number;
  pizza_id: number;
  pizza_name: string;
  size_cm: PizzaSizeCm;
  dough_type: DoughType;
  sauce_type: SauceType;
  quantity: number;
  unit_price: number;
  line_total: number;
  notes: string;
  ingredients: OrderItemIngredient[];
}

export interface Order {
  id: number;
  order_number: string;
  customer_id: number;
  customer_name: string;
  customer_phone: string;
  fulfillment_type: FulfillmentType;
  table_number: string;
  delivery_address: string;
  payment_method: PaymentMethod;
  status: OrderStatus;
  promo_code: string;
  subtotal: number;
  discount_amount: number;
  delivery_fee: number;
  total_amount: number;
  estimated_minutes: number;
  notes: string;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface SystemStats {
  total_orders: number;
  active_orders: number;
  completed_revenue: number;
  average_check: number;
  total_customers: number;
}

export interface BootstrapPayload {
  pizzas: Pizza[];
  ingredients: Ingredient[];
  customers: Customer[];
  orders: Order[];
  stats: SystemStats;
}

export interface CartIngredientSelection {
  ingredient: Ingredient;
  quantity: number;
}

export interface CartItem {
  cartId: string;
  pizza: Pizza;
  size_cm: PizzaSizeCm;
  dough_type: DoughType;
  sauce_type: SauceType;
  quantity: number;
  addedIngredients: CartIngredientSelection[];
  removedBaseIngredients: string[];
  notes: string;
}
