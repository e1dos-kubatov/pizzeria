import { ShoppingBag } from 'lucide-react';

export type ActiveTab = 'menu' | 'orders' | 'customers' | 'catalog';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  cartCount: number;
  onOpenCart: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'menu', label: 'Меню' },
  { id: 'orders', label: 'Заказы' },
  { id: 'customers', label: 'Клиенты' },
  { id: 'catalog', label: 'Каталог' },
];

export function Header({ activeTab, onTabChange, cartCount, onOpenCart }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#F7F5F2]/95 backdrop-blur-md border-b border-[#E7E3DC]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onTabChange('menu');
          }}
          className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#1E2E26] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A61C1C] rounded-sm"
        >
          DoDo Pizza
        </a>

        <nav className="flex items-center gap-3.5 sm:gap-8" aria-label="Основная навигация">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative py-2 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A61C1C] rounded-sm ${
                  isActive ? 'text-[#1E2E26] font-semibold' : 'text-stone-500 hover:text-[#1E2E26]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#A61C1C]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E2E26] hover:bg-[#A61C1C] rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A61C1C] focus-visible:ring-offset-2"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              {cartCount > 0 ? `Заказ · ${cartCount}` : 'Заказ'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
