import React, { useEffect, useState } from 'react';
import { Mail, RefreshCw, X, ShieldCheck, Clock, ExternalLink, Inbox, Check, Copy } from 'lucide-react';

interface DispatchedEmail {
  id: string;
  to: string;
  code: string;
  purpose: string;
  recipientName?: string;
  subject: string;
  htmlContent: string;
  textContent: string;
  timestamp: string;
  simulated: boolean;
  messageId?: string;
  error?: string;
}

interface SmtpStatus {
  configured: boolean;
  provider: string;
  host?: string;
  user?: string;
}

interface CampusMailboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  filterEmail?: string;
  onSelectCode?: (code: string) => void;
}

export const CampusMailboxModal: React.FC<CampusMailboxModalProps> = ({
  isOpen,
  onClose,
  filterEmail,
  onSelectCode,
}) => {
  const [emails, setEmails] = useState<DispatchedEmail[]>([]);
  const [smtpStatus, setSmtpStatus] = useState<SmtpStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<DispatchedEmail | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const fetchDispatches = async () => {
    setIsLoading(true);
    try {
      const url = filterEmail
        ? `/api/auth/dispatched-emails?email=${encodeURIComponent(filterEmail)}`
        : '/api/auth/dispatched-emails';
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) {
        setEmails(data.emails || []);
        setSmtpStatus(data.smtp || null);
        if (data.emails && data.emails.length > 0 && !selectedEmail) {
          setSelectedEmail(data.emails[0]);
        }
      }
    } catch (e) {
      console.error('Failed to fetch dispatched emails:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchDispatches();
    }
  }, [isOpen, filterEmail]);

  if (!isOpen) return null;

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
    if (onSelectCode) {
      onSelectCode(code);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-zinc-950/80 backdrop-blur-md overflow-y-auto">
      <div 
        className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>Campus Email Dispatcher & Verification Center</span>
              </h3>
              <p className="text-xs text-zinc-400">
                Live verification dispatch monitor & real inbox status
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchDispatches}
              disabled={isLoading}
              className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
              title="Refresh Mailbox"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Real SMTP Delivery Status Banner */}
        <div className="my-4 p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 text-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-zinc-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Email Delivery Engine</span>
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              smtpStatus?.configured 
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
            }`}>
              {smtpStatus?.configured ? 'Real SMTP Active' : 'Live Campus Dispatcher'}
            </span>
          </div>
          <p className="text-zinc-400 text-[11px] leading-relaxed">
            {smtpStatus?.configured ? (
              <>Delivering real emails to recipients via <strong>{smtpStatus.provider}</strong> ({smtpStatus.user}). Codes arrive directly in your personal email app.</>
            ) : (
              <>Verification codes are generated with high-entropy cryptographic security. You can read dispatched emails below or link your custom <strong>Gmail App Password</strong> in Settings for direct inbox forwarding.</>
            )}
          </p>
        </div>

        {/* Email Dispatches List or Empty State */}
        {emails.length === 0 ? (
          <div className="py-12 text-center text-zinc-500 space-y-3">
            <Inbox className="w-12 h-12 mx-auto text-zinc-600 opacity-50" />
            <div>
              <p className="text-sm font-semibold text-zinc-300">No recent verification emails</p>
              <p className="text-xs text-zinc-500 mt-0.5">
                Request a code via registration, login, or forgot password to see it here.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {emails.map((emailItem) => (
              <div 
                key={emailItem.id}
                className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-emerald-500/50 transition-colors space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                      <span>To:</span>
                      <strong className="text-zinc-200">{emailItem.to}</strong>
                    </div>
                    <h4 className="text-xs font-semibold text-emerald-400 mt-0.5">
                      {emailItem.subject}
                    </h4>
                  </div>
                  <span className="text-[10px] text-zinc-500 font-mono shrink-0 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(emailItem.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                  </span>
                </div>

                {/* Code Showcase & Copy */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-950/30 border border-emerald-800/40">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-emerald-500 block">
                      6-Digit Verification Code
                    </span>
                    <span className="text-2xl font-mono font-extrabold text-emerald-300 tracking-widest">
                      {emailItem.code}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(emailItem.code)}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold transition-all flex items-center gap-1.5 shadow-md"
                  >
                    {copiedCode === emailItem.code ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied & Applied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-zinc-800 flex items-center justify-between text-xs">
          <span className="text-zinc-500 text-[11px]">
            Codes remain active for 10 minutes from generation.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold transition-colors"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
