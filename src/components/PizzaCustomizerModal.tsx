import { useMemo, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import {
  DOUGH_LABELS,
  INGREDIENT_CATEGORY_LABELS,
  PIZZA_CATEGORY_LABELS,
  SAUCE_LABELS,
  SIZE_MULTIPLIER,
  computeCartItemUnitPrice,
  formatPrice,
} from '../utils/format';
import { PizzaPlateVisual } from './PizzaPlateVisual';
import type {
  CartIngredientSelection,
  CartItem,
  DoughType,
  Ingredient,
  IngredientCategory,
  Pizza,
  PizzaSizeCm,
  SauceType,
} from '../types';

interface PizzaCustomizerModalProps {
  pizza: Pizza;
  ingredients: Ingredient[];
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

const SIZES: PizzaSizeCm[] = [25, 30, 35];
const DOUGHS: DoughType[] = ['traditional', 'thin', 'sourdough', 'cheese_crust'];
const SAUCES: SauceType[] = ['tomato', 'cream', 'pesto'];
const ING_TABS: Array<{ id: 'all' | IngredientCategory; label: string }> = [
  { id: 'all', label: 'Все' },
  { id: 'cheese', label: 'Сыры' },
  { id: 'meat', label: 'Мясо и морепродукты' },
  { id: 'veggies', label: 'Овощи' },
  { id: 'sauce_herbs', label: 'Зелень и соусы' },
];

export function PizzaCustomizerModal({
  pizza,
  ingredients,
  onClose,
  onAddToCart,
}: PizzaCustomizerModalProps) {
  const [size, setSize] = useState<PizzaSizeCm>(30);
  const [dough, setDough] = useState<DoughType>('traditional');
  const [sauce, setSauce] = useState<SauceType>(
    pizza.default_ingredients.some((i) => i.toLowerCase().includes('сливоч')) ? 'cream' : 'tomato'
  );
  const [removedBase, setRemovedBase] = useState<string[]>([]);
  const [addedMap, setAddedMap] = useState<Record<number, number>>({});
  const [ingTab, setIngTab] = useState<'all' | IngredientCategory>('all');
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  const availableIngredients = useMemo(
    () => ingredients.filter((i) => i.is_available),
    [ingredients]
  );

  const filteredIngredients = useMemo(() => {
    if (ingTab === 'all') return availableIngredients;
    return availableIngredients.filter((i) => i.category === ingTab);
  }, [availableIngredients, ingTab]);

  const addedIngredients: CartIngredientSelection[] = useMemo(() => {
    const result: CartIngredientSelection[] = [];
    for (const ing of availableIngredients) {
      const qty = addedMap[ing.id] || 0;
      if (qty > 0) result.push({ ingredient: ing, quantity: qty });
    }
    return result;
  }, [availableIngredients, addedMap]);

  const unitPrice = useMemo(
    () =>
      computeCartItemUnitPrice({
        pizza,
        size_cm: size,
        dough_type: dough,
        sauce_type: sauce,
        addedIngredients,
        removedBaseIngredients: removedBase,
        notes,
      }),
    [pizza, size, dough, sauce, addedIngredients, removedBase, notes]
  );

  const totalWeight = useMemo(() => {
    const sizeScale = SIZE_MULTIPLIER[size];
    const baseWeight = Math.round(pizza.weight_grams * sizeScale);
    const extraWeight = addedIngredients.reduce(
      (sum, s) => sum + s.ingredient.weight_grams * s.quantity,
      0
    );
    return baseWeight + extraWeight;
  }, [pizza.weight_grams, size, addedIngredients]);

  const totalCalories = useMemo(() => {
    const sizeScale = SIZE_MULTIPLIER[size];
    const baseCal = Math.round(pizza.calories * sizeScale);
    const extraCal = addedIngredients.reduce(
      (sum, s) => sum + s.ingredient.calories * s.quantity,
      0
    );
    return baseCal + extraCal;
  }, [pizza.calories, size, addedIngredients]);

  const toggleBaseIngredient = (name: string) => {
    setRemovedBase((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const adjustExtraIngredient = (id: number, delta: number) => {
    setAddedMap((prev) => {
      const next = Math.min(Math.max(0, (prev[id] || 0) + delta), 3);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const handleConfirm = () => {
    onAddToCart({
      cartId: `${pizza.id}-${size}-${dough}-${sauce}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      pizza,
      size_cm: size,
      dough_type: dough,
      sauce_type: sauce,
      quantity,
      addedIngredients,
      removedBaseIngredients: removedBase,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-zinc-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customizer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] bg-white border border-[#E7E3DC] rounded-2xl shadow-2xl overflow-hidden flex flex-col lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Visual & Recipe Column */}
        <div className="lg:w-[380px] shrink-0 bg-[#F3EFE8] border-b lg:border-b-0 lg:border-r border-[#E7E3DC] flex flex-col">
          <div className="aspect-[4/3] w-full overflow-hidden bg-[#E7E3DC]">
            <PizzaPlateVisual src={pizza.image_url} name={pizza.name} category={pizza.category} />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between gap-5">
            <div>
              <p className="text-xs font-medium text-zinc-500">
                {PIZZA_CATEGORY_LABELS[pizza.category]} · {pizza.prep_minutes} мин в печи
              </p>
              <h2 id="customizer-title" className="font-display text-2xl font-bold text-zinc-950 mt-1">
                {pizza.name}
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed mt-2.5">{pizza.description}</p>
            </div>

            <div className="pt-4 border-t border-zinc-200 grid grid-cols-3 gap-3 text-left">
              <div>
                <p className="text-xs text-zinc-500">Вес</p>
                <p className="font-mono text-sm font-semibold text-zinc-900 tabular-nums mt-0.5">
                  {totalWeight} г
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Энергия</p>
                <p className="font-mono text-sm font-semibold text-zinc-900 tabular-nums mt-0.5">
                  {totalCalories} ккал
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Добавки</p>
                <p className="font-mono text-sm font-semibold text-zinc-900 tabular-nums mt-0.5">
                  {addedIngredients.reduce((s, a) => s + a.quantity, 0)} шт.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Interactive Configuration Column */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4 shrink-0">
            <div>
              <h3 className="text-base font-semibold text-zinc-950">Настройка пиццы и ингредиентов</h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Выберите диаметр, основу и дополнительные топпинги
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть конструктор"
              className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Size */}
            <div>
              <p className="text-xs font-semibold text-zinc-700 mb-2.5">1. Диаметр пиццы</p>
              <div className="grid grid-cols-3 gap-2 p-1 bg-zinc-100 rounded-lg">
                {SIZES.map((s) => {
                  const active = size === s;
                  const sizePrice = Math.round(pizza.base_price * SIZE_MULTIPLIER[s]);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      className={`py-2 px-3 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      <span className="block">{s} см</span>
                      <span className="font-mono text-xs text-zinc-500 tabular-nums">
                        {formatPrice(sizePrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dough & Sauce */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <p className="text-xs font-semibold text-zinc-700 mb-2.5">2. Тип теста</p>
                <div className="space-y-1.5">
                  {DOUGHS.map((d) => {
                    const active = dough === d;
                    const info = DOUGH_LABELS[d];
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDough(d)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1E2E26] bg-zinc-50 text-zinc-950 font-medium'
                            : 'border-zinc-200 text-zinc-600 hover:border-zinc-300'
                        }`}
                      >
                        <span className="truncate">{info.label}</span>
                        <span className="font-mono text-xs tabular-nums text-zinc-500 shrink-0">
                          {info.extra > 0 ? `+${formatPrice(info.extra)}` : 'Базовое'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-zinc-700 mb-2.5">3. Базовый соус</p>
                <div className="space-y-1.5">
                  {SAUCES.map((s) => {
                    const active = sauce === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSauce(s)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1E2E26] bg-zinc-50 text-zinc-950 font-medium'
                            : 'border-zinc-200 text-zinc-600 hover:border-zinc-300'
                        }`}
                      >
                        <span>{SAUCE_LABELS[s]}</span>
                        {active && <Check className="w-4 h-4 text-[#B91C1C]" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Base ingredients exclusion */}
            {pizza.default_ingredients.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-zinc-700 mb-2">
                  4. Базовый состав (нажмите, чтобы убрать ингредиент)
                </p>
                <div className="flex flex-wrap gap-2">
                  {pizza.default_ingredients.map((baseName) => {
                    const isRemoved = removedBase.includes(baseName);
                    return (
                      <button
                        key={baseName}
                        type="button"
                        onClick={() => toggleBaseIngredient(baseName)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          isRemoved
                            ? 'border-zinc-200 bg-zinc-100 text-zinc-400 line-through'
                            : 'border-zinc-300 bg-white text-zinc-800 hover:border-zinc-400'
                        }`}
                      >
                        {baseName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Extra Ingredients */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                <p className="text-xs font-semibold text-zinc-700">
                  5. Добавить ингредиенты (до ×3 порций)
                </p>
                <div className="flex flex-wrap items-center gap-1 p-0.5 bg-[#EFECE6] rounded-lg">
                  {ING_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setIngTab(tab.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        ingTab === tab.id
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredIngredients.map((ing) => {
                  const count = addedMap[ing.id] || 0;
                  return (
                    <div
                      key={ing.id}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border transition-colors ${
                        count > 0
                          ? 'border-[#B91C1C]/40 bg-[#FEF2F2]/40'
                          : 'border-zinc-200 bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 truncate">{ing.name}</p>
                        <p className="text-xs text-zinc-500 tabular-nums">
                          {INGREDIENT_CATEGORY_LABELS[ing.category]} · +{ing.weight_grams} г ·{' '}
                          <span className="font-mono text-zinc-700">{formatPrice(ing.price)}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustExtraIngredient(ing.id, -1)}
                          disabled={count === 0}
                          aria-label={`Уменьшить ${ing.name}`}
                          className="w-7 h-7 flex items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-5 text-center font-mono text-xs font-semibold tabular-nums text-zinc-900">
                          {count}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustExtraIngredient(ing.id, 1)}
                          disabled={count >= 3}
                          aria-label={`Добавить ${ing.name}`}
                          className="w-7 h-7 flex items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Kitchen Notes */}
            <div>
              <label htmlFor="pizza-notes" className="block text-xs font-semibold text-zinc-700 mb-1.5">
                6. Комментарий для кухни
              </label>
              <input
                id="pizza-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={180}
                placeholder="Например: порезать на 6 частей, без орегано..."
                className="w-full px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
              />
            </div>
          </div>

          {/* Sticky Action Footer */}
          <div className="px-6 py-4 bg-[#F7F5F2] border-t border-[#E7E3DC] flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Уменьшить количество пицц"
                className="w-9 h-9 flex items-center justify-center rounded-xl border border-[#D8D2C8] bg-white text-[#1E2E26] hover:bg-[#EFECE6] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label="Увеличить количество пицц"
                className="w-9 h-9 flex items-center justify-center rounded-xl border border-[#D8D2C8] bg-white text-[#1E2E26] hover:bg-[#EFECE6] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 sm:flex-none px-6 py-2.5 bg-[#A61C1C] hover:bg-[#8E1616] text-white text-sm font-semibold rounded-xl transition-colors duration-150 cursor-pointer whitespace-nowrap tabular-nums"
            >
              Добавить в заказ · {formatPrice(unitPrice * quantity)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
