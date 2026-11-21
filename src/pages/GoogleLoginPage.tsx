import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '../context/NavigationContext';
import { isSupabaseConfigured, signInWithSupabaseGoogle } from '../lib/supabase';
import { AlertCircle, Loader2, ShieldCheck, WifiOff, ArrowRight } from 'lucide-react';
import { VendoraIcon } from '../components/common/VendoraLogo';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Badge } from '@/src/components/ui/badge';
import { Separator } from '@/src/components/ui/separator';

declare global {
  interface Window {
    google?: any;
  }
}

export const GoogleLoginPage: React.FC = () => {
  const { user, loginWithGoogle } = useAuth();
  const { navigate } = useNavigation();
  const { isOnline } = useOnlineStatus();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string>(
    '142160124156-9vrblthdvg1o6vnbc40afkukvpva6hb4.apps.googleusercontent.com'
  );

  useEffect(() => {
    let isMounted = true;
    const fetchConfig = async () => {
      try {
        const configRes = await fetch('/api/auth/google/config').then((r) => r.json());
        if (isMounted && configRes.clientId) {
          setClientId(configRes.clientId);
        }
      } catch (err) {
        console.warn('Could not load Google config:', err);
      }
    };
    fetchConfig();
    return () => {
      isMounted = false;
    };
  }, []);

  if (user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Card className="p-8 text-center rounded-3xl shadow-md space-y-5">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.displayName}
                className="w-16 h-16 rounded-full mx-auto border-2 border-[#E5E4DF] object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-16 h-16 rounded-full mx-auto bg-[#EBF7F2] border border-[#BFE3D5] text-[#0B6B50] font-display font-bold text-xl flex items-center justify-center">
                {user.displayName?.slice(0, 2).toUpperCase() || 'VN'}
              </div>
            )}

            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-bold text-[#141519]">Signed In with Google</h2>
              <p className="text-sm text-[#575B66] font-medium">{user.displayName}</p>
              <div className="pt-1">
                <Badge variant="emerald">
                  {user.isOwner ? 'Marketplace Administrator' : 'Merchant Seller'}
                </Badge>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              {user.isOwner ? (
                <Button onClick={() => navigate('/admin')} size="xl" className="w-full">
                  <span>Open Administrator Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  onClick={() => navigate(user.onboardingComplete ? '/seller/dashboard' : '/seller/onboarding')}
                  variant="emerald"
                  size="xl"
                  className="w-full"
                >
                  <span>{user.onboardingComplete ? 'Open Seller Dashboard' : 'Resume Store Setup'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              )}
              <Button onClick={() => navigate('/')} variant="secondary" size="lg" className="w-full">
                Browse Marketplace Storefront
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  const handleAuthSuccess = (res: any) => {
    if (res.user.role === 'admin' && res.user.isOwner) {
      navigate('/admin');
    } else {
      navigate('/');
    }
  };

  const handleContinueWithGoogle = async () => {
    if (!isOnline) {
      setError('You are offline. Please connect to the internet to sign in with Google.');
      return;
    }
    setError(null);
    setIsLoading(true);

    try {
      if (isSupabaseConfigured) {
        const sbRes = await signInWithSupabaseGoogle();
        if (sbRes.error) {
          throw new Error(sbRes.error);
        }
        return;
      }

      if (window.google?.accounts?.oauth2) {
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'openid email profile',
          prompt: 'select_account',
          callback: async (tokenResponse: any) => {
            if (tokenResponse.error) {
              setError(tokenResponse.error_description || tokenResponse.error || 'Google sign-in was cancelled.');
              setIsLoading(false);
              return;
            }

            if (!tokenResponse.access_token) {
              setError('Failed to receive a verified access token from Google.');
              setIsLoading(false);
              return;
            }

            try {
              const res = await loginWithGoogle({
                accessToken: tokenResponse.access_token,
              });
              handleAuthSuccess(res);
            } catch (authErr: any) {
              console.warn('Google sign-in rejected:', authErr?.message || authErr);
              setError(authErr?.message || 'Google authentication with Vendora failed. Please try again.');
            } finally {
              setIsLoading(false);
            }
          },
          error_callback: async (nonOAuthError: any) => {
            console.warn('Google Identity Services popup notice:', nonOAuthError);
            if (nonOAuthError?.type === 'popup_closed') {
              setError('Google sign-in popup was closed before completing authentication.');
              setIsLoading(false);
              return;
            }
            try {
              const userCred = await signInWithPopup(auth, googleAuthProvider);
              const idToken = await userCred.user.getIdToken();
              const res = await loginWithGoogle({ credential: idToken });
              handleAuthSuccess(res);
            } catch (fbErr: any) {
              setError(
                fbErr?.message ||
                  'Unable to open the Google account chooser. Please allow popups in your browser and try again with Google.'
              );
            } finally {
              setIsLoading(false);
            }
          },
        });

        tokenClient.requestAccessToken({ prompt: 'select_account' });
        return;
      }

      const userCred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await userCred.user.getIdToken();
      const res = await loginWithGoogle({ credential: idToken });
      handleAuthSuccess(res);
      setIsLoading(false);
    } catch (err: any) {
      console.warn('Google sign-in notice:', err?.message || err);
      setError(
        err?.message ||
          'Google authentication could not be completed. Please allow popups and sign in with your Google account.'
      );
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 pt-8 pb-16 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <Card className="rounded-3xl p-7 sm:p-9 shadow-lg relative overflow-hidden">
          <div className="absolute -top-16 -right-16 w-44 h-44 bg-[#0B6B50]/8 rounded-full blur-2xl pointer-events-none" />

          <div className="text-center mb-7 space-y-2.5">
            <VendoraIcon sizeClass="w-14 h-14" className="mx-auto" />
            <h1 className="font-display text-2xl font-bold text-[#141519] tracking-tight pt-1">
              Welcome to Vendora
            </h1>
            <p className="text-xs sm:text-sm text-[#575B66] leading-relaxed">
              Sign in or create your merchant store securely using Google.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#575B66] bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl py-2 px-3">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0B6B50] shrink-0" />
              <span>Google Authentication Only</span>
            </div>

            {!isOnline && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2 text-xs text-amber-950">
                <WifiOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>An internet connection is required to sign in with Google.</span>
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              size="xl"
              onClick={handleContinueWithGoogle}
              disabled={isLoading || !isOnline}
              className="w-full h-12 rounded-2xl border-[#D4D2CB] font-bold text-sm text-[#141519]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-[#575B66]" />
                  <span>Opening Google account chooser...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.03 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </Button>

            <p className="text-[11px] text-center text-[#575B66] leading-relaxed px-2">
              Accesses Google accounts on your device so you can choose which Google account to sign in or register with.
            </p>
          </div>

          <Separator className="my-6" />

          <p className="text-[11px] text-center text-[#8E929E]">
            Buyers browse products and order directly via WhatsApp without creating accounts.
          </p>
        </Card>
      </motion.div>
    </div>
  );
};
