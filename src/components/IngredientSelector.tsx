import type { Journey } from '../types/journey';

interface IngredientSelectorProps {
  journeys: Journey[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function IngredientSelector({
  journeys,
  selectedId,
  onSelect,
}: IngredientSelectorProps) {
  return (
    <div className="ingredient-selector" role="listbox" aria-label="Choose ingredient">
      {journeys.map((j) => {
        const isSelected = selectedId === j.id;
        return (
          <button
            key={j.id}
            type="button"
            role="option"
            aria-selected={isSelected}
            className={`ingredient-pill ${isSelected ? 'ingredient-pill--selected' : ''}`}
            onClick={() => onSelect(j.id)}
          >
            {j.name}
          </button>
        );
      })}
    </div>
  );
}
