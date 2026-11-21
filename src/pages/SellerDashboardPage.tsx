import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import {
  Store,
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  Package,
  Layers,
  CheckCircle,
  X,
  AlertTriangle,
  Mail,
  Clock,
  MapPin,
  UploadCloud,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Eye,
  Star,
  Loader2,
  MessageSquare,
  Flag,
  ShoppingCart,
  CheckCircle2,
  CornerDownRight,
  Send,
  BarChart2,
  Megaphone,
  Camera,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '../context/NavigationContext';
import { api } from '../services/api';
import {
  Category,
  Product,
  Seller,
  MerchantReview,
  MerchantOrder,
  MerchantRatingStats,
  StoreAnalyticsSummary,
} from '../types';
import { formatCurrency, normalizeWhatsappNumber, isValidWhatsappNumber } from '../utils/whatsapp';
import { NIGERIAN_STATES, CITIES_BY_STATE, LGAS_BY_STATE } from '../utils/nigeria-locations';
import { optimizeImages, optimizeImage, formatFileSize } from '../utils/imageOptimizer';
import { StoreAvatar } from '@/src/components/StoreAvatar';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { Card } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Textarea } from '@/src/components/ui/textarea';
import { Separator } from '@/src/components/ui/separator';
import { Skeleton } from '@/src/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/src/components/ui/alert-dialog';

const selectFieldClass =
  'flex h-10 w-full rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] px-3 py-2 text-xs text-[#141519] font-medium transition-colors focus:border-[#0B6B50] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6B50]/15 cursor-pointer';

