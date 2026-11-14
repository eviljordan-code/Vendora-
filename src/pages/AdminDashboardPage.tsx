import React, { useEffect, useMemo, useState } from 'react';
import {
  Menu,
  X,
  BarChart3,
  Trash2,
  Megaphone,
  LogOut,
  Plus,
  Edit3,
  PauseCircle,
  PlayCircle,
  Upload,
  Loader2,
  ExternalLink,
  AlertTriangle,
  Info,
  Search,
  RefreshCw,
  Store,
  Package,
  Users,
  Eye,
  MessageSquare,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '../context/NavigationContext';
import { VendoraLogo } from '../components/common/VendoraLogo';
import { api } from '../services/api';
import {
  AdminAccountRecord,
  AdminActivityPoint,
  AdminAnalyticsSummary,
  Advertisement,
  AdvertisementPlacement,
  AnalyticsDateRange,
} from '../types';

type AdminSection = 'analytics' | 'accounts' | 'advertisements';
type VendorSortKey = 'engagement' | 'storeVisits' | 'productViews' | 'whatsappClicks';

const DATE_RANGE_OPTIONS: Array<{ value: AnalyticsDateRange; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'all', label: 'All time' },
];

const PLACEMENT_OPTIONS: Array<{ value: AdvertisementPlacement; label: string }> = [
  { value: 'homepage_banner', label: 'Homepage Top Banner' },
  { value: 'homepage_feed', label: 'Homepage Mid-Feed' },
  { value: 'products_catalog', label: 'Products Catalog' },
  { value: 'all_pages', label: 'All Public Pages' },
];

