import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '../context/NavigationContext';
import { supabase, syncServerSupabaseConfig } from '../lib/supabase';
import { authStorage } from '../services/api';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';

export const AuthCallbackPage: React.FC = () => {
  const { loginWithGoogle, refreshAuth } = useAuth();
  const { navigate } = useNavigation();

  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const processOAuthCallback = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));

        const error = urlParams.get('error') || hashParams.get('error');
        const errorDescription =
          urlParams.get('error_description') || hashParams.get('error_description');

        if (error) {
          throw new Error(errorDescription || error || 'Google authentication was declined or failed.');
        }

        await syncServerSupabaseConfig();

        if (supabase) {
          const authCode = urlParams.get('code');
          if (authCode) {
            try {
              await supabase.auth.exchangeCodeForSession(authCode);
            } catch (exchangeErr: any) {
              console.warn('Supabase code exchange notice:', exchangeErr);
            }
          }

          const { data, error: sessionError } = await supabase.auth.getSession();

          if (sessionError) {
            console.warn('Supabase session retrieval notice:', sessionError);
          }

          if (data?.session?.user && data.session.access_token) {
            const sbUser = data.session.user;
            const provider = sbUser.app_metadata?.provider;
            const googleIdentity = sbUser.identities?.find((i: any) => i.provider === 'google');

            if (provider !== 'google' && !googleIdentity) {
              await supabase.auth.signOut();
              throw new Error(
                'Only Google Sign-In is permitted on Vendora. Non-Google authentication is disabled.'
              );
            }

            const res = await loginWithGoogle({
              supabaseAccessToken: data.session.access_token,
            });

            if (!isMounted) return;
            setStatus('success');

            if (window.opener) {
              window.opener.postMessage(
                {
                  type: 'GOOGLE_AUTH_SUCCESS',
                  token: res.token,
                  user: res.user,
                  seller: res.seller,
                  isNewUser: res.isNewUser,
                  onboardingComplete: res.onboardingComplete,
                },
                '*'
              );
              window.close();
              return;
            }

            setTimeout(() => {
              if (res.user.role === 'admin' && res.user.isOwner) {
                navigate('/admin');
              } else {
                navigate('/');
              }
            }, 600);
            return;
          }
        }

        const existingToken = authStorage.getToken();
        if (existingToken) {
          await refreshAuth();
          if (!isMounted) return;
          setStatus('success');
          setTimeout(() => navigate('/'), 600);
          return;
        }

        throw new Error('No authentication tokens were received from the Google authorization server.');
      } catch (err: any) {
        console.error('Authentication callback error:', err);
        if (!isMounted) return;
        setStatus('error');
        setErrorMessage(err.message || 'Authentication failed. Please try signing in again.');

        if (window.opener) {
          window.opener.postMessage(
            {
              type: 'GOOGLE_AUTH_ERROR',
              error: err.message || 'Authentication failed',
            },
            '*'
          );
        }
      }
    };

    processOAuthCallback();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="max-w-md w-full"
      >
        <Card className="rounded-3xl p-8 text-center shadow-lg">
          {status === 'processing' && (
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
                <Loader2 className="w-7 h-7 animate-spin" />
              </div>
              <h2 className="font-display text-xl font-bold text-[#141519] tracking-tight">
                Verifying Google Authentication
              </h2>
              <p className="text-xs sm:text-sm text-[#575B66] leading-relaxed max-w-sm mx-auto">
                Connecting to your account, checking permissions, and restoring your store dashboard...
              </p>
            </div>
          )}

          {status === 'success' && (
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#EBF7F2] text-[#0B6B50] flex items-center justify-center mx-auto border border-[#BFE3D5]">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h2 className="font-display text-xl font-bold text-[#141519] tracking-tight">
                Sign-In Successful
              </h2>
              <p className="text-xs sm:text-sm text-[#095741] font-medium">
                Authentication verified. Redirecting you to your marketplace dashboard...
              </p>
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
                <AlertCircle className="w-7 h-7" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-[#141519] tracking-tight">
                  Authentication Error
                </h2>
                <p className="text-xs text-rose-700 mt-2 bg-rose-50 border border-rose-200 rounded-xl p-3 leading-relaxed">
                  {errorMessage}
                </p>
              </div>
              <Button
                type="button"
                size="lg"
                onClick={() => navigate('/login')}
                className="w-full"
              >
                Return to Sign In
              </Button>
            </div>
          )}
        </Card>
      </motion.div>
    </div>
  );
};
