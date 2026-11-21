import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileWarning,
  History,
  ImagePlus,
  Loader2,
  MailCheck,
  MailWarning,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { VendoraIcon } from '../components/common/VendoraLogo';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  SupportAttachment,
  SupportChatMessage,
  SupportComplaintCategory,
  SupportComplaintRecord,
} from '../types';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Textarea } from '@/src/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';

const COMPLAINT_CATEGORIES: Array<{ value: SupportComplaintCategory; label: string }> = [
  { value: 'vendor_complaint', label: 'Suspicious or Unresponsive Vendor' },
  { value: 'product_listing_issue', label: 'Misleading Product or Inappropriate Ad' },
  { value: 'order_issue', label: 'Order or Delivery Issue' },
  { value: 'payment_dispute', label: 'Payment or Transfer Dispute' },
  { value: 'account_store_issue', label: 'Vendor Account or Store Issue' },
  { value: 'technical_bug', label: 'Product Upload or Technical Problem' },
  { value: 'customer_complaint', label: 'Customer Behavior Issue' },
  { value: 'other', label: 'Other Issue' },
];

const CATEGORY_LABEL_MAP: Record<SupportComplaintCategory, string> = COMPLAINT_CATEGORIES.reduce(
  (acc, item) => ({ ...acc, [item.value]: item.label }),
  {} as Record<SupportComplaintCategory, string>
);

const GUEST_TOKEN_STORAGE_KEY = 'vendora_support_guest_token';

interface SubmittedConfirmation {
  referenceNumber: string;
  category: SupportComplaintCategory;
  emailDeliveryStatus: 'pending' | 'delivered' | 'failed';
  createdAt: string;
}