const toLocalDatetimeInput = (isoString?: string): string => {
  const date = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

const formatDateShort = (iso?: string | null): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const formatDateTimeShort = (iso?: string | null): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export const AdminDashboardPage: React.FC = () => {
  const { user, isOwnerAdmin, logout } = useAuth();
  const { navigate } = useNavigation();

  // Sidebar open on desktop by default, drawer overlay on mobile
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<AdminSection>('analytics');
  const [searchQuery, setSearchQuery] = useState('');

  // Notifications
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Analytics / Overview State
  const [dateRange, setDateRange] = useState<AnalyticsDateRange>('all');
  const [analytics, setAnalytics] = useState<AdminAnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [activeChartSeries, setActiveChartSeries] = useState<{
    websiteVisits: boolean;
    productViews: boolean;
    storeVisits: boolean;
    whatsappClicks: boolean;
  }>({
    websiteVisits: true,
    productViews: true,
    storeVisits: true,
    whatsappClicks: true,
  });
  const [hoveredBucketIndex, setHoveredBucketIndex] = useState<number | null>(null);
  const [vendorSort, setVendorSort] = useState<VendorSortKey>('engagement');

  // Account Deletion State
  const [accounts, setAccounts] = useState<AdminAccountRecord[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [accountTypeFilter, setAccountTypeFilter] = useState<'all' | 'vendor' | 'customer'>('all');
  const [deleteTargetAccount, setDeleteTargetAccount] = useState<AdminAccountRecord | null>(null);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  // Advertisements State
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [adsLoading, setAdsLoading] = useState(false);
  const [adStatusFilter, setAdStatusFilter] = useState<'all' | 'active' | 'scheduled' | 'paused' | 'expired'>('all');
  const [adFormOpen, setAdFormOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<Advertisement | null>(null);
  const [adTitle, setAdTitle] = useState('');
  const [adDescription, setAdDescription] = useState('');
  const [adAdvertiserName, setAdAdvertiserName] = useState('');
  const [adImageUrl, setAdImageUrl] = useState('');
  const [adDestinationUrl, setAdDestinationUrl] = useState('');
  const [adPlacement, setAdPlacement] = useState<AdvertisementPlacement>('homepage_banner');
  const [adStartDate, setAdStartDate] = useState('');
  const [adEndDate, setAdEndDate] = useState('');
  const [isUploadingAdImage, setIsUploadingAdImage] = useState(false);
  const [isSavingAd, setIsSavingAd] = useState(false);
  const [deleteTargetAd, setDeleteTargetAd] = useState<Advertisement | null>(null);
  const [isDeletingAd, setIsDeletingAd] = useState(false);

  // Strict client guard
  useEffect(() => {
    if (!isOwnerAdmin) {
      navigate('/login');
    }
  }, [isOwnerAdmin, navigate]);

  const loadAnalytics = async (range: AnalyticsDateRange = dateRange) => {
    setAnalyticsLoading(true);
    try {
      const data = await api.getAdminAnalytics(range);
      setAnalytics(data);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load marketplace analytics');
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const loadAccounts = async () => {
    setAccountsLoading(true);
    try {
      const data = await api.getAdminUsers();
      setAccounts(data);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load registered accounts');
    } finally {
      setAccountsLoading(false);
    }
  };

  const loadAdvertisements = async () => {
    setAdsLoading(true);
    try {
      const res = await api.getAdminAdvertisements();
      setAds(res.advertisements || []);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load advertisements');
    } finally {
      setAdsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOwnerAdmin) return;
    if (activeSection === 'analytics') {
      loadAnalytics(dateRange);
    } else if (activeSection === 'accounts') {
      loadAccounts();
    } else if (activeSection === 'advertisements') {
      loadAdvertisements();
    }
  }, [activeSection, isOwnerAdmin]);

  useEffect(() => {
    if (!isOwnerAdmin || activeSection !== 'analytics') return;
    loadAnalytics(dateRange);
  }, [dateRange]);

  const handleToggleSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileDrawerOpen((prev) => !prev);
    } else {
      setDesktopSidebarOpen((prev) => !prev);
    }
  };

  const handleSelectSection = (section: AdminSection) => {
    setActiveSection(section);
    setMobileDrawerOpen(false);
    setSearchQuery('');
    setFeedbackMessage(null);
    setErrorMessage(null);
  };

  const handleLogout = async () => {
    setMobileDrawerOpen(false);
    await logout();
    navigate('/login');
  };

  // --- Permanent Account Deletion ---
  const handleConfirmDeleteAccount = async () => {
    if (!deleteTargetAccount) return;
    setIsDeletingAccount(true);
    setErrorMessage(null);
    setFeedbackMessage(null);
    try {
      await api.adminDeleteUser(deleteTargetAccount.id);
      setFeedbackMessage(
        `Account "${deleteTargetAccount.email}" and all associated marketplace records were permanently deleted.`
      );
      setDeleteTargetAccount(null);
      await loadAccounts();
      if (analytics) {
        loadAnalytics(dateRange);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to permanently delete account');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  // --- Advertisements Handlers ---
  const openCreateAdForm = () => {
    const now = new Date();
    const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    setEditingAd(null);
    setAdTitle('');
    setAdDescription('');
    setAdAdvertiserName('');
    setAdImageUrl('');
    setAdDestinationUrl('');
    setAdPlacement('homepage_banner');
    setAdStartDate(toLocalDatetimeInput(now.toISOString()));
    setAdEndDate(toLocalDatetimeInput(inSevenDays.toISOString()));
    setAdFormOpen(true);
    setErrorMessage(null);
  };

  const openEditAdForm = (ad: Advertisement) => {
    setEditingAd(ad);
    setAdTitle(ad.title);
    setAdDescription(ad.description);
    setAdAdvertiserName(ad.advertiserName);
    setAdImageUrl(ad.imageUrl);
    setAdDestinationUrl(ad.destinationUrl);
    setAdPlacement(ad.placement);
    setAdStartDate(toLocalDatetimeInput(ad.startDate));
    setAdEndDate(toLocalDatetimeInput(ad.endDate));
    setAdFormOpen(true);
    setErrorMessage(null);
  };

  const handleAdImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAdImage(true);
    setErrorMessage(null);
    try {
      const res = await api.uploadAdvertisementImage(file);
      setAdImageUrl(res.url);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to upload advertisement image');
    } finally {
      setIsUploadingAdImage(false);
      e.target.value = '';
    }
  };

  const handleSaveAd = async (publishStatus: 'published' | 'paused') => {
    setErrorMessage(null);
    setFeedbackMessage(null);

    if (!adTitle.trim() || !adAdvertiserName.trim() || !adImageUrl.trim() || !adDestinationUrl.trim()) {
      setErrorMessage('Please upload an ad image and complete Title, Advertiser Name, and Destination Link.');
      return;
    }
    if (!adStartDate || !adEndDate) {
      setErrorMessage('Start Date and End Date are required.');
      return;
    }
    if (new Date(adEndDate).getTime() <= new Date(adStartDate).getTime()) {
      setErrorMessage('End Date must be later than Start Date.');
      return;
    }

    setIsSavingAd(true);
    try {
      const payload = {
        title: adTitle.trim(),
        description: adDescription.trim(),
        advertiserName: adAdvertiserName.trim(),
        imageUrl: adImageUrl.trim(),
        destinationUrl: adDestinationUrl.trim(),
        placement: adPlacement,
        status: publishStatus,
        startDate: new Date(adStartDate).toISOString(),
        endDate: new Date(adEndDate).toISOString(),
      };

      if (editingAd) {
        await api.adminUpdateAdvertisement(editingAd.id, payload);
        setFeedbackMessage(`Advertisement "${payload.title}" updated.`);
      } else {
        await api.adminCreateAdvertisement(payload);
        setFeedbackMessage(
          publishStatus === 'published'
            ? `Advertisement "${payload.title}" created and published.`
            : `Advertisement "${payload.title}" saved as paused.`
        );
      }
      setAdFormOpen(false);
      setEditingAd(null);
      await loadAdvertisements();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save advertisement');
    } finally {
      setIsSavingAd(false);
    }
  };

  const handleToggleAdPublish = async (ad: Advertisement) => {
    setErrorMessage(null);
    const nextStatus = ad.status === 'published' ? 'paused' : 'published';
    try {
      await api.adminUpdateAdvertisement(ad.id, { status: nextStatus });
      setFeedbackMessage(
        nextStatus === 'published'
          ? `Advertisement "${ad.title}" published.`
          : `Advertisement "${ad.title}" paused.`
      );
      await loadAdvertisements();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update advertisement status');
    }
  };

  const handleConfirmDeleteAd = async () => {
    if (!deleteTargetAd) return;
    setIsDeletingAd(true);
    setErrorMessage(null);
    try {
      await api.adminDeleteAdvertisement(deleteTargetAd.id);
      setFeedbackMessage(`Advertisement "${deleteTargetAd.title}" permanently deleted.`);
      setDeleteTargetAd(null);
      await loadAdvertisements();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to delete advertisement');
    } finally {
      setIsDeletingAd(false);
    }
  };

  // Filtered Most Engaged Vendors
  const filteredEngagedVendors = useMemo(() => {
    const raw = analytics?.mostEngagedVendors || [];
    const q = searchQuery.toLowerCase().trim();
    const filtered = q
      ? raw.filter(
          (v) =>
            v.shopName.toLowerCase().includes(q) ||
            v.location.toLowerCase().includes(q)
        )
      : raw;

    return [...filtered].sort((a, b) => {
      if (vendorSort === 'storeVisits') {
        if (b.storeVisits !== a.storeVisits) return b.storeVisits - a.storeVisits;
      } else if (vendorSort === 'productViews') {
        if (b.productViews !== a.productViews) return b.productViews - a.productViews;
      } else if (vendorSort === 'whatsappClicks') {
        if (b.whatsappClicks !== a.whatsappClicks) return b.whatsappClicks - a.whatsappClicks;
      }
      if (b.totalEngagement !== a.totalEngagement) return b.totalEngagement - a.totalEngagement;
      return b.productsCount - a.productsCount;
    });
  }, [analytics?.mostEngagedVendors, searchQuery, vendorSort]);

  // Filtered Accounts
  const filteredAccounts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return accounts.filter((acc) => {
      if (accountTypeFilter === 'vendor' && acc.accountType !== 'vendor') return false;
      if (accountTypeFilter === 'customer' && acc.accountType !== 'customer') return false;
      if (!q) return true;
      return (
        acc.displayName.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        (acc.shopName && acc.shopName.toLowerCase().includes(q)) ||
        acc.accountType.toLowerCase().includes(q)
      );
    });
  }, [accounts, searchQuery, accountTypeFilter]);

  // Filtered Advertisements
  const filteredAds = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return ads.filter((ad) => {
      const st = ad.computedStatus || 'active';
      if (adStatusFilter !== 'all' && st !== adStatusFilter) return false;
      if (!q) return true;
      return (
        ad.title.toLowerCase().includes(q) ||
        ad.advertiserName.toLowerCase().includes(q) ||
        ad.description.toLowerCase().includes(q) ||
        ad.placement.toLowerCase().includes(q)
      );
    });
  }, [ads, searchQuery, adStatusFilter]);

  // Chart calculations from real PostgreSQL series
  const chartModel = useMemo(() => {
    const series = analytics?.activitySeries || [];
    const hasAnyValue = series.some(
      (pt) =>
        (activeChartSeries.websiteVisits && pt.websiteVisits > 0) ||
        (activeChartSeries.productViews && pt.productViews > 0) ||
        (activeChartSeries.storeVisits && pt.storeVisits > 0) ||
        (activeChartSeries.whatsappClicks && pt.whatsappClicks > 0)
    );

    if (series.length === 0 || !hasAnyValue) {
      return null;
    }

    const width = 760;
    const height = 220;
    const padLeft = 40;
    const padRight = 18;
    const padTop = 18;
    const padBottom = 30;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;

    let maxVal = 1;
    for (const pt of series) {
      if (activeChartSeries.websiteVisits) maxVal = Math.max(maxVal, pt.websiteVisits);
      if (activeChartSeries.productViews) maxVal = Math.max(maxVal, pt.productViews);
      if (activeChartSeries.storeVisits) maxVal = Math.max(maxVal, pt.storeVisits);
      if (activeChartSeries.whatsappClicks) maxVal = Math.max(maxVal, pt.whatsappClicks);
    }

    // Round maxVal neatly up for clean Y ticks
    const step = maxVal <= 5 ? 1 : maxVal <= 20 ? 5 : Math.ceil(maxVal / 4 / 5) * 5;
    const yMax = Math.max(step * 4, maxVal);
    const yTicks = [0, yMax * 0.25, yMax * 0.5, yMax * 0.75, yMax];

    const getX = (idx: number) => {
      if (series.length === 1) return padLeft + innerW / 2;
      return padLeft + (idx / (series.length - 1)) * innerW;
    };
    const getY = (val: number) => padTop + innerH - (val / yMax) * innerH;

    const makeSeriesPoints = (picker: (pt: AdminActivityPoint) => number) =>
      series.map((pt, idx) => ({ x: getX(idx), y: getY(picker(pt)), val: picker(pt) }));

    const visitsPts = makeSeriesPoints((p) => p.websiteVisits);
    const viewsPts = makeSeriesPoints((p) => p.productViews);
    const storesPts = makeSeriesPoints((p) => p.storeVisits);
    const waPts = makeSeriesPoints((p) => p.whatsappClicks);

    // Choose area baseline under primary visible series (Website Visits preferred, else first active)
    const areaPts = activeChartSeries.websiteVisits
      ? visitsPts
      : activeChartSeries.productViews
      ? viewsPts
      : activeChartSeries.storeVisits
      ? storesPts
      : waPts;

    const areaLine = buildSmoothPath(areaPts);
    const areaPath =
      areaPts.length > 0
        ? `${areaLine} L ${areaPts[areaPts.length - 1].x} ${padTop + innerH} L ${areaPts[0].x} ${
            padTop + innerH
          } Z`
        : '';

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      innerH,
      yTicks,
      getY,
      getX,
      series,
      visitsPts,
      viewsPts,
      storesPts,
      waPts,
      visitsPath: buildSmoothPath(visitsPts),
      viewsPath: buildSmoothPath(viewsPts),
      storesPath: buildSmoothPath(storesPts),
      waPath: buildSmoothPath(waPts),
      areaPath,
    };
  }, [analytics?.activitySeries, activeChartSeries]);

  const pageHeading =
    activeSection === 'analytics'
      ? 'Overview'
      : activeSection === 'accounts'
      ? 'Account Deletion'
      : 'Advertisements';

  const searchPlaceholder =
    activeSection === 'analytics'
      ? 'Search vendors by store name or location...'
      : activeSection === 'accounts'
      ? 'Search registered accounts by name, email, or store...'
      : 'Search advertisements by title, advertiser, or placement...';

  const getAdStatusBadge = (ad: Advertisement) => {
    const status = ad.computedStatus || 'active';
    if (status === 'active') {
      return (
        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
          Active
        </span>
      );
    }
    if (status === 'scheduled') {
      return (
        <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
          Scheduled
        </span>
      );
    }
    if (status === 'expired') {
      return (
        <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
          Expired
        </span>
      );
    }
    return (
      <span className="text-[11px] font-semibold text-stone-700 bg-stone-100 border border-stone-200 px-2 py-0.5 rounded-md">
        Paused
      </span>
    );
  };

  // Shared Sidebar Navigation Content (STRICTLY ONLY the 3 approved items)
  const renderSidebarNav = () => (
    <div className="flex flex-col h-full bg-white">
      <div className="h-16 px-5 border-b border-stone-200 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <VendoraLogo size="sm" showSubtitle={false} />
          <span className="text-[11px] font-semibold text-stone-500 whitespace-nowrap">
            Admin
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          className="lg:hidden w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center cursor-pointer"
          aria-label="Close Sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-3.5 space-y-1.5" aria-label="Admin Portal Sections">
        <button
          type="button"
          onClick={() => handleSelectSection('analytics')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer whitespace-nowrap ${
            activeSection === 'analytics'
              ? 'bg-stone-900 text-white font-semibold'
              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 font-medium'
          }`}
        >
          <BarChart3
            className={`w-4 h-4 shrink-0 ${
              activeSection === 'analytics' ? 'text-emerald-400' : 'text-stone-500'
            }`}
          />
          <span>Analytics</span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectSection('accounts')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer whitespace-nowrap ${
            activeSection === 'accounts'
              ? 'bg-stone-900 text-white font-semibold'
              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 font-medium'
          }`}
        >
          <Trash2
            className={`w-4 h-4 shrink-0 ${
              activeSection === 'accounts' ? 'text-rose-400' : 'text-stone-500'
            }`}
          />
          <span>Account Deletion</span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectSection('advertisements')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer whitespace-nowrap ${
            activeSection === 'advertisements'
              ? 'bg-stone-900 text-white font-semibold'
              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 font-medium'
          }`}
        >
          <Megaphone
            className={`w-4 h-4 shrink-0 ${
              activeSection === 'advertisements' ? 'text-amber-400' : 'text-stone-500'
            }`}
          />
          <span>Advertisements</span>
        </button>
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#fafaf9] text-stone-900 flex">
      {/* Desktop Vertical Sidebar */}
      {desktopSidebarOpen && (
        <aside className="hidden lg:block w-64 shrink-0 border-r border-stone-200 bg-white sticky top-0 h-screen">
          {renderSidebarNav()}
        </aside>
      )}

      {/* Mobile / Tablet Slide-out Sidebar Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[85vw] h-full border-r border-stone-200 bg-white z-10 shadow-2xl">
            {renderSidebarNav()}
          </aside>
        </div>
      )}

      {/* Right Main Column (Top Header + Main Workspace) */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-stone-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: Top-left Hamburger + Page Title */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleToggleSidebar}
              className="w-10 h-10 rounded-xl bg-stone-100 hover:bg-stone-200 active:bg-stone-300 text-stone-900 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Toggle Admin Sidebar"
              title="Toggle Navigation Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-stone-900 tracking-tight whitespace-nowrap">
              {pageHeading}
            </h1>
          </div>

          {/* Center: Functional Search Input */}
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-10 pr-8 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right: Date Range Filter (on Overview) + Admin Session & Sign Out */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {activeSection === 'analytics' && (
              <div className="hidden xl:flex items-center gap-1.5 bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1.5">
                <Calendar className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                <select
                  aria-label="Analytics timeframe"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value as AnalyticsDateRange)}
                  className="text-xs font-semibold text-stone-800 bg-transparent focus:outline-none cursor-pointer"
                >
                  {DATE_RANGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="hidden sm:flex flex-col items-end leading-tight">
              <span className="text-xs font-semibold text-stone-900">
                {user?.displayName || 'Administrator'}
              </span>
              <span className="text-[11px] font-mono text-stone-500">
                {user?.email}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Sign Out of Admin Portal"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-600" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Mobile Search Bar */}
        <div className="md:hidden bg-white border-b border-stone-200 px-4 py-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full pl-9 pr-8 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:border-emerald-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Main Content Viewport */}
        <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {feedbackMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm flex items-center justify-between gap-3">
              <span>{feedbackMessage}</span>
              <button
                type="button"
                onClick={() => setFeedbackMessage(null)}
                className="text-emerald-700 hover:text-emerald-950 cursor-pointer shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs sm:text-sm flex items-center justify-between gap-3">
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-rose-700 hover:text-rose-950 cursor-pointer shrink-0"
                aria-label="Dismiss error"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ============================================================== */}
          {/* 1. OVERVIEW / ANALYTICS (DEFAULT LANDING VIEW)                 */}
          {/* ============================================================== */}
          {activeSection === 'analytics' && (
            <div className="space-y-6">
              {/* Row 1: 4 Real Marketplace Statistic Cards */}
              {analyticsLoading && !analytics ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-32 bg-white border border-stone-200 rounded-2xl animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {/* Card 1: Total Vendors */}
                  <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-stone-900">Total Vendors</p>
                        <p className="text-xs text-stone-500 mt-0.5">
                          {DATE_RANGE_OPTIONS.find((d) => d.value === dateRange)?.label}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Store className="w-4 h-4" />
                      </div>
                    </div>
                    <div>
                      <div className="text-2xl sm:text-3xl font-bold text-stone-900 tabular-nums">
                        {dateRange === 'all'
                          ? (analytics?.totalVendors ?? 0).toLocaleString()
                          : (analytics?.vendorsInRange ?? 0).toLocaleString()}
                      </div>
                      <p className="text-xs text-stone-500 mt-1 tabular-nums">
                        {dateRange === 'all'
                          ? 'Registered vendor stores on Vendora'
                          : `New in period · ${analytics?.totalVendors ?? 0} registered total`}
                      </p>
                    </div>
                  </div>

                  {/* Card 2: Total Products */}
                  <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-stone-900">Total Products</p>
                        <p className="text-xs text-stone-500 mt-0.5">
                          {DATE_RANGE_OPTIONS.find((d) => d.value === dateRange)?.label}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-stone-100 border border-stone-200 text-stone-800 flex items-center justify-center shrink-0">
                        <Package className="w-4 h-4" />
                      </div>
                    </div>
                    <div>
                      <div className="text-2xl sm:text-3xl font-bold text-stone-900 tabular-nums">
                        {dateRange === 'all'
                          ? (analytics?.totalProducts ?? 0).toLocaleString()
                          : (analytics?.productsInRange ?? 0).toLocaleString()}
                      </div>
                      <p className="text-xs text-stone-500 mt-1 tabular-nums">
                        {dateRange === 'all'
                          ? 'Active listings (excludes deleted items)'
                          : `Uploaded in period · ${analytics?.totalProducts ?? 0} active total`}
                      </p>
                    </div>
                  </div>

                  {/* Card 3: Website Visitors */}
                  <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-stone-900">Website Visitors</p>
                        <p className="text-xs text-stone-500 mt-0.5">
                          {DATE_RANGE_OPTIONS.find((d) => d.value === dateRange)?.label}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-amber-50 border border-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4" />
                      </div>
                    </div>
                    <div>
                      <div className="text-2xl sm:text-3xl font-bold text-stone-900 tabular-nums">
                        {(analytics?.uniqueVisitors ?? 0).toLocaleString()}
                      </div>
                      <p className="text-xs text-stone-500 mt-1 tabular-nums">
                        Unique visitors · {(analytics?.totalVisits ?? 0).toLocaleString()} page views
                      </p>
                    </div>
                  </div>

                  {/* Card 4: Total Product Views / Engagement */}
                  <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-stone-900">Product Views &amp; Engagement</p>
                        <p className="text-xs text-stone-500 mt-0.5">
                          {DATE_RANGE_OPTIONS.find((d) => d.value === dateRange)?.label}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Eye className="w-4 h-4" />
                      </div>
                    </div>
                    <div>
                      <div className="text-2xl sm:text-3xl font-bold text-stone-900 tabular-nums">
                        {(analytics?.totalEngagement ?? 0).toLocaleString()}
                      </div>
                      <p className="text-xs text-stone-500 mt-1 tabular-nums truncate">
                        {analytics?.totalProductViews ?? 0} product views · {analytics?.totalStoreVisits ?? 0} store visits · {analytics?.totalWhatsappClicks ?? 0} WhatsApp
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Row 2: Marketplace Activity Analytics Chart */}
              <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-stone-900 tracking-tight">
                      Marketplace Activity
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Real website visits, product views, vendor store visits, and WhatsApp enquiries over time.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex bg-stone-100 border border-stone-200 rounded-xl p-1">
                      {DATE_RANGE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setDateRange(opt.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            dateRange === opt.value
                              ? 'bg-stone-900 text-white'
                              : 'text-stone-600 hover:text-stone-900'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => loadAnalytics(dateRange)}
                      disabled={analyticsLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${analyticsLoading ? 'animate-spin' : ''}`} />
                      <span>Refresh</span>
                    </button>
                  </div>
                </div>

                {/* Inline Real Metric Summary & Interactive Series Toggles */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 pb-2 border-b border-stone-100">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveChartSeries((prev) => ({ ...prev, websiteVisits: !prev.websiteVisits }))
                    }
                    className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      activeChartSeries.websiteVisits
                        ? 'bg-emerald-50/60 border-emerald-200'
                        : 'bg-stone-50 border-stone-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-medium text-stone-600">
                      <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 shrink-0" />
                      <span>Website Visits</span>
                    </div>
                    <div className="text-lg font-bold text-stone-900 tabular-nums mt-1">
                      {(analytics?.totalVisits ?? 0).toLocaleString()}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveChartSeries((prev) => ({ ...prev, productViews: !prev.productViews }))
                    }
                    className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      activeChartSeries.productViews
                        ? 'bg-stone-100 border-stone-300'
                        : 'bg-stone-50 border-stone-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-medium text-stone-600">
                      <span className="w-2.5 h-2.5 rounded-xs bg-stone-900 shrink-0" />
                      <span>Product Views</span>
                    </div>
                    <div className="text-lg font-bold text-stone-900 tabular-nums mt-1">
                      {(analytics?.totalProductViews ?? 0).toLocaleString()}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveChartSeries((prev) => ({ ...prev, storeVisits: !prev.storeVisits }))
                    }
                    className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      activeChartSeries.storeVisits
                        ? 'bg-amber-50/70 border-amber-200'
                        : 'bg-stone-50 border-stone-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-medium text-stone-600">
                      <span className="w-2.5 h-2.5 rounded-xs bg-amber-600 shrink-0" />
                      <span>Store Visits</span>
                    </div>
                    <div className="text-lg font-bold text-stone-900 tabular-nums mt-1">
                      {(analytics?.totalStoreVisits ?? 0).toLocaleString()}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveChartSeries((prev) => ({
                        ...prev,
                        whatsappClicks: !prev.whatsappClicks,
                      }))
                    }
                    className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      activeChartSeries.whatsappClicks
                        ? 'bg-teal-50/70 border-teal-200'
                        : 'bg-stone-50 border-stone-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-medium text-stone-600">
                      <span className="w-2.5 h-2.5 rounded-xs bg-teal-600 shrink-0" />
                      <span>WhatsApp Clicks</span>
                    </div>
                    <div className="text-lg font-bold text-stone-900 tabular-nums mt-1">
                      {(analytics?.totalWhatsappClicks ?? 0).toLocaleString()}
                    </div>
                  </button>
                </div>

                {/* SVG Area & Multi-Series Line Chart */}
                {analyticsLoading && !analytics ? (
                  <div className="h-60 bg-stone-50 rounded-xl animate-pulse" />
                ) : !chartModel ? (
                  <div className="py-12 px-4 text-center bg-stone-50/70 border border-dashed border-stone-200 rounded-xl space-y-2">
                    <BarChart3 className="w-7 h-7 text-stone-300 mx-auto" />
                    <p className="text-sm font-semibold text-stone-800">
                      No marketplace activity recorded in this timeframe
                    </p>
                    <p className="text-xs text-stone-500 max-w-md mx-auto">
                      Chart curves appear automatically as visitors browse Vendora, view products, open merchant shops, and initiate WhatsApp enquiries.
                    </p>
                  </div>
                ) : (
                  <div className="relative">
                    <svg
                      viewBox={`0 0 ${chartModel.width} ${chartModel.height}`}
                      className="w-full h-56 sm:h-64 overflow-visible"
                      role="img"
                      aria-label="Vendora marketplace activity over time"
                      onMouseLeave={() => setHoveredBucketIndex(null)}
                    >
                      <defs>
                        <linearGradient id="vendoraAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#059669" stopOpacity="0.18" />
                          <stop offset="100%" stopColor="#059669" stopOpacity="0.01" />
                        </linearGradient>
                      </defs>

                      {/* Horizontal dashed gridlines & Y ticks */}
                      {chartModel.yTicks.map((tick, idx) => {
                        const y = chartModel.getY(tick);
                        return (
                          <g key={idx}>
                            <line
                              x1={chartModel.padLeft}
                              y1={y}
                              x2={chartModel.width - chartModel.padRight}
                              y2={y}
                              stroke="#e7e5e4"
                              strokeDasharray={idx === 0 ? undefined : '4 4'}
                              strokeWidth="1"
                            />
                            <text
                              x={chartModel.padLeft - 8}
                              y={y + 4}
                              textAnchor="end"
                              className="fill-stone-400 text-[10px] font-mono tabular-nums"
                            >
                              {Math.round(tick)}
                            </text>
                          </g>
                        );
                      })}

                      {/* Subtle Area Fill */}
                      {chartModel.areaPath && (
                        <path d={chartModel.areaPath} fill="url(#vendoraAreaGrad)" />
                      )}

                      {/* Active Series Curves */}
                      {activeChartSeries.websiteVisits && (
                        <path
                          d={chartModel.visitsPath}
                          fill="none"
                          stroke="#059669"
                          strokeWidth="2.25"
                          strokeLinecap="round"
                        />
                      )}
                      {activeChartSeries.productViews && (
                        <path
                          d={chartModel.viewsPath}
                          fill="none"
                          stroke="#1c1917"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      )}
                      {activeChartSeries.storeVisits && (
                        <path
                          d={chartModel.storesPath}
                          fill="none"
                          stroke="#d97706"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      )}
                      {activeChartSeries.whatsappClicks && (
                        <path
                          d={chartModel.waPath}
                          fill="none"
                          stroke="#0d9488"
                          strokeWidth="2"
                          strokeDasharray="5 3"
                          strokeLinecap="round"
                        />
                      )}

                      {/* Data Dots + Hover Hit Targets + X Labels */}
                      {chartModel.series.map((pt, idx) => {
                        const x = chartModel.getX(idx);
                        const labelStride =
                          chartModel.series.length > 14
                            ? Math.ceil(chartModel.series.length / 7)
                            : chartModel.series.length > 8
                            ? 2
                            : 1;
                        const showLabel =
                          idx === 0 ||
                          idx === chartModel.series.length - 1 ||
                          idx % labelStride === 0;
                        const isHovered = hoveredBucketIndex === idx;

                        return (
                          <g key={pt.dateKey}>
                            {isHovered && (
                              <line
                                x1={x}
                                y1={chartModel.padTop}
                                x2={x}
                                y2={chartModel.padTop + chartModel.innerH}
                                stroke="#a8a29e"
                                strokeDasharray="3 3"
                                strokeWidth="1"
                              />
                            )}
                            {activeChartSeries.websiteVisits && (
                              <circle
                                cx={x}
                                cy={chartModel.visitsPts[idx].y}
                                r={isHovered ? 4.5 : 3}
                                fill="#059669"
                                stroke="#ffffff"
                                strokeWidth="1.5"
                              />
                            )}
                            {activeChartSeries.productViews && (
                              <circle
                                cx={x}
                                cy={chartModel.viewsPts[idx].y}
                                r={isHovered ? 4.5 : 2.75}
                                fill="#1c1917"
                                stroke="#ffffff"
                                strokeWidth="1.5"
                              />
                            )}
                            {activeChartSeries.storeVisits && (
                              <circle
                                cx={x}
                                cy={chartModel.storesPts[idx].y}
                                r={isHovered ? 4.5 : 2.75}
                                fill="#d97706"
                                stroke="#ffffff"
                                strokeWidth="1.5"
                              />
                            )}
                            {activeChartSeries.whatsappClicks && (
                              <circle
                                cx={x}
                                cy={chartModel.waPts[idx].y}
                                r={isHovered ? 4.5 : 2.75}
                                fill="#0d9488"
                                stroke="#ffffff"
                                strokeWidth="1.5"
                              />
                            )}

                            {showLabel && (
                              <text
                                x={x}
                                y={chartModel.height - 6}
                                textAnchor="middle"
                                className="fill-stone-500 text-[10px] font-medium"
                              >
                                {pt.label}
                              </text>
                            )}

                            {/* Wide interactive column hit area */}
                            <rect
                              x={x - 16}
                              y={chartModel.padTop}
                              width={32}
                              height={chartModel.innerH}
                              fill="transparent"
                              className="cursor-pointer"
                              onMouseEnter={() => setHoveredBucketIndex(idx)}
                            />
                          </g>
                        );
                      })}
                    </svg>

                    {/* Real-data hover inspection readout */}
                    {hoveredBucketIndex !== null && chartModel.series[hoveredBucketIndex] && (
                      <div className="mt-2 px-3.5 py-2 rounded-xl bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <span className="font-semibold text-stone-900">
                          {chartModel.series[hoveredBucketIndex].label}
                        </span>
                        <div className="flex flex-wrap items-center gap-4 tabular-nums text-stone-700">
                          <span>
                            Website Visits:{' '}
                            <strong className="text-emerald-700">
                              {chartModel.series[hoveredBucketIndex].websiteVisits}
                            </strong>
                          </span>
                          <span>
                            Product Views:{' '}
                            <strong className="text-stone-900">
                              {chartModel.series[hoveredBucketIndex].productViews}
                            </strong>
                          </span>
                          <span>
                            Store Visits:{' '}
                            <strong className="text-amber-700">
                              {chartModel.series[hoveredBucketIndex].storeVisits}
                            </strong>
                          </span>
                          <span>
                            WhatsApp Clicks:{' '}
                            <strong className="text-teal-700">
                              {chartModel.series[hoveredBucketIndex].whatsappClicks}
                            </strong>
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Honest Historical Tracking Notice */}
                <div className="pt-3 border-t border-stone-100 flex items-start gap-2.5 text-xs text-stone-500">
                  <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <p>
                    {analytics?.historicalNote ||
                      'Historical visitor and engagement counts prior to tracking activation are unavailable.'}{' '}
                    Earliest tracked record:{' '}
                    <span className="font-mono text-stone-700">
                      {analytics?.trackingStartedAt
                        ? formatDateTimeShort(analytics.trackingStartedAt)
                        : 'Awaiting first tracked event'}
                    </span>
                    .
                  </p>
                </div>
              </section>

              {/* Row 3: Most Engaged Vendors (NO product thumbnails, NO fake sales figures) */}
              <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-stone-900 tracking-tight">
                      Most Engaged Vendors
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Ranked by real store visits, product views, and WhatsApp enquiries. WhatsApp clicks indicate buyer enquiries, not completed off-platform sales.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label htmlFor="vendor-sort" className="text-xs text-stone-500 font-medium">
                      Rank by
                    </label>
                    <select
                      id="vendor-sort"
                      value={vendorSort}
                      onChange={(e) => setVendorSort(e.target.value as VendorSortKey)}
                      className="text-xs font-semibold text-stone-800 bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 focus:outline-none focus:border-emerald-600 cursor-pointer"
                    >
                      <option value="engagement">Highest Engagement</option>
                      <option value="storeVisits">Most Store Visits</option>
                      <option value="productViews">Most Product Views</option>
                      <option value="whatsappClicks">Most WhatsApp Clicks</option>
                    </select>
                  </div>
                </div>

                {analyticsLoading && !analytics ? (
                  <div className="p-8 text-center text-sm text-stone-500">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-700" />
                    Loading vendor engagement rankings...
                  </div>
                ) : filteredEngagedVendors.length === 0 ? (
                  <div className="py-12 px-4 text-center space-y-2">
                    <Store className="w-8 h-8 text-stone-300 mx-auto" />
                    <p className="text-sm font-semibold text-stone-800">
                      {searchQuery
                        ? 'No vendors match your search filter'
                        : 'No registered vendors found yet'}
                    </p>
                    <p className="text-xs text-stone-500 max-w-md mx-auto">
                      {searchQuery
                        ? 'Clear the header search box to see all registered vendors.'
                        : 'Vendors will appear here once merchants complete store onboarding and receive store visits, product views, or WhatsApp enquiries.'}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-stone-50 border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                          <th className="py-3 px-4 w-14">Rank</th>
                          <th className="py-3 px-4">Vendor / Store</th>
                          <th className="py-3 px-4 text-right">Store Visits</th>
                          <th className="py-3 px-4 text-right">Product Views</th>
                          <th className="py-3 px-4 text-right">WhatsApp Clicks</th>
                          <th className="py-3 px-4 text-right">Products Listed</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
                        {filteredEngagedVendors.map((vendor, index) => (
                          <tr
                            key={vendor.sellerId}
                            className="hover:bg-stone-50/80 transition-colors"
                          >
                            <td className="py-3.5 px-4 font-mono text-xs font-bold text-stone-500 tabular-nums">
                              #{index + 1}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-semibold text-stone-900">
                                {vendor.shopName}
                              </div>
                              <div className="text-xs text-stone-500 mt-0.5 flex items-center gap-1.5">
                                <span>{vendor.location}</span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    vendor.approvalStatus === 'approved'
                                      ? 'text-emerald-700 font-medium'
                                      : 'text-amber-700 font-medium'
                                  }
                                >
                                  {vendor.approvalStatus === 'approved'
                                    ? 'Approved'
                                    : vendor.approvalStatus}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono font-semibold text-stone-900 tabular-nums">
                              {vendor.storeVisits.toLocaleString()}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono font-semibold text-stone-900 tabular-nums">
                              {vendor.productViews.toLocaleString()}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                              <span className="inline-flex items-center justify-end gap-1">
                                <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                                <span>{vendor.whatsappClicks.toLocaleString()}</span>
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono text-stone-600 tabular-nums">
                              {vendor.productsCount.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* 2. ACCOUNT DELETION                                            */}
          {/* ============================================================== */}
          {activeSection === 'accounts' && (
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-stone-900 tracking-tight">
                    Registered Accounts
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                    Inspect customer and vendor accounts and permanently delete unwanted records from PostgreSQL.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex bg-white border border-stone-200 rounded-xl p-1">
                    {(['all', 'vendor', 'customer'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setAccountTypeFilter(t)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                          accountTypeFilter === t
                            ? 'bg-stone-900 text-white'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        {t === 'all' ? 'All' : t === 'vendor' ? 'Vendors' : 'Customers'}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={loadAccounts}
                    disabled={accountsLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${accountsLoading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                        <th className="py-3 px-4">Account Name</th>
                        <th className="py-3 px-4">Account Email</th>
                        <th className="py-3 px-4">Account Type</th>
                        <th className="py-3 px-4">Created Date</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
                      {accountsLoading && accounts.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-stone-500">
                            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-700" />
                            Loading registered accounts...
                          </td>
                        </tr>
                      ) : filteredAccounts.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-stone-500">
                            No matching accounts found.
                          </td>
                        </tr>
                      ) : (
                        filteredAccounts.map((acc) => {
                          const isProtectedOwner =
                            acc.isOwner || acc.email.toLowerCase() === 'antonioelyudo@gmail.com';
                          return (
                            <tr key={acc.id} className="hover:bg-stone-50/80 transition-colors">
                              <td className="py-3.5 px-4">
                                <div className="font-semibold text-stone-900">
                                  {acc.displayName || 'Unnamed User'}
                                </div>
                                {acc.shopName && (
                                  <div className="text-xs text-stone-500">
                                    Store: {acc.shopName}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 font-mono text-xs text-stone-700">
                                {acc.email}
                              </td>
                              <td className="py-3.5 px-4">
                                {acc.accountType === 'admin' ? (
                                  <span className="text-xs font-semibold text-stone-900">
                                    Admin
                                  </span>
                                ) : acc.accountType === 'vendor' ? (
                                  <span className="text-xs font-semibold text-emerald-700">
                                    Vendor
                                  </span>
                                ) : (
                                  <span className="text-xs font-medium text-stone-600">
                                    Customer
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-stone-600">
                                {formatDateShort(acc.createdAt)}
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                {isProtectedOwner ? (
                                  <span className="text-xs font-semibold text-stone-400">
                                    Protected Owner
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTargetAccount(acc)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete Account</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ============================================================== */}
          {/* 3. ADVERTISEMENTS                                              */}
          {/* ============================================================== */}
          {activeSection === 'advertisements' && (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-stone-900 tracking-tight">
                    Sponsored Placements
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                    Create, schedule, publish, pause, and remove advertisements displayed across Vendora.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex bg-white border border-stone-200 rounded-xl p-1">
                    {(['all', 'active', 'scheduled', 'paused', 'expired'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setAdStatusFilter(st)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                          adStatusFilter === st
                            ? 'bg-stone-900 text-white'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={openCreateAdForm}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Advertisement</span>
                  </button>
                </div>
              </div>

              {/* Create / Edit Advertisement Form */}
              {adFormOpen && (
                <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                    <h3 className="text-base font-bold text-stone-900">
                      {editingAd ? 'Edit Advertisement' : 'Create Advertisement'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setAdFormOpen(false);
                        setEditingAd(null);
                      }}
                      className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
                      aria-label="Close form"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Image Upload + Preview */}
                    <div className="md:col-span-2 flex flex-col sm:flex-row sm:items-center gap-4 p-4 bg-stone-50 border border-stone-200 rounded-xl">
                      <div className="w-28 h-24 rounded-xl bg-white border border-stone-200 overflow-hidden flex items-center justify-center shrink-0">
                        {adImageUrl ? (
                          <img
                            src={adImageUrl}
                            alt="Ad preview"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <Megaphone className="w-6 h-6 text-stone-300" />
                        )}
                      </div>

                      <div className="space-y-2 flex-1">
                        <label className="block text-xs font-semibold text-stone-700">
                          Advertisement Image *
                        </label>
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-stone-300 hover:bg-stone-100 text-xs font-semibold text-stone-800 cursor-pointer">
                            {isUploadingAdImage ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Uploading...</span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-3.5 h-3.5" />
                                <span>Upload Image</span>
                              </>
                            )}
                            <input
                              type="file"
                              accept="image/jpeg,image/jpg,image/png,image/webp"
                              onChange={handleAdImageFileChange}
                              className="hidden"
                              disabled={isUploadingAdImage}
                            />
                          </label>
                          {adImageUrl && (
                            <span className="text-[11px] font-mono text-stone-500 truncate max-w-xs">
                              {adImageUrl}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-500">
                          JPG, PNG, or WEBP up to 5 MB. Stored permanently in Vendora database storage.
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Title *
                      </label>
                      <input
                        type="text"
                        value={adTitle}
                        onChange={(e) => setAdTitle(e.target.value)}
                        placeholder="e.g. Lagos Leather Craft Clearance"
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Advertiser / Business Name *
                      </label>
                      <input
                        type="text"
                        value={adAdvertiserName}
                        onChange={(e) => setAdAdvertiserName(e.target.value)}
                        placeholder="e.g. Kolawole Artisan Studio"
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Short Description
                      </label>
                      <textarea
                        rows={2}
                        value={adDescription}
                        onChange={(e) => setAdDescription(e.target.value)}
                        placeholder="Concise promotional summary shown to shoppers..."
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Destination / Product Contact Link *
                      </label>
                      <input
                        type="text"
                        value={adDestinationUrl}
                        onChange={(e) => setAdDestinationUrl(e.target.value)}
                        placeholder="https://wa.me/234... or /shops/store-slug"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Placement Location on Vendora *
                      </label>
                      <select
                        value={adPlacement}
                        onChange={(e) => setAdPlacement(e.target.value as AdvertisementPlacement)}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                      >
                        {PLACEMENT_OPTIONS.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Start Date *
                      </label>
                      <input
                        type="datetime-local"
                        value={adStartDate}
                        onChange={(e) => setAdStartDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        End Date (Auto-expires after) *
                      </label>
                      <input
                        type="datetime-local"
                        value={adEndDate}
                        onChange={(e) => setAdEndDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-stone-200">
                    <button
                      type="button"
                      onClick={() => {
                        setAdFormOpen(false);
                        setEditingAd(null);
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSavingAd || isUploadingAdImage}
                      onClick={() => handleSaveAd('paused')}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-800 bg-white border border-stone-300 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                    >
                      Save as Paused
                    </button>
                    <button
                      type="button"
                      disabled={isSavingAd || isUploadingAdImage}
                      onClick={() => handleSaveAd('published')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 cursor-pointer disabled:opacity-50"
                    >
                      {isSavingAd && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{editingAd ? 'Update & Publish' : 'Save & Publish'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Advertisements List */}
              <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
                {adsLoading && ads.length === 0 ? (
                  <div className="py-12 text-center text-stone-500 text-sm">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-700" />
                    Loading advertisements...
                  </div>
                ) : filteredAds.length === 0 ? (
                  <div className="py-14 px-4 text-center space-y-3">
                    <Megaphone className="w-8 h-8 text-stone-300 mx-auto" />
                    <div>
                      <h3 className="text-sm font-bold text-stone-900">
                        {ads.length === 0
                          ? 'No advertisements created yet'
                          : 'No advertisements match your current filter'}
                      </h3>
                      <p className="text-xs text-stone-500 mt-1">
                        {ads.length === 0
                          ? 'Create your first sponsored placement to display it on the Vendora marketplace.'
                          : 'Try switching status tabs or clearing the search box.'}
                      </p>
                    </div>
                    {ads.length === 0 && (
                      <button
                        type="button"
                        onClick={openCreateAdForm}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Advertisement</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {filteredAds.map((ad) => {
                      const placementLabel =
                        PLACEMENT_OPTIONS.find((p) => p.value === ad.placement)?.label ||
                        ad.placement;
                      const isExpired = ad.computedStatus === 'expired';
                      return (
                        <div
                          key={ad.id}
                          className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-stone-50/70 transition-colors"
                        >
                          <div className="flex items-start gap-4 min-w-0">
                            <img
                              src={ad.imageUrl}
                              alt={ad.title}
                              referrerPolicy="no-referrer"
                              className="w-20 h-16 rounded-xl object-cover border border-stone-200 bg-stone-100 shrink-0"
                            />
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-bold text-stone-900 truncate">
                                  {ad.title}
                                </h3>
                                {getAdStatusBadge(ad)}
                                <span className="text-xs font-medium text-stone-500">
                                  · {placementLabel}
                                </span>
                              </div>

                              <p className="text-xs text-stone-600 line-clamp-1">
                                Advertiser:{' '}
                                <span className="font-semibold text-stone-800">
                                  {ad.advertiserName}
                                </span>
                                {ad.description ? ` — ${ad.description}` : ''}
                              </p>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-stone-500 tabular-nums">
                                <span>
                                  {formatDateTimeShort(ad.startDate)} →{' '}
                                  {formatDateTimeShort(ad.endDate)}
                                </span>
                                <span className="inline-flex items-center gap-1 text-emerald-700 truncate max-w-xs">
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                  {ad.destinationUrl}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {!isExpired && (
                              <button
                                type="button"
                                onClick={() => handleToggleAdPublish(ad)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                  ad.status === 'published'
                                    ? 'text-amber-700 bg-amber-50 hover:bg-amber-100 border-amber-200'
                                    : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                                }`}
                              >
                                {ad.status === 'published' ? (
                                  <>
                                    <PauseCircle className="w-3.5 h-3.5" />
                                    <span>Pause</span>
                                  </>
                                ) : (
                                  <>
                                    <PlayCircle className="w-3.5 h-3.5" />
                                    <span>Publish</span>
                                  </>
                                )}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => openEditAdForm(ad)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-700 bg-white hover:bg-stone-100 border border-stone-200 transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTargetAd(ad)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* ============================================================== */}
      {/* PERMANENT ACCOUNT DELETION CONFIRMATION MODAL                  */}
      {/* ============================================================== */}
      {deleteTargetAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-stone-900">Delete Account</h3>
                <p className="text-xs font-mono text-stone-500 break-all">
                  {deleteTargetAccount.email}
                </p>
              </div>
            </div>

            <p className="text-sm text-stone-700 leading-relaxed">
              Are you sure you want to permanently delete this account? This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setDeleteTargetAccount(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={handleConfirmDeleteAccount}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer disabled:opacity-50"
              >
                {isDeletingAccount && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Permanently Delete Account</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* ADVERTISEMENT DELETION CONFIRMATION MODAL                      */}
      {/* ============================================================== */}
      {deleteTargetAd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-stone-900">Delete Advertisement</h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Are you sure you want to permanently delete &ldquo;{deleteTargetAd.title}&rdquo;? It
              will immediately stop appearing on Vendora.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeletingAd}
                onClick={() => setDeleteTargetAd(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingAd}
                onClick={handleConfirmDeleteAd}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer disabled:opacity-50"
              >
                {isDeletingAd && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Advertisement</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
