import React from 'react';
import {
  ChevronDown,
  ArrowUpNarrowWide,
  ArrowDownWideNarrow,
  Clock,
  Sparkles,
  Check,
  Navigation,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/src/components/ui/dropdown-menu';
import { Button } from '@/src/components/ui/button';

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
    description: 'Highlighted marketplace listings',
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
    shortLabel: 'Low to High',
    description: 'Most affordable finds first',
    icon: ArrowUpNarrowWide,
  },
  {
    value: 'price_desc',
    label: 'Price: High to Low',
    shortLabel: 'High to Low',
    description: 'Premium listings first',
    icon: ArrowDownWideNarrow,
  },
  {
    value: 'newest',
    label: 'Newest Arrivals',
    shortLabel: 'Newest',
    description: 'Recently published items',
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
  const currentOption = SORT_OPTIONS.find((opt) => opt.value === value) || SORT_OPTIONS[0];
  const IconComponent = currentOption.icon;

  return (
    <div className={className}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant={value ? 'default' : 'outline'}
            className="h-10 px-3.5 text-xs font-semibold gap-2"
          >
            <IconComponent
              className={`w-3.5 h-3.5 shrink-0 ${value ? 'text-[#34D399]' : 'text-[#575B66]'}`}
            />
            <span>
              <span className="hidden sm:inline opacity-70 font-normal mr-1">Sort:</span>
              {currentOption.shortLabel}
            </span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-64 p-1.5">
          <DropdownMenuLabel className="text-[11px] font-semibold text-[#575B66]">
            Sort Products By
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {SORT_OPTIONS.map((option) => {
            const isSelected = option.value === value;
            const OptionIcon = option.icon;

            return (
              <DropdownMenuItem
                key={option.value}
                onClick={() => onChange(option.value)}
                className={`items-start gap-3 py-2.5 ${
                  isSelected ? 'bg-[#EBF7F2] text-[#095741]' : ''
                }`}
              >
                <div
                  className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
                    isSelected
                      ? 'bg-[#0B6B50] text-white'
                      : 'bg-[#F2F1ED] text-[#575B66]'
                  }`}
                >
                  <OptionIcon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#141519] truncate">
                      {option.label}
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#0B6B50] shrink-0" />}
                  </div>
                  <span className="text-[11px] text-[#575B66] block mt-0.5 leading-snug">
                    {option.description}
                  </span>
                </div>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
