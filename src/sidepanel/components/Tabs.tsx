import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  panel: ReactNode;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  selected: T;
  onSelect: (id: T) => void;
  label: string;
}

/**
 * WAI-ARIA tabs with automatic activation and roving tabindex.
 * Arrow keys move between tabs, Home and End jump to the ends.
 */
export function Tabs<T extends string>({ items, selected, onSelect, label }: TabsProps<T>) {
  const baseId = useId();
  const refs = useRef(new Map<T, HTMLButtonElement>());

  const focusAt = (index: number) => {
    const item = items[(index + items.length) % items.length];
    if (!item) return;
    onSelect(item.id);
    refs.current.get(item.id)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const keys: Record<string, () => void> = {
      ArrowRight: () => {
        focusAt(index + 1);
      },
      ArrowLeft: () => {
        focusAt(index - 1);
      },
      Home: () => {
        focusAt(0);
      },
      End: () => {
        focusAt(items.length - 1);
      },
    };
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  };

  return (
    <div className="al-tabs">
      <div role="tablist" aria-label={label} className="al-tabs__list">
        {items.map((item, index) => {
          const isSelected = item.id === selected;
          return (
            <button
              key={item.id}
              ref={(el) => {
                if (el) refs.current.set(item.id, el);
                else refs.current.delete(item.id);
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              aria-controls={`${baseId}-panel-${item.id}`}
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              className="al-tabs__tab"
              onClick={() => {
                onSelect(item.id);
              }}
              onKeyDown={(e) => {
                onKeyDown(e, index);
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${baseId}-panel-${item.id}`}
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={item.id !== selected}
          className="al-tabs__panel"
        >
          {item.id === selected ? item.panel : null}
        </div>
      ))}
    </div>
  );
}
