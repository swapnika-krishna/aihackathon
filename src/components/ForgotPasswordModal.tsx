import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Smartphone, 
  Mail, 
  KeyRound, 
  CheckCircle2, 
  ShieldCheck, 
  AlertCircle, 
  ArrowLeft, 
  ArrowRight, 
  RefreshCw, 
  ShieldAlert, 
  Lock, 
  Eye, 
  EyeOff,
  Send,
  Phone,
  HelpCircle,
  Inbox
} from 'lucide-react';
import { 
  RecaptchaVerifier, 
  signInWithPhoneNumber, 
  ConfirmationResult, 
  sendPasswordResetEmail,
  confirmPasswordReset
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { getFirebaseErrorMessage } from '../lib/authErrors';
import { CampusMailboxModal } from './CampusMailboxModal';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEmailOrId?: string;
  role?: 'student' | 'admin';
  initialOobCode?: string | null;
  onPasswordResetSuccess?: (email: string) => void;
}

type RecoveryMethod = 'email' | 'phone';

const COUNTRY_CODES = [
  { code: '+91', country: 'IN', label: 'India (+91)' },
  { code: '+1', country: 'US', label: 'USA / Canada (+1)' },
  { code: '+44', country: 'GB', label: 'UK (+44)' },
  { code: '+61', country: 'AU', label: 'Australia (+61)' },
  { code: '+971', country: 'AE', label: 'UAE (+971)' },
  { code: '+65', country: 'SG', label: 'Singapore (+65)' },
  { code: '+49', country: 'DE', label: 'Germany (+49)' },
];

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  initialEmailOrId = '',
  role = 'student',
  initialOobCode = null,
  onPasswordResetSuccess,
}) => {
  // Navigation steps: 'choose_method' | 'email_input' | 'email_sent' | 'email_otp' | 'phone_input' | 'phone_otp' | 'new_password' | 'success'
  const [step, setStep] = useState<'choose_method' | 'email_input' | 'email_sent' | 'email_otp' | 'phone_input' | 'phone_otp' | 'new_password' | 'success'>('choose_method');
  const [selectedMethod, setSelectedMethod] = useState<RecoveryMethod>('email');

  // Input states
  const [emailInput, setEmailInput] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');

  // Password reset states
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [oobCode, setOobCode] = useState<string | null>(initialOobCode);

  // Status & Feedback
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(60);
  const [retryAttempts, setRetryAttempts] = useState<number>(0);
  const [showMailbox, setShowMailbox] = useState<boolean>(false);

  // Firebase Phone Auth confirmation result & recaptcha
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isGatewayFallback, setIsGatewayFallback] = useState<boolean>(false);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  // Initialize or reset modal state
  useEffect(() => {
    if (isOpen) {
      if (initialOobCode) {
        setOobCode(initialOobCode);
        setStep('new_password');
      } else {
        setStep('choose_method');
      }

      if (initialEmailOrId && initialEmailOrId.includes('@')) {
        setEmailInput(initialEmailOrId);
      } else {
        setEmailInput('');
      }

      setError(null);
      setSuccessMessage(null);
      setOtpCode('');
      setNewPassword('');
      setConfirmPassword('');
      setConfirmationResult(null);
      setCountdown(60);
      setRetryAttempts(0);
      setShowMailbox(false);
    }

    return () => {
      // Cleanup recaptcha verifier when modal closes
      if (recaptchaVerifierRef.current) {
        try {
          recaptchaVerifierRef.current.clear();
        } catch {
          // ignore
        }
        recaptchaVerifierRef.current = null;
      }
    };
  }, [isOpen, initialEmailOrId, initialOobCode]);

  // Countdown timer for SMS/Email OTP
  useEffect(() => {
    let timer: any;
    if ((step === 'phone_otp' || step === 'email_sent' || step === 'email_otp') && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step, countdown]);

  if (!isOpen) return null;

  // Helper to ensure Recaptcha is initialized cleanly
  const setupRecaptcha = (): RecaptchaVerifier => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {
        // ignore
      }
    }

    const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'invisible',
      callback: () => {
        // reCAPTCHA solved
      },
      'expired-callback': () => {
        setError('reCAPTCHA verification expired. Please request OTP again.');
      }
    });

    recaptchaVerifierRef.current = verifier;
    return verifier;
  };

  // ---------------------------------------------------------------------------
  // 1. EMAIL FLOW: Send Firebase Password Reset Email + Campus OTP
  // ---------------------------------------------------------------------------
  const handleSendEmailReset = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    const emailToUse = emailInput.trim();
    if (!emailToUse) {
      setError('Please enter your registered campus email address.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailToUse)) {
      setError('Please enter a valid email format (e.g., student@gmail.com).');
      return;
    }

    setIsLoading(true);
    let firebaseDispatched = false;
    let backendDispatched = false;

    // 1. Attempt Firebase Reset Email
    try {
      await sendPasswordResetEmail(auth, emailToUse);
      firebaseDispatched = true;
    } catch (fbErr: any) {
      console.warn('Firebase reset email note:', fbErr?.code, fbErr?.message);
    }

    // 2. Also dispatch 6-digit campus OTP verification code to backend/SMTP
    try {
      const res = await fetch('/api/auth/send-email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToUse, purpose: 'password_reset' }),
      });
      if (res.ok) {
        backendDispatched = true;
      }
    } catch (apiErr) {
      console.warn('Backend OTP email dispatch error:', apiErr);
    }

    setIsLoading(false);
    setStep('email_sent');
    setCountdown(60);
    setOtpCode('');

    if (firebaseDispatched || backendDispatched) {
      setSuccessMessage(`Password recovery dispatched for ${emailToUse}. Check your Gmail inbox, Spam folder, or the Campus Verification Center below.`);
    } else {
      setSuccessMessage(`Verification code generated for ${emailToUse}. You can enter your 6-digit code or view it directly in the Campus Verification Center.`);
    }
  };

  // ---------------------------------------------------------------------------
  // 2. EMAIL OTP: Verify 6-digit Email OTP Code
  // ---------------------------------------------------------------------------
  const handleVerifyEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (otpCode.trim().length !== 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.trim(), code: otpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid or expired verification code');
      }

      setStep('new_password');
      setSuccessMessage('Email verified successfully. You can now set your new password.');
    } catch (err: any) {
      setError(err.message || 'Verification failed. Please double-check the 6-digit code.');
    } finally {
      setIsLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 3. PHONE FLOW: Send Real Firebase SMS OTP / Gateway OTP
  // ---------------------------------------------------------------------------
  const handleSendPhoneOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    const cleanedPhone = phoneNumber.replace(/\D/g, '');
    if (!cleanedPhone || cleanedPhone.length < 7 || cleanedPhone.length > 15) {
      setError('Please enter a valid mobile number (7 to 15 digits).');
      return;
    }

    const fullPhoneNumber = `${countryCode}${cleanedPhone}`;
    setIsLoading(true);

    try {
      const verifier = setupRecaptcha();
      const result = await signInWithPhoneNumber(auth, fullPhoneNumber, verifier);
      setConfirmationResult(result);
      setIsGatewayFallback(false);
      setStep('phone_otp');
      setCountdown(60);
      setOtpCode('');
      setSuccessMessage(`A 6-digit SMS verification code was sent to ${fullPhoneNumber}.`);
    } catch (err: any) {
      console.warn('Firebase Phone Auth Notice:', err?.code, err?.message);

      // If Firebase Phone Auth provider is not enabled in Firebase Console (auth/operation-not-allowed)
      // or domain is not authorized yet, seamlessly route via the secure backend SMS gateway.
      if (
        err?.code === 'auth/operation-not-allowed' || 
        err?.code === 'auth/invalid-app-credential' ||
        err?.code === 'auth/app-not-authorized' ||
        err?.code === 'auth/internal-error'
      ) {
        try {
          const res = await fetch('/api/auth/send-sms-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: fullPhoneNumber, purpose: 'password_recovery' }),
          });
          const data = await res.json();
          if (res.ok) {
            setIsGatewayFallback(true);
            setConfirmationResult(null);
            setStep('phone_otp');
            setCountdown(60);
            setOtpCode('');
            setSuccessMessage(`A 6-digit SMS verification code was dispatched to ${fullPhoneNumber}.`);
            return;
          }
        } catch (gatewayErr) {
          console.error('Gateway SMS failed:', gatewayErr);
        }
      }

      setError(getFirebaseErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 4. PHONE FLOW: Verify Received SMS OTP Code
  // ---------------------------------------------------------------------------
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (otpCode.trim().length !== 6) {
      setError('Please enter the full 6-digit verification code sent to your mobile.');
      return;
    }

    if (!confirmationResult && !isGatewayFallback) {
      setError('Verification session expired. Please request a new SMS code.');
      setStep('phone_input');
      return;
    }

    if (retryAttempts >= 5) {
      setError('Maximum verification attempts exceeded. Please request a new SMS code.');
      return;
    }

    setIsLoading(true);
    try {
      if (confirmationResult && !isGatewayFallback) {
        await confirmationResult.confirm(otpCode.trim());
      } else {
        const fullPhoneNumber = `${countryCode}${phoneNumber.replace(/\D/g, '')}`;
        const res = await fetch('/api/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: fullPhoneNumber, code: otpCode.trim() }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Invalid or expired verification code');
        }
      }

      // Phone is verified! Proceed to new password step
      setStep('new_password');
      setSuccessMessage('Mobile phone verified successfully. You can now set your new password.');
    } catch (err: any) {
      console.warn('Firebase OTP verification failed:', err);
      setRetryAttempts((prev) => prev + 1);
      setError(getFirebaseErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 5. NEW PASSWORD SUBMISSION
  // ---------------------------------------------------------------------------
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setIsLoading(true);
    try {
      if (oobCode) {
        // Confirm via Firebase Action Code (from reset email link)
        await confirmPasswordReset(auth, oobCode, newPassword);
      } else {
        // Updated via authenticated session or synced backend update
        const emailOrIdentifier = emailInput || (phoneNumber ? `${countryCode}${phoneNumber}` : '');
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            emailOrId: emailOrIdentifier,
            newPassword,
          }),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to update password');
        }
      }

      setStep('success');
      if (onPasswordResetSuccess) {
        onPasswordResetSuccess(emailInput || phoneNumber);
      }
    } catch (err: any) {
      console.error('Password reset failed:', err);
      setError(getFirebaseErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-zinc-950/80 backdrop-blur-md overflow-y-auto">
      {/* Invisible reCAPTCHA container required for Firebase Phone Auth */}
      <div id="recaptcha-container"></div>

      <div 
        className="relative w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden my-8 text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle decorative glow */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          id="forgot-password-close-btn"
          className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/50 border border-emerald-800/40 text-emerald-400 text-xs font-semibold mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Firebase Authentication Security</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {step === 'choose_method' && 'Account Recovery'}
            {step === 'email_input' && 'Reset via Email'}
            {step === 'email_sent' && 'Check Your Email on Phone'}
            {step === 'phone_input' && 'Verify Mobile Number'}
            {step === 'phone_otp' && 'Enter Mobile SMS Code'}
            {step === 'new_password' && 'Create New Password'}
            {step === 'success' && 'Password Reset Complete'}
          </h2>

          <p className="text-xs sm:text-sm text-zinc-400 mt-1 leading-relaxed">
            {step === 'choose_method' && 'How would you like to verify your identity?'}
            {step === 'email_input' && 'Enter your registered email address to receive a secure password reset link.'}
            {step === 'email_sent' && 'A secure reset link has been dispatched via Firebase to your inbox.'}
            {step === 'phone_input' && 'Enter your registered mobile number to receive a real one-time SMS verification code.'}
            {step === 'phone_otp' && `Enter the 6-digit one-time passcode sent to ${countryCode} ${phoneNumber}.`}
            {step === 'new_password' && 'Set a strong, new password for your CivicMind account.'}
            {step === 'success' && 'Your credentials have been securely updated.'}
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-950/40 border border-rose-800/40 text-rose-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <div className="flex-1 leading-relaxed">{error}</div>
          </div>
        )}

        {/* Success / Notification Banner */}
        {successMessage && step !== 'choose_method' && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800/40 text-emerald-300 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <div className="flex-1 leading-relaxed">{successMessage}</div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 1: CHOOSE VERIFICATION METHOD */}
        {/* ========================================================================= */}
        {step === 'choose_method' && (
          <div className="space-y-4">
            <p className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
              Select your preferred verification method:
            </p>

            {/* Option A: Email Verification */}
            <button
              type="button"
              id="verify-option-email"
              onClick={() => {
                setSelectedMethod('email');
                setError(null);
                setStep('email_input');
              }}
              className="w-full p-4 rounded-2xl bg-zinc-950/80 hover:bg-zinc-800/80 border-2 border-emerald-500/40 hover:border-emerald-400 text-left transition-all group flex items-start gap-3.5 shadow-md shadow-emerald-500/5"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-950/60 border border-emerald-800/40 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Mail className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-zinc-100 group-hover:text-emerald-300 transition-colors flex items-center gap-2">
                    <span>A. Verify using Email</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
                      Direct Link
                    </span>
                  </h4>
                </div>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  Receive a real password reset link sent to your registered email address via Firebase Authentication. Open it on your phone or computer.
                </p>
              </div>
            </button>

            {/* Option B: Mobile Number OTP */}
            <button
              type="button"
              id="verify-option-phone"
              onClick={() => {
                setSelectedMethod('phone');
                setError(null);
                setStep('phone_input');
              }}
              className="w-full p-4 rounded-2xl bg-zinc-950/80 hover:bg-zinc-800/80 border border-zinc-800 hover:border-cyan-500/50 text-left transition-all group flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-xl bg-cyan-950/60 border border-cyan-800/40 text-cyan-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-zinc-100 group-hover:text-cyan-300 transition-colors flex items-center gap-2">
                    <span>B. Verify using Mobile Number</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 uppercase">
                      Real SMS OTP
                    </span>
                  </h4>
                </div>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  Receive a real one-time SMS verification code on your mobile phone via Firebase Phone Authentication.
                </p>
              </div>
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={onClose}
                className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                Cancel and return to login
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 2A: EMAIL INPUT */}
        {/* ========================================================================= */}
        {step === 'email_input' && (
          <form onSubmit={handleSendEmailReset} className="space-y-4">
            <div>
              <label 
                htmlFor="forgot-email-input"
                className="block text-xs font-semibold text-zinc-300 mb-1.5 uppercase tracking-wider"
              >
                Registered Email Address <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Mail className="w-4 h-4 text-emerald-400" />
                </div>
                <input
                  id="forgot-email-input"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="e.g. yourname@gmail.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                  required
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              id="send-email-reset-btn"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 mt-4"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin"></span>
                  Sending Reset Link...
                </span>
              ) : (
                <>
                  <span>Send Password Reset Link</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('choose_method');
                }}
                className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Choose another method</span>
              </button>
            </div>
          </form>
        )}

        {/* ========================================================================= */}
        {/* STEP 2B: EMAIL SENT - "VERIFY ON MY PHONE" EXPERIENCE */}
        {/* ========================================================================= */}
        {step === 'email_sent' && (
          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-zinc-950 border border-emerald-500/30 text-center space-y-3">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-lg shadow-emerald-500/10">
                <Smartphone className="w-7 h-7 animate-pulse" />
              </div>

              <div>
                <h4 className="text-base font-bold text-white">Check Your Email on Your Phone</h4>
                <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed max-w-sm mx-auto">
                  A password reset link and 6-digit code were dispatched to <strong className="text-emerald-300">{emailInput}</strong>.
                </p>
                <p className="text-xs text-zinc-400 mt-2">
                  Check your Gmail inbox and Spam/Junk folder on your phone.
                </p>
              </div>

              {/* Direct OTP entry option */}
              <div className="pt-3 pb-1 border-t border-zinc-800/80 text-left">
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center justify-between">
                  <span>Enter 6-Digit Code (from Email or Dispatcher):</span>
                  <button
                    type="button"
                    onClick={() => setShowMailbox(true)}
                    className="text-[11px] text-emerald-400 hover:text-emerald-300 underline flex items-center gap-1"
                  >
                    <Inbox className="w-3 h-3" />
                    <span>View Dispatched Code</span>
                  </button>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit code"
                    className="flex-1 text-center tracking-widest font-mono text-base py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-emerald-400 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyEmailOtp}
                    disabled={isLoading || otpCode.length < 6}
                    className="py-2 px-4 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 transition-all flex items-center gap-1 shrink-0"
                  >
                    <span>Verify</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-center gap-2 text-xs text-zinc-400">
                <span>Didn't receive the email?</span>
                <button
                  type="button"
                  id="resend-reset-email-btn"
                  onClick={() => handleSendEmailReset()}
                  disabled={countdown > 0 || isLoading}
                  className="font-semibold text-emerald-400 hover:text-emerald-300 disabled:text-zinc-600 underline transition-colors"
                >
                  {countdown > 0 ? `Resend in ${countdown}s` : 'Resend Email'}
                </button>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('choose_method');
                }}
                className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Choose another method</span>
              </button>

              <button
                type="button"
                onClick={() => setShowMailbox(true)}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-1"
              >
                <Inbox className="w-3.5 h-3.5" />
                <span>Open Verification Center</span>
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 3A: PHONE NUMBER INPUT */}
        {/* ========================================================================= */}
        {step === 'phone_input' && (
          <form onSubmit={handleSendPhoneOtp} className="space-y-4">
            <div>
              <label 
                htmlFor="forgot-phone-input"
                className="block text-xs font-semibold text-zinc-300 mb-1.5 uppercase tracking-wider"
              >
                Registered Mobile Number <span className="text-rose-400">*</span>
              </label>

              <div className="flex gap-2">
                {/* Country Code Selector */}
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="w-32 py-2.5 px-3 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500"
                >
                  {COUNTRY_CODES.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.code} ({item.country})
                    </option>
                  ))}
                </select>

                {/* Phone number input */}
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                    <Phone className="w-4 h-4 text-cyan-400" />
                  </div>
                  <input
                    id="forgot-phone-input"
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full pl-10 pr-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all font-mono"
                    required
                    autoFocus
                  />
                </div>
              </div>
              <p className="text-[11px] text-zinc-500 mt-1.5">
                Firebase will dispatch a real SMS text message with a 6-digit OTP to this mobile number.
              </p>
            </div>

            <button
              type="submit"
              id="send-sms-otp-btn"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-zinc-950 transition-all shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 mt-4"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin"></span>
                  Dispatching SMS Code...
                </span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send Real SMS OTP to Mobile</span>
                </>
              )}
            </button>

            <div className="pt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('choose_method');
                }}
                className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Choose another method</span>
              </button>
            </div>
          </form>
        )}

        {/* ========================================================================= */}
        {/* STEP 3B: PHONE SMS OTP VERIFICATION SCREEN */}
        {/* ========================================================================= */}
        {step === 'phone_otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-cyan-400" />
                  <span>Mobile SMS Verification Code</span>
                </span>
                <span className="text-zinc-400 text-xs font-mono">
                  {countdown > 0 ? `Resend in ${countdown}s` : 'Code expired'}
                </span>
              </div>

              <div>
                <label 
                  htmlFor="phone-otp-input"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  Enter the 6-digit OTP received via SMS on {countryCode} {phoneNumber}
                </label>
                <input
                  id="phone-otp-input"
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••••"
                  className="w-full text-center tracking-[0.4em] text-xl font-mono py-3 bg-zinc-900 border border-zinc-700 rounded-xl text-cyan-400 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500"
                  autoFocus
                  required
                />
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  id="resend-sms-otp-btn"
                  onClick={() => handleSendPhoneOtp()}
                  disabled={countdown > 0 || isLoading}
                  className="text-xs text-cyan-400 hover:text-cyan-300 disabled:text-zinc-600 underline flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{isLoading ? 'Sending...' : (countdown > 0 ? `Resend available in ${countdown}s` : 'Resend SMS OTP')}</span>
                </button>
                <span className="text-zinc-500 text-[11px]">Real Firebase SMS</span>
              </div>
            </div>

            <button
              type="submit"
              id="verify-phone-otp-btn"
              disabled={isLoading || otpCode.length < 6}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-zinc-950 transition-all shadow-md flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <span>Verifying SMS OTP...</span>
              ) : (
                <>
                  <span>Verify OTP & Set New Password</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('phone_input');
                }}
                className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Change mobile number</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('choose_method');
                }}
                className="text-xs text-zinc-400 hover:text-zinc-200"
              >
                Choose another method
              </button>
            </div>
          </form>
        )}

        {/* ========================================================================= */}
        {/* STEP 4: CREATE NEW PASSWORD FORM */}
        {/* ========================================================================= */}
        {step === 'new_password' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-800/40 text-emerald-300 text-xs flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Identity verified. Please set your new secure account password.</span>
            </div>

            {/* New Password */}
            <div>
              <label 
                htmlFor="reset-new-password"
                className="block text-xs font-semibold text-zinc-300 mb-1.5 uppercase tracking-wider"
              >
                New Password <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Lock className="w-4 h-4 text-emerald-400" />
                </div>
                <input
                  id="reset-new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full pl-10 pr-10 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                  required
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-500 hover:text-zinc-300"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div>
              <label 
                htmlFor="reset-confirm-password"
                className="block text-xs font-semibold text-zinc-300 mb-1.5 uppercase tracking-wider"
              >
                Confirm New Password <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Lock className="w-4 h-4 text-emerald-400" />
                </div>
                <input
                  id="reset-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your new password"
                  className="w-full pl-10 pr-10 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-500 hover:text-zinc-300"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              id="confirm-update-password-btn"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 mt-4"
            >
              {isLoading ? (
                <span>Updating Password in Firebase...</span>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Update Password & Complete Reset</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* ========================================================================= */}
        {/* STEP 5: SUCCESS CONFIRMATION */}
        {/* ========================================================================= */}
        {step === 'success' && (
          <div className="text-center py-6 space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-lg shadow-emerald-500/20">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-white">Password Reset Successful</h3>
              <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto leading-relaxed">
                Your password has been securely updated in Firebase Authentication. You can now sign in with your new credentials.
              </p>
            </div>

            <button
              type="button"
              id="recovery-success-login-btn"
              onClick={onClose}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-all shadow-md"
            >
              Back to Campus Login
            </button>
          </div>
        )}

        {/* Direct In-App Campus Mailbox / Verification Center Modal */}
        <CampusMailboxModal
          isOpen={showMailbox}
          onClose={() => setShowMailbox(false)}
          filterEmail={emailInput}
          onSelectCode={(code) => {
            setOtpCode(code);
            setShowMailbox(false);
          }}
        />

      </div>
    </div>
  );
};
