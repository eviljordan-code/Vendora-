import { Category } from '../types';
import photoHome from '../assets/images/category_homedecor_thumb_1794387965868.jpg';

const CATEGORY_PHOTO_FOOTWEAR = '/assets/aistudio/1794991734784_deacca88.jpg';
const CATEGORY_PHOTO_FASHION = '/assets/aistudio/1794991739373_d29aeb90.jpg';
const CATEGORY_PHOTO_BAGS = '/assets/aistudio/1794991745564_51b5b788.jpg';
const CATEGORY_PHOTO_ELECTRONICS = '/assets/aistudio/1794991756858_267d8058.jpg';
const CATEGORY_PHOTO_WATCHES = '/assets/aistudio/1794991751329_c3728428.jpg';

export const getCategoryProductPhoto = (category: Category): string => {
  if (category.imageUrl) return category.imageUrl;
  const s = `${category.slug} ${category.name}`.toLowerCase();

  if (s.includes('shoe') || s.includes('footwear')) {
    return CATEGORY_PHOTO_FOOTWEAR;
  }
  if (s.includes('bag') || s.includes('luggage') || s.includes('backpack') || s.includes('tote')) {
    return CATEGORY_PHOTO_BAGS;
  }
  if (s.includes('watch') || s.includes('jewelry') || s.includes('jewel') || s.includes('timepiece')) {
    return CATEGORY_PHOTO_WATCHES;
  }
  if (
    s.includes('tech') ||
    s.includes('phone') ||
    s.includes('mobile') ||
    s.includes('gadget') ||
    s.includes('electronic')
  ) {
    return CATEGORY_PHOTO_ELECTRONICS;
  }
  if (s.includes('fashion') || s.includes('apparel') || s.includes('cloth') || s.includes('wear')) {
    return CATEGORY_PHOTO_FASHION;
  }
  if (s.includes('home') || s.includes('living') || s.includes('decor') || s.includes('ceramic') || s.includes('furniture')) {
    return photoHome;
  }
  return CATEGORY_PHOTO_FASHION;
};
