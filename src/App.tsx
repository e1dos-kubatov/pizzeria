import { useCallback, useState } from 'react';
import { CatalogAdminView } from './components/CatalogAdminView';
import { CheckoutDrawer } from './components/CheckoutDrawer';
import { CustomersView } from './components/CustomersView';
import { Header, type ActiveTab } from './components/Header';
import { MenuView } from './components/MenuView';
import { OrdersView } from './components/OrdersView';
import { PizzaCustomizerModal } from './components/PizzaCustomizerModal';
import {
  createCustomerRecord,
  createIngredientRecord,
  createOrderRecord,
  createPizzaRecord,
  getBootstrapData,
  toggleIngredientAvailability,
  togglePizzaAvailability,
  transitionOrderStatus,
  type CreateOrderInput,
} from './data/pizzeriaStore';
import type {
  BootstrapPayload,
  CartItem,
  Customer,
  IngredientCategory,
  Order,
  OrderStatus,
  Pizza,
  PizzaCategory,
} from './types';

export default function App() {
  const [data, setData] = useState<BootstrapPayload>(() => getBootstrapData());
  const [activeTab, setActiveTab] = useState<ActiveTab>('menu');
  const [customizingPizza, setCustomizingPizza] = useState<Pizza | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  const refreshData = useCallback(() => {
    setData(getBootstrapData());
  }, []);

  const handleAddToCart = (newItem: CartItem) => {
    setCart((prev) => [...prev, newItem]);
  };

  const handleQuickAddPizza = (pizza: Pizza) => {
    const defaultSauce = pizza.default_ingredients.some((i) =>
      i.toLowerCase().includes('сливоч')
    )
      ? 'cream'
      : 'tomato';
    setCart((prev) => [
      ...prev,
      {
        cartId: `${pizza.id}-quick-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pizza,
        size_cm: 30,
        dough_type: 'traditional',
        sauce_type: defaultSauce,
        quantity: 1,
        addedIngredients: [],
        removedBaseIngredients: [],
        notes: '',
      },
    ]);
    setIsCartOpen(true);
  };

  const handleUpdateCartQty = (cartId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartId === cartId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (cartId: string) => {
    setCart((prev) => prev.filter((item) => item.cartId !== cartId));
  };

  const handleSubmitOrder = async (input: CreateOrderInput): Promise<Order> => {
    const created = createOrderRecord(input);
    refreshData();
    return created;
  };

  const handleTransitionStatus = async (orderId: number, nextStatus: OrderStatus) => {
    transitionOrderStatus(orderId, nextStatus);
    refreshData();
  };

  const handleCreateCustomer = async (payload: {
    full_name: string;
    phone: string;
    email: string;
    address: string;
    notes: string;
  }): Promise<Customer> => {
    const created = createCustomerRecord(payload);
    refreshData();
    return created;
  };

  const handleTogglePizza = async (id: number, is_available: boolean) => {
    togglePizzaAvailability(id, is_available);
    refreshData();
  };

  const handleCreatePizza = async (payload: {
    name: string;
    category: PizzaCategory;
    description: string;
    base_price: number;
    prep_minutes: number;
    weight_grams: number;
    default_ingredients: string[];
  }) => {
    createPizzaRecord(payload);
    refreshData();
  };

  const handleToggleIngredient = async (id: number, is_available: boolean) => {
    toggleIngredientAvailability(id, is_available);
    refreshData();
  };

  const handleCreateIngredient = async (payload: {
    name: string;
    category: IngredientCategory;
    price: number;
    weight_grams: number;
    calories: number;
  }) => {
    createIngredientRecord(payload);
    refreshData();
  };

  const cartCount = cart.reduce((sum, it) => sum + it.quantity, 0);
  const activeCustomerName =
    data.customers.find((c) => c.id === selectedCustomerId)?.full_name || null;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F7F5F2] text-[#1E2E26]">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-6">
        {activeTab === 'menu' && (
          <MenuView
            pizzas={data.pizzas}
            stats={data.stats}
            activeCustomerName={activeCustomerName}
            onClearActiveCustomer={() => setSelectedCustomerId(null)}
            onCustomizePizza={setCustomizingPizza}
            onQuickAddPizza={handleQuickAddPizza}
            onNavigateOrders={() => setActiveTab('orders')}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersView
            orders={data.orders}
            onTransitionStatus={handleTransitionStatus}
            onCreateOrderShortcut={() => setActiveTab('menu')}
          />
        )}

        {activeTab === 'customers' && (
          <CustomersView
            customers={data.customers}
            orders={data.orders}
            onCreateCustomer={handleCreateCustomer}
            onStartOrderForCustomer={(customerId) => {
              setSelectedCustomerId(customerId);
              setActiveTab('menu');
            }}
          />
        )}

        {activeTab === 'catalog' && (
          <CatalogAdminView
            pizzas={data.pizzas}
            ingredients={data.ingredients}
            onTogglePizza={handleTogglePizza}
            onCreatePizza={handleCreatePizza}
            onToggleIngredient={handleToggleIngredient}
            onCreateIngredient={handleCreateIngredient}
          />
        )}
      </main>

      <footer className="border-t border-[#E7E3DC] bg-white py-6 px-4 sm:px-8">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <p>DoDo Pizza · Информационная система управления заказами пиццерии</p>
          <p>г. Бишкек, пр. Эркиндик, 24 · Ежедневно 11:00–23:30</p>
        </div>
      </footer>

      {customizingPizza && (
        <PizzaCustomizerModal
          pizza={customizingPizza}
          ingredients={data.ingredients}
          onClose={() => setCustomizingPizza(null)}
          onAddToCart={(item) => {
            handleAddToCart(item);
            setIsCartOpen(true);
          }}
        />
      )}

      <CheckoutDrawer
        isOpen={isCartOpen}
        cart={cart}
        customers={data.customers}
        selectedCustomerId={selectedCustomerId}
        onSelectCustomerId={setSelectedCustomerId}
        onClose={() => setIsCartOpen(false)}
        onUpdateCartQty={handleUpdateCartQty}
        onRemoveCartItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onSubmitOrder={handleSubmitOrder}
        onNavigateOrders={() => setActiveTab('orders')}
      />
    </div>
  );
}
