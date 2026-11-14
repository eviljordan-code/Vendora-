import { authStorage } from '../services/api';

export interface ShoppingPreferences {
  defaultSort: 'newest' | 'price_asc' | 'price_desc';
  preferredCategorySlug: string;
  inStockOnly: boolean;
}

export interface NotificationPreferences {
  marketplaceAnnouncements: boolean;
  newProductAlerts: boolean;
  orderStatusUpdates: boolean;
}

const PREF_STORAGE_KEY = 'markethub_shopping_preferences';
const NOTIF_STORAGE_KEY = 'markethub_notification_preferences';

export const DEFAULT_SHOPPING_PREFERENCES: ShoppingPreferences = {
  defaultSort: 'newest',
  preferredCategorySlug: '',
  inStockOnly: false,
};

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  marketplaceAnnouncements: true,
  newProductAlerts: true,
  orderStatusUpdates: true,
};

export const preferencesStorage = {
  getShoppingPreferences(): ShoppingPreferences {
    try {
      const stored = localStorage.getItem(PREF_STORAGE_KEY);
      if (stored) {
        return { ...DEFAULT_SHOPPING_PREFERENCES, ...JSON.parse(stored) };
      }
    } catch {
      // Fallback
    }
    return DEFAULT_SHOPPING_PREFERENCES;
  },

  saveShoppingPreferences(prefs: Partial<ShoppingPreferences>): ShoppingPreferences {
    try {
      const current = this.getShoppingPreferences();
      const updated = { ...current, ...prefs };
      localStorage.setItem(PREF_STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('markethub_preferences_updated', { detail: updated }));
      return updated;
    } catch {
      return DEFAULT_SHOPPING_PREFERENCES;
    }
  },

  clearShoppingPreferences(): void {
    try {
      localStorage.removeItem(PREF_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent('markethub_preferences_updated', { detail: DEFAULT_SHOPPING_PREFERENCES }));
    } catch {
      // Ignore
    }
  },

  getNotificationPreferences(): NotificationPreferences {
    try {
      const stored = localStorage.getItem(NOTIF_STORAGE_KEY);
      if (stored) {
        return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...JSON.parse(stored) };
      }
    } catch {
      // Fallback
    }
    return DEFAULT_NOTIFICATION_PREFERENCES;
  },

  saveNotificationPreferences(prefs: Partial<NotificationPreferences>): NotificationPreferences {
    try {
      const current = this.getNotificationPreferences();
      const updated = { ...current, ...prefs };
      localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    } catch {
      return DEFAULT_NOTIFICATION_PREFERENCES;
    }
  },

  /**
   * Resolves the isolated wishlist storage key:
   * - If an authenticated account (admin or merchant) is logged in: returns 'markethub_wishlist_user_{userId}'
   * - If an ordinary anonymous buyer: returns 'markethub_wishlist_visitor_{visitorId}'
   * This guarantees that anonymous visitors on different devices/browsers are completely separate,
   * and admin/seller accounts never inherit or leak anonymous visitor favourites!
   */
  getWishlistStorageKey(): string {
    try {
      const user = authStorage.getUser();
      if (user && user.id) {
        return `markethub_wishlist_user_${user.id}`;
      }
    } catch {
      // fallback to visitor
    }
    const visitorId = this.getVisitorId();
    return `markethub_wishlist_visitor_${visitorId}`;
  },

  getWishlist(): string[] {
    try {
      const key = this.getWishlistStorageKey();
      let stored = localStorage.getItem(key);

      // One-time graceful migration from legacy global key for anonymous visitors only
      if (!stored && !authStorage.getUser()) {
        const legacy = localStorage.getItem('markethub_wishlist_items');
        if (legacy) {
          stored = legacy;
          localStorage.setItem(key, legacy);
          localStorage.removeItem('markethub_wishlist_items');
        }
      }

      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Fallback
    }
    return [];
  },

  toggleWishlist(productId: string): boolean {
    try {
      const key = this.getWishlistStorageKey();
      const current = this.getWishlist();
      const exists = current.includes(productId);
      const updated = exists ? current.filter((id) => id !== productId) : [...current, productId];
      localStorage.setItem(key, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('markethub_wishlist_updated', { detail: updated }));
      return !exists;
    } catch {
      return false;
    }
  },

  clearWishlist(): void {
    try {
      const key = this.getWishlistStorageKey();
      localStorage.removeItem(key);
      window.dispatchEvent(new CustomEvent('markethub_wishlist_updated', { detail: [] }));
    } catch {
      // Ignore
    }
  },

  pruneWishlist(validProductIds: string[]): void {
    try {
      if (!Array.isArray(validProductIds)) return;
      const key = this.getWishlistStorageKey();
      const current = this.getWishlist();
      const validSet = new Set(validProductIds);
      const pruned = current.filter((id) => validSet.has(id));
      if (pruned.length !== current.length) {
        localStorage.setItem(key, JSON.stringify(pruned));
        window.dispatchEvent(new CustomEvent('markethub_wishlist_updated', { detail: pruned }));
      }
    } catch {
      // Ignore
    }
  },

  isWishlisted(productId: string): boolean {
    const list = this.getWishlist();
    return list.includes(productId);
  },

  getRecentlyViewed(): string[] {
    try {
      const stored = localStorage.getItem('markethub_recently_viewed');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // Fallback
    }
    return [];
  },

  addRecentlyViewed(productId: string): void {
    try {
      if (!productId) return;
      const current = this.getRecentlyViewed().filter((id) => id !== productId);
      const updated = [productId, ...current].slice(0, 20); // Keep last 20 viewed products
      localStorage.setItem('markethub_recently_viewed', JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('markethub_recently_viewed_updated', { detail: updated }));
    } catch {
      // Ignore
    }
  },

  getComparison(): string[] {
    try {
      const stored = localStorage.getItem('markethub_comparison_items');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // Fallback
    }
    return [];
  },

  toggleComparison(productId: string): { isComparing: boolean; count: number } {
    try {
      const current = this.getComparison();
      const exists = current.includes(productId);
      let updated: string[];
      if (exists) {
        updated = current.filter((id) => id !== productId);
      } else {
        if (current.length >= 4) {
          // Max 4 products can be compared at once
          updated = [...current.slice(1), productId];
        } else {
          updated = [...current, productId];
        }
      }
      localStorage.setItem('markethub_comparison_items', JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('markethub_comparison_updated', { detail: updated }));
      return { isComparing: !exists, count: updated.length };
    } catch {
      return { isComparing: false, count: 0 };
    }
  },

  clearComparison(): void {
    try {
      localStorage.removeItem('markethub_comparison_items');
      window.dispatchEvent(new CustomEvent('markethub_comparison_updated', { detail: [] }));
    } catch {
      // Ignore
    }
  },

  isComparing(productId: string): boolean {
    const list = this.getComparison();
    return list.includes(productId);
  },

  getVisitorId(): string {
    try {
      let vid = localStorage.getItem('markethub_anonymous_visitor_id');
      if (!vid) {
        const oldVid = localStorage.getItem('markethub_visitor_id');
        if (oldVid && oldVid !== 'v_anonymous') {
          vid = oldVid;
        } else {
          const rand = Math.random().toString(36).substring(2, 10);
          const time = Date.now().toString(36);
          const rand2 = Math.random().toString(36).substring(2, 8);
          vid = `v_${time}_${rand}_${rand2}`;
        }
        localStorage.setItem('markethub_anonymous_visitor_id', vid);
        localStorage.setItem('markethub_visitor_id', vid);
      }
      return vid;
    } catch {
      return 'v_anonymous_default';
    }
  },
};
