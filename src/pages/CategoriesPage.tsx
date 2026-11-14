import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { Category } from '../types';
import { useNavigation } from '../context/NavigationContext';

import photoFootwear from '../assets/images/product_sneakers_leather_1793290988558.jpg';
import photoBags from '../assets/images/product_backpack_canvas_1793290989072.jpg';
import photoWatches from '../assets/images/product_wristwatch_gold_1793290989305.jpg';
import photoTech from '../assets/images/category_phones_thumb_1794385879307.jpg';
import photoFashion from '../assets/images/prod_tshirt_1793870601616.jpg';
import photoHome from '../assets/images/category_homedecor_thumb_1794387965868.jpg';

const getCategoryProductPhoto = (category: Category): string => {
  if (category.imageUrl) return category.imageUrl;
  const s = (category.slug + ' ' + category.name).toLowerCase();
  if (s.includes('shoe') || s.includes('footwear')) return photoFootwear;
  if (s.includes('bag') || s.includes('luggage') || s.includes('backpack') || s.includes('tote')) return photoBags;
  if (s.includes('watch') || s.includes('jewelry') || s.includes('jewel') || s.includes('timepiece')) return photoWatches;
  if (s.includes('tech') || s.includes('phone') || s.includes('mobile') || s.includes('gadget') || s.includes('electronic')) return photoTech;
  if (s.includes('fashion') || s.includes('apparel') || s.includes('cloth') || s.includes('wear')) return photoFashion;
  if (s.includes('home') || s.includes('living') || s.includes('decor') || s.includes('ceramic') || s.includes('furniture')) return photoHome;
  return photoFashion;
};

export const CategoriesPage: React.FC = () => {
  const { navigate } = useNavigation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const cats = await api.getCategories();
        setCategories(cats);
      } catch (err) {
        console.error('Error fetching categories:', err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
          Product Categories
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-1 max-w-2xl">
          Discover verified products and merchants across Nigeria organized by department.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-36 bg-stone-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <div
              key={cat.id}
              onClick={() => navigate(`/categories/${cat.slug}`)}
              className="bg-white rounded-2xl border border-stone-200 p-6 hover:border-amber-400 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="w-14 h-14 rounded-2xl bg-[#f5f5f7] border border-stone-200/60 p-1.5 flex items-center justify-center mb-4 overflow-hidden shadow-2xs group-hover:scale-105 transition-transform">
                  <img
                    src={getCategoryProductPhoto(cat)}
                    alt={cat.name}
                    className="w-full h-full object-cover rounded-xl"
                    loading="lazy"
                  />
                </div>
                <h3 className="text-base font-bold text-stone-900 group-hover:text-amber-600 transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-stone-500 mt-1 leading-relaxed line-clamp-2">
                  {cat.description}
                </p>
              </div>

              <div className="pt-6 flex items-center text-xs font-bold text-stone-900 group-hover:text-amber-600 transition-colors">
                <span>Browse Category</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
