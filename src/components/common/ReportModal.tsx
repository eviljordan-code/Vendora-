import React, { useState } from 'react';
import { ShieldAlert, CheckCircle2, AlertTriangle, Send } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../services/api';
import { ReportReason, ReportType } from '../../types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/src/components/ui/dialog';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import { Label } from '@/src/components/ui/label';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportType: ReportType;
  targetId: string;
  targetName: string;
  sellerId?: string;
}

const REPORT_REASONS: Array<{ value: ReportReason; label: string }> = [
  { value: 'counterfeit', label: 'Counterfeit or Fake Item' },
  { value: 'misleading', label: 'Misleading or Inaccurate Description' },
  { value: 'inappropriate', label: 'Inappropriate or Offensive Content' },
  { value: 'fraud', label: 'Suspected Fraud or Scam' },
  { value: 'poor_service', label: 'Seller Unresponsive or Problematic' },
  { value: 'prohibited_item', label: 'Prohibited or Restricted Item' },
  { value: 'other', label: 'Other Concern' },
];

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  reportType,
  targetId,
  targetName,
  sellerId,
}) => {
  const [reason, setReason] = useState<ReportReason>('misleading');
  const [details, setDetails] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!reporterName.trim() || !reporterEmail.trim()) {
      setError('Please provide your name and email so our team can follow up.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.submitReport({
        reportType,
        targetId,
        targetName,
        sellerId,
        reporterName: reporterName.trim(),
        reporterEmail: reporterEmail.trim(),
        reason,
        details: details.trim(),
      });
      setIsSuccess(true);
      toast.success('Report submitted to platform review');
    } catch (err: any) {
      setError(err.message || 'Failed to submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setIsSuccess(false);
    setError(null);
    setDetails('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="p-5 border-b border-[#E5E4DF] bg-[#F8F8F6] pr-12">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-sm sm:text-base">
                Report {reportType === 'product' ? 'Product Listing' : 'Merchant Store'}
              </DialogTitle>
              <DialogDescription className="truncate text-xs">{targetName}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {isSuccess ? (
          <div className="p-7 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EBF7F2] text-[#0B6B50] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h4 className="font-display text-base font-bold text-[#141519]">Report Submitted</h4>
              <p className="text-xs sm:text-sm text-[#575B66] leading-relaxed">
                Thank you for helping keep Vendora trustworthy. Our moderation team has received your report regarding{' '}
                <strong className="text-[#141519]">{targetName}</strong>.
              </p>
            </div>
            <Button type="button" onClick={handleClose} className="w-full">
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-800 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="report-reason">Reason for reporting</Label>
              <select
                id="report-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as ReportReason)}
                className="flex h-10 w-full rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] px-3.5 py-2 text-xs sm:text-sm text-[#141519] focus:bg-white focus:border-[#0B6B50] focus:outline-none focus:ring-2 focus:ring-[#0B6B50]/15"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-details">Additional Details (Optional)</Label>
              <Textarea
                id="report-details"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={3}
                placeholder="Explain what seems misleading, unsafe, or policy-violating..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="reporter-name">Your Name *</Label>
                <Input
                  id="reporter-name"
                  type="text"
                  required
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="e.g. Samuel"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reporter-email">Your Email *</Label>
                <Input
                  id="reporter-email"
                  type="email"
                  required
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                  placeholder="samuel@example.com"
                />
              </div>
            </div>

            <p className="text-[11px] text-[#575B66] leading-relaxed">
              Reports are confidential and reviewed directly by our platform administrator.
            </p>

            <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#E5E4DF]">
              <Button type="button" variant="ghost" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" variant="amber" disabled={isSubmitting}>
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Submitting...' : 'Submit Report'}</span>
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
