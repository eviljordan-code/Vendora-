import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  ArrowUpNarrowWide,
  ArrowDownWideNarrow,
  Clock,
  Sparkles,
  Check,
  Navigation,
} from 'lucide-react';

export interface SortOption {
  value: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const SORT_OPTIONS: SortOption[] = [
  {
    value: '',
    label: 'Featured & Curated',
    shortLabel: 'Featured',
    description: 'Hand-picked market highlights',
    icon: Sparkles,
  },
  {
    value: 'nearest',
    label: 'Nearest to Me',
    shortLabel: 'Nearest',
    description: 'Closest items based on your location',
    icon: Navigation,
  },
  {
    value: 'price_asc',
    label: 'Price: Low to High',
    shortLabel: 'Price: Low → High',
    description: 'Affordable finds first',
    icon: ArrowUpNarrowWide,
  },
  {
    value: 'price_desc',
    label: 'Price: High to Low',
    shortLabel: 'Price: High → Low',
    description: 'Luxury & investment pieces',
    icon: ArrowDownWideNarrow,
  },
  {
    value: 'newest',
    label: 'Newest Arrivals',
    shortLabel: 'Newest',
    description: 'Recently listed by makers',
    icon: Clock,
  },
];

interface ProductSortDropdownProps {
  value: string;
  onChange: (sortValue: string) => void;
  className?: string;
}

export const ProductSortDropdown: React.FC<ProductSortDropdownProps> = ({
  value,
  onChange,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentOption =
    SORT_OPTIONS.find((opt) => opt.value === value) || SORT_OPTIONS[0];

  const IconComponent = currentOption.icon;

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSelect = (sortValue: string) => {
    onChange(sortValue);
    setIsOpen(false);
  };

  return (
    <div ref={dropdownRef} className={`relative inline-block text-left ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
          isOpen
            ? 'bg-stone-900 text-white border-stone-900 shadow-sm'
            : value
            ? 'bg-stone-900 text-white border-stone-900 hover:bg-stone-850'
            : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300 hover:bg-stone-50'
        }`}
      >
        <IconComponent
          className={`w-3.5 h-3.5 shrink-0 ${
            isOpen || value ? 'text-amber-300' : 'text-stone-500'
          }`}
        />
        <span className="whitespace-nowrap">
          <span className="hidden sm:inline text-stone-400 font-normal mr-1">
            Sort:
          </span>
          {currentOption.shortLabel}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu Panel */}
      {isOpen && (
        <div
          role="listbox"
          tabIndex={-1}
          className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-stone-200 py-1.5 z-40 animate-in fade-in slide-in-from-top-2 duration-150 origin-top-right focus:outline-none"
        >
          <div className="px-3.5 py-2 border-b border-stone-100 text-[10px] font-bold text-stone-400 uppercase tracking-wider">
            Sort Products By
          </div>

          <div className="p-1 space-y-0.5">
            {SORT_OPTIONS.map((option) => {
              const isSelected = option.value === value;
              const OptionIcon = option.icon;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(option.value)}
                  className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-stone-100/90 text-stone-950 font-semibold'
                      : 'hover:bg-stone-50 text-stone-700 font-medium'
                  }`}
                >
                  <div
                    className={`mt-0.5 p-1 rounded-md shrink-0 ${
                      isSelected
                        ? 'bg-stone-900 text-white'
                        : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    <OptionIcon className="w-3.5 h-3.5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-stone-900 block truncate">
                        {option.label}
                      </span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 ml-1" />
                      )}
                    </div>
                    <span className="text-[11px] text-stone-500 block leading-tight mt-0.5">
                      {option.description}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