export const SupportPage: React.FC = () => {
  const { user, seller } = useAuth();
  const isVendor = !!user;

  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [guestSessionToken, setGuestSessionToken] = useState<string | undefined>(() => {
    try {
      return sessionStorage.getItem(GUEST_TOKEN_STORAGE_KEY) || undefined;
    } catch {
      return undefined;
    }
  });
  const [messages, setMessages] = useState<SupportChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [readyToSubmitDraft, setReadyToSubmitDraft] = useState(false);

  // Complaint Dialog & Form State
  const [complaintDialogOpen, setComplaintDialogOpen] = useState(false);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [reporterName, setReporterName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [category, setCategory] = useState<SupportComplaintCategory>('vendor_complaint');
  const [productReference, setProductReference] = useState('');
  const [vendorReference, setVendorReference] = useState('');
  const [description, setDescription] = useState('');
  const [attachments, setAttachments] = useState<SupportAttachment[]>([]);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState('');

  const [isReviewStep, setIsReviewStep] = useState(false);
  const [isSubmittingComplaint, setIsSubmittingComplaint] = useState(false);
  const [complaintError, setComplaintError] = useState<string | null>(null);
  const [submittedConfirmation, setSubmittedConfirmation] = useState<SubmittedConfirmation | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [isRetryingEmail, setIsRetryingEmail] = useState(false);
  const [retryFeedback, setRetryFeedback] = useState<string | null>(null);

  const [myComplaints, setMyComplaints] = useState<SupportComplaintRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isSendingChat]);

  useEffect(() => {
    if (isVendor) {
      setLoadingHistory(true);
      api
        .getMySupportComplaints()
        .then((res) => setMyComplaints(res.complaints || []))
        .catch(() => null)
        .finally(() => setLoadingHistory(false));
    } else {
      setMyComplaints([]);
    }
  }, [isVendor]);

  const welcomeMessage = useMemo(() => {
    if (isVendor) {
      return `Hi ${user?.displayName || 'there'}, I am Vendora AI. Ask me about managing your store, product uploads, or WhatsApp orders — or tell me about a problem you need to report.`;
    }
    return `Hi, I am Vendora AI. Ask me how browsing, finding products, or WhatsApp checkout works on Vendora — or describe a problem if you want to submit a complaint.`;
  }, [isVendor, user?.displayName]);

  const sendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = inputValue.trim();
    if (!text || isSendingChat) return;

    setChatError(null);
    setInputValue('');

    const optimisticUserMsg: SupportChatMessage = {
      id: `temp_u_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);
    setIsSendingChat(true);

    try {
      const res = await api.supportChat({
        message: text,
        conversationId,
        guestSessionToken,
      });

      setConversationId(res.conversationId);
      if (res.guestSessionToken) {
        setGuestSessionToken(res.guestSessionToken);
        try {
          sessionStorage.setItem(GUEST_TOKEN_STORAGE_KEY, res.guestSessionToken);
        } catch {
          // Ignore restricted sessionStorage
        }
      }

      setMessages(res.messages);
      setAiNotice(res.aiNotice || null);

      if (res.shouldOfferComplaintForm && res.suggestedDraft) {
        setSubmittedConfirmation(null);
        setIsReviewStep(false);
        setReadyToSubmitDraft(!!res.readyToSubmitComplaint);

        if (res.suggestedDraft.category) {
          setCategory(res.suggestedDraft.category);
        }
        if (
          res.suggestedDraft.description &&
          (!description.trim() || res.suggestedDraft.description.length > description.trim().length)
        ) {
          setDescription(res.suggestedDraft.description);
        }
        if (res.suggestedDraft.productReference && !productReference.trim()) {
          setProductReference(res.suggestedDraft.productReference);
        }
        if (res.suggestedDraft.vendorReference && !vendorReference.trim()) {
          setVendorReference(res.suggestedDraft.vendorReference);
        }
      } else {
        setReadyToSubmitDraft(false);
      }
    } catch (err: any) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
      setInputValue(text);
      setChatError(
        err?.message || 'Unable to reach Vendora AI right now. You can still submit a complaint directly.'
      );
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleNewConversation = () => {
    setConversationId(undefined);
    setMessages([]);
    setChatError(null);
    setAiNotice(null);
    setReadyToSubmitDraft(false);
    setInputValue('');
    toast.info('Started a new support conversation.');
  };

  const handleOpenComplaintDialog = () => {
    setComplaintError(null);
    setSubmittedConfirmation(null);
    setIsReviewStep(false);
    setComplaintDialogOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    if (attachments.length >= 3) {
      setUploadError('Maximum of 3 screenshots allowed per complaint.');
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setUploadError('Please upload a JPG, PNG, or WEBP image screenshot.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Screenshot size must be 5 MB or less.');
      return;
    }

    setIsUploadingFile(true);
    try {
      const res = await api.uploadSupportAttachment(file);
      setAttachments((prev) => [...prev, res.attachment]);
      toast.success('Screenshot attached.');
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to upload screenshot.');
    } finally {
      setIsUploadingFile(false);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setComplaintError(null);

    const cleanDesc = description.trim();
    if (cleanDesc.length < 15) {
      setComplaintError('Please enter a clear description of at least 15 characters.');
      return;
    }

    if (!isVendor && contactEmail.trim()) {
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim());
      if (!emailOk) {
        setComplaintError('Please enter a valid contact email address or leave it blank.');
        return;
      }
    }

    setIsReviewStep(true);
  };

  const handleFinalSubmitComplaint = async () => {
    setComplaintError(null);
    setIsSubmittingComplaint(true);

    try {
      const res = await api.submitSupportComplaint({
        reporterName: isVendor ? undefined : reporterName.trim() || undefined,
        contactEmail: isVendor ? undefined : contactEmail.trim() || undefined,
        category,
        description: description.trim(),
        productReference: productReference.trim() || undefined,
        vendorReference: vendorReference.trim() || undefined,
        attachmentUrls: attachments,
        conversationId,
        guestSessionToken,
        website: honeypot,
      });

      setSubmittedConfirmation({
        referenceNumber: res.complaint.referenceNumber,
        category: res.complaint.category,
        emailDeliveryStatus: res.complaint.emailDeliveryStatus,
        createdAt: res.complaint.createdAt,
      });
      setIsReviewStep(false);
      setDescription('');
      setProductReference('');
      setVendorReference('');
      setAttachments([]);
      setReadyToSubmitDraft(false);
      toast.success(`Complaint submitted — Ref ${res.complaint.referenceNumber}`);

      setMessages((prev) => [
        ...prev,
        {
          id: `msg_cmp_${Date.now()}`,
          role: 'assistant',
          content: `Your complaint has been saved under reference ${res.complaint.referenceNumber}. ${
            res.complaint.emailDeliveryStatus === 'delivered'
              ? 'An email notification has also been sent to the support team.'
              : 'Our team can also review it directly from the support database while email notification is pending delivery.'
          }`,
          timestamp: new Date().toISOString(),
          intent: 'question',
        },
      ]);

      if (isVendor) {
        api
          .getMySupportComplaints()
          .then((list) => setMyComplaints(list.complaints || []))
          .catch(() => null);
      }
    } catch (err: any) {
      setComplaintError(
        err?.message || 'Unable to save your complaint right now. Please try again.'
      );
    } finally {
      setIsSubmittingComplaint(false);
    }
  };

  const handleRetryEmailNotification = async () => {
    if (!submittedConfirmation || isRetryingEmail) return;
    setIsRetryingEmail(true);
    setRetryFeedback(null);
    try {
      const res = await api.retrySupportComplaintEmail(
        submittedConfirmation.referenceNumber,
        conversationId
      );
      setSubmittedConfirmation((prev) =>
        prev ? { ...prev, emailDeliveryStatus: res.emailDeliveryStatus } : prev
      );
      setRetryFeedback(res.message);
      if (res.emailDeliveryStatus === 'delivered') {
        toast.success('Support notification email delivered.');
      }
    } catch (err: any) {
      setRetryFeedback(
        err?.message || 'Could not reach mail service yet. Your complaint remains safely saved.'
      );
    } finally {
      setIsRetryingEmail(false);
    }
  };

  const handleCopyReference = async () => {
    if (!submittedConfirmation) return;
    try {
      await navigator.clipboard.writeText(submittedConfirmation.referenceNumber);
      setCopiedRef(true);
      toast.success(`Copied ${submittedConfirmation.referenceNumber}`);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Clipboard API restricted fallback
    }
  };

  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-[#F8F8F6] text-[#141519]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-9">
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          aria-label="Vendora AI Support"
          className="bg-white border border-[#E5E4DF] rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(20,21,25,0.04)] flex flex-col"
        >
          {/* Compact Workspace Header matching Vendora's main design system */}
          <div className="px-3.5 sm:px-5 py-3.5 bg-white border-b border-[#E5E4DF] flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <VendoraIcon sizeClass="w-8 h-8 sm:w-9 sm:h-9" />
              <div className="min-w-0">
                <h1 className="font-display text-base sm:text-lg font-bold text-[#141519] tracking-tight whitespace-nowrap">
                  Vendora AI
                </h1>
                <p className="font-sans text-[11px] sm:text-xs text-[#575B66] truncate">
                  Customer &amp; Vendor Support
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {isVendor && myComplaints.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setHistoryDialogOpen(true)}
                  className="text-xs font-medium text-[#575B66] hover:text-[#141519] px-2 sm:px-3"
                >
                  <History className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">My Reports ({myComplaints.length})</span>
                  <span className="sm:hidden">{myComplaints.length}</span>
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleOpenComplaintDialog}
                className="text-xs font-semibold border-[#E5E4DF] text-[#141519] hover:border-[#0B6B50] hover:text-[#0B6B50] px-2.5 sm:px-3"
              >
                <FileWarning className="w-3.5 h-3.5 text-[#0B6B50]" />
                <span className="sm:hidden">Report</span>
                <span className="hidden sm:inline">Report a Problem</span>
              </Button>

              {messages.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={handleNewConversation}
                  title="New conversation"
                  aria-label="Start new conversation"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#575B66]" />
                </Button>
              )}
            </div>
          </div>

          {aiNotice && (
            <div className="px-4 sm:px-5 py-2.5 bg-amber-50 border-b border-amber-200 text-xs font-sans text-amber-950 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>{aiNotice}</span>
            </div>
          )}

          {/* Chat Messages Feed */}
          <div
            ref={chatScrollRef}
            className="p-4 sm:p-5 space-y-4 min-h-[380px] sm:min-h-[450px] max-h-[60vh] overflow-y-auto bg-[#F8F8F6]/70"
          >
            {/* Opening greeting from Vendora AI */}
            <div className="flex flex-col items-start gap-1 max-w-[88%]">
              <span className="font-display text-[11px] font-medium text-[#575B66] px-1">
                Vendora AI
              </span>
              <div className="bg-white border border-[#E5E4DF] text-[#141519] rounded-2xl rounded-tl-xs px-4 py-3 font-sans text-sm font-normal leading-relaxed shadow-2xs">
                <p>{welcomeMessage}</p>
              </div>
            </div>

            {messages.map((msg, index) => {
              const isUserMsg = msg.role === 'user';
              const isLatestAssistant =
                !isUserMsg && index === messages.length - 1;
              const isComplaintReply =
                !isUserMsg &&
                (msg.intent === 'complaint' || msg.intent === 'escalation_request');

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16 }}
                  className={`flex flex-col gap-1 ${isUserMsg ? 'items-end' : 'items-start'}`}
                >
                  <span className="font-display text-[11px] font-medium text-[#575B66] px-1">
                    {isUserMsg ? (isVendor ? user?.displayName || 'You' : 'You') : 'Vendora AI'}
                  </span>

                  <div
                    className={`px-4 py-3 rounded-2xl font-sans text-sm font-normal leading-relaxed max-w-[88%] whitespace-pre-wrap shadow-2xs ${
                      isUserMsg
                        ? 'bg-[#0B6B50] text-white rounded-tr-xs'
                        : 'bg-white border border-[#E5E4DF] text-[#141519] rounded-tl-xs'
                    }`}
                  >
                    <p>{msg.content}</p>

                    {isComplaintReply && (
                      <div className="mt-3 pt-3 border-t border-[#E5E4DF] flex flex-wrap items-center justify-between gap-2.5">
                        <span className="font-sans text-xs text-[#575B66]">
                          {isLatestAssistant && readyToSubmitDraft
                            ? 'Ready to send this complaint to support?'
                            : 'You can submit the complaint form when ready.'}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant={isLatestAssistant && readyToSubmitDraft ? 'emerald' : 'outline'}
                          onClick={() => setComplaintDialogOpen(true)}
                          className="h-8 text-xs font-semibold"
                        >
                          {isLatestAssistant && readyToSubmitDraft
                            ? 'Review & Submit Complaint'
                            : 'Open Complaint Form'}
                        </Button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}

            {isSendingChat && (
              <div className="flex flex-col items-start gap-1">
                <span className="font-display text-[11px] font-medium text-[#575B66] px-1">
                  Vendora AI
                </span>
                <div className="bg-white border border-[#E5E4DF] text-[#575B66] rounded-2xl rounded-tl-xs px-4 py-2.5 font-sans text-xs sm:text-sm flex items-center gap-2 shadow-2xs">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0B6B50]" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            {chatError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl font-sans text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{chatError}</span>
              </div>
            )}
          </div>

          {/* Clean Composer */}
          <form onSubmit={sendMessage} className="p-3 sm:p-4 bg-white border-t border-[#E5E4DF]">
            <div className="flex items-end gap-2 bg-[#F8F8F6] border border-[#E5E4DF] focus-within:border-[#0B6B50] focus-within:bg-white rounded-xl p-2 transition-colors">
              <textarea
                rows={2}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Ask a question or describe a problem..."
                maxLength={2000}
                className="flex-1 px-2.5 py-1.5 bg-transparent font-sans text-sm font-normal text-[#141519] placeholder-[#8E929E] focus:outline-hidden resize-none"
              />
              <Button
                type="submit"
                variant="emerald"
                disabled={isSendingChat || !inputValue.trim()}
                className="h-10 px-4 shrink-0"
              >
                {isSendingChat ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Send</span>
              </Button>
            </div>
          </form>
        </motion.section>
      </div>

      {/* UNOBTRUSIVE COMPLAINT SUBMISSION DIALOG */}
      <Dialog open={complaintDialogOpen} onOpenChange={setComplaintDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {submittedConfirmation
                ? 'Complaint Submitted'
                : isReviewStep
                ? 'Review Complaint'
                : 'Submit a Complaint'}
            </DialogTitle>
            <DialogDescription>
              {submittedConfirmation
                ? 'Your report has been saved for support review.'
                : isVendor
                ? `Submitting as ${user?.displayName}${seller?.shopName ? ` (${seller.shopName})` : ''}.`
                : 'No account or sign-in required. Provide details below so our team can investigate.'}
            </DialogDescription>
          </DialogHeader>

          {submittedConfirmation ? (
            <div className="space-y-4">
              <div className="p-4 bg-[#EBF7F2] border border-[#CBEAD9] rounded-xl space-y-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#0B6B50] shrink-0 mt-0.5" />
                  <p className="font-sans text-xs sm:text-sm text-[#141519] leading-relaxed">
                    Your complaint has been saved successfully. Keep this reference number for your records.
                  </p>
                </div>

                <div className="bg-white border border-[#CBEAD9] rounded-lg p-3 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-display text-[11px] font-medium text-[#575B66] block">
                      Reference Number
                    </span>
                    <span className="font-mono text-sm font-bold text-[#0B6B50]">
                      {submittedConfirmation.referenceNumber}
                    </span>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={handleCopyReference}>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedRef ? 'Copied' : 'Copy'}</span>
                  </Button>
                </div>
              </div>

              {submittedConfirmation.emailDeliveryStatus === 'delivered' ? (
                <div className="p-3 bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl flex items-start gap-2.5 font-sans text-xs text-[#141519]">
                  <MailCheck className="w-4 h-4 text-[#0B6B50] shrink-0 mt-0.5" />
                  <span>
                    An email notification for reference{' '}
                    <strong className="font-mono">{submittedConfirmation.referenceNumber}</strong> has been forwarded to support administration.
                  </span>
                </div>
              ) : (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-2.5 font-sans text-xs text-amber-950">
                  <div className="flex items-start gap-2">
                    <MailWarning className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      Your complaint is saved under{' '}
                      <strong className="font-mono">{submittedConfirmation.referenceNumber}</strong>. Email forwarding is currently pending delivery.
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRetryEmailNotification}
                      disabled={isRetryingEmail}
                      className="bg-white border-amber-300 text-amber-950 hover:bg-amber-100"
                    >
                      {isRetryingEmail ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RotateCcw className="w-3.5 h-3.5" />
                      )}
                      <span>Retry Email Notification</span>
                    </Button>
                    {retryFeedback && <span className="text-[11px]">{retryFeedback}</span>}
                  </div>
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSubmittedConfirmation(null)}
                  className="flex-1"
                >
                  Submit Another
                </Button>
                <Button
                  type="button"
                  variant="default"
                  onClick={() => setComplaintDialogOpen(false)}
                  className="flex-1"
                >
                  Done
                </Button>
              </div>
            </div>
          ) : isReviewStep ? (
            <div className="space-y-4 font-sans text-xs sm:text-sm">
              <div className="bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl p-4 space-y-2.5 text-xs">
                <div className="flex justify-between gap-2 border-b border-[#E5E4DF] pb-2">
                  <span className="text-[#575B66]">Category</span>
                  <span className="font-semibold text-[#141519] text-right">
                    {CATEGORY_LABEL_MAP[category]}
                  </span>
                </div>
                {!isVendor && (reporterName.trim() || contactEmail.trim()) && (
                  <div className="flex justify-between gap-2 border-b border-[#E5E4DF] pb-2">
                    <span className="text-[#575B66]">Contact</span>
                    <span className="font-medium text-[#141519] text-right">
                      {[reporterName.trim(), contactEmail.trim()].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                )}
                {vendorReference.trim() && (
                  <div className="flex justify-between gap-2 border-b border-[#E5E4DF] pb-2">
                    <span className="text-[#575B66]">Vendor / Store</span>
                    <span className="font-medium text-[#141519] text-right">
                      {vendorReference.trim()}
                    </span>
                  </div>
                )}
                {productReference.trim() && (
                  <div className="flex justify-between gap-2 border-b border-[#E5E4DF] pb-2">
                    <span className="text-[#575B66]">Product / Order / Ad</span>
                    <span className="font-medium text-[#141519] text-right">
                      {productReference.trim()}
                    </span>
                  </div>
                )}
                <div className="pt-1 space-y-1">
                  <span className="text-[#575B66] block">Description</span>
                  <p className="text-[#141519] whitespace-pre-wrap leading-relaxed bg-white p-3 rounded-lg border border-[#E5E4DF]">
                    {description.trim()}
                  </p>
                </div>
                {attachments.length > 0 && (
                  <div className="pt-1">
                    <span className="text-[#575B66] block">
                      Screenshots attached: {attachments.length}
                    </span>
                  </div>
                )}
              </div>

              {complaintError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                  {complaintError}
                </div>
              )}

              <div className="flex items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsReviewStep(false)}
                  disabled={isSubmittingComplaint}
                >
                  Edit Details
                </Button>
                <Button
                  type="button"
                  variant="emerald"
                  onClick={handleFinalSubmitComplaint}
                  disabled={isSubmittingComplaint}
                  className="flex-1"
                >
                  {isSubmittingComplaint ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <ClipboardCheck className="w-4 h-4" />
                      <span>Confirm &amp; Submit</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleProceedToReview} className="space-y-4 text-xs">
              {isVendor ? (
                <div className="p-3 bg-[#EBF7F2] border border-[#CBEAD9] rounded-xl flex items-center gap-2.5 text-[#095741]">
                  <ShieldCheck className="w-4 h-4 text-[#0B6B50] shrink-0" />
                  <span className="font-sans text-xs">
                    Verified vendor details attached automatically ({user?.email}).
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#141519]">
                      Your Name <span className="text-[#575B66] font-normal">(Optional)</span>
                    </Label>
                    <Input
                      type="text"
                      value={reporterName}
                      onChange={(e) => setReporterName(e.target.value)}
                      maxLength={120}
                      placeholder="e.g. Chinedu Okafor"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#141519]">
                      Contact Email <span className="text-[#575B66] font-normal">(Optional)</span>
                    </Label>
                    <Input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      maxLength={160}
                      placeholder="If you want a reply"
                    />
                  </div>
                </div>
              )}

              {/* Honeypot anti-spam trap */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />

              <div className="space-y-1">
                <Label className="text-xs font-medium text-[#141519]">Issue Category</Label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SupportComplaintCategory)}
                  className="flex h-10 w-full rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] px-3 py-2 font-sans text-xs sm:text-sm text-[#141519] focus:border-[#0B6B50] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6B50]/15 cursor-pointer"
                >
                  {COMPLAINT_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-[#141519]">
                    Vendor / Store <span className="text-[#575B66] font-normal">(Optional)</span>
                  </Label>
                  <Input
                    type="text"
                    value={vendorReference}
                    onChange={(e) => setVendorReference(e.target.value)}
                    maxLength={240}
                    placeholder="Store name or link"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-[#141519]">
                    Product / Order / Ad <span className="text-[#575B66] font-normal">(Optional)</span>
                  </Label>
                  <Input
                    type="text"
                    value={productReference}
                    onChange={(e) => setProductReference(e.target.value)}
                    maxLength={240}
                    placeholder="Product, ORD-..., or ad title"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-[#141519]">
                  What happened? <span className="text-rose-600">*</span>
                </Label>
                <Textarea
                  required
                  minLength={15}
                  maxLength={4000}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the issue clearly so our team can investigate..."
                  className="font-sans text-sm"
                />
                <div className="flex justify-between font-sans text-[11px] text-[#575B66]">
                  <span>Minimum 15 characters</span>
                  <span className="tabular-nums font-mono">{description.length} / 4000</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-[#141519]">
                    Screenshots <span className="text-[#575B66] font-normal">(Optional, up to 3)</span>
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isUploadingFile || attachments.length >= 3}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-8 text-xs"
                  >
                    {isUploadingFile ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                    <span>{isUploadingFile ? 'Uploading...' : 'Attach Image'}</span>
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>

                {uploadError && (
                  <p className="font-sans text-[11px] text-rose-700 font-medium">{uploadError}</p>
                )}

                {attachments.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {attachments.map((att, idx) => (
                      <div
                        key={att.url}
                        className="relative border border-[#E5E4DF] rounded-lg overflow-hidden bg-[#F8F8F6]"
                      >
                        <img src={att.url} alt={att.name} className="w-full h-16 object-cover" />
                        <button
                          type="button"
                          onClick={() => removeAttachment(idx)}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[#141519]/85 text-white flex items-center justify-center cursor-pointer hover:bg-rose-600"
                          title="Remove screenshot"
                          aria-label="Remove screenshot"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {complaintError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                  {complaintError}
                </div>
              )}

              <Button type="submit" variant="emerald" className="w-full h-11">
                Review &amp; Submit Complaint
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* VENDOR PAST COMPLAINTS MODAL (UNOBTRUSIVE) */}
      {isVendor && (
        <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Your Submitted Support Complaints</DialogTitle>
              <DialogDescription>Private support history for {user?.email}.</DialogDescription>
            </DialogHeader>

            {loadingHistory ? (
              <div className="py-6 flex items-center gap-2 text-xs text-[#575B66]">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B6B50]" />
                <span>Loading your complaints...</span>
              </div>
            ) : myComplaints.length === 0 ? (
              <p className="text-xs text-[#575B66]">No complaints submitted yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse font-sans">
                  <thead>
                    <tr className="border-b border-[#E5E4DF] text-[#575B66]">
                      <th className="py-2 pr-4 font-semibold">Reference</th>
                      <th className="py-2 pr-4 font-semibold">Category</th>
                      <th className="py-2 pr-4 font-semibold">Summary</th>
                      <th className="py-2 pr-4 font-semibold">Status</th>
                      <th className="py-2 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E4DF]">
                    {myComplaints.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2.5 pr-4 font-mono font-semibold text-[#0B6B50] whitespace-nowrap">
                          {c.referenceNumber}
                        </td>
                        <td className="py-2.5 pr-4 text-[#141519] whitespace-nowrap">
                          {CATEGORY_LABEL_MAP[c.category] || c.category}
                        </td>
                        <td className="py-2.5 pr-4 text-[#575B66] max-w-xs truncate">
                          {c.description}
                        </td>
                        <td className="py-2.5 pr-4 text-[#141519] whitespace-nowrap capitalize">
                          {c.status} · Email {c.emailDeliveryStatus}
                        </td>
                        <td className="py-2.5 text-[#575B66] whitespace-nowrap tabular-nums">
                          {new Date(c.createdAt).toLocaleDateString('en-NG')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};
