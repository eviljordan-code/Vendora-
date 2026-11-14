import React, { useEffect, useState, useRef } from 'react';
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
  RefreshCw,
  Sparkles,
  MapPin,
  Building2,
  UploadCloud,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Eye,
  Star,
  Loader2,
  FileImage,
  MessageSquare,
  Flag,
  ShoppingCart,
  CheckCircle2,
  CornerDownRight,
  Send,
  BarChart2,
  Megaphone,
  TrendingUp,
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

export const SellerDashboardPage: React.FC = () => {
  const { user, seller: currentSeller, refreshAuth, logout } = useAuth();
  const { navigate } = useNavigation();

  // Tab switcher: 'products' | 'analytics' | 'announcements' | 'orders' | 'reviews'
  const [dashboardTab, setDashboardTab] = useState<
    'products' | 'analytics' | 'announcements' | 'orders' | 'reviews'
  >('products');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sellerProfile, setSellerProfile] = useState<Seller | null>(currentSeller);
  const [isLoading, setIsLoading] = useState(true);

  // Analytics & Announcements state
  const [storeAnalytics, setStoreAnalytics] = useState<StoreAnalyticsSummary | null>(null);
  const [announcementText, setAnnouncementText] = useState('');
  const [isSavingAnnouncement, setIsSavingAnnouncement] = useState(false);

  // Reviews and Orders state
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

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeletingProduct, setIsDeletingProduct] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Image Upload states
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

  // Store Logo upload states
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const [logoUploadSuccess, setLogoUploadSuccess] = useState<string | null>(null);

  // Product Form state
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

  // Profile Form state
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

  // Time remaining state for automated verification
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
      setSellerReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? res.review : r))
      );
      setReplyingReviewId(null);
      setReplyText('');
      setActionSuccess('Public response posted successfully.');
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
          r.id === reviewId
            ? { ...r, isReported: true, reportReason: reportingReason.trim() }
            : r
        )
      );
      setReportingReviewId(null);
      setReportingReason('');
      setActionSuccess('Review reported to administration for investigation.');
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
      setSellerOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.order : o))
      );
      // Refresh reviews so verified badge is instantly updated
      const revRes = await api.getSellerReviews().catch(() => null);
      if (revRes) {
        setSellerReviews(revRes.reviews || []);
        if (revRes.stats) setRatingStats(revRes.stats);
      }
      setActionSuccess(`Order ${res.order.orderCode} confirmed as completed. Any review submitted by the customer is now verified.`);
    } catch (err: any) {
      setActionError(err.message || 'Failed to confirm order completion.');
    } finally {
      setIsCompletingOrder((prev) => ({ ...prev, [orderId]: false }));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Poll for automated verification updates every 10 seconds if currently pending
  useEffect(() => {
    if (sellerProfile?.approvalStatus === 'pending') {
      const timer = setInterval(() => {
        api.getSellerProfile().then((prof) => {
          setSellerProfile(prof);
          if (prof.approvalStatus === 'approved') {
            loadData();
          }
        }).catch(() => null);
      }, 10000);
      return () => clearInterval(timer);
    }
  }, [sellerProfile?.approvalStatus]);

  // Compute countdown timer for automated delay
  useEffect(() => {
    if (sellerProfile?.autoVerificationScheduledFor && sellerProfile.approvalStatus === 'pending') {
      const updateRemaining = () => {
        const target = new Date(sellerProfile.autoVerificationScheduledFor!).getTime();
        const diff = Math.max(0, Math.floor((target - Date.now()) / 1000));
        setSecondsRemaining(diff);
        if (diff === 0) {
          // Delay reached: trigger refresh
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

  // Image Management Handlers
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    setUploadError(null);
    setUploadSuccess(null);

    const filesArray = Array.from(selectedFiles);
    const currentCount = productForm.images.length;
    if (currentCount + filesArray.length > 8) {
      setUploadError(`You can only have up to 8 images per product. You currently have ${currentCount} images.`);
      e.target.value = '';
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    for (const f of filesArray) {
      if (!allowedTypes.includes(f.type.toLowerCase())) {
        setUploadError(`"${f.name}" has an unsupported format. Please upload JPG, PNG, or WEBP images.`);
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
      // Step 1: Compress, resize, and convert to WebP on client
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

      // Step 2: Upload optimized WebP files to backend storage
      setOptimizationProgress({
        current: optimizationResult.optimizedFiles.length,
        total: optimizationResult.optimizedFiles.length,
        percent: 75,
        stage: 'uploading',
      });

      const res = await api.uploadProductImages(optimizationResult.optimizedFiles);
      const newUrls = res.images.map((img) => img.url);

      setProductForm((prev) => {
        const hasOnlyDefault = prev.images.length === 1 && prev.images[0].includes('product_sneakers_leather');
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
      const dupInfo = optimizationResult.duplicatesSkipped > 0 ? ` (${optimizationResult.duplicatesSkipped} duplicate skipped)` : '';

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
      // Auto-compress and convert store logo to 600x600 WebP
      const optimized = await optimizeImage(file, {
        maxWidth: 600,
        maxHeight: 600,
        quality: 0.88,
        format: 'image/webp',
      });

      const res = await api.uploadProductImages([optimized.file]);
      if (res.images && res.images.length > 0) {
        const newLogoUrl = res.images[0].url;
        setProfileForm((prev) => ({ ...prev, logoUrl: newLogoUrl }));
        const savings = Math.max(0, Math.round((1 - optimized.optimizedSize / (optimized.originalSize || 1)) * 100));
        setLogoUploadSuccess(
          `Store picture optimized & uploaded! (${formatFileSize(optimized.originalSize)} → ${formatFileSize(optimized.optimizedSize)}, ${savings}% smaller)`
        );
      }
    } catch (err: any) {
      setLogoUploadError(err.message || 'Failed to upload store picture');
    } finally {
      setIsUploadingLogo(false);
      e.target.value = '';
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
      const hasOnlyDefault = prev.images.length === 1 && prev.images[0].includes('product_sneakers_leather');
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
    const hasCustomLocation = !!(p.state && p.state !== sellerProfile?.state) || !!(p.city && p.city !== sellerProfile?.city) || !!p.pickupLocation;
    const existingImages = Array.isArray(p.images) && p.images.length > 0
      ? p.images
      : (p.imageUrl ? [p.imageUrl] : []);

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
      const primaryImage = productForm.images[0] || productForm.imageUrl || '/src/assets/images/product_sneakers_leather_1793290988558.jpg';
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
        // Inherits from store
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
        setEditingProduct(null);
      } else {
        await api.createProduct(payload);
        setActionSuccess('Product listing created successfully');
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
      setActionSuccess(
        nextVal
          ? `"${product.name}" highlighted as Featured Product`
          : `"${product.name}" removed from Featured`
      );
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
          : (product.stockQuantity > 0 ? product.stockQuantity : 10);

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
      setProductToDelete(null);
      if (editingProduct?.id === id) {
        setEditingProduct(null);
        setIsAddModalOpen(false);
      }
      // Broadcast event so any open listing pages immediately remove this product
      window.dispatchEvent(new CustomEvent('vendora-product-deleted', { detail: { id } }));
      try {
        localStorage.setItem('vendora_last_deleted_product', JSON.stringify({ id, timestamp: Date.now() }));
      } catch (e) {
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
      const locationText = profileForm.city ? `${profileForm.city}, ${profileForm.state}` : (profileForm.state || profileForm.location || 'Nigeria');
      const updated = await api.updateSellerProfile({
        shopName: profileForm.shopName,
        description: profileForm.description,
        whatsappNumber: normalized,
        logoUrl: profileForm.logoUrl || undefined,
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

  const activeCount = products.filter((p) => p.availabilityStatus === 'in_stock' && p.stockQuantity > 0).length;
  const outOfStockCount = products.filter((p) => p.availabilityStatus === 'out_of_stock' || p.stockQuantity === 0).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              {sellerProfile?.shopName || 'Seller Dashboard'}
            </h1>
            {isApproved && (
              <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                {isAutoVerified ? 'Automatically Verified' : 'Owner Approved'}
              </span>
            )}
            {isPending && isEmailVerified && (
              <span className="text-[11px] font-semibold text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                Automated Verification Queued
              </span>
            )}
            {!isEmailVerified && (
              <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-amber-600" />
                Email Verification Required
              </span>
            )}
            {isSuspended && (
              <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Suspended
              </span>
            )}
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Logged in as <span className="font-semibold text-stone-800">{user?.email}</span> · WhatsApp:{' '}
            <span className="font-mono font-medium">+{sellerProfile?.whatsappNumber}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          {sellerProfile?.slug && isApproved && (
            <button
              onClick={() => navigate(`/shops/${sellerProfile.slug}`)}
              className="px-3.5 py-2 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span>View Public Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => setIsProfileModalOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold text-stone-700 border border-stone-300 hover:bg-stone-50 rounded-lg transition-colors cursor-pointer"
          >
            Shop Settings
          </button>

          <button
            onClick={logout}
            className="px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Action / Feedback Banners */}
      {actionSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)} className="cursor-pointer text-emerald-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {actionError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="cursor-pointer text-rose-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Automated Seller Verification in Progress Banner */}
      {isEmailVerified && isPending && (
        <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200 text-blue-950 space-y-3 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-200/60 text-blue-800 flex items-center justify-center shrink-0 mt-0.5">
              <Clock className="w-4 h-4" />
            </div>
            <div className="text-xs space-y-1.5 flex-1">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-bold text-sm text-blue-950">Automated Seller Verification in Progress</h3>
                {secondsRemaining !== null && secondsRemaining > 0 && (
                  <span className="font-mono text-xs font-bold bg-blue-100 text-blue-900 px-2.5 py-1 rounded-md border border-blue-200">
                    Est. Completion: {formatCountdown(secondsRemaining)}
                  </span>
                )}
              </div>
              <p className="text-blue-900 leading-relaxed">
                Your email address has been confirmed. The marketplace automated verification process is queued to complete after a scheduled validation delay. Once elapsed, your status changes automatically to <strong>Automatically Verified</strong> and you will be able to publish products to buyers.
              </p>
              <p className="text-[11px] text-blue-800/80 italic">
                Notice: This is an automated system validation window. Business legitimacy or legal identity is not independently audited during automated registration.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Corrections requested banner */}
      {sellerProfile?.approvalStatus === 'corrections_requested' && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-3 shadow-xs">
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1.5 flex-1">
            <h4 className="font-bold text-amber-950">Action Required: Corrections Requested by Administration</h4>
            <p className="text-amber-900 leading-relaxed">
              Marketplace administration reviewed your application and requested the following clarification:
            </p>
            <div className="bg-white/80 p-3 rounded-lg border border-amber-200 font-medium text-amber-950">
              &ldquo;{sellerProfile?.statusNotes || 'Please review your shop description and WhatsApp contact number.'}&rdquo;
            </div>
            <button
              onClick={() => setIsProfileModalOpen(true)}
              className="mt-2 px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              Update Shop Details &amp; Resubmit Application
            </button>
          </div>
        </div>
      )}

      {/* Store Location Bar */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0 border border-stone-200">
            <MapPin className="w-5 h-5 text-stone-800" />
          </div>
          <div>
            <div className="font-bold text-stone-900 text-xs sm:text-sm flex items-center gap-2 flex-wrap">
              <span>Store Operating Location</span>
              {sellerProfile?.latitude && sellerProfile?.longitude ? (
                <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full font-mono flex items-center gap-1 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  GPS Active ({sellerProfile.latitude.toFixed(2)}, {sellerProfile.longitude.toFixed(2)})
                </span>
              ) : (
                <span className="text-[10px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">
                  Standard Regional Matching
                </span>
              )}
            </div>
            <p className="text-xs text-stone-500 mt-1">
              {[
                sellerProfile?.pickupAddress,
                sellerProfile?.lga ? `${sellerProfile.lga} LGA` : null,
                sellerProfile?.city,
                sellerProfile?.state,
                sellerProfile?.country || 'Nigeria',
              ]
                .filter(Boolean)
                .join(', ') || sellerProfile?.location || 'Store location not configured yet'}
            </p>
          </div>
        </div>
        <button
          onClick={() => setIsProfileModalOpen(true)}
          className="self-start sm:self-auto px-3.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-semibold cursor-pointer shrink-0 transition-colors"
        >
          Update Location
        </button>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs font-medium">Total Products</span>
            <Package className="w-4 h-4 text-stone-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-stone-900">{products.length}</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs font-medium">Active In-Stock</span>
            <Layers className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-600">{activeCount}</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs font-medium">Store Rating</span>
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-600 flex items-baseline gap-1">
            {ratingStats?.totalReviews && ratingStats.totalReviews > 0 ? (
              <>
                <span>{ratingStats.averageRating.toFixed(1)}</span>
                <span className="text-xs font-normal text-stone-400">({ratingStats.totalReviews} reviews)</span>
              </>
            ) : (
              <span className="text-sm font-semibold text-stone-400">No reviews yet</span>
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs font-medium">Customer Orders</span>
            <ShoppingCart className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-blue-600 flex items-baseline gap-1">
            <span>{sellerOrders.length}</span>
            <span className="text-xs font-normal text-stone-400">
              ({sellerOrders.filter((o) => o.status === 'completed_delivered').length} verified)
            </span>
          </div>
        </div>
      </div>

      {/* Dashboard Section Switcher */}
      <div className="flex items-center gap-2 border-b border-stone-200 pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setDashboardTab('products')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap ${
            dashboardTab === 'products'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-100'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Product Catalog ({products.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setDashboardTab('analytics')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap ${
            dashboardTab === 'analytics'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-100'
          }`}
        >
          <BarChart2 className="w-4 h-4 text-emerald-600" />
          <span>Store Analytics</span>
        </button>

        <button
          type="button"
          onClick={() => setDashboardTab('announcements')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap ${
            dashboardTab === 'announcements'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-100'
          }`}
        >
          <Megaphone className="w-4 h-4 text-amber-500" />
          <span>Store Announcements</span>
          {announcementText.trim() && (
            <span className="w-2 h-2 rounded-full bg-amber-500" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setDashboardTab('orders')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap ${
            dashboardTab === 'orders'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-100'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Customer Orders ({sellerOrders.length})</span>
          {sellerOrders.some((o) => o.status === 'pending_delivery') && (
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setDashboardTab('reviews')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap ${
            dashboardTab === 'reviews'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-100'
          }`}
        >
          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
          <span>Ratings &amp; Reviews ({sellerReviews.length})</span>
        </button>
      </div>

      {/* TAB 1: Product Listings Management */}
      {dashboardTab === 'products' && (
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-stone-900">Your Product Listings</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Items listed here will generate buyer WhatsApp checkout messages with your normalized phone number.
            </p>
          </div>

          <button
            onClick={handleOpenAdd}
            disabled={!isApproved}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              isApproved
                ? 'bg-stone-900 text-white hover:bg-stone-800'
                : 'bg-stone-200 text-stone-500 cursor-not-allowed'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>

        {!isApproved && (
          <div className="p-4 bg-stone-50 text-stone-600 text-xs border-b border-stone-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Product creation is currently locked while your account completes verification. Once verified, product creation will activate immediately.
            </span>
          </div>
        )}

        {products.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Package className="w-10 h-10 text-stone-300 mx-auto" />
            <h3 className="text-sm font-bold text-stone-800">No products listed yet</h3>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              {isApproved
                ? 'Create your first product listing to start receiving buyer WhatsApp inquiries.'
                : 'Your product listings will be ready to add once automated verification completes.'}
            </p>
            {isApproved && (
              <button
                onClick={handleOpenAdd}
                className="mt-2 px-4 py-2 bg-stone-900 text-white text-xs font-semibold rounded-lg hover:bg-stone-800 cursor-pointer"
              >
                Add Your First Item
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-600 font-semibold border-b border-stone-200">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Price &amp; Discount</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4">Featured</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {products.map((p) => {
                  const discountPct =
                    p.previousPrice && p.previousPrice > p.price
                      ? Math.round(((p.previousPrice - p.price) / p.previousPrice) * 100)
                      : 0;

                  return (
                    <tr key={p.id} className="hover:bg-stone-50/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-12 h-12 object-cover rounded-lg bg-stone-100 shrink-0 border border-stone-200"
                          />
                          <div>
                            <span className="font-semibold text-stone-900 block">{p.name}</span>
                            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                              <span className="text-[11px] text-stone-500">
                                {categories.find((c) => c.id === p.categoryId)?.name || 'General'}
                              </span>
                              <span className="text-stone-300">·</span>
                              <span className="text-[10px] text-stone-600 bg-stone-100 px-1.5 py-0.5 rounded flex items-center gap-1">
                                <MapPin className="w-2.5 h-2.5 text-stone-500" />
                                {p.city ? `${p.city}, ${p.state || ''}` : (p.state || sellerProfile?.city || sellerProfile?.state || 'Store Location')}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-stone-900">
                          {formatCurrency(p.price)}
                        </div>
                        {discountPct > 0 && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-stone-400 line-through font-mono">
                              {formatCurrency(p.previousPrice!)}
                            </span>
                            <span className="text-[9px] font-bold text-rose-700 bg-rose-50 px-1 py-0.2 rounded border border-rose-200">
                              -{discountPct}%
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-stone-700">{p.stockQuantity} units</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleCycleStockStatus(p)}
                          title="Click to cycle between Available, Limited Stock, Out of Stock"
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded cursor-pointer transition-colors ${
                            p.availabilityStatus === 'out_of_stock' || p.stockQuantity <= 0
                              ? 'bg-rose-50 text-rose-800 border border-rose-200'
                              : p.availabilityStatus === 'limited_stock'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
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
                          title={p.isFeatured ? 'Remove from featured store products' : 'Highlight as featured in store'}
                          className={`p-1.5 rounded-lg border flex items-center gap-1 text-xs font-semibold cursor-pointer transition-colors ${
                            p.isFeatured
                              ? 'bg-amber-50 border-amber-300 text-amber-900'
                              : 'bg-stone-50 border-stone-200 text-stone-400 hover:text-stone-700'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${p.isFeatured ? 'fill-amber-400 text-amber-400' : 'text-stone-400'}`} />
                          <span className="text-[10px]">{p.isFeatured ? 'Featured' : 'Regular'}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenEdit(p)}
                            className="p-1.5 text-stone-500 hover:text-stone-900 rounded-md hover:bg-stone-100 cursor-pointer"
                            title="Edit product"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 rounded-md hover:bg-rose-50 cursor-pointer transition-colors"
                            title="Delete product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}

      {/* TAB: Store Analytics */}
      {dashboardTab === 'analytics' && (
        <div className="space-y-6">
          {/* Key Metric Counters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-xs">
              <div className="flex items-center justify-between text-stone-500 mb-2">
                <span className="text-xs font-semibold">Total Product Views</span>
                <Eye className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-extrabold font-mono text-stone-900">
                {storeAnalytics?.productViews ?? 0}
              </div>
              <p className="text-[11px] text-stone-400 mt-1">Customer views across all your listed goods</p>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-xs">
              <div className="flex items-center justify-between text-stone-500 mb-2">
                <span className="text-xs font-semibold">Storefront Visits</span>
                <Store className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-3xl font-extrabold font-mono text-stone-900">
                {storeAnalytics?.storeVisits ?? 0}
              </div>
              <p className="text-[11px] text-stone-400 mt-1">Direct visits to your public seller profile</p>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-xs">
              <div className="flex items-center justify-between text-stone-500 mb-2">
                <span className="text-xs font-semibold">WhatsApp Inquiries</span>
                <MessageSquare className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-extrabold font-mono text-emerald-700">
                {storeAnalytics?.whatsappClicks ?? 0}
              </div>
              <p className="text-[11px] text-stone-400 mt-1">Direct WhatsApp inquiry button clicks</p>
            </div>
          </div>

          {/* Top Viewed Products Table */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-stone-200">
              <h3 className="text-sm font-bold text-stone-900">Top Viewed Products</h3>
              <p className="text-xs text-stone-500 mt-0.5">Products with highest customer engagement</p>
            </div>

            {storeAnalytics?.topProducts && storeAnalytics.topProducts.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-600 font-semibold border-b border-stone-200">
                    <tr>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4">Price</th>
                      <th className="py-3 px-4 text-right">Views</th>
                      <th className="py-3 px-4 text-right">WhatsApp Clicks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {storeAnalytics.topProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-stone-50/50">
                        <td className="py-3.5 px-4 font-semibold text-stone-900">{p.name}</td>
                        <td className="py-3.5 px-4 font-mono">{formatCurrency(p.price)}</td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-stone-900">
                          {p.views ?? 0}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-700">
                          {p.whatsappClicks ?? 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-stone-500">
                No view data recorded yet. Analytics will populate as buyers browse your catalog.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: Store Announcements */}
      {dashboardTab === 'announcements' && (
        <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-6">
          <div>
            <h2 className="text-base font-bold text-stone-900">Store Profile Announcements</h2>
            <p className="text-xs text-stone-500 mt-1">
              Publish news, holiday discounts, delivery schedule updates, or special promotions directly on your public store profile.
            </p>
          </div>

          <form onSubmit={handleSaveAnnouncement} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1">
                Announcement Message
              </label>
              <textarea
                rows={4}
                maxLength={300}
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                placeholder="e.g. Free delivery on orders above ₦50,000 this weekend across Lagos and Abuja! Chat us to confirm your specs."
                className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-stone-900 leading-relaxed"
              />
              <div className="flex justify-between items-center text-[11px] text-stone-400 mt-1">
                <span>Displays prominently at the top of your public storefront</span>
                <span>{announcementText.length}/300 characters</span>
              </div>
            </div>

            {/* Live Preview */}
            {announcementText.trim() && (
              <div className="space-y-1.5 pt-2">
                <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
                  Customer View Preview:
                </span>
                <div className="bg-gradient-to-r from-amber-500/10 via-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-4 flex items-start gap-3 shadow-2xs">
                  <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <Megaphone className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-[11px] font-extrabold text-amber-950 uppercase tracking-wider">
                      Store Announcement
                    </h4>
                    <p className="text-xs sm:text-sm text-stone-800 font-medium mt-0.5 leading-relaxed">
                      {announcementText}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={isSavingAnnouncement}
                className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-2"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>{isSavingAnnouncement ? 'Saving Announcement...' : 'Publish Announcement'}</span>
              </button>

              {announcementText && (
                <button
                  type="button"
                  onClick={() => setAnnouncementText('')}
                  className="px-4 py-2.5 text-stone-600 hover:text-stone-900 text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: Customer Orders & Verifications */}
      {dashboardTab === 'orders' && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-stone-900">Customer Orders &amp; Verifications</h2>
                <span className="text-xs bg-stone-100 text-stone-700 font-bold px-2.5 py-0.5 rounded-full">
                  {sellerOrders.length} {sellerOrders.length === 1 ? 'order' : 'orders'}
                </span>
              </div>
              <p className="text-xs text-stone-500 mt-1">
                When customers place an order through WhatsApp, an official order code is registered. Mark orders as &ldquo;Completed &amp; Delivered&rdquo; to confirm real transactions and verify buyer reviews.
              </p>
            </div>
          </div>

          {sellerOrders.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <ShoppingCart className="w-10 h-10 text-stone-300 mx-auto" />
              <h3 className="text-sm font-bold text-stone-800">No customer orders recorded yet</h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                When shoppers tap &ldquo;Order on WhatsApp&rdquo; for your products, their order references will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 text-stone-500 border-b border-stone-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Order Reference</th>
                    <th className="py-3 px-4 font-semibold">Customer Details</th>
                    <th className="py-3 px-4 font-semibold">Ordered Products</th>
                    <th className="py-3 px-4 font-semibold">Total Amount</th>
                    <th className="py-3 px-4 font-semibold">Delivery Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Verification Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {sellerOrders.map((ord) => {
                    const dateFormatted = ord.createdAt
                      ? new Date(ord.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Recent';

                    const isPending = ord.status === 'pending_delivery';

                    return (
                      <tr key={ord.id} className="hover:bg-stone-50/50 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-stone-900 select-all">
                          {ord.orderCode}
                          <span className="block text-[11px] font-normal text-stone-400 font-sans mt-0.5">
                            {dateFormatted}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-stone-900 block">{ord.customerName}</span>
                          {ord.customerPhone && (
                            <span className="text-[11px] font-mono text-stone-500 block">
                              {ord.customerPhone}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="space-y-1 max-w-xs">
                            {ord.items.map((item, idx) => (
                              <div key={idx} className="text-stone-700 text-[11px]">
                                <span className="font-semibold text-stone-900">{item.quantity}×</span>{' '}
                                <span>{item.name}</span>{' '}
                                <span className="text-stone-400 font-mono">({formatCurrency(item.price)})</span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-stone-900">
                          {formatCurrency(ord.totalAmount)}
                        </td>
                        <td className="py-3.5 px-4">
                          {isPending ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                              <Clock className="w-3 h-3 text-amber-600" />
                              Pending Delivery
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              Completed &amp; Delivered
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {isPending ? (
                            <button
                              type="button"
                              disabled={isCompletingOrder[ord.id]}
                              onClick={() => handleCompleteOrder(ord.id)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-2xs whitespace-nowrap inline-flex items-center gap-1.5 disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{isCompletingOrder[ord.id] ? 'Confirming...' : 'Confirm Delivery'}</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-stone-400 font-medium italic">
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
        </div>
      )}

      {/* TAB 3: Ratings & Reviews Management */}
      {dashboardTab === 'reviews' && (
        <div className="space-y-6">
          {/* Rating Summary Card */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              {/* Overall Score */}
              <div className="text-center md:text-left space-y-1.5 border-b md:border-b-0 md:border-r border-stone-200 pb-6 md:pb-0 md:pr-6">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-400">Store Average Rating</span>
                {ratingStats?.totalReviews && ratingStats.totalReviews > 0 && ratingStats.averageRating ? (
                  <>
                    <div className="flex items-baseline justify-center md:justify-start gap-2">
                      <span className="text-4xl font-black text-stone-900">
                        {ratingStats.averageRating.toFixed(1)}
                      </span>
                      <span className="text-sm text-stone-400 font-bold">/ 5.0</span>
                    </div>
                    <div className="flex items-center justify-center md:justify-start gap-1 text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= Math.round(ratingStats.averageRating)
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-stone-200 text-stone-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-stone-500">
                      Total Reviews: <strong className="text-stone-800">{ratingStats.totalReviews}</strong>
                    </p>
                  </>
                ) : (
                  <div className="py-2">
                    <p className="text-sm font-bold text-stone-800">No customer reviews yet</p>
                    <p className="text-xs text-stone-400 mt-0.5">Ratings will appear once buyers submit verified reviews.</p>
                  </div>
                )}
              </div>

              {/* Breakdown */}
              <div className="space-y-1.5 border-b md:border-b-0 md:border-r border-stone-200 pb-6 md:pb-0 md:pr-6">
                <span className="text-xs font-bold text-stone-700 block mb-1">Rating Breakdown</span>
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = ratingStats?.ratingBreakdown?.[star] || 0;
                  const total = ratingStats?.totalReviews || 0;
                  const pct = total > 0 ? (count / total) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-xs">
                      <span className="w-10 text-stone-600 flex items-center gap-1 shrink-0 font-medium">
                        <span>{star}</span>
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      </span>
                      <div className="flex-1 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-6 text-right font-mono text-[11px] text-stone-400">{count}</span>
                    </div>
                  );
                })}
              </div>

              {/* Aspect Scores */}
              <div className="space-y-2 text-xs">
                <span className="text-xs font-bold text-stone-700 block">Performance Metrics</span>
                <div className="flex justify-between items-center py-1 border-b border-stone-100">
                  <span className="text-stone-600">Communication:</span>
                  <span className="font-bold text-stone-900 font-mono">
                    {ratingStats?.aspectAverages?.communication ? ratingStats.aspectAverages.communication.toFixed(1) : '5.0'} / 5.0
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-stone-100">
                  <span className="text-stone-600">Customer Service:</span>
                  <span className="font-bold text-stone-900 font-mono">
                    {ratingStats?.aspectAverages?.service ? ratingStats.aspectAverages.service.toFixed(1) : '5.0'} / 5.0
                  </span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-stone-600">Product Accuracy:</span>
                  <span className="font-bold text-stone-900 font-mono">
                    {ratingStats?.aspectAverages?.accuracy ? ratingStats.aspectAverages.accuracy.toFixed(1) : '5.0'} / 5.0
                  </span>
                </div>
              </div>
            </div>

            {/* Marketplace Integrity Notice */}
            <div className="mt-6 pt-4 border-t border-stone-100 flex items-start gap-2.5 text-xs text-stone-500 bg-stone-50 p-3.5 rounded-xl">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p>
                <strong>Marketplace Policy:</strong> Merchants cannot delete or manipulate customer ratings directly. You can publish official replies to address feedback publicly or report abusive/fraudulent reviews to administration for moderation.
              </p>
            </div>
          </div>

          {/* List of Reviews */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-stone-900">
              Customer Feedback ({sellerReviews.length})
            </h3>

            {sellerReviews.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center space-y-3">
                <MessageSquare className="w-10 h-10 text-stone-300 mx-auto" />
                <h4 className="text-sm font-bold text-stone-800">No reviews received yet</h4>
                <p className="text-xs text-stone-500 max-w-sm mx-auto">
                  Encourage buyers to review your store using their Order Reference Code once orders are delivered.
                </p>
              </div>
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
                  <div
                    key={rev.id}
                    className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4 shadow-2xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-stone-100 text-stone-700 font-bold text-xs flex items-center justify-center uppercase">
                          {rev.customerName.slice(0, 2)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-stone-900">{rev.customerName}</span>
                            {rev.isVerifiedPurchase ? (
                              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                Verified Purchase
                              </span>
                            ) : (
                              <span className="text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-600" />
                                Pending Order Confirmation
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-stone-400 mt-0.5">
                            <span>{dateStr}</span>
                            {rev.orderCode && (
                              <>
                                <span>·</span>
                                <span className="font-mono text-stone-500">Ref: {rev.orderCode}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Rating stars */}
                        <div className="flex items-center gap-1 text-amber-400">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-4 h-4 ${
                                s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'fill-stone-200 text-stone-200'
                              }`}
                            />
                          ))}
                        </div>

                        {/* Report button */}
                        {!rev.isReported ? (
                          <button
                            type="button"
                            onClick={() => {
                              setReportingReviewId(rev.id);
                              setReportingReason('');
                            }}
                            className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Report abusive or fraudulent review for admin moderation"
                          >
                            <Flag className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                            Reported to Admin
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Customer review text */}
                    <p className="text-xs sm:text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                      {rev.comment}
                    </p>

                    {/* Aspect tags */}
                    {(rev.communicationRating || rev.serviceRating || rev.accuracyRating) && (
                      <div className="flex flex-wrap gap-2 text-[11px] text-stone-600">
                        {rev.communicationRating && (
                          <span className="bg-stone-50 px-2 py-0.5 rounded border border-stone-200">
                            Communication: {rev.communicationRating}/5
                          </span>
                        )}
                        {rev.serviceRating && (
                          <span className="bg-stone-50 px-2 py-0.5 rounded border border-stone-200">
                            Service: {rev.serviceRating}/5
                          </span>
                        )}
                        {rev.accuracyRating && (
                          <span className="bg-stone-50 px-2 py-0.5 rounded border border-stone-200">
                            Accuracy: {rev.accuracyRating}/5
                          </span>
                        )}
                      </div>
                    )}

                    {/* Public Reply display / form */}
                    {rev.sellerResponse ? (
                      <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                            <CornerDownRight className="w-3.5 h-3.5 text-stone-500" />
                            Your Public Seller Response
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingReviewId(rev.id);
                              setReplyText(rev.sellerResponse || '');
                            }}
                            className="text-xs text-stone-500 hover:text-stone-900 underline cursor-pointer"
                          >
                            Edit Reply
                          </button>
                        </div>
                        <p className="text-xs text-stone-600 italic leading-relaxed">
                          &ldquo;{rev.sellerResponse}&rdquo;
                        </p>
                      </div>
                    ) : (
                      replyingReviewId !== rev.id && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingReviewId(rev.id);
                              setReplyText('');
                            }}
                            className="px-3 py-1.5 text-xs font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-stone-600" />
                            <span>Reply to Customer Publicly</span>
                          </button>
                        </div>
                      )
                    )}

                    {/* Inline Reply Form */}
                    {replyingReviewId === rev.id && (
                      <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                        <label className="block text-xs font-bold text-stone-900">
                          Official Merchant Response
                        </label>
                        <textarea
                          rows={3}
                          placeholder="Thank the customer or offer assistance with any concerns..."
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg text-xs text-stone-900 focus:outline-none focus:border-stone-900"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingReviewId(null);
                              setReplyText('');
                            }}
                            className="px-3 py-1.5 text-xs text-stone-500 hover:text-stone-800 font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isSubmittingReply || !replyText.trim()}
                            onClick={() => handleReplyToReview(rev.id)}
                            className="px-4 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{isSubmittingReply ? 'Posting...' : 'Post Public Reply'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Modal: Report Abusive Review */}
      {reportingReviewId && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
                <Flag className="w-4 h-4 text-rose-600" />
                <span>Report Review for Moderation</span>
              </div>
              <button
                type="button"
                onClick={() => setReportingReviewId(null)}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              If this review contains extortion, profanity, harassment, or is fraudulent, describe the issue below. Marketplace administrators will review the complaint and take moderation action.
            </p>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Reason for Reporting *
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Buyer attempted extortion before delivery was scheduled, abusive language..."
                value={reportingReason}
                onChange={(e) => setReportingReason(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-900 focus:outline-none focus:border-stone-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReportingReviewId(null)}
                className="px-3.5 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingReport || !reportingReason.trim()}
                onClick={() => handleReportReview(reportingReviewId)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSubmittingReport ? 'Submitting Report...' : 'Submit Report to Admin'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {(isAddModalOpen || editingProduct) && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-stone-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-sm">
                {editingProduct ? 'Edit Product Listing' : 'Add New Product Listing'}
              </h3>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingProduct(null);
                }}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Product Title *</label>
                <input
                  required
                  type="text"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="e.g. Full-Grain Heritage Leather Boots"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Category *</label>
                  <select
                    required
                    value={productForm.categoryId}
                    onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Stock Quantity *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={productForm.stockQuantity}
                    onChange={(e) => setProductForm({ ...productForm, stockQuantity: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Price (₦ NGN) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    placeholder="35000"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900 font-mono"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-stone-700">Original Price (optional)</label>
                    {productForm.price && productForm.previousPrice && parseFloat(productForm.previousPrice) > parseFloat(productForm.price) && (
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
                        -{Math.round(((parseFloat(productForm.previousPrice) - parseFloat(productForm.price)) / parseFloat(productForm.previousPrice)) * 100)}%
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    min="1"
                    value={productForm.previousPrice}
                    onChange={(e) => setProductForm({ ...productForm, previousPrice: e.target.value })}
                    placeholder="42000"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900 font-mono"
                  />
                </div>
              </div>

              {/* Stock Availability & Featured Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-stone-50 border border-stone-200 rounded-xl">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Stock Availability *</label>
                  <select
                    value={productForm.availabilityStatus}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        availabilityStatus: e.target.value as any,
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                  >
                    <option value="in_stock">Available (In Stock)</option>
                    <option value="limited_stock">Limited Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>

                <div className="flex items-center pt-2 sm:pt-6">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-stone-800">
                    <input
                      type="checkbox"
                      checked={productForm.isFeatured}
                      onChange={(e) =>
                        setProductForm({ ...productForm, isFeatured: e.target.checked })
                      }
                      className="rounded text-stone-900 focus:ring-stone-900"
                    />
                    <span>Highlight as Featured Product</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Detail craft materials, sizing, dimensions, and specifications..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>

              {/* Product Image Upload & Management Interface */}
              <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-stone-800" />
                    <div>
                      <span className="font-bold text-stone-900 text-xs">Product Images &amp; Gallery</span>
                      <span className="text-[11px] text-stone-500 ml-2">
                        ({productForm.images.length} of 8 images)
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] text-stone-500 font-medium">
                    1st image is the Marketplace Cover
                  </span>
                </div>

                {/* Upload Action Area */}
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
                      ? 'border-stone-200 bg-stone-100 cursor-not-allowed opacity-60'
                      : isUploadingImages
                      ? 'border-emerald-500 bg-emerald-50/30 cursor-wait'
                      : 'border-stone-300 bg-white hover:border-stone-500 hover:bg-stone-50/50 cursor-pointer'
                  }`}
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    {isUploadingImages ? (
                      <div className="w-full max-w-sm space-y-2 py-1">
                        <div className="flex items-center justify-center gap-2 text-emerald-700 font-semibold text-xs">
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          <span>
                            {optimizationProgress?.stage === 'optimizing'
                              ? `Optimizing to WebP (${optimizationProgress.current} of ${optimizationProgress.total})...`
                              : 'Uploading optimized images to storage...'}
                          </span>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-600 h-full rounded-full transition-all duration-300 ease-out"
                            style={{ width: `${optimizationProgress?.percent ?? 30}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-stone-500">
                          <span>Compressing &amp; resizing on device</span>
                          <span className="font-bold text-stone-700">{optimizationProgress?.percent ?? 30}%</span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="w-10 h-10 rounded-full bg-stone-100 text-stone-700 flex items-center justify-center">
                          <UploadCloud className="w-5 h-5 text-stone-700" />
                        </div>
                        <div className="font-semibold text-stone-900 text-xs">
                          {productForm.images.length >= 8
                            ? 'Maximum 8 images limit reached'
                            : 'Upload Product Images from Phone Gallery or Computer'}
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] text-stone-500">
                          <span>JPG, PNG, or WEBP</span>
                          <span>·</span>
                          <span className="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Auto-compressed to WebP
                          </span>
                          <span>·</span>
                          <span>Max 8 photos</span>
                        </div>
                        {productForm.images.length < 8 && (
                          <button
                            type="button"
                            className="mt-1 px-3 py-1.5 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800 transition-colors pointer-events-none"
                          >
                            Browse Files
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Upload Status / Error alerts */}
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
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                      <span>{uploadSuccess}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadSuccess(null)}
                      className="text-emerald-600 hover:text-emerald-900 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Image Gallery Cards Grid */}
                {productForm.images.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-stone-200">
                    <div className="flex items-center justify-between text-[11px] text-stone-600">
                      <span>Organize &amp; Reorder Images:</span>
                      <span className="text-[10px] text-stone-500">
                        Use arrows to re-order · Star to set primary
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {productForm.images.map((imgUrl, idx) => {
                        const isPrimary = idx === 0;
                        return (
                          <div
                            key={`${imgUrl}-${idx}`}
                            className={`group relative rounded-xl overflow-hidden border bg-white flex flex-col transition-all shadow-2xs ${
                              isPrimary
                                ? 'border-emerald-600 ring-2 ring-emerald-600/20'
                                : 'border-stone-200 hover:border-stone-400'
                            }`}
                          >
                            {/* Thumbnail */}
                            <div className="relative aspect-square bg-stone-100 overflow-hidden">
                              <img
                                src={imgUrl}
                                alt={`Product visual ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />

                              {/* Primary / Position Badge */}
                              <div className="absolute top-1.5 left-1.5 z-10">
                                {isPrimary ? (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white flex items-center gap-0.5 shadow-xs">
                                    <Star className="w-2.5 h-2.5 fill-white" />
                                    <span>Primary</span>
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-black/60 text-white backdrop-blur-xs">
                                    #{idx + 1}
                                  </span>
                                )}
                              </div>

                              {/* View Full Image Overlay */}
                              <button
                                type="button"
                                onClick={() => setPreviewModalUrl(imgUrl)}
                                className="absolute top-1.5 right-1.5 p-1 rounded-md bg-white/80 hover:bg-white text-stone-700 shadow-xs cursor-pointer opacity-80 hover:opacity-100 transition-opacity"
                                title="View full image"
                              >
                                <Eye className="w-3 h-3" />
                              </button>
                            </div>

                            {/* Card Control Buttons */}
                            <div className="p-1.5 bg-stone-50 border-t border-stone-100 flex items-center justify-between gap-1 text-[10px]">
                              {/* Reorder Left */}
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveImage(idx, 'left')}
                                className="p-1 text-stone-600 hover:text-stone-900 hover:bg-stone-200 rounded disabled:opacity-20 cursor-pointer"
                                title="Move left"
                              >
                                <ChevronLeft className="w-3 h-3" />
                              </button>

                              {/* Set Primary Button */}
                              {!isPrimary ? (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimaryImage(idx)}
                                  className="px-1.5 py-0.5 font-semibold text-emerald-700 hover:bg-emerald-50 rounded text-[9px] cursor-pointer"
                                  title="Set as Primary cover image"
                                >
                                  Make Primary
                                </button>
                              ) : (
                                <span className="text-[9px] font-bold text-emerald-800">
                                  Cover Image
                                </span>
                              )}

                              {/* Reorder Right */}
                              <button
                                type="button"
                                disabled={idx === productForm.images.length - 1}
                                onClick={() => handleMoveImage(idx, 'right')}
                                className="p-1 text-stone-600 hover:text-stone-900 hover:bg-stone-200 rounded disabled:opacity-20 cursor-pointer"
                                title="Move right"
                              >
                                <ChevronRight className="w-3 h-3" />
                              </button>

                              {/* Remove Button */}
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

                {/* Optional Web URL Link Write-In */}
                <div className="pt-2 border-t border-stone-200">
                  {!showManualUrlInput ? (
                    <button
                      type="button"
                      onClick={() => setShowManualUrlInput(true)}
                      className="text-[10px] text-stone-500 hover:text-stone-900 underline cursor-pointer"
                    >
                      + Add image via external web URL instead
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="url"
                        placeholder="https://example.com/product-photo.jpg"
                        value={manualUrlInput}
                        onChange={(e) => setManualUrlInput(e.target.value)}
                        className="flex-1 px-2.5 py-1 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                      />
                      <button
                        type="button"
                        onClick={handleAddManualUrl}
                        className="px-3 py-1 bg-stone-900 text-white text-xs font-semibold rounded-lg hover:bg-stone-800 cursor-pointer"
                      >
                        Add URL
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowManualUrlInput(false);
                          setManualUrlInput('');
                        }}
                        className="px-2 py-1 text-xs text-stone-500 hover:text-stone-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Product-Specific Location Settings */}
              <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-stone-600" />
                    <span className="font-bold text-stone-900 text-xs">Product Location Settings</span>
                  </div>
                  <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-stone-700">
                    <input
                      type="checkbox"
                      checked={productForm.useStoreLocation}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          useStoreLocation: e.target.checked,
                          state: e.target.checked ? (sellerProfile?.state || '') : productForm.state,
                          city: e.target.checked ? (sellerProfile?.city || '') : productForm.city,
                          lga: e.target.checked ? (sellerProfile?.lga || '') : productForm.lga,
                          pickupLocation: e.target.checked
                            ? (sellerProfile?.pickupAddress || sellerProfile?.location || '')
                            : productForm.pickupLocation,
                        })
                      }
                      className="rounded text-stone-900 focus:ring-stone-900"
                    />
                    <span>Use store's default location</span>
                  </label>
                </div>

                {productForm.useStoreLocation ? (
                  <p className="text-[11px] text-stone-500 bg-white p-2.5 rounded-lg border border-stone-200">
                    This product will inherit your store location:{' '}
                    <strong>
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
                  <div className="space-y-3 pt-1 border-t border-stone-200">
                    <span className="text-[11px] text-stone-600 block">
                      Specify where this product is stocked or available for pickup:
                    </span>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-700 mb-1">State *</label>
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
                          className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-stone-900 text-xs focus:outline-none focus:border-stone-900"
                        >
                          <option value="">Select State</option>
                          {NIGERIAN_STATES.map((st) => (
                            <option key={st.name} value={st.name}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-stone-700 mb-1">City / Town</label>
                        {productForm.state && CITIES_BY_STATE[productForm.state]?.length > 0 ? (
                          <select
                            value={productForm.city}
                            onChange={(e) => setProductForm({ ...productForm, city: e.target.value })}
                            className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-stone-900 text-xs focus:outline-none focus:border-stone-900"
                          >
                            <option value="">Select City</option>
                            {CITIES_BY_STATE[productForm.state].map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={productForm.city}
                            onChange={(e) => setProductForm({ ...productForm, city: e.target.value })}
                            placeholder="e.g. Ikeja, Lekki"
                            className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-stone-900 text-xs focus:outline-none focus:border-stone-900"
                          />
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-700 mb-1">LGA (optional)</label>
                        {productForm.state && LGAS_BY_STATE[productForm.state]?.length > 0 ? (
                          <select
                            value={productForm.lga}
                            onChange={(e) => setProductForm({ ...productForm, lga: e.target.value })}
                            className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-stone-900 text-xs focus:outline-none focus:border-stone-900"
                          >
                            <option value="">Select LGA</option>
                            {LGAS_BY_STATE[productForm.state].map((l) => (
                              <option key={l} value={l}>
                                {l}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={productForm.lga}
                            onChange={(e) => setProductForm({ ...productForm, lga: e.target.value })}
                            placeholder="Local Gov Area"
                            className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-stone-900 text-xs focus:outline-none focus:border-stone-900"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                          Pickup Address / Spot
                        </label>
                        <input
                          type="text"
                          value={productForm.pickupLocation}
                          onChange={(e) => setProductForm({ ...productForm, pickupLocation: e.target.value })}
                          placeholder="e.g. Warehouse 2, Allen Ave"
                          className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-stone-900 text-xs focus:outline-none focus:border-stone-900"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-stone-100">
                {editingProduct ? (
                  <button
                    type="button"
                    onClick={() => {
                      const toDelete = editingProduct;
                      setIsAddModalOpen(false);
                      setEditingProduct(null);
                      setProductToDelete(toDelete);
                    }}
                    className="px-3 py-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Product</span>
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddModalOpen(false);
                      setEditingProduct(null);
                    }}
                    className="px-4 py-2 border border-stone-200 text-stone-600 rounded-lg hover:bg-stone-50 cursor-pointer text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-stone-900 text-white rounded-lg font-bold hover:bg-stone-800 cursor-pointer text-xs"
                  >
                    {editingProduct ? 'Save Changes' : 'Publish Product'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Product Confirmation Modal (Iframe-safe) */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-stone-900 text-sm">Delete this product?</h3>
                <p className="text-xs text-rose-600 font-medium">Permanent action</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-stone-600 leading-relaxed">
                Are you sure you want to permanently delete this product? This action cannot be undone.
              </p>
              {productToDelete.name && (
                <div className="bg-stone-50 border border-stone-200 rounded-lg p-2.5">
                  <span className="text-xs font-semibold text-stone-900 line-clamp-1">
                    "{productToDelete.name}"
                  </span>
                </div>
              )}
              {actionError && (
                <div className="bg-rose-50 border border-rose-200 rounded-lg p-2.5 text-xs text-rose-700 font-medium">
                  {actionError}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                disabled={isDeletingProduct}
                onClick={() => {
                  setActionError(null);
                  setProductToDelete(null);
                }}
                className="px-3.5 py-2 border border-stone-200 text-stone-600 rounded-lg text-xs font-medium hover:bg-stone-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingProduct}
                onClick={() => executeDeleteProduct(productToDelete.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50 shadow-2xs"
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
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile & WhatsApp & Location Settings Modal */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-stone-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-sm">Store Profile &amp; Location Settings</h3>
              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              {/* Store Picture / Brand Logo Section */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-stone-700" />
                    Store Profile Picture / Logo
                  </span>
                  <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Auto-Optimized (WebP)
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl bg-stone-900 text-white flex items-center justify-center font-bold text-xl shrink-0 overflow-hidden border border-stone-200 shadow-2xs relative group">
                    {profileForm.logoUrl ? (
                      <img
                        src={profileForm.logoUrl}
                        alt="Store Logo Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Store className="w-7 h-7 text-stone-400" />
                    )}
                  </div>

                  <div className="flex-1 space-y-1.5">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/jpg"
                      onChange={handleStoreLogoChange}
                      className="hidden"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isUploadingLogo}
                        onClick={() => logoInputRef.current?.click()}
                        className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {isUploadingLogo ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Optimizing...</span>
                          </>
                        ) : (
                          <>
                            <UploadCloud className="w-3.5 h-3.5" />
                            <span>{profileForm.logoUrl ? 'Change Logo' : 'Upload Store Picture'}</span>
                          </>
                        )}
                      </button>

                      {profileForm.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setProfileForm((prev) => ({ ...prev, logoUrl: '' }))}
                          className="px-2.5 py-1.5 border border-stone-300 text-stone-600 hover:text-rose-600 hover:border-rose-300 text-xs rounded-lg transition-colors cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <p className="text-[10px] text-stone-500 leading-tight">
                      JPG, PNG or WEBP · Converted to lightweight WebP automatically.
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
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] flex items-center justify-between">
                    <span>{logoUploadSuccess}</span>
                    <button type="button" onClick={() => setLogoUploadSuccess(null)}>
                      <X className="w-3 h-3 text-emerald-600" />
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Store / Brand Name *</label>
                <input
                  required
                  type="text"
                  value={profileForm.shopName}
                  onChange={(e) => setProfileForm({ ...profileForm, shopName: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  WhatsApp Orders Phone Number *
                </label>
                <input
                  required
                  type="tel"
                  value={profileForm.whatsappNumber}
                  onChange={(e) => setProfileForm({ ...profileForm, whatsappNumber: e.target.value })}
                  placeholder="2348031234567"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900 font-mono"
                />
                <p className="text-[11px] text-stone-500 mt-1">
                  Format: International format with country code (e.g. 2348031234567). Buyer checkout inquiries will open a chat with this number.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Shop Description</label>
                <textarea
                  rows={3}
                  value={profileForm.description}
                  onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>

              {/* Dedicated Store Location Section */}
              <div className="pt-3 border-t border-stone-200 space-y-3">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-stone-900" />
                  <span className="font-bold text-stone-900">Store Business Location</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Country</label>
                    <input
                      disabled
                      type="text"
                      value="Nigeria"
                      className="w-full px-3 py-2 bg-stone-100 border border-stone-200 rounded-lg text-stone-600"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">State *</label>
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
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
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
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">City / Town *</label>
                    {profileForm.state && CITIES_BY_STATE[profileForm.state]?.length > 0 ? (
                      <select
                        value={profileForm.city}
                        onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                      >
                        <option value="">Select City / Town</option>
                        {CITIES_BY_STATE[profileForm.state].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={profileForm.city}
                        onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                        placeholder="e.g. Ikeja, Port Harcourt"
                        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">LGA (optional)</label>
                    {profileForm.state && LGAS_BY_STATE[profileForm.state]?.length > 0 ? (
                      <select
                        value={profileForm.lga}
                        onChange={(e) => setProfileForm({ ...profileForm, lga: e.target.value })}
                        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                      >
                        <option value="">Select LGA</option>
                        {LGAS_BY_STATE[profileForm.state].map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={profileForm.lga}
                        onChange={(e) => setProfileForm({ ...profileForm, lga: e.target.value })}
                        placeholder="Local Government Area"
                        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Store / Fulfillment Address (optional)
                  </label>
                  <input
                    type="text"
                    value={profileForm.pickupAddress}
                    onChange={(e) => setProfileForm({ ...profileForm, pickupAddress: e.target.value })}
                    placeholder="e.g. Suite 12, Atlantic Mall, Lekki Phase 1"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                  />
                  <p className="text-[11px] text-stone-500 mt-1">
                    Used to calculate distance for nearby buyers browsing around your store.
                  </p>
                </div>

                {profileForm.latitude !== null && profileForm.longitude !== null && (
                  <div className="text-[11px] text-stone-500 font-mono bg-stone-100 p-2 rounded-lg flex items-center justify-between">
                    <span>GPS Coordinates: {profileForm.latitude.toFixed(4)}, {profileForm.longitude.toFixed(4)}</span>
                    <span className="text-emerald-700 font-bold">Active</span>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 rounded-lg hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-900 text-white rounded-lg font-bold hover:bg-stone-800 cursor-pointer"
                >
                  Save Store Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Image Preview Modal */}
      {previewModalUrl && (
        <div
          onClick={() => setPreviewModalUrl(null)}
          className="fixed inset-0 z-60 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-2xl max-w-3xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col cursor-default"
          >
            <div className="p-3 border-b border-stone-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-700">Product Image Preview</span>
              <button
                type="button"
                onClick={() => setPreviewModalUrl(null)}
                className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 flex items-center justify-center bg-stone-900/5 max-h-[75vh] overflow-hidden">
              <img
                src={previewModalUrl}
                alt="Product High-Res Preview"
                className="max-h-[70vh] w-auto max-w-full object-contain rounded-lg shadow-sm"
              />
            </div>
            <div className="p-3 bg-stone-50 border-t border-stone-100 flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewModalUrl(null)}
                className="px-4 py-1.5 bg-stone-900 text-white text-xs font-bold rounded-lg hover:bg-stone-800 cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
