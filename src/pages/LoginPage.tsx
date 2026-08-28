import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
  ShieldAlert, 
  Lock, 
  Mail, 
  ArrowRight, 
  AlertCircle, 
  CheckCircle2,
  Building2,
  KeyRound,
  ShieldCheck,
  Eye,
  EyeOff,
  Users,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';
import { CampusMailboxModal } from '../components/CampusMailboxModal';
import { CATEGORY_ADMINS } from '../constants/campus';

interface LoginPageProps {
  setCurrentView: (view: string) => void;
  defaultRole?: UserRole;
  accessDeniedMessage?: string;
}

export const LoginPage: React.FC<LoginPageProps> = ({ 
  setCurrentView, 
  defaultRole = 'student',
  accessDeniedMessage 
}) => {
  const { login } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>(defaultRole);
  const [emailOrId, setEmailOrId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(accessDeniedMessage || null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Forgot Password Modal state & Firebase Action Code (oobCode) detection
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState<boolean>(false);
  const [oobCodeFromUrl, setOobCodeFromUrl] = useState<string | null>(null);

  // Category Admins directory modal
  const [showCategoryAdminsModal, setShowCategoryAdminsModal] = useState<boolean>(false);
  // Campus Mailbox / Verification Center modal
  const [showMailboxModal, setShowMailboxModal] = useState<boolean>(false);

  // Detect Firebase password reset link parameters in URL
  useEffect(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const mode = searchParams.get('mode');
      const oobCode = searchParams.get('oobCode');

      if (mode === 'resetPassword' && oobCode) {
        setOobCodeFromUrl(oobCode);
        setIsForgotPasswordOpen(true);
      }
    } catch {
      // Ignore URL parsing errors in sandboxed environments
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const inputTrimmed = emailOrId.trim();
    if (!inputTrimmed) {
      setError(selectedRole === 'admin' ? 'Please enter your administrator email.' : 'Please enter your student email or roll number.');
      return;
    }

    if (!password) {
      setError('Please enter your account password.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    const result = await login(
      inputTrimmed, 
      password, 
      selectedRole
    );
    setIsSubmitting(false);

    if (result.success) {
      if (selectedRole === 'admin') {
        setCurrentView('admin-dashboard');
      } else {
        setCurrentView('student-dashboard');
      }
    } else {
      setError(result.error || 'Authentication failed. Please verify your credentials.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative">
      
      {/* Background soft glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[350px] bg-emerald-500/10 dark:bg-emerald-500/5 blur-[100px] pointer-events-none rounded-full" />

      <div className="max-w-md w-full relative z-10">
        
        {/* Card */}
        <div className="bg-white/95 dark:bg-zinc-900/95 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl text-zinc-900 dark:text-zinc-100">
          
          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-300 dark:border-zinc-700 text-emerald-600 dark:text-emerald-400 mb-3 shadow-sm">
              <Building2 className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
              CivicMind Campus Portal
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Production-ready Firebase Authentication
            </p>
          </div>

          {/* Role Selector Tabs */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-2">
              Select Role
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 dark:bg-zinc-950 rounded-2xl border border-zinc-300 dark:border-zinc-800">
              
              <button
                type="button"
                id="role-select-student"
                onClick={() => {
                  setSelectedRole('student');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  selectedRole === 'student'
                    ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-900'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>Student</span>
              </button>

              <button
                type="button"
                id="role-select-admin"
                onClick={() => {
                  setSelectedRole('admin');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  selectedRole === 'admin'
                    ? 'bg-cyan-500 text-zinc-950 shadow-md shadow-cyan-500/20'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-900'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Admin / Lead</span>
              </button>

            </div>
          </div>

          {/* Admin Category Helper Banner */}
          {selectedRole === 'admin' && (
            <div className="mb-5 p-3 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800/60 text-xs text-cyan-900 dark:text-cyan-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                <span>Category Leads & Admins</span>
              </div>
              <button
                type="button"
                id="view-category-admins-btn"
                onClick={() => setShowCategoryAdminsModal(true)}
                className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 underline hover:text-cyan-800 dark:hover:text-cyan-100 flex items-center gap-1"
              >
                <Users className="w-3 h-3" />
                <span>View Admins</span>
              </button>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Email / ID Input */}
            <div>
              <label 
                htmlFor="login-email-input"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
              >
                {selectedRole === 'student' ? 'Student Email or Roll Number' : 'Administrator Email'} <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Mail className={`w-4 h-4 ${selectedRole === 'admin' ? 'text-cyan-600 dark:text-cyan-400' : 'text-emerald-600 dark:text-emerald-400'}`} />
                </div>
                <input
                  id="login-email-input"
                  type={selectedRole === 'admin' ? 'email' : 'text'}
                  value={emailOrId}
                  onChange={(e) => setEmailOrId(e.target.value)}
                  placeholder={selectedRole === 'student' ? 'e.g. vu.241fa04509@gmail.com or 241FA04509' : 'e.g. admin.water@civicmind.edu'}
                  className={`w-full pl-10 pr-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 transition-colors ${
                    selectedRole === 'admin' 
                      ? 'focus:ring-cyan-500/50 focus:border-cyan-500' 
                      : 'focus:ring-emerald-500/50 focus:border-emerald-500'
                  }`}
                  required
                  autoFocus
                />
              </div>
            </div>

            {/* Password Input with Show/Hide Eye Button */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label 
                  htmlFor="login-password-input"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Password <span className="text-rose-500">*</span>
                </label>
                
                {/* FORGOT PASSWORD BUTTON */}
                <button
                  type="button"
                  id="login-forgot-password-btn"
                  onClick={() => {
                    setError(null);
                    setIsForgotPasswordOpen(true);
                  }}
                  className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:underline transition-colors flex items-center gap-1"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>Forgot Password?</span>
                </button>
              </div>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Lock className={`w-4 h-4 ${selectedRole === 'admin' ? 'text-cyan-600 dark:text-cyan-400' : 'text-emerald-600 dark:text-emerald-400'}`} />
                </div>
                <input
                  id="login-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full pl-10 pr-10 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 transition-colors ${
                    selectedRole === 'admin' 
                      ? 'focus:ring-cyan-500/50 focus:border-cyan-500' 
                      : 'focus:ring-emerald-500/50 focus:border-emerald-500'
                  }`}
                  required
                />
                <button
                  type="button"
                  id="login-toggle-password-visibility"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              id="login-submit-button"
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-3 px-4 rounded-xl text-sm font-bold text-zinc-950 transition-all shadow-md flex items-center justify-center gap-2 mt-6 ${
                selectedRole === 'admin'
                  ? 'bg-cyan-500 hover:bg-cyan-400 shadow-cyan-500/20'
                  : 'bg-emerald-500 hover:bg-emerald-400 shadow-emerald-500/20'
              } ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin"></span>
                  Authenticating with Firebase...
                </span>
              ) : (
                <>
                  <span>Login as {selectedRole === 'student' ? 'Student' : 'Administrator'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Student Signup Link */}
          {selectedRole === 'student' && (
            <div className="mt-6 pt-5 border-t border-zinc-200 dark:border-zinc-800/80 text-center">
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mb-2">
                Don't have a registered student account yet?
              </p>
              <button
                id="login-to-register-btn"
                type="button"
                onClick={() => setCurrentView('register')}
                className="w-full py-2 px-3 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-semibold border border-zinc-300 dark:border-zinc-700/80 transition-colors flex items-center justify-center gap-1.5"
              >
                <GraduationCap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Create an Account</span>
              </button>
            </div>
          )}

          {/* Verification Center / Mailbox Helper */}
          <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/40 text-center">
            <button
              type="button"
              id="login-open-mailbox-btn"
              onClick={() => setShowMailboxModal(true)}
              className="text-[11px] text-zinc-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1 underline"
            >
              <Mail className="w-3 h-3" />
              <span>Campus Email & Verification Center</span>
            </button>
          </div>

        </div>

      </div>

      {/* Category Admins Directory Modal */}
      {showCategoryAdminsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                <h3 className="font-bold text-base">Designated Category Administrators</h3>
              </div>
              <button
                onClick={() => setShowCategoryAdminsModal(false)}
                className="p-1 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-zinc-600 dark:text-zinc-400 mb-4">
              Each campus complaint category is assigned to a designated administrator:
            </p>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {CATEGORY_ADMINS.map((adm, index) => (
                <div 
                  key={adm.email || index}
                  onClick={() => {
                    setSelectedRole('admin');
                    setEmailOrId(adm.email);
                    setShowCategoryAdminsModal(false);
                  }}
                  className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 hover:border-cyan-500 transition-colors cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <span className="text-xs font-bold text-cyan-700 dark:text-cyan-300 block">{adm.category}</span>
                    <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100">{adm.adminName}</span>
                    <span className="text-[11px] text-zinc-500 block font-mono">{adm.email}</span>
                  </div>
                  <button
                    type="button"
                    className="text-xs text-cyan-600 dark:text-cyan-400 font-semibold underline"
                  >
                    Select
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Real Firebase Forgot Password Recovery Modal */}
      <ForgotPasswordModal
        isOpen={isForgotPasswordOpen}
        onClose={() => {
          setIsForgotPasswordOpen(false);
          setOobCodeFromUrl(null);
        }}
        initialEmailOrId={emailOrId}
        role={selectedRole}
        initialOobCode={oobCodeFromUrl}
        onPasswordResetSuccess={() => {
          setIsForgotPasswordOpen(false);
          setOobCodeFromUrl(null);
          setError(null);
        }}
      />

      {/* Campus Email Dispatcher & Verification Center Modal */}
      <CampusMailboxModal
        isOpen={showMailboxModal}
        onClose={() => setShowMailboxModal(false)}
        filterEmail={emailOrId}
        onSelectCode={(code) => {
          setShowMailboxModal(false);
          setIsForgotPasswordOpen(true);
        }}
      />

    </div>
  );
};
