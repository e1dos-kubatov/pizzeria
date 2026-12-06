import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { PIZZA_CATEGORY_LABELS, formatPrice } from '../utils/format';
import { PizzaPlateVisual } from './PizzaPlateVisual';
import type { Pizza, PizzaCategory, SystemStats } from '../types';

interface MenuViewProps {
  pizzas: Pizza[];
  stats: SystemStats;
  activeCustomerName: string | null;
  onClearActiveCustomer: () => void;
  onCustomizePizza: (pizza: Pizza) => void;
  onQuickAddPizza: (pizza: Pizza) => void;
  onNavigateOrders: () => void;
}

const CATEGORIES: Array<{ id: 'all' | PizzaCategory; label: string }> = [
  { id: 'all', label: 'Все пиццы' },
  { id: 'classic', label: 'Классика' },
  { id: 'meat', label: 'Мясные' },
  { id: 'cheese', label: 'Сырные' },
  { id: 'gourmet', label: 'Гурмэ' },
  { id: 'vegetarian', label: 'Вегетарианские' },
];

export function MenuView({
  pizzas,
  stats,
  activeCustomerName,
  onClearActiveCustomer,
  onCustomizePizza,
  onQuickAddPizza,
  onNavigateOrders,
}: MenuViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | PizzaCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const visiblePizzas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pizzas.filter((p) => {
      if (!p.is_available) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.default_ingredients.some((i) => i.toLowerCase().includes(q))
      );
    });
  }, [pizzas, selectedCategory, searchQuery]);

  const scrollToCatalog = () => {
    document.getElementById('pizza-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Editorial Storefront Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pt-2">
        <div className="lg:col-span-6 flex flex-col justify-between bg-[#1E2E26] text-[#FAF8F5] rounded-2xl p-8 sm:p-11 border border-[#2C4237]">
          <div>
            <p className="text-xs font-medium text-[#B8C9BF] tracking-wide">
              Бишкек · Пр. Эркиндик, 24 · Тесто 48ч ферментации
            </p>
            <h1 className="font-display text-4xl sm:text-[46px] font-bold tracking-[-0.02em] text-white mt-4 leading-[1.06] [text-wrap:balance]">
              Искусство <span className="italic font-medium text-[#F2CFC2]">свежей</span> пиццы и точный ритм заказов
            </h1>
            <p className="text-[15px] text-[#D8E2DC] leading-relaxed mt-5 max-w-lg">
              Выбирайте авторские рецепты из печи, настраивайте размер, тесто и дополнительные
              ингредиенты, оформляйте доставку или зал за несколько секунд.
            </p>
          </div>

          <div className="mt-9 pt-6 border-t border-white/15 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={scrollToCatalog}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#A61C1C] hover:bg-[#8E1616] text-white text-sm font-semibold rounded-xl transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <span>Выбрать пиццу</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onNavigateOrders}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white border border-white/20 text-sm font-medium rounded-xl transition-colors duration-150 cursor-pointer whitespace-nowrap tabular-nums"
            >
              <span>Очередь заказов · {stats.active_orders}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-[#E7E3DC] min-h-[290px] lg:min-h-[400px] bg-[#1E2E26]">
          <img
            src="/src/assets/images/hero_woodfired_pizza_1796573742077.jpg"
            alt="Неаполитанская пицца из печи DoDo Pizza"
            referrerPolicy="no-referrer"
            className="w-full h-full lg:h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#16221C]/85 via-[#16221C]/20 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4 text-white">
            <div>
              <p className="text-xs font-medium text-[#D8E2DC]">
                Каменный под 480 °C · Бесплатная доставка от 1 500 ₽
              </p>
              <p className="font-display text-2xl font-semibold mt-1 tracking-tight">
                Авторская коллекция из дровяной печи
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural 4-Column Ledger Strip */}
      <section
        aria-label="Ключевые показатели пиццерии"
        className="bg-white border border-[#E7E3DC] rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E7E3DC]"
      >
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-stone-500">Активные заказы</p>
          <p className="font-display text-3xl font-semibold text-[#1E2E26] tabular-nums mt-1">
            {stats.active_orders}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-stone-500">Средний чек</p>
          <p className="font-display text-3xl font-semibold text-[#1E2E26] tabular-nums mt-1">
            {formatPrice(stats.average_check)}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-stone-500">Постоянные клиенты</p>
          <p className="font-display text-3xl font-semibold text-[#1E2E26] tabular-nums mt-1">
            {stats.total_customers}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-stone-500">Выручка по заказам</p>
          <p className="font-display text-3xl font-semibold text-[#1E2E26] tabular-nums mt-1">
            {formatPrice(stats.completed_revenue)}
          </p>
        </div>
      </section>

      {/* Active Pre-selected Customer Banner */}
      {activeCustomerName && (
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 bg-[#1E2E26] text-white rounded-xl">
          <p className="text-sm">
            Оформление нового заказа для клиента:{' '}
            <span className="font-semibold">{activeCustomerName}</span>
          </p>
          <button
            type="button"
            onClick={onClearActiveCustomer}
            className="text-xs font-medium text-[#D8E2DC] hover:text-white underline cursor-pointer"
          >
            Сбросить выбор клиента
          </button>
        </div>
      )}

      {/* Menu Filter Toolbar & Lookbook Grid */}
      <section id="pizza-catalog" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E7E3DC] pb-5">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1E2E26]">
              Коллекция меню
            </h2>
            <p className="text-sm text-stone-500 mt-1.5">
              Выберите пиццу для быстрого заказа или откройте конструктор ингредиентов
            </p>
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск пиццы или ингредиента..."
              className="w-full sm:w-72 pl-10 pr-3.5 py-2.5 text-sm bg-white border border-[#E7E3DC] rounded-xl focus:outline-none focus:border-[#1E2E26]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFECE6] rounded-xl w-fit max-w-full">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#1E2E26] shadow-xs'
                    : 'text-stone-600 hover:text-[#1E2E26]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {visiblePizzas.length === 0 ? (
          <div className="bg-white border border-[#E7E3DC] rounded-2xl p-12 text-center">
            <p className="text-base font-semibold text-[#1E2E26]">Пиццы по вашему запросу не найдены</p>
            <p className="text-sm text-stone-500 mt-1">
              Попробуйте изменить категорию или очистить строку поиска
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 text-sm font-medium bg-[#1E2E26] text-white rounded-xl hover:bg-[#A61C1C] transition-colors cursor-pointer"
            >
              Показать всё меню
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visiblePizzas.map((pizza, idx) => (
              <motion.article
                key={pizza.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
                className="group bg-white border border-[#E7E3DC] rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-16px_rgba(30,46,38,0.2)]"
              >
                <button
                  type="button"
                  onClick={() => onCustomizePizza(pizza)}
                  className="aspect-[4/3] w-full overflow-hidden bg-[#F3EFE8] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A61C1C]"
                >
                  <PizzaPlateVisual
                    src={pizza.image_url}
                    name={pizza.name}
                    category={pizza.category}
                    className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </button>

                <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-xs font-medium text-stone-500 tabular-nums">
                      {PIZZA_CATEGORY_LABELS[pizza.category]} · {pizza.weight_grams} г ·{' '}
                      {pizza.prep_minutes} мин
                    </p>
                    <h3 className="font-display text-xl font-bold text-[#1E2E26] mt-1.5 leading-snug tracking-tight">
                      {pizza.name}
                    </h3>
                    <p className="text-sm text-stone-600 leading-relaxed mt-2 line-clamp-2">
                      {pizza.description}
                    </p>
                    {pizza.default_ingredients.length > 0 && (
                      <p className="text-xs text-stone-400 mt-3 line-clamp-1">
                        {pizza.default_ingredients.join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[#EFECE6] flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] text-stone-400 block">от 30 см</span>
                      <span className="font-mono text-lg font-semibold text-[#1E2E26] tabular-nums">
                        {formatPrice(pizza.base_price)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onCustomizePizza(pizza)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E2E26] bg-[#F3EFE8] hover:bg-[#E7E3DC] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ингредиенты</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickAddPizza(pizza)}
                        className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-white bg-[#1E2E26] hover:bg-[#A61C1C] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>В заказ</span>
                      </button>
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