export const SellerDashboardPage: React.FC = () => {
  const { user, seller: currentSeller, refreshAuth, logout } = useAuth();
  const { navigate } = useNavigation();

  const [dashboardTab, setDashboardTab] = useState<
    'products' | 'analytics' | 'announcements' | 'orders' | 'reviews'
  >('products');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sellerProfile, setSellerProfile] = useState<Seller | null>(currentSeller);
  const [isLoading, setIsLoading] = useState(true);

  const [storeAnalytics, setStoreAnalytics] = useState<StoreAnalyticsSummary | null>(null);
  const [announcementText, setAnnouncementText] = useState('');
  const [isSavingAnnouncement, setIsSavingAnnouncement] = useState(false);

  const [sellerReviews, setSellerReviews] = useState<MerchantReview[]>([]);
  const [ratingStats, setRatingStats] = useState<MerchantRatingStats | null>(null);
  const [sellerOrders, setSellerOrders] = useState<MerchantOrder[]>([]);
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [reportingReviewId, setReportingReviewId] = useState<string | null>(null);
  const [reportingReason, setReportingReason] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [isCompletingOrder, setIsCompletingOrder] = useState<Record<string, boolean>>({});

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeletingProduct, setIsDeletingProduct] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [optimizationProgress, setOptimizationProgress] = useState<{
    current: number;
    total: number;
    percent: number;
    stage: 'optimizing' | 'uploading' | 'completed';
    savingsText?: string;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [previewModalUrl, setPreviewModalUrl] = useState<string | null>(null);
  const [showManualUrlInput, setShowManualUrlInput] = useState(false);
  const [manualUrlInput, setManualUrlInput] = useState('');

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isRemovingLogo, setIsRemovingLogo] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const [logoUploadSuccess, setLogoUploadSuccess] = useState<string | null>(null);

  const [productForm, setProductForm] = useState({
    name: '',
    categoryId: '',
    description: '',
    price: '',
    previousPrice: '',
    stockQuantity: '10',
    availabilityStatus: 'in_stock' as 'in_stock' | 'limited_stock' | 'out_of_stock',
    isFeatured: false,
    imageUrl: '/src/assets/images/product_sneakers_leather_1793290988558.jpg',
    images: ['/src/assets/images/product_sneakers_leather_1793290988558.jpg'] as string[],
    useStoreLocation: true,
    country: 'Nigeria',
    state: '',
    city: '',
    lga: '',
    pickupLocation: '',
    latitude: null as number | null,
    longitude: null as number | null,
  });

  const [profileForm, setProfileForm] = useState({
    shopName: '',
    description: '',
    whatsappNumber: '',
    logoUrl: '',
    country: 'Nigeria',
    state: '',
    city: '',
    lga: '',
    location: '',
    pickupAddress: '',
    latitude: null as number | null,
    longitude: null as number | null,
  });

  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    setActionError(null);
    try {
      const [prodRes, catRes, profRes, revRes, ordRes, analyticsRes, annRes] = await Promise.all([
        api.getSellerProducts(),
        api.getCategories(),
        api.getSellerProfile(),
        api.getSellerReviews().catch(() => ({ reviews: [], stats: null })),
        api.getSellerOrders().catch(() => ({ orders: [] })),
        api.getStoreAnalytics().catch(() => null),
        api.getStoreAnnouncement().catch(() => ({ announcement: '' })),
      ]);
      setProducts(prodRes.products);
      setCategories(catRes);
      setSellerProfile(profRes);
      setSellerReviews(revRes.reviews || []);
      if (revRes.stats) setRatingStats(revRes.stats);
      setSellerOrders(ordRes.orders || []);
      if (analyticsRes) setStoreAnalytics(analyticsRes);
      setAnnouncementText(annRes.announcement || '');
      setProfileForm({
        shopName: profRes.shopName,
        description: profRes.description,
        whatsappNumber: profRes.whatsappNumber,
        logoUrl: profRes.logoUrl || '',
        country: profRes.country || 'Nigeria',
        state: profRes.state || '',
        city: profRes.city || '',
        lga: profRes.lga || '',
        location: profRes.location || '',
        pickupAddress: profRes.pickupAddress || '',
        latitude: profRes.latitude ?? null,
        longitude: profRes.longitude ?? null,
      });
    } catch (err: any) {
      console.error('Error loading seller dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReplyToReview = async (reviewId: string) => {
    if (!replyText.trim()) return;
    setIsSubmittingReply(true);
    setActionError(null);
    try {
      const res = await api.replyToReview(reviewId, replyText.trim());
      setSellerReviews((prev) => prev.map((r) => (r.id === reviewId ? res.review : r)));
      setReplyingReviewId(null);
      setReplyText('');
      setActionSuccess('Public response posted successfully.');
      toast.success('Public response posted.');
    } catch (err: any) {
      setActionError(err.message || 'Failed to post reply.');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleReportReview = async (reviewId: string) => {
    if (!reportingReason.trim()) return;
    setIsSubmittingReport(true);
    setActionError(null);
    try {
      await api.reportReview(reviewId, reportingReason.trim());
      setSellerReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId ? { ...r, isReported: true, reportReason: reportingReason.trim() } : r
        )
      );
      setReportingReviewId(null);
      setReportingReason('');
      setActionSuccess('Review reported to administration for investigation.');
      toast.success('Review reported for moderation.');
    } catch (err: any) {
      setActionError(err.message || 'Failed to submit report.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleCompleteOrder = async (orderId: string) => {
    setIsCompletingOrder((prev) => ({ ...prev, [orderId]: true }));
    setActionError(null);
    try {
      const res = await api.completeSellerOrder(orderId);
      setSellerOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      const revRes = await api.getSellerReviews().catch(() => null);
      if (revRes) {
        setSellerReviews(revRes.reviews || []);
        if (revRes.stats) setRatingStats(revRes.stats);
      }
      const msg = `Order ${res.order.orderCode} confirmed as completed. Any review submitted by the customer is now verified.`;
      setActionSuccess(msg);
      toast.success(`Order ${res.order.orderCode} confirmed completed.`);
    } catch (err: any) {
      setActionError(err.message || 'Failed to confirm order completion.');
    } finally {
      setIsCompletingOrder((prev) => ({ ...prev, [orderId]: false }));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (sellerProfile?.approvalStatus === 'pending') {
      const timer = setInterval(() => {
        api
          .getSellerProfile()
          .then((prof) => {
            setSellerProfile(prof);
            if (prof.approvalStatus === 'approved') {
              loadData();
            }
          })
          .catch(() => null);
      }, 10000);
      return () => clearInterval(timer);
    }
  }, [sellerProfile?.approvalStatus]);

  useEffect(() => {
    if (sellerProfile?.autoVerificationScheduledFor && sellerProfile.approvalStatus === 'pending') {
      const updateRemaining = () => {
        const target = new Date(sellerProfile.autoVerificationScheduledFor!).getTime();
        const diff = Math.max(0, Math.floor((target - Date.now()) / 1000));
        setSecondsRemaining(diff);
        if (diff === 0) {
          setTimeout(() => {
            loadData();
          }, 2000);
        }
      };

      updateRemaining();
      const interval = setInterval(updateRemaining, 1000);
      return () => clearInterval(interval);
    } else {
      setSecondsRemaining(null);
    }
  }, [sellerProfile?.autoVerificationScheduledFor, sellerProfile?.approvalStatus]);

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    setUploadError(null);
    setUploadSuccess(null);

    const filesArray = Array.from(selectedFiles);
    const currentCount = productForm.images.length;
    if (currentCount + filesArray.length > 8) {
      setUploadError(
        `You can only have up to 8 images per product. You currently have ${currentCount} images.`
      );
      e.target.value = '';
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    for (const f of filesArray) {
      if (!allowedTypes.includes(f.type.toLowerCase())) {
        setUploadError(
          `"${f.name}" has an unsupported format. Please upload JPG, PNG, or WEBP images.`
        );
        e.target.value = '';
        return;
      }
      if (f.size > 15 * 1024 * 1024) {
        setUploadError(`"${f.name}" exceeds 15 MB limit before compression.`);
        e.target.value = '';
        return;
      }
    }

    setIsUploadingImages(true);
    setOptimizationProgress({
      current: 0,
      total: filesArray.length,
      percent: 5,
      stage: 'optimizing',
    });

    try {
      const optimizationResult = await optimizeImages(
        filesArray,
        {
          maxWidth: 1600,
          maxHeight: 1600,
          quality: 0.85,
          format: 'image/webp',
        },
        new Set(),
        (prog) => {
          setOptimizationProgress({
            current: prog.current,
            total: prog.total,
            percent: Math.min(65, Math.round((prog.current / prog.total) * 65)),
            stage: 'optimizing',
          });
        }
      );

      if (optimizationResult.optimizedFiles.length === 0) {
        if (optimizationResult.duplicatesSkipped > 0) {
          setUploadError('All selected pictures are exact duplicates of each other.');
        } else {
          setUploadError('No valid images to upload.');
        }
        return;
      }

      setOptimizationProgress({
        current: optimizationResult.optimizedFiles.length,
        total: optimizationResult.optimizedFiles.length,
        percent: 75,
        stage: 'uploading',
      });

      const res = await api.uploadProductImages(optimizationResult.optimizedFiles);
      const newUrls = res.images.map((img) => img.url);

      setProductForm((prev) => {
        const hasOnlyDefault =
          prev.images.length === 1 && prev.images[0].includes('product_sneakers_leather');
        const base = hasOnlyDefault ? [] : prev.images;
        const combined = [...base, ...newUrls];
        return {
          ...prev,
          images: combined,
          imageUrl: combined[0] || prev.imageUrl,
        };
      });

      const origSize = formatFileSize(optimizationResult.totalOriginalBytes);
      const optSize = formatFileSize(optimizationResult.totalOptimizedBytes);
      const savings = optimizationResult.overallRatio;
      const dupInfo =
        optimizationResult.duplicatesSkipped > 0
          ? ` (${optimizationResult.duplicatesSkipped} duplicate skipped)`
          : '';

      setOptimizationProgress({
        current: optimizationResult.optimizedFiles.length,
        total: optimizationResult.optimizedFiles.length,
        percent: 100,
        stage: 'completed',
        savingsText: `${origSize} → ${optSize} (${savings}% saved in WebP)`,
      });

      setUploadSuccess(
        `Optimized & uploaded ${optimizationResult.optimizedFiles.length} ${
          optimizationResult.optimizedFiles.length === 1 ? 'image' : 'images'
        } (${origSize} → ${optSize}, ${savings}% smaller in WebP)${dupInfo}`
      );
      toast.success('Product images uploaded.');
    } catch (err: any) {
      console.error('Image compression & upload error:', err);
      setUploadError(err.message || 'Image optimization/upload failed. Please try again.');
    } finally {
      setIsUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleStoreLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLogoUploadError(null);
    setLogoUploadSuccess(null);

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setLogoUploadError('Unsupported format. Please select a JPG, PNG, or WEBP image.');
      e.target.value = '';
      return;
    }

    setIsUploadingLogo(true);
    try {
      const optimized = await optimizeImage(file, {
        maxWidth: 600,
        maxHeight: 600,
        quality: 0.88,
        format: 'image/webp',
      });

      const res = await api.uploadStorePicture(optimized.file);
      const newLogoUrl = res.logoUrl;
      setProfileForm((prev) => ({ ...prev, logoUrl: newLogoUrl }));
      if (res.seller) {
        setSellerProfile(res.seller);
      } else {
        setSellerProfile((prev) => (prev ? { ...prev, logoUrl: newLogoUrl } : prev));
      }
      const savings = Math.max(
        0,
        Math.round((1 - optimized.optimizedSize / (optimized.originalSize || 1)) * 100)
      );
      setLogoUploadSuccess(
        `Store picture saved permanently! (${formatFileSize(optimized.originalSize)} → ${formatFileSize(
          optimized.optimizedSize
        )}, ${savings}% smaller)`
      );
      toast.success('Store profile picture updated.');
      refreshAuth();
    } catch (err: any) {
      setLogoUploadError(err.message || 'Failed to upload store picture');
    } finally {
      setIsUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleRemoveStoreLogo = async () => {
    if (!profileForm.logoUrl && !sellerProfile?.logoUrl) return;
    setLogoUploadError(null);
    setLogoUploadSuccess(null);
    setIsRemovingLogo(true);

    try {
      const res = await api.removeStorePicture(profileForm.logoUrl || sellerProfile?.logoUrl);
      setProfileForm((prev) => ({ ...prev, logoUrl: '' }));
      if (res.seller) {
        setSellerProfile(res.seller);
      } else {
        setSellerProfile((prev) => (prev ? { ...prev, logoUrl: undefined } : prev));
      }
      setLogoUploadSuccess('Store profile picture removed.');
      toast.success('Store profile picture removed.');
      refreshAuth();
    } catch (err: any) {
      setLogoUploadError(err.message || 'Failed to remove store picture');
    } finally {
      setIsRemovingLogo(false);
    }
  };

  const handleSetPrimaryImage = (index: number) => {
    if (index === 0 || index >= productForm.images.length) return;
    setProductForm((prev) => {
      const target = prev.images[index];
      const remainder = prev.images.filter((_, i) => i !== index);
      const reordered = [target, ...remainder];
      return {
        ...prev,
        images: reordered,
        imageUrl: target,
      };
    });
  };

  const handleMoveImage = (index: number, direction: 'left' | 'right') => {
    const targetIndex = direction === 'left' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= productForm.images.length) return;

    setProductForm((prev) => {
      const nextImages = [...prev.images];
      const temp = nextImages[index];
      nextImages[index] = nextImages[targetIndex];
      nextImages[targetIndex] = temp;
      return {
        ...prev,
        images: nextImages,
        imageUrl: nextImages[0],
      };
    });
  };

  const handleRemoveImage = (index: number) => {
    setProductForm((prev) => {
      const nextImages = prev.images.filter((_, i) => i !== index);
      return {
        ...prev,
        images: nextImages,
        imageUrl: nextImages[0] || '',
      };
    });
  };

  const handleAddManualUrl = () => {
    if (!manualUrlInput.trim()) return;
    if (productForm.images.length >= 8) {
      setUploadError('Maximum 8 images allowed per product.');
      return;
    }
    setProductForm((prev) => {
      const hasOnlyDefault =
        prev.images.length === 1 && prev.images[0].includes('product_sneakers_leather');
      const base = hasOnlyDefault ? [] : prev.images;
      const combined = [...base, manualUrlInput.trim()];
      return {
        ...prev,
        images: combined,
        imageUrl: combined[0] || prev.imageUrl,
      };
    });
    setManualUrlInput('');
    setShowManualUrlInput(false);
  };

  const handleOpenAdd = () => {
    setActionError(null);
    setUploadError(null);
    setUploadSuccess(null);
    const defaultImg = '/src/assets/images/product_sneakers_leather_1793290988558.jpg';
    setProductForm({
      name: '',
      categoryId: categories[0]?.id || '',
      description: '',
      price: '',
      previousPrice: '',
      stockQuantity: '10',
      availabilityStatus: 'in_stock',
      isFeatured: false,
      imageUrl: defaultImg,
      images: [defaultImg],
      useStoreLocation: true,
      country: 'Nigeria',
      state: sellerProfile?.state || '',
      city: sellerProfile?.city || '',
      lga: sellerProfile?.lga || '',
      pickupLocation: sellerProfile?.pickupAddress || sellerProfile?.location || '',
      latitude: null,
      longitude: null,
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    setActionError(null);
    setUploadError(null);
    setUploadSuccess(null);
    setEditingProduct(p);
    const hasCustomLocation =
      !!(p.state && p.state !== sellerProfile?.state) ||
      !!(p.city && p.city !== sellerProfile?.city) ||
      !!p.pickupLocation;
    const existingImages =
      Array.isArray(p.images) && p.images.length > 0
        ? p.images
        : p.imageUrl
        ? [p.imageUrl]
        : [];

    setProductForm({
      name: p.name,
      categoryId: p.categoryId,
      description: p.description,
      price: p.price.toString(),
      previousPrice: p.previousPrice ? p.previousPrice.toString() : '',
      stockQuantity: p.stockQuantity.toString(),
      availabilityStatus: (p.availabilityStatus as any) || 'in_stock',
      isFeatured: !!p.isFeatured,
      imageUrl: p.imageUrl || existingImages[0] || '',
      images: existingImages,
      useStoreLocation: !hasCustomLocation,
      country: p.country || 'Nigeria',
      state: p.state || sellerProfile?.state || '',
      city: p.city || sellerProfile?.city || '',
      lga: p.lga || sellerProfile?.lga || '',
      pickupLocation: p.pickupLocation || '',
      latitude: p.latitude ?? null,
      longitude: p.longitude ?? null,
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);

    try {
      const primaryImage =
        productForm.images[0] ||
        productForm.imageUrl ||
        '/src/assets/images/product_sneakers_leather_1793290988558.jpg';
      const payload: Partial<Product> = {
        name: productForm.name,
        categoryId: productForm.categoryId,
        description: productForm.description,
        price: parseFloat(productForm.price),
        previousPrice: productForm.previousPrice ? parseFloat(productForm.previousPrice) : null,
        stockQuantity: parseInt(productForm.stockQuantity, 10),
        availabilityStatus: productForm.availabilityStatus,
        isFeatured: productForm.isFeatured,
        imageUrl: primaryImage,
        images: productForm.images.length > 0 ? productForm.images : [primaryImage],
      };

      if (!productForm.useStoreLocation) {
        payload.country = productForm.country || 'Nigeria';
        payload.state = productForm.state || undefined;
        payload.city = productForm.city || undefined;
        payload.lga = productForm.lga || undefined;
        payload.pickupLocation = productForm.pickupLocation || undefined;
        payload.latitude = productForm.latitude ?? undefined;
        payload.longitude = productForm.longitude ?? undefined;
      } else {
        payload.country = sellerProfile?.country || 'Nigeria';
        payload.state = sellerProfile?.state;
        payload.city = sellerProfile?.city;
        payload.lga = sellerProfile?.lga;
        payload.pickupLocation = sellerProfile?.pickupAddress || sellerProfile?.location;
        payload.latitude = sellerProfile?.latitude;
        payload.longitude = sellerProfile?.longitude;
      }

      if (editingProduct) {
        await api.updateProduct(editingProduct.id, payload);
        setActionSuccess('Product updated successfully');
        toast.success('Product updated.');
        setEditingProduct(null);
      } else {
        await api.createProduct(payload);
        setActionSuccess('Product listing created successfully');
        toast.success('Product listing published.');
        setIsAddModalOpen(false);
      }
      loadData();
    } catch (err: any) {
      setActionError(err.message || 'Operation failed');
    }
  };

  const handleToggleFeatured = async (product: Product) => {
    try {
      const nextVal = !product.isFeatured;
      await api.toggleProductFeature(product.id);
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, isFeatured: nextVal } : p))
      );
      const msg = nextVal
        ? `"${product.name}" highlighted as Featured Product`
        : `"${product.name}" removed from Featured`;
      setActionSuccess(msg);
      toast.success(msg);
    } catch (err: any) {
      setActionError(err.message || 'Failed to toggle featured status');
    }
  };

  const handleCycleStockStatus = async (product: Product) => {
    try {
      const order: ('in_stock' | 'limited_stock' | 'out_of_stock')[] = [
        'in_stock',
        'limited_stock',
        'out_of_stock',
      ];
      const curIndex = order.indexOf((product.availabilityStatus as any) || 'in_stock');
      const nextStatus = order[(curIndex + 1) % order.length];
      const nextStock =
        nextStatus === 'out_of_stock'
          ? 0
          : nextStatus === 'limited_stock'
          ? Math.min(product.stockQuantity > 0 ? product.stockQuantity : 3, 5)
          : product.stockQuantity > 0
          ? product.stockQuantity
          : 10;

      await api.updateProduct(product.id, {
        availabilityStatus: nextStatus,
        stockQuantity: nextStock,
      });
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? { ...p, availabilityStatus: nextStatus, stockQuantity: nextStock }
            : p
        )
      );
      toast.success(`Updated stock status for "${product.name}".`);
    } catch (err: any) {
      setActionError(err.message || 'Failed to update stock');
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAnnouncement(true);
    setActionError(null);
    try {
      await api.updateStoreAnnouncement(announcementText.trim());
      if (sellerProfile) {
        setSellerProfile({ ...sellerProfile, announcement: announcementText.trim() });
      }
      setActionSuccess('Store announcement updated and visible on your public storefront!');
      toast.success('Store announcement saved.');
    } catch (err: any) {
      setActionError(err.message || 'Failed to update store announcement');
    } finally {
      setIsSavingAnnouncement(false);
    }
  };

  const handleDeleteProduct = (p: Product) => {
    setActionError(null);
    setProductToDelete(p);
  };

  const executeDeleteProduct = async (id: string) => {
    setIsDeletingProduct(true);
    setActionError(null);

    try {
      await api.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setActionSuccess('Product permanently deleted.');
      toast.success('Product permanently deleted.');
      setProductToDelete(null);
      if (editingProduct?.id === id) {
        setEditingProduct(null);
        setIsAddModalOpen(false);
      }
      window.dispatchEvent(new CustomEvent('vendora-product-deleted', { detail: { id } }));
      try {
        localStorage.setItem(
          'vendora_last_deleted_product',
          JSON.stringify({ id, timestamp: Date.now() })
        );
      } catch {
        // Ignore local storage error if restricted
      }
      await loadData();
    } catch (err: any) {
      console.error('Delete product error:', err);
      setActionError(err.message || 'Failed to delete product');
    } finally {
      setIsDeletingProduct(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);

    const normalized = normalizeWhatsappNumber(profileForm.whatsappNumber);
    if (!isValidWhatsappNumber(normalized)) {
      setActionError('Please enter a valid WhatsApp phone number');
      return;
    }

    try {
      const locationText = profileForm.city
        ? `${profileForm.city}, ${profileForm.state}`
        : profileForm.state || profileForm.location || 'Nigeria';
      const updated = await api.updateSellerProfile({
        shopName: profileForm.shopName,
        description: profileForm.description,
        whatsappNumber: normalized,
        logoUrl: profileForm.logoUrl,
        country: profileForm.country || 'Nigeria',
        state: profileForm.state || undefined,
        city: profileForm.city || undefined,
        lga: profileForm.lga || undefined,
        location: locationText,
        pickupAddress: profileForm.pickupAddress || undefined,
        latitude: profileForm.latitude,
        longitude: profileForm.longitude,
      });
      setSellerProfile(updated);
      setIsProfileModalOpen(false);
      setActionSuccess('Shop profile and location settings updated successfully');
      toast.success('Store settings updated.');
      refreshAuth();
    } catch (err: any) {
      setActionError(err.message || 'Failed to update profile');
    }
  };

  const isEmailVerified = true;
  const isPending = sellerProfile?.approvalStatus === 'pending';
  const isSuspended = sellerProfile?.approvalStatus === 'suspended';
  const isApproved = sellerProfile?.approvalStatus === 'approved';
  const isAutoVerified = sellerProfile?.verificationMethod === 'automatic';

  const formatCountdown = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}m ${remainingSecs < 10 ? '0' : ''}${remainingSecs}s`;
  };

  const activeCount = products.filter(
    (p) => p.availabilityStatus === 'in_stock' && p.stockQuantity > 0
  ).length;
  const pendingOrdersCount = sellerOrders.filter((o) => o.status === 'pending_delivery').length;

  return (
    <div className="bg-[#F8F8F6] min-h-[calc(100vh-4.5rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">
        {/* Top Header */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E5E4DF]"
        >
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsProfileModalOpen(true)}
              title="Manage store profile picture"
              className="relative group shrink-0 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#0B6B50]"
            >
              <StoreAvatar
                src={sellerProfile?.logoUrl}
                alt={sellerProfile?.shopName || 'Store Profile'}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#141519] text-white flex items-center justify-center overflow-hidden border border-[#E5E4DF] shadow-xs"
                iconClassName="w-7 h-7 text-white/75"
              />
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white border border-[#E5E4DF] shadow-xs flex items-center justify-center text-[#141519] group-hover:text-[#0B6B50] group-hover:border-[#0B6B50] transition-colors">
                <Camera className="w-3 h-3" />
              </span>
            </button>

            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141519]">
                  {sellerProfile?.shopName || 'Seller Dashboard'}
                </h1>
                {isApproved && (
                  <Badge variant="emerald" className="gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{isAutoVerified ? 'Automatically Verified' : 'Owner Approved'}</span>
                  </Badge>
                )}
                {isPending && isEmailVerified && (
                  <Badge variant="support" className="gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Automated Verification Queued</span>
                  </Badge>
                )}
                {!isEmailVerified && (
                  <Badge variant="amber" className="gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email Verification Required</span>
                  </Badge>
                )}
                {isSuspended && (
                  <Badge variant="destructive" className="gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Suspended</span>
                  </Badge>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#575B66]">
                Signed in as <span className="font-semibold text-[#141519]">{user?.email}</span> · WhatsApp:{' '}
                <span className="font-mono font-medium text-[#141519]">
                  +{sellerProfile?.whatsappNumber}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {sellerProfile?.slug && isApproved && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => navigate(`/shops/${sellerProfile.slug}`)}
              >
                <span>View Public Storefront</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate('/support')}
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#0066FF]" />
              <span>Support</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsProfileModalOpen(true)}
            >
              Shop Settings
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={logout}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              Sign Out
            </Button>
          </div>
        </motion.div>

        {/* Inline Feedback Banners */}
        {actionSuccess && (
          <div className="p-4 rounded-xl bg-[#EBF7F2] border border-[#CBEAD9] text-[#0B6B50] text-xs sm:text-sm flex items-center justify-between gap-3 font-medium">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionSuccess(null)}
              className="cursor-pointer text-[#0B6B50] hover:text-[#095741]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {actionError && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-center justify-between gap-3 font-medium">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="cursor-pointer text-rose-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Automated Verification in Progress Banner */}
        {isEmailVerified && isPending && (
          <Card className="p-5 bg-[#EFF6FF] border-[#BFDBFE] text-[#1E3A8A] space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#DBEAFE] text-[#0066FF] flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-4 h-4" />
              </div>
              <div className="text-xs space-y-1.5 flex-1">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="font-display font-bold text-sm text-[#1E2433]">
                    Automated Seller Verification in Progress
                  </h3>
                  {secondsRemaining !== null && secondsRemaining > 0 && (
                    <span className="font-mono text-xs font-bold bg-white text-[#0066FF] px-2.5 py-1 rounded-lg border border-[#BFDBFE] tabular-nums">
                      Est. Completion: {formatCountdown(secondsRemaining)}
                    </span>
                  )}
                </div>
                <p className="text-[#1E3A8A] leading-relaxed">
                  Your Google credentials have been confirmed. The marketplace automated verification process is queued to complete after a scheduled validation delay. Once elapsed, your status changes automatically to{' '}
                  <strong>Automatically Verified</strong> and you can publish products to buyers.
                </p>
                <p className="text-[11px] text-[#1E3A8A]/80 italic">
                  Notice: This is an automated system validation window. Business legitimacy or legal identity is not independently audited during automated registration.
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Corrections requested banner */}
        {sellerProfile?.approvalStatus === 'corrections_requested' && (
          <Card className="p-4 sm:p-5 bg-amber-50 border-amber-300 text-amber-950 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs space-y-2 flex-1">
              <h4 className="font-bold text-sm text-amber-950">
                Action Required: Corrections Requested by Administration
              </h4>
              <p className="text-amber-900 leading-relaxed">
                Marketplace administration reviewed your application and requested the following clarification:
              </p>
              <div className="bg-white/90 p-3 rounded-xl border border-amber-200 font-medium text-amber-950">
                &ldquo;
                {sellerProfile?.statusNotes ||
                  'Please review your shop description and WhatsApp contact number.'}
                &rdquo;
              </div>
              <Button
                type="button"
                variant="amber"
                size="sm"
                onClick={() => setIsProfileModalOpen(true)}
              >
                Update Shop Details &amp; Resubmit Application
              </Button>
            </div>
          </Card>
        )}

        {/* Store Operating Location Bar */}
        <Card className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#F2F1ED] text-[#141519] flex items-center justify-center shrink-0 border border-[#E5E4DF]">
              <MapPin className="w-5 h-5 text-[#0B6B50]" />
            </div>
            <div>
              <div className="font-bold text-[#141519] text-xs sm:text-sm flex items-center gap-2 flex-wrap">
                <span>Store Operating Location</span>
                {sellerProfile?.latitude && sellerProfile?.longitude ? (
                  <Badge variant="emerald" className="font-mono text-[10px] gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0B6B50]" />
                    <span>
                      Coordinates ({sellerProfile.latitude.toFixed(2)}, {sellerProfile.longitude.toFixed(2)})
                    </span>
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-[10px]">
                    Regional Matching
                  </Badge>
                )}
              </div>
              <p className="text-xs text-[#575B66] mt-1">
                {[
                  sellerProfile?.pickupAddress,
                  sellerProfile?.lga ? `${sellerProfile.lga} LGA` : null,
                  sellerProfile?.city,
                  sellerProfile?.state,
                  sellerProfile?.country || 'Nigeria',
                ]
                  .filter(Boolean)
                  .join(', ') ||
                  sellerProfile?.location ||
                  'Store location not configured yet'}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setIsProfileModalOpen(true)}
            className="self-start sm:self-auto shrink-0"
          >
            Update Location
          </Button>
        </Card>

        {/* Summary KPI Cards */}
        {isLoading && products.length === 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5">
              <div className="flex items-center justify-between text-[#575B66] mb-2">
                <span className="text-xs font-semibold">Total Products</span>
                <Package className="w-4 h-4 text-[#8A8F99]" />
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-[#141519] tabular-nums">
                {products.length}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between text-[#575B66] mb-2">
                <span className="text-xs font-semibold">Active In-Stock</span>
                <Layers className="w-4 h-4 text-[#0B6B50]" />
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-[#0B6B50] tabular-nums">
                {activeCount}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between text-[#575B66] mb-2">
                <span className="text-xs font-semibold">Store Rating</span>
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-amber-600 flex items-baseline gap-1.5 tabular-nums">
                {ratingStats?.totalReviews && ratingStats.totalReviews > 0 ? (
                  <>
                    <span>{ratingStats.averageRating.toFixed(1)}</span>
                    <span className="text-xs font-sans font-normal text-[#575B66]">
                      ({ratingStats.totalReviews} reviews)
                    </span>
                  </>
                ) : (
                  <span className="text-sm font-sans font-semibold text-[#8A8F99]">
                    No reviews yet
                  </span>
                )}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between text-[#575B66] mb-2">
                <span className="text-xs font-semibold">Customer Orders</span>
                <ShoppingCart className="w-4 h-4 text-[#0066FF]" />
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-[#0066FF] flex items-baseline gap-1.5 tabular-nums">
                <span>{sellerOrders.length}</span>
                <span className="text-xs font-sans font-normal text-[#575B66]">
                  ({sellerOrders.filter((o) => o.status === 'completed_delivered').length} verified)
                </span>
              </div>
            </Card>
          </div>
        )}

        {/* Main Workspace Tabs */}
        <Tabs
          value={dashboardTab}
          onValueChange={(v) => setDashboardTab(v as any)}
          className="space-y-6"
        >
          <div className="overflow-x-auto pb-1">
            <TabsList className="bg-[#EFEEE9] border border-[#E5E4DF] p-1 rounded-xl">
              <TabsTrigger value="products" className="gap-2 cursor-pointer">
                <Package className="w-3.5 h-3.5 text-[#0B6B50]" />
                <span>Product Catalog ({products.length})</span>
              </TabsTrigger>
              <TabsTrigger value="analytics" className="gap-2 cursor-pointer">
                <BarChart2 className="w-3.5 h-3.5 text-[#0B6B50]" />
                <span>Store Analytics</span>
              </TabsTrigger>
              <TabsTrigger value="announcements" className="gap-2 cursor-pointer">
                <Megaphone className="w-3.5 h-3.5 text-amber-600" />
                <span>Store Announcements</span>
                {announcementText.trim() && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                )}
              </TabsTrigger>
              <TabsTrigger value="orders" className="gap-2 cursor-pointer">
                <ShoppingCart className="w-3.5 h-3.5 text-[#0B6B50]" />
                <span>Customer Orders ({sellerOrders.length})</span>
                {pendingOrdersCount > 0 && (
                  <Badge variant="amber" className="px-1.5 py-0 text-[10px]">
                    {pendingOrdersCount} pending
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="reviews" className="gap-2 cursor-pointer">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>Ratings &amp; Reviews ({sellerReviews.length})</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* TAB 1: Product Listings Management */}
          <TabsContent value="products" className="mt-0">
            <Card className="overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-[#E5E4DF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#141519]">
                    Your Product Listings
                  </h2>
                  <p className="text-xs text-[#575B66] mt-0.5">
                    Items listed here generate buyer WhatsApp checkout messages with your normalized phone number.
                  </p>
                </div>

                <Button
                  type="button"
                  variant={isApproved ? 'emerald' : 'secondary'}
                  onClick={handleOpenAdd}
                  disabled={!isApproved}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Product</span>
                </Button>
              </div>

              {!isApproved && (
                <div className="p-4 bg-[#F8F8F6] text-[#575B66] text-xs border-b border-[#E5E4DF] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Product creation is currently locked while your account completes verification. Once verified, product creation activates immediately.
                  </span>
                </div>
              )}

              {products.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <Package className="w-10 h-10 text-[#8A8F99] mx-auto" />
                  <h3 className="font-display text-sm font-bold text-[#141519]">
                    No products listed yet
                  </h3>
                  <p className="text-xs text-[#575B66] max-w-sm mx-auto">
                    {isApproved
                      ? 'Create your first product listing to start receiving buyer WhatsApp inquiries.'
                      : 'Your product listings will be ready to add once automated verification completes.'}
                  </p>
                  {isApproved && (
                    <Button type="button" size="sm" onClick={handleOpenAdd}>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Your First Item</span>
                    </Button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8F8F6] text-[#575B66] font-semibold border-b border-[#E5E4DF]">
                      <tr>
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Price &amp; Discount</th>
                        <th className="py-3 px-4">Stock</th>
                        <th className="py-3 px-4">Availability</th>
                        <th className="py-3 px-4">Featured</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E4DF]">
                      {products.map((p) => {
                        const discountPct =
                          p.previousPrice && p.previousPrice > p.price
                            ? Math.round(((p.previousPrice - p.price) / p.previousPrice) * 100)
                            : 0;

                        return (
                          <tr key={p.id} className="hover:bg-[#F8F8F6] transition-colors">
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <img
                                  src={p.imageUrl}
                                  alt={p.name}
                                  className="w-12 h-12 object-cover rounded-xl bg-[#F2F1ED] shrink-0 border border-[#E5E4DF]"
                                />
                                <div>
                                  <span className="font-semibold text-[#141519] block">
                                    {p.name}
                                  </span>
                                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                    <span className="text-[11px] text-[#575B66]">
                                      {categories.find((c) => c.id === p.categoryId)?.name || 'General'}
                                    </span>
                                    <span className="text-[#D4D2CB]">·</span>
                                    <span className="text-[10px] text-[#575B66] bg-[#F2F1ED] px-1.5 py-0.5 rounded flex items-center gap-1">
                                      <MapPin className="w-2.5 h-2.5 text-[#0B6B50]" />
                                      {p.city
                                        ? `${p.city}, ${p.state || ''}`
                                        : p.state ||
                                          sellerProfile?.city ||
                                          sellerProfile?.state ||
                                          'Store Location'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-mono font-bold text-[#141519] tabular-nums">
                                {formatCurrency(p.price)}
                              </div>
                              {discountPct > 0 && (
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="text-[10px] text-[#8A8F99] line-through font-mono">
                                    {formatCurrency(p.previousPrice!)}
                                  </span>
                                  <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
                                    -{discountPct}%
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-mono text-[#141519] tabular-nums">
                                {p.stockQuantity} units
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <button
                                type="button"
                                onClick={() => handleCycleStockStatus(p)}
                                title="Click to cycle between Available, Limited Stock, Out of Stock"
                                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                                  p.availabilityStatus === 'out_of_stock' || p.stockQuantity <= 0
                                    ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                    : p.availabilityStatus === 'limited_stock'
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                    : 'bg-[#EBF7F2] text-[#0B6B50] border border-[#CBEAD9]'
                                }`}
                              >
                                {p.availabilityStatus === 'out_of_stock' || p.stockQuantity <= 0
                                  ? 'Out of Stock'
                                  : p.availabilityStatus === 'limited_stock'
                                  ? 'Limited Stock'
                                  : 'In Stock'}
                              </button>
                            </td>
                            <td className="py-3.5 px-4">
                              <button
                                type="button"
                                onClick={() => handleToggleFeatured(p)}
                                title={
                                  p.isFeatured
                                    ? 'Remove from featured store products'
                                    : 'Highlight as featured in store'
                                }
                                className={`px-2 py-1 rounded-lg border flex items-center gap-1 text-xs font-semibold cursor-pointer transition-colors ${
                                  p.isFeatured
                                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                                    : 'bg-[#F8F8F6] border-[#E5E4DF] text-[#575B66] hover:text-[#141519]'
                                }`}
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    p.isFeatured
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-[#8A8F99]'
                                  }`}
                                />
                                <span className="text-[10px]">
                                  {p.isFeatured ? 'Featured' : 'Regular'}
                                </span>
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => handleOpenEdit(p)}
                                  title="Edit product"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => handleDeleteProduct(p)}
                                  title="Delete product"
                                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </TabsContent>

          {/* TAB 2: Store Analytics */}
          <TabsContent value="analytics" className="mt-0 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="p-5">
                <div className="flex items-center justify-between text-[#575B66] mb-2">
                  <span className="text-xs font-semibold">Total Product Views</span>
                  <Eye className="w-4 h-4 text-[#0B6B50]" />
                </div>
                <div className="font-mono text-3xl font-bold text-[#141519] tabular-nums">
                  {storeAnalytics?.productViews ?? 0}
                </div>
                <p className="text-[11px] text-[#575B66] mt-1">
                  Customer views across all your listed goods
                </p>
              </Card>

              <Card className="p-5">
                <div className="flex items-center justify-between text-[#575B66] mb-2">
                  <span className="text-xs font-semibold">Storefront Visits</span>
                  <Store className="w-4 h-4 text-[#0066FF]" />
                </div>
                <div className="font-mono text-3xl font-bold text-[#141519] tabular-nums">
                  {storeAnalytics?.storeVisits ?? 0}
                </div>
                <p className="text-[11px] text-[#575B66] mt-1">
                  Direct visits to your public seller profile
                </p>
              </Card>

              <Card className="p-5">
                <div className="flex items-center justify-between text-[#575B66] mb-2">
                  <span className="text-xs font-semibold">WhatsApp Inquiries</span>
                  <MessageSquare className="w-4 h-4 text-[#0B6B50]" />
                </div>
                <div className="font-mono text-3xl font-bold text-[#0B6B50] tabular-nums">
                  {storeAnalytics?.whatsappClicks ?? 0}
                </div>
                <p className="text-[11px] text-[#575B66] mt-1">
                  Direct WhatsApp inquiry button clicks
                </p>
              </Card>
            </div>

            <Card className="overflow-hidden">
              <div className="p-5 border-b border-[#E5E4DF]">
                <h3 className="font-display text-sm font-bold text-[#141519]">
                  Top Viewed Products
                </h3>
                <p className="text-xs text-[#575B66] mt-0.5">
                  Products with highest customer engagement
                </p>
              </div>

              {storeAnalytics?.topProducts && storeAnalytics.topProducts.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8F8F6] text-[#575B66] font-semibold border-b border-[#E5E4DF]">
                      <tr>
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Price</th>
                        <th className="py-3 px-4 text-right">Views</th>
                        <th className="py-3 px-4 text-right">WhatsApp Clicks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E4DF]">
                      {storeAnalytics.topProducts.map((p) => (
                        <tr key={p.id} className="hover:bg-[#F8F8F6]">
                          <td className="py-3.5 px-4 font-semibold text-[#141519]">{p.name}</td>
                          <td className="py-3.5 px-4 font-mono tabular-nums">
                            {formatCurrency(p.price)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-[#141519] tabular-nums">
                            {p.views ?? 0}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-[#0B6B50] tabular-nums">
                            {p.whatsappClicks ?? 0}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-[#575B66]">
                  No view data recorded yet. Analytics will populate as buyers browse your catalog.
                </div>
              )}
            </Card>
          </TabsContent>

          {/* TAB 3: Store Announcements */}
          <TabsContent value="announcements" className="mt-0">
            <Card className="p-6 space-y-6">
              <div>
                <h2 className="font-display text-base font-bold text-[#141519]">
                  Store Profile Announcements
                </h2>
                <p className="text-xs text-[#575B66] mt-1">
                  Publish news, holiday discounts, delivery schedule updates, or special promotions directly on your public storefront.
                </p>
              </div>

              <form onSubmit={handleSaveAnnouncement} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Announcement Message</Label>
                  <Textarea
                    rows={4}
                    maxLength={300}
                    value={announcementText}
                    onChange={(e) => setAnnouncementText(e.target.value)}
                    placeholder="e.g. Free delivery on orders above ₦50,000 this weekend across Lagos and Abuja! Chat us to confirm your specs."
                  />
                  <div className="flex justify-between items-center text-[11px] text-[#8A8F99]">
                    <span>Displays prominently at the top of your public storefront</span>
                    <span className="font-mono tabular-nums">{announcementText.length}/300 characters</span>
                  </div>
                </div>

                {announcementText.trim() && (
                  <div className="space-y-1.5 pt-2">
                    <span className="text-[11px] font-bold text-[#575B66] uppercase tracking-wider block">
                      Customer View Preview
                    </span>
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                        <Megaphone className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <h4 className="text-[11px] font-bold text-amber-950 uppercase tracking-wider">
                          Store Announcement
                        </h4>
                        <p className="text-xs sm:text-sm text-[#141519] font-medium mt-0.5 leading-relaxed">
                          {announcementText}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <Button type="submit" disabled={isSavingAnnouncement}>
                    <Megaphone className="w-3.5 h-3.5" />
                    <span>
                      {isSavingAnnouncement ? 'Saving Announcement...' : 'Publish Announcement'}
                    </span>
                  </Button>

                  {announcementText && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setAnnouncementText('')}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </form>
            </Card>
          </TabsContent>

          {/* TAB 4: Customer Orders & Verifications */}
          <TabsContent value="orders" className="mt-0">
            <Card className="overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-[#E5E4DF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-base font-bold text-[#141519]">
                      Customer Orders &amp; Verifications
                    </h2>
                    <Badge variant="secondary">
                      {sellerOrders.length} {sellerOrders.length === 1 ? 'order' : 'orders'}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#575B66] mt-1">
                    When customers initiate WhatsApp checkout, an official order code is registered. Mark orders as &ldquo;Completed &amp; Delivered&rdquo; to confirm real transactions and verify buyer reviews.
                  </p>
                </div>
              </div>

              {sellerOrders.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <ShoppingCart className="w-10 h-10 text-[#8A8F99] mx-auto" />
                  <h3 className="font-display text-sm font-bold text-[#141519]">
                    No customer orders recorded yet
                  </h3>
                  <p className="text-xs text-[#575B66] max-w-sm mx-auto">
                    When shoppers tap &ldquo;Order on WhatsApp&rdquo; for your products, their order references appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8F8F6] text-[#575B66] border-b border-[#E5E4DF]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Order Reference</th>
                        <th className="py-3 px-4 font-semibold">Customer Details</th>
                        <th className="py-3 px-4 font-semibold">Ordered Products</th>
                        <th className="py-3 px-4 font-semibold">Total Amount</th>
                        <th className="py-3 px-4 font-semibold">Delivery Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Verification Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E4DF]">
                      {sellerOrders.map((ord) => {
                        const dateFormatted = ord.createdAt
                          ? new Date(ord.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : 'Recent';

                        const isOrderPending = ord.status === 'pending_delivery';

                        return (
                          <tr key={ord.id} className="hover:bg-[#F8F8F6] transition-colors">
                            <td className="py-3.5 px-4 font-mono font-bold text-[#141519] select-all">
                              {ord.orderCode}
                              <span className="block text-[11px] font-normal text-[#8A8F99] font-sans mt-0.5">
                                {dateFormatted}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-bold text-[#141519] block">
                                {ord.customerName}
                              </span>
                              {ord.customerPhone && (
                                <span className="text-[11px] font-mono text-[#575B66] block">
                                  {ord.customerPhone}
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="space-y-1 max-w-xs">
                                {ord.items.map((item, idx) => (
                                  <div key={idx} className="text-[#575B66] text-[11px]">
                                    <span className="font-semibold text-[#141519]">
                                      {item.quantity}×
                                    </span>{' '}
                                    <span>{item.name}</span>{' '}
                                    <span className="text-[#8A8F99] font-mono">
                                      ({formatCurrency(item.price)})
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-mono font-bold text-[#141519] tabular-nums">
                              {formatCurrency(ord.totalAmount)}
                            </td>
                            <td className="py-3.5 px-4">
                              {isOrderPending ? (
                                <Badge variant="amber" className="gap-1">
                                  <Clock className="w-3 h-3" />
                                  <span>Pending Delivery</span>
                                </Badge>
                              ) : (
                                <Badge variant="emerald" className="gap-1">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Completed &amp; Delivered</span>
                                </Badge>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              {isOrderPending ? (
                                <Button
                                  type="button"
                                  variant="emerald"
                                  size="sm"
                                  disabled={isCompletingOrder[ord.id]}
                                  onClick={() => handleCompleteOrder(ord.id)}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>
                                    {isCompletingOrder[ord.id]
                                      ? 'Confirming...'
                                      : 'Confirm Delivery'}
                                  </span>
                                </Button>
                              ) : (
                                <span className="text-[11px] text-[#8A8F99] font-medium italic">
                                  Verified Order
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </TabsContent>

          {/* TAB 5: Ratings & Reviews Management */}
          <TabsContent value="reviews" className="mt-0 space-y-6">
            <Card className="p-6 sm:p-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div className="text-center md:text-left space-y-1.5 border-b md:border-b-0 md:border-r border-[#E5E4DF] pb-6 md:pb-0 md:pr-6">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#8A8F99]">
                    Store Average Rating
                  </span>
                  {ratingStats?.totalReviews &&
                  ratingStats.totalReviews > 0 &&
                  ratingStats.averageRating ? (
                    <>
                      <div className="flex items-baseline justify-center md:justify-start gap-2">
                        <span className="font-mono text-4xl font-bold text-[#141519] tabular-nums">
                          {ratingStats.averageRating.toFixed(1)}
                        </span>
                        <span className="text-sm text-[#8A8F99] font-bold">/ 5.0</span>
                      </div>
                      <div className="flex items-center justify-center md:justify-start gap-1 text-amber-400">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= Math.round(ratingStats.averageRating)
                                ? 'fill-amber-400 text-amber-400'
                                : 'fill-[#E5E4DF] text-[#E5E4DF]'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-[#575B66]">
                        Total Reviews:{' '}
                        <strong className="text-[#141519]">{ratingStats.totalReviews}</strong>
                      </p>
                    </>
                  ) : (
                    <div className="py-2">
                      <p className="text-sm font-bold text-[#141519]">No customer reviews yet</p>
                      <p className="text-xs text-[#8A8F99] mt-0.5">
                        Ratings will appear once buyers submit verified reviews.
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 border-b md:border-b-0 md:border-r border-[#E5E4DF] pb-6 md:pb-0 md:pr-6">
                  <span className="text-xs font-bold text-[#141519] block mb-1">
                    Rating Breakdown
                  </span>
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = ratingStats?.ratingBreakdown?.[star] || 0;
                    const total = ratingStats?.totalReviews || 0;
                    const pct = total > 0 ? (count / total) * 100 : 0;
                    return (
                      <div key={star} className="flex items-center gap-2 text-xs">
                        <span className="w-10 text-[#575B66] flex items-center gap-1 shrink-0 font-medium">
                          <span>{star}</span>
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        </span>
                        <div className="flex-1 h-1.5 bg-[#EFEEE9] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 text-right font-mono text-[11px] text-[#8A8F99] tabular-nums">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2 text-xs">
                  <span className="text-xs font-bold text-[#141519] block">
                    Performance Metrics
                  </span>
                  <div className="flex justify-between items-center py-1 border-b border-[#E5E4DF]">
                    <span className="text-[#575B66]">Communication:</span>
                    <span className="font-bold text-[#141519] font-mono tabular-nums">
                      {ratingStats?.aspectAverages?.communication
                        ? ratingStats.aspectAverages.communication.toFixed(1)
                        : '5.0'}{' '}
                      / 5.0
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-[#E5E4DF]">
                    <span className="text-[#575B66]">Customer Service:</span>
                    <span className="font-bold text-[#141519] font-mono tabular-nums">
                      {ratingStats?.aspectAverages?.service
                        ? ratingStats.aspectAverages.service.toFixed(1)
                        : '5.0'}{' '}
                      / 5.0
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-[#575B66]">Product Accuracy:</span>
                    <span className="font-bold text-[#141519] font-mono tabular-nums">
                      {ratingStats?.aspectAverages?.accuracy
                        ? ratingStats.aspectAverages.accuracy.toFixed(1)
                        : '5.0'}{' '}
                      / 5.0
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#E5E4DF] flex items-start gap-2.5 text-xs text-[#575B66] bg-[#F8F8F6] p-3.5 rounded-xl">
                <ShieldCheck className="w-4 h-4 text-[#0B6B50] shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#141519]">Marketplace Policy:</strong> Merchants cannot delete or manipulate customer ratings directly. You can publish official replies to address feedback publicly or report abusive reviews for moderation.
                </p>
              </div>
            </Card>

            <div className="space-y-4">
              <h3 className="font-display text-sm font-bold text-[#141519]">
                Customer Feedback ({sellerReviews.length})
              </h3>

              {sellerReviews.length === 0 ? (
                <Card className="p-12 text-center space-y-3">
                  <MessageSquare className="w-10 h-10 text-[#8A8F99] mx-auto" />
                  <h4 className="font-display text-sm font-bold text-[#141519]">
                    No reviews received yet
                  </h4>
                  <p className="text-xs text-[#575B66] max-w-sm mx-auto">
                    Encourage buyers to review your store using their Order Reference Code once orders are delivered.
                  </p>
                </Card>
              ) : (
                sellerReviews.map((rev) => {
                  const dateStr = rev.createdAt
                    ? new Date(rev.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'Recent';

                  return (
                    <Card key={rev.id} className="p-5 sm:p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-[#F2F1ED] text-[#141519] font-bold text-xs flex items-center justify-center uppercase border border-[#E5E4DF]">
                            {rev.customerName.slice(0, 2)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-[#141519]">
                                {rev.customerName}
                              </span>
                              {rev.isVerifiedPurchase ? (
                                <Badge variant="emerald" className="text-[10px] gap-1">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Verified Purchase</span>
                                </Badge>
                              ) : (
                                <Badge variant="amber" className="text-[10px] gap-1">
                                  <Clock className="w-3 h-3" />
                                  <span>Pending Order Confirmation</span>
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-[#8A8F99] mt-0.5">
                              <span>{dateStr}</span>
                              {rev.orderCode && (
                                <>
                                  <span>·</span>
                                  <span className="font-mono text-[#575B66]">
                                    Ref: {rev.orderCode}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1 text-amber-400">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-4 h-4 ${
                                  s <= rev.rating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'fill-[#E5E4DF] text-[#E5E4DF]'
                                }`}
                              />
                            ))}
                          </div>

                          {!rev.isReported ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => {
                                setReportingReviewId(rev.id);
                                setReportingReason('');
                              }}
                              className="text-[#8A8F99] hover:text-rose-600 hover:bg-rose-50"
                              title="Report abusive or fraudulent review for admin moderation"
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </Button>
                          ) : (
                            <Badge variant="destructive" className="text-[10px]">
                              Reported to Admin
                            </Badge>
                          )}
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-[#141519] leading-relaxed whitespace-pre-line">
                        {rev.comment}
                      </p>

                      {(rev.communicationRating || rev.serviceRating || rev.accuracyRating) && (
                        <div className="flex flex-wrap gap-2 text-[11px] text-[#575B66]">
                          {rev.communicationRating && (
                            <span className="bg-[#F8F8F6] px-2.5 py-0.5 rounded-lg border border-[#E5E4DF]">
                              Communication: {rev.communicationRating}/5
                            </span>
                          )}
                          {rev.serviceRating && (
                            <span className="bg-[#F8F8F6] px-2.5 py-0.5 rounded-lg border border-[#E5E4DF]">
                              Service: {rev.serviceRating}/5
                            </span>
                          )}
                          {rev.accuracyRating && (
                            <span className="bg-[#F8F8F6] px-2.5 py-0.5 rounded-lg border border-[#E5E4DF]">
                              Accuracy: {rev.accuracyRating}/5
                            </span>
                          )}
                        </div>
                      )}

                      {rev.sellerResponse ? (
                        <div className="p-4 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#141519] flex items-center gap-1.5">
                              <CornerDownRight className="w-3.5 h-3.5 text-[#0B6B50]" />
                              Your Public Seller Response
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingReviewId(rev.id);
                                setReplyText(rev.sellerResponse || '');
                              }}
                              className="text-xs text-[#575B66] hover:text-[#141519] underline cursor-pointer"
                            >
                              Edit Reply
                            </button>
                          </div>
                          <p className="text-xs text-[#575B66] italic leading-relaxed">
                            &ldquo;{rev.sellerResponse}&rdquo;
                          </p>
                        </div>
                      ) : (
                        replyingReviewId !== rev.id && (
                          <div className="pt-1">
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setReplyingReviewId(rev.id);
                                setReplyText('');
                              }}
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Reply to Customer Publicly</span>
                            </Button>
                          </div>
                        )
                      )}

                      {replyingReviewId === rev.id && (
                        <div className="p-4 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] space-y-3">
                          <Label>Official Merchant Response</Label>
                          <Textarea
                            rows={3}
                            placeholder="Thank the customer or offer assistance with any concerns..."
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                          />
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setReplyingReviewId(null);
                                setReplyText('');
                              }}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={isSubmittingReply || !replyText.trim()}
                              onClick={() => handleReplyToReview(rev.id)}
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{isSubmittingReply ? 'Posting...' : 'Post Public Reply'}</span>
                            </Button>
                          </div>
                        </div>
                      )}
                    </Card>
                  );
                })
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* DIALOG: REPORT ABUSIVE REVIEW */}
        <Dialog
          open={!!reportingReviewId}
          onOpenChange={(open) => {
            if (!open) setReportingReviewId(null);
          }}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-rose-700">
                <Flag className="w-4 h-4 text-rose-600" />
                <span>Report Review for Moderation</span>
              </DialogTitle>
              <DialogDescription>
                If this review contains extortion, profanity, harassment, or is fraudulent, describe the issue below so administrators can investigate.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-1.5">
              <Label>Reason for Reporting *</Label>
              <Textarea
                rows={3}
                placeholder="e.g. Buyer attempted extortion before delivery was scheduled, abusive language..."
                value={reportingReason}
                onChange={(e) => setReportingReason(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReportingReviewId(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={isSubmittingReport || !reportingReason.trim()}
                onClick={() => reportingReviewId && handleReportReview(reportingReviewId)}
              >
                {isSubmittingReport ? 'Submitting Report...' : 'Submit Report to Admin'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: ADD / EDIT PRODUCT */}
        <Dialog
          open={isAddModalOpen || !!editingProduct}
          onOpenChange={(open) => {
            if (!open) {
              setIsAddModalOpen(false);
              setEditingProduct(null);
            }
          }}
        >
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>
                {editingProduct ? 'Edit Product Listing' : 'Add New Product Listing'}
              </DialogTitle>
              <DialogDescription>
                Complete product pricing, inventory, photos, and regional fulfillment settings.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="space-y-1">
                <Label>Product Title *</Label>
                <Input
                  required
                  type="text"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="e.g. Full-Grain Heritage Leather Boots"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Category *</Label>
                  <select
                    required
                    value={productForm.categoryId}
                    onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                    className={selectFieldClass}
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label>Stock Quantity *</Label>
                  <Input
                    required
                    type="number"
                    min="0"
                    value={productForm.stockQuantity}
                    onChange={(e) =>
                      setProductForm({ ...productForm, stockQuantity: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Price (₦ NGN) *</Label>
                  <Input
                    required
                    type="number"
                    min="1"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    placeholder="35000"
                    className="font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label>Original Price (optional)</Label>
                    {productForm.price &&
                      productForm.previousPrice &&
                      parseFloat(productForm.previousPrice) > parseFloat(productForm.price) && (
                        <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
                          -
                          {Math.round(
                            ((parseFloat(productForm.previousPrice) -
                              parseFloat(productForm.price)) /
                              parseFloat(productForm.previousPrice)) *
                              100
                          )}
                          %
                        </span>
                      )}
                  </div>
                  <Input
                    type="number"
                    min="1"
                    value={productForm.previousPrice}
                    onChange={(e) =>
                      setProductForm({ ...productForm, previousPrice: e.target.value })
                    }
                    placeholder="42000"
                    className="font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl">
                <div className="space-y-1">
                  <Label>Stock Availability *</Label>
                  <select
                    value={productForm.availabilityStatus}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        availabilityStatus: e.target.value as any,
                      })
                    }
                    className={selectFieldClass}
                  >
                    <option value="in_stock">Available (In Stock)</option>
                    <option value="limited_stock">Limited Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>

                <div className="flex items-center pt-2 sm:pt-5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#141519]">
                    <input
                      type="checkbox"
                      checked={productForm.isFeatured}
                      onChange={(e) =>
                        setProductForm({ ...productForm, isFeatured: e.target.checked })
                      }
                      className="rounded text-[#0B6B50] focus:ring-[#0B6B50]"
                    />
                    <span>Highlight as Featured Product</span>
                  </label>
                </div>
              </div>

              <div className="space-y-1">
                <Label>Description</Label>
                <Textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Detail craft materials, sizing, dimensions, and specifications..."
                />
              </div>

              {/* Product Image Upload & Management Interface */}
              <div className="p-4 bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#141519]" />
                    <div>
                      <span className="font-bold text-[#141519] text-xs">
                        Product Images &amp; Gallery
                      </span>
                      <span className="text-[11px] text-[#575B66] ml-2">
                        ({productForm.images.length} of 8 images)
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] text-[#575B66] font-medium">
                    1st image is the Cover
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/jpg"
                  onChange={handleImageFileChange}
                  className="hidden"
                />

                <div
                  onClick={() => {
                    if (productForm.images.length < 8 && !isUploadingImages) {
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`border-2 border-dashed rounded-xl p-4 text-center transition-all ${
                    productForm.images.length >= 8
                      ? 'border-[#E5E4DF] bg-[#EFEEE9] cursor-not-allowed opacity-60'
                      : isUploadingImages
                      ? 'border-[#0B6B50] bg-[#EBF7F2] cursor-wait'
                      : 'border-[#D4D2CB] bg-white hover:border-[#0B6B50] cursor-pointer'
                  }`}
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    {isUploadingImages ? (
                      <div className="w-full max-w-sm space-y-2 py-1">
                        <div className="flex items-center justify-center gap-2 text-[#0B6B50] font-semibold text-xs">
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          <span>
                            {optimizationProgress?.stage === 'optimizing'
                              ? `Optimizing to WebP (${optimizationProgress.current} of ${optimizationProgress.total})...`
                              : 'Uploading optimized images to storage...'}
                          </span>
                        </div>
                        <div className="w-full bg-[#E5E4DF] h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-[#0B6B50] h-full rounded-full transition-all duration-300 ease-out"
                            style={{ width: `${optimizationProgress?.percent ?? 30}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-[#575B66]">
                          <span>Compressing &amp; resizing on device</span>
                          <span className="font-bold text-[#141519]">
                            {optimizationProgress?.percent ?? 30}%
                          </span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="w-10 h-10 rounded-full bg-[#F2F1ED] text-[#141519] flex items-center justify-center">
                          <UploadCloud className="w-5 h-5" />
                        </div>
                        <div className="font-semibold text-[#141519] text-xs">
                          {productForm.images.length >= 8
                            ? 'Maximum 8 images limit reached'
                            : 'Upload Product Images from Phone Gallery or Computer'}
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] text-[#575B66]">
                          <span>JPG, PNG, or WEBP</span>
                          <span>·</span>
                          <span className="font-semibold text-[#0B6B50] bg-[#EBF7F2] px-1.5 py-0.5 rounded border border-[#CBEAD9]">
                            Auto-compressed to WebP
                          </span>
                          <span>·</span>
                          <span>Max 8 photos</span>
                        </div>
                        {productForm.images.length < 8 && (
                          <span className="mt-1 px-3 py-1.5 bg-[#141519] text-white rounded-lg text-xs font-semibold">
                            Browse Files
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {uploadError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                      <span>{uploadError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadError(null)}
                      className="text-rose-600 hover:text-rose-900 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {uploadSuccess && (
                  <div className="p-2 rounded-lg bg-[#EBF7F2] border border-[#CBEAD9] text-[#0B6B50] text-[11px] flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{uploadSuccess}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadSuccess(null)}
                      className="text-[#0B6B50] hover:text-[#095741] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {productForm.images.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#E5E4DF]">
                    <div className="flex items-center justify-between text-[11px] text-[#575B66]">
                      <span>Organize &amp; Reorder Images:</span>
                      <span className="text-[10px]">
                        Arrows to reorder · Star to set primary
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {productForm.images.map((imgUrl, idx) => {
                        const isPrimary = idx === 0;
                        return (
                          <div
                            key={`${imgUrl}-${idx}`}
                            className={`group relative rounded-xl overflow-hidden border bg-white flex flex-col transition-all ${
                              isPrimary
                                ? 'border-[#0B6B50] ring-2 ring-[#0B6B50]/20'
                                : 'border-[#E5E4DF] hover:border-[#8A8F99]'
                            }`}
                          >
                            <div className="relative aspect-square bg-[#F2F1ED] overflow-hidden">
                              <img
                                src={imgUrl}
                                alt={`Product visual ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />

                              <div className="absolute top-1.5 left-1.5 z-10">
                                {isPrimary ? (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#0B6B50] text-white flex items-center gap-0.5 shadow-xs">
                                    <Star className="w-2.5 h-2.5 fill-white" />
                                    <span>Primary</span>
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-black/60 text-white">
                                    #{idx + 1}
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => setPreviewModalUrl(imgUrl)}
                                className="absolute top-1.5 right-1.5 p-1 rounded-md bg-white/85 hover:bg-white text-[#141519] shadow-xs cursor-pointer"
                                title="View full image"
                              >
                                <Eye className="w-3 h-3" />
                              </button>
                            </div>

                            <div className="p-1.5 bg-[#F8F8F6] border-t border-[#E5E4DF] flex items-center justify-between gap-1 text-[10px]">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveImage(idx, 'left')}
                                className="p-1 text-[#575B66] hover:text-[#141519] hover:bg-[#E5E4DF] rounded disabled:opacity-20 cursor-pointer"
                                title="Move left"
                              >
                                <ChevronLeft className="w-3 h-3" />
                              </button>

                              {!isPrimary ? (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimaryImage(idx)}
                                  className="px-1.5 py-0.5 font-semibold text-[#0B6B50] hover:bg-[#EBF7F2] rounded text-[9px] cursor-pointer"
                                  title="Set as Primary cover image"
                                >
                                  Make Primary
                                </button>
                              ) : (
                                <span className="text-[9px] font-bold text-[#0B6B50]">
                                  Cover
                                </span>
                              )}

                              <button
                                type="button"
                                disabled={idx === productForm.images.length - 1}
                                onClick={() => handleMoveImage(idx, 'right')}
                                className="p-1 text-[#575B66] hover:text-[#141519] hover:bg-[#E5E4DF] rounded disabled:opacity-20 cursor-pointer"
                                title="Move right"
                              >
                                <ChevronRight className="w-3 h-3" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRemoveImage(idx)}
                                className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                                title="Remove photo"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-[#E5E4DF]">
                  {!showManualUrlInput ? (
                    <button
                      type="button"
                      onClick={() => setShowManualUrlInput(true)}
                      className="text-[11px] text-[#575B66] hover:text-[#141519] underline cursor-pointer"
                    >
                      + Add image via external web URL instead
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <Input
                        type="url"
                        placeholder="https://example.com/product-photo.jpg"
                        value={manualUrlInput}
                        onChange={(e) => setManualUrlInput(e.target.value)}
                        className="h-8 text-xs"
                      />
                      <Button type="button" size="sm" onClick={handleAddManualUrl}>
                        Add URL
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setShowManualUrlInput(false);
                          setManualUrlInput('');
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Product-Specific Location Settings */}
              <div className="p-3.5 bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#0B6B50]" />
                    <span className="font-bold text-[#141519] text-xs">
                      Product Location Settings
                    </span>
                  </div>
                  <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-[#141519]">
                    <input
                      type="checkbox"
                      checked={productForm.useStoreLocation}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          useStoreLocation: e.target.checked,
                          state: e.target.checked ? sellerProfile?.state || '' : productForm.state,
                          city: e.target.checked ? sellerProfile?.city || '' : productForm.city,
                          lga: e.target.checked ? sellerProfile?.lga || '' : productForm.lga,
                          pickupLocation: e.target.checked
                            ? sellerProfile?.pickupAddress || sellerProfile?.location || ''
                            : productForm.pickupLocation,
                        })
                      }
                      className="rounded text-[#0B6B50] focus:ring-[#0B6B50]"
                    />
                    <span>Use store&apos;s default location</span>
                  </label>
                </div>

                {productForm.useStoreLocation ? (
                  <p className="text-[11px] text-[#575B66] bg-white p-2.5 rounded-lg border border-[#E5E4DF]">
                    This product inherits your store location:{' '}
                    <strong className="text-[#141519]">
                      {[
                        sellerProfile?.pickupAddress,
                        sellerProfile?.city,
                        sellerProfile?.state,
                        'Nigeria',
                      ]
                        .filter(Boolean)
                        .join(', ') || 'Store registered location'}
                    </strong>
                  </p>
                ) : (
                  <div className="space-y-3 pt-1 border-t border-[#E5E4DF]">
                    <span className="text-[11px] text-[#575B66] block">
                      Specify where this product is stocked or available for pickup:
                    </span>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label>State *</Label>
                        <select
                          value={productForm.state}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              state: e.target.value,
                              city: CITIES_BY_STATE[e.target.value]?.[0] || '',
                              lga: LGAS_BY_STATE[e.target.value]?.[0] || '',
                            })
                          }
                          className={selectFieldClass}
                        >
                          <option value="">Select State</option>
                          {NIGERIAN_STATES.map((st) => (
                            <option key={st.name} value={st.name}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <Label>City / Town</Label>
                        {productForm.state && CITIES_BY_STATE[productForm.state]?.length > 0 ? (
                          <select
                            value={productForm.city}
                            onChange={(e) =>
                              setProductForm({ ...productForm, city: e.target.value })
                            }
                            className={selectFieldClass}
                          >
                            <option value="">Select City</option>
                            {CITIES_BY_STATE[productForm.state].map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Input
                            type="text"
                            value={productForm.city}
                            onChange={(e) =>
                              setProductForm({ ...productForm, city: e.target.value })
                            }
                            placeholder="e.g. Ikeja, Lekki"
                          />
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label>LGA (optional)</Label>
                        {productForm.state && LGAS_BY_STATE[productForm.state]?.length > 0 ? (
                          <select
                            value={productForm.lga}
                            onChange={(e) =>
                              setProductForm({ ...productForm, lga: e.target.value })
                            }
                            className={selectFieldClass}
                          >
                            <option value="">Select LGA</option>
                            {LGAS_BY_STATE[productForm.state].map((l) => (
                              <option key={l} value={l}>
                                {l}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Input
                            type="text"
                            value={productForm.lga}
                            onChange={(e) =>
                              setProductForm({ ...productForm, lga: e.target.value })
                            }
                            placeholder="Local Gov Area"
                          />
                        )}
                      </div>

                      <div className="space-y-1">
                        <Label>Pickup Address / Spot</Label>
                        <Input
                          type="text"
                          value={productForm.pickupLocation}
                          onChange={(e) =>
                            setProductForm({ ...productForm, pickupLocation: e.target.value })
                          }
                          placeholder="e.g. Warehouse 2, Allen Ave"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <Separator />

              <div className="flex items-center justify-between gap-2">
                {editingProduct ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const toDelete = editingProduct;
                      setIsAddModalOpen(false);
                      setEditingProduct(null);
                      setProductToDelete(toDelete);
                    }}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Product</span>
                  </Button>
                ) : (
                  <div />
                )}
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsAddModalOpen(false);
                      setEditingProduct(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="emerald" size="sm">
                    {editingProduct ? 'Save Changes' : 'Publish Product'}
                  </Button>
                </div>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* ALERT DIALOG: DELETE PRODUCT CONFIRMATION */}
        <AlertDialog
          open={!!productToDelete}
          onOpenChange={(open) => {
            if (!open && !isDeletingProduct) {
              setActionError(null);
              setProductToDelete(null);
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <AlertDialogTitle>Delete this product?</AlertDialogTitle>
                  <p className="text-xs text-rose-600 font-medium">Permanent action</p>
                </div>
              </div>
              <AlertDialogDescription>
                Are you sure you want to permanently delete this product? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>

            {productToDelete?.name && (
              <div className="bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl p-2.5">
                <span className="text-xs font-semibold text-[#141519] line-clamp-1">
                  &ldquo;{productToDelete.name}&rdquo;
                </span>
              </div>
            )}
            {actionError && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5 text-xs text-rose-700 font-medium">
                {actionError}
              </div>
            )}

            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeletingProduct}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                disabled={isDeletingProduct}
                onClick={(e) => {
                  e.preventDefault();
                  if (productToDelete) executeDeleteProduct(productToDelete.id);
                }}
              >
                {isDeletingProduct ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Permanently</span>
                  </>
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* DIALOG: STORE PROFILE & LOCATION SETTINGS */}
        <Dialog open={isProfileModalOpen} onOpenChange={setIsProfileModalOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Store Profile &amp; Location Settings</DialogTitle>
              <DialogDescription>
                Manage your public brand picture, WhatsApp orders contact number, and Nigerian regional fulfillment location.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div className="p-3.5 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#141519] flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-[#0B6B50]" />
                    Store Profile Picture / Logo
                  </span>
                  <Badge variant="emerald" className="text-[10px]">
                    Auto-Optimized (WebP)
                  </Badge>
                </div>

                <div className="flex items-center gap-3">
                  <StoreAvatar
                    src={profileForm.logoUrl}
                    alt="Store Profile Preview"
                    className="w-16 h-16 rounded-xl bg-[#141519] text-white flex items-center justify-center font-bold text-xl shrink-0 overflow-hidden border border-[#E5E4DF]"
                    iconClassName="w-7 h-7 text-[#8A8F99]"
                  />

                  <div className="flex-1 space-y-1.5">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/jpg"
                      onChange={handleStoreLogoChange}
                      className="hidden"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={isUploadingLogo || isRemovingLogo}
                        onClick={() => logoInputRef.current?.click()}
                      >
                        {isUploadingLogo ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <>
                            <UploadCloud className="w-3.5 h-3.5" />
                            <span>
                              {profileForm.logoUrl ? 'Change Picture' : 'Upload Store Picture'}
                            </span>
                          </>
                        )}
                      </Button>

                      {profileForm.logoUrl && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isUploadingLogo || isRemovingLogo}
                          onClick={handleRemoveStoreLogo}
                          className="hover:text-rose-600 hover:border-rose-300"
                        >
                          {isRemovingLogo ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Removing...</span>
                            </>
                          ) : (
                            <span>Remove</span>
                          )}
                        </Button>
                      )}
                    </div>

                    <p className="text-[10px] text-[#575B66] leading-tight">
                      JPG, PNG or WEBP · Stored permanently and visible to all marketplace visitors.
                    </p>
                  </div>
                </div>

                {logoUploadError && (
                  <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-center justify-between">
                    <span>{logoUploadError}</span>
                    <button type="button" onClick={() => setLogoUploadError(null)}>
                      <X className="w-3 h-3 text-rose-600" />
                    </button>
                  </div>
                )}

                {logoUploadSuccess && (
                  <div className="p-2 rounded-lg bg-[#EBF7F2] border border-[#CBEAD9] text-[#0B6B50] text-[11px] flex items-center justify-between">
                    <span>{logoUploadSuccess}</span>
                    <button type="button" onClick={() => setLogoUploadSuccess(null)}>
                      <X className="w-3 h-3 text-[#0B6B50]" />
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <Label>Store / Brand Name *</Label>
                <Input
                  required
                  type="text"
                  value={profileForm.shopName}
                  onChange={(e) => setProfileForm({ ...profileForm, shopName: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label>WhatsApp Orders Phone Number *</Label>
                <Input
                  required
                  type="tel"
                  value={profileForm.whatsappNumber}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, whatsappNumber: e.target.value })
                  }
                  placeholder="2348031234567"
                  className="font-mono"
                />
                <p className="text-[11px] text-[#575B66]">
                  International format with country code (e.g. 2348031234567). Buyer checkout inquiries open chats with this number.
                </p>
              </div>

              <div className="space-y-1">
                <Label>Shop Description</Label>
                <Textarea
                  rows={3}
                  value={profileForm.description}
                  onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
                />
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#0B6B50]" />
                  <span className="font-bold text-[#141519]">Store Business Location</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Country</Label>
                    <Input disabled type="text" value="Nigeria" />
                  </div>

                  <div className="space-y-1">
                    <Label>State *</Label>
                    <select
                      required
                      value={profileForm.state}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          state: e.target.value,
                          city: CITIES_BY_STATE[e.target.value]?.[0] || '',
                          lga: LGAS_BY_STATE[e.target.value]?.[0] || '',
                        })
                      }
                      className={selectFieldClass}
                    >
                      <option value="">Select State</option>
                      {NIGERIAN_STATES.map((st) => (
                        <option key={st.name} value={st.name}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>City / Town *</Label>
                    {profileForm.state && CITIES_BY_STATE[profileForm.state]?.length > 0 ? (
                      <select
                        value={profileForm.city}
                        onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                        className={selectFieldClass}
                      >
                        <option value="">Select City / Town</option>
                        {CITIES_BY_STATE[profileForm.state].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Input
                        type="text"
                        value={profileForm.city}
                        onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                        placeholder="e.g. Ikeja, Port Harcourt"
                      />
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label>LGA (optional)</Label>
                    {profileForm.state && LGAS_BY_STATE[profileForm.state]?.length > 0 ? (
                      <select
                        value={profileForm.lga}
                        onChange={(e) => setProfileForm({ ...profileForm, lga: e.target.value })}
                        className={selectFieldClass}
                      >
                        <option value="">Select LGA</option>
                        {LGAS_BY_STATE[profileForm.state].map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Input
                        type="text"
                        value={profileForm.lga}
                        onChange={(e) => setProfileForm({ ...profileForm, lga: e.target.value })}
                        placeholder="Local Government Area"
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <Label>Store / Fulfillment Address (optional)</Label>
                  <Input
                    type="text"
                    value={profileForm.pickupAddress}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, pickupAddress: e.target.value })
                    }
                    placeholder="e.g. Suite 12, Atlantic Mall, Lekki Phase 1"
                  />
                  <p className="text-[11px] text-[#575B66]">
                    Used to calculate regional proximity for shoppers browsing near your store.
                  </p>
                </div>

                {profileForm.latitude !== null && profileForm.longitude !== null && (
                  <div className="text-[11px] text-[#575B66] font-mono bg-[#F8F8F6] p-2.5 rounded-xl border border-[#E5E4DF] flex items-center justify-between">
                    <span>
                      Coordinates: {profileForm.latitude.toFixed(4)}, {profileForm.longitude.toFixed(4)}
                    </span>
                    <span className="text-[#0B6B50] font-bold">Active</span>
                  </div>
                )}
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsProfileModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="emerald">
                  Save Store Settings
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* DIALOG: FULL IMAGE PREVIEW LIGHTBOX */}
        <Dialog
          open={!!previewModalUrl}
          onOpenChange={(open) => {
            if (!open) setPreviewModalUrl(null);
          }}
        >
          <DialogContent className="max-w-3xl p-0 overflow-hidden">
            <DialogHeader className="px-4 py-3 border-b border-[#E5E4DF]">
              <DialogTitle className="text-sm">Product Image Preview</DialogTitle>
            </DialogHeader>
            <div className="p-4 flex items-center justify-center bg-[#F2F1ED] max-h-[75vh] overflow-hidden">
              {previewModalUrl && (
                <img
                  src={previewModalUrl}
                  alt="Product High-Res Preview"
                  className="max-h-[68vh] w-auto max-w-full object-contain rounded-xl shadow-sm"
                />
              )}
            </div>
            <div className="px-4 py-3 bg-[#F8F8F6] border-t border-[#E5E4DF] flex justify-end">
              <Button type="button" size="sm" onClick={() => setPreviewModalUrl(null)}>
                Close Preview
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};
