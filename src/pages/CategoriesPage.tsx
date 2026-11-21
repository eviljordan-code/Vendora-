import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { api } from '../services/api';
import { Category } from '../types';
import { useNavigation } from '../context/NavigationContext';
import { Card } from '@/src/components/ui/card';
import { Skeleton } from '@/src/components/ui/skeleton';
import { getCategoryProductPhoto } from '../utils/categoryImages';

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141519]">
          Marketplace Departments
        </h1>
        <p className="text-xs sm:text-sm text-[#575B66] mt-1 max-w-2xl">
          Discover verified products and independent Nigerian merchants organized by category.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <motion.div
              key={cat.id}
              whileHover={{ y: -2 }}
              transition={{ duration: 0.15 }}
              onClick={() => navigate(`/categories/${cat.slug}`)}
            >
              <Card className="p-6 h-full hover:border-[#0B6B50] hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group">
                <div>
                  <div className="w-16 h-16 rounded-2xl bg-[#F3F2EE] border border-[#E5E4DF] p-1.5 flex items-center justify-center mb-4 overflow-hidden">
                    <img
                      src={getCategoryProductPhoto(cat)}
                      alt={cat.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center rounded-xl transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#141519] group-hover:text-[#0B6B50] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#575B66] mt-1.5 leading-relaxed line-clamp-2">
                    {cat.description}
                  </p>
                </div>

                <div className="pt-6 flex items-center text-xs font-semibold text-[#0B6B50]">
                  <span>Browse Category</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
