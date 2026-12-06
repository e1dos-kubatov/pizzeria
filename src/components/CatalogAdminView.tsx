import { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  INGREDIENT_CATEGORY_LABELS,
  PIZZA_CATEGORY_LABELS,
  formatPrice,
} from '../utils/format';
import type {
  Ingredient,
  IngredientCategory,
  Pizza,
  PizzaCategory,
} from '../types';

interface CatalogAdminViewProps {
  pizzas: Pizza[];
  ingredients: Ingredient[];
  onTogglePizza: (id: number, is_available: boolean) => Promise<void>;
  onCreatePizza: (payload: {
    name: string;
    category: PizzaCategory;
    description: string;
    base_price: number;
    prep_minutes: number;
    weight_grams: number;
    default_ingredients: string[];
  }) => Promise<void>;
  onToggleIngredient: (id: number, is_available: boolean) => Promise<void>;
  onCreateIngredient: (payload: {
    name: string;
    category: IngredientCategory;
    price: number;
    weight_grams: number;
    calories: number;
  }) => Promise<void>;
}

export function CatalogAdminView({
  pizzas,
  ingredients,
  onTogglePizza,
  onCreatePizza,
  onToggleIngredient,
  onCreateIngredient,
}: CatalogAdminViewProps) {
  const [subTab, setSubTab] = useState<'pizzas' | 'ingredients'>('pizzas');

  // Add Pizza State
  const [pName, setPName] = useState('');
  const [pCat, setPCat] = useState<PizzaCategory>('classic');
  const [pDesc, setPDesc] = useState('');
  const [pPrice, setPPrice] = useState('790');
  const [pWeight, setPWeight] = useState('470');
  const [pPrep, setPPrep] = useState('14');
  const [pIngs, setPIngs] = useState('Соус Сан-Марцано, Моцарелла, Базилик');
  const [pBusy, setPBusy] = useState(false);

  // Add Ingredient State
  const [iName, setIName] = useState('');
  const [iCat, setICat] = useState<IngredientCategory>('cheese');
  const [iPrice, setIPrice] = useState('150');
  const [iWeight, setIWeight] = useState('45');
  const [iCal, setICal] = useState('110');
  const [iBusy, setIBusy] = useState(false);

  const [errMsg, setErrMsg] = useState<string | null>(null);

  const handleAddPizza = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    setPBusy(true);
    try {
      await onCreatePizza({
        name: pName.trim(),
        category: pCat,
        description: pDesc.trim(),
        base_price: Number(pPrice),
        prep_minutes: Number(pPrep),
        weight_grams: Number(pWeight),
        default_ingredients: pIngs
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setPName('');
      setPDesc('');
    } catch (err) {
      setErrMsg((err as Error).message);
    } finally {
      setPBusy(false);
    }
  };

  const handleAddIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    setIBusy(true);
    try {
      await onCreateIngredient({
        name: iName.trim(),
        category: iCat,
        price: Number(iPrice),
        weight_grams: Number(iWeight),
        calories: Number(iCal),
      });
      setIName('');
    } catch (err) {
      setErrMsg((err as Error).message);
    } finally {
      setIBusy(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E7E3DC] pb-5">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1E2E26]">
            Каталог рецептов и ингредиентов
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Управление позициями меню, ценами и наличием ингредиентов
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE6] rounded-xl w-fit">
          {(
            [
              { id: 'pizzas', label: `Пиццы (${pizzas.length})` },
              { id: 'ingredients', label: `Ингредиенты (${ingredients.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                subTab === t.id
                  ? 'bg-white text-[#1E2E26] shadow-xs'
                  : 'text-stone-600 hover:text-[#1E2E26]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {errMsg && (
        <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-sm text-[#B91C1C]">
          {errMsg}
        </div>
      )}

      {subTab === 'pizzas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                  <th className="py-3 px-4">Название</th>
                  <th className="py-3 px-4">Категория</th>
                  <th className="py-3 px-4 text-right">Вес / Время</th>
                  <th className="py-3 px-4 text-right">База 30 см</th>
                  <th className="py-3 px-4 text-right">Статус</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm">
                {pizzas.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-zinc-950">{p.name}</p>
                      <p className="text-xs text-zinc-500 line-clamp-1">
                        {p.default_ingredients.join(', ')}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-zinc-600">
                      {PIZZA_CATEGORY_LABELS[p.category]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-zinc-600 tabular-nums whitespace-nowrap">
                      {p.weight_grams} г · {p.prep_minutes} м
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                      {formatPrice(p.base_price)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onTogglePizza(p.id, !p.is_available)}
                        className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                          p.is_available
                            ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                            : 'bg-zinc-100 text-zinc-500 border-zinc-200'
                        }`}
                      >
                        {p.is_available ? 'В меню' : 'Стоп-лист'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form
            onSubmit={handleAddPizza}
            className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-5 space-y-3.5"
          >
            <h2 className="text-base font-semibold text-zinc-950">Добавить пиццу в меню</h2>
            <div>
              <label className="block text-xs text-zinc-600 mb-1">Название *</label>
              <input
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Капричоза дель Шеф"
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-600 mb-1">Категория</label>
                <select
                  value={pCat}
                  onChange={(e) => setPCat(e.target.value as PizzaCategory)}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
                >
                  {Object.entries(PIZZA_CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-600 mb-1">Цена 30 см (₽)</label>
                <input
                  type="number"
                  min={200}
                  max={15000}
                  required
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-600 mb-1">Вес (г)</label>
                <input
                  type="number"
                  min={200}
                  max={1500}
                  value={pWeight}
                  onChange={(e) => setPWeight(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-600 mb-1">Время (мин)</label>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={pPrep}
                  onChange={(e) => setPPrep(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-zinc-600 mb-1">Описание</label>
              <textarea
                rows={2}
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                placeholder="Артишоки, прошутто котто, маслины и моцарелла..."
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1E2E26]"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-600 mb-1">
                Базовые ингредиенты (через запятую)
              </label>
              <input
                type="text"
                value={pIngs}
                onChange={(e) => setPIngs(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={pBusy}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 bg-[#1E2E26] hover:bg-[#A61C1C] text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{pBusy ? 'Добавление...' : 'Добавить пиццу'}</span>
            </button>
          </form>
        </div>
      )}

      {subTab === 'ingredients' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                  <th className="py-3 px-4">Ингредиент</th>
                  <th className="py-3 px-4">Категория</th>
                  <th className="py-3 px-4 text-right">Порция</th>
                  <th className="py-3 px-4 text-right">Цена</th>
                  <th className="py-3 px-4 text-right">Наличие</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm">
                {ingredients.map((ing) => (
                  <tr key={ing.id} className="hover:bg-zinc-50">
                    <td className="py-3 px-4 font-medium text-zinc-950">{ing.name}</td>
                    <td className="py-3 px-4 text-xs text-zinc-600">
                      {INGREDIENT_CATEGORY_LABELS[ing.category]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-zinc-600 tabular-nums">
                      {ing.weight_grams} г · {ing.calories} ккал
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatPrice(ing.price)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onToggleIngredient(ing.id, !ing.is_available)}
                        className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                          ing.is_available
                            ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                            : 'bg-zinc-100 text-zinc-500 border-zinc-200'
                        }`}
                      >
                        {ing.is_available ? 'В наличии' : 'Закончился'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form
            onSubmit={handleAddIngredient}
            className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-5 space-y-3.5"
          >
            <h2 className="text-base font-semibold text-zinc-950">Новый ингредиент</h2>
            <div>
              <label className="block text-xs text-zinc-600 mb-1">Название *</label>
              <input
                type="text"
                required
                value={iName}
                onChange={(e) => setIName(e.target.value)}
                placeholder="Сыр Страчателла"
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-600 mb-1">Категория</label>
              <select
                value={iCat}
                onChange={(e) => setICat(e.target.value as IngredientCategory)}
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
              >
                {Object.entries(INGREDIENT_CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs text-zinc-600 mb-1">Цена (₽)</label>
                <input
                  type="number"
                  min={10}
                  max={5000}
                  required
                  value={iPrice}
                  onChange={(e) => setIPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-600 mb-1">Вес (г)</label>
                <input
                  type="number"
                  min={5}
                  max={500}
                  value={iWeight}
                  onChange={(e) => setIWeight(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-600 mb-1">Ккал</label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={iCal}
                  onChange={(e) => setICal(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={iBusy}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 bg-[#1E2E26] hover:bg-[#A61C1C] text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{iBusy ? 'Добавление...' : 'Добавить ингредиент'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
