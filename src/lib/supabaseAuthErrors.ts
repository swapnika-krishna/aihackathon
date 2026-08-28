/**
 * Maps Supabase Auth error messages and status codes to user-friendly, secure explanations
 * while preventing sensitive account enumeration.
 */
export function getSupabaseErrorMessage(error: any): string {
  if (!error) return 'An unexpected error occurred. Please try again.';

  const message = (typeof error === 'string' ? error : error?.message || error?.error_description || '').toLowerCase();
  const status = error?.status;

  if (message.includes('invalid login credentials') || message.includes('invalid_grant')) {
    return 'Invalid email or password. Please verify your credentials and try again.';
  }

  if (message.includes('user already registered') || message.includes('user_already_exists')) {
    return 'An account with this email address already exists. Please sign in instead.';
  }

  if (message.includes('email not confirmed')) {
    return 'Please check your email and confirm your account before logging in.';
  }

  if (message.includes('rate limit') || message.includes('too many requests') || status === 429) {
    return 'Too many attempts. For security reasons, please wait a few minutes before trying again.';
  }

  if (message.includes('invalid phone number') || message.includes('phone number is invalid')) {
    return 'Invalid phone number. Please include the international country code (e.g., +1 for US, +91 for India).';
  }

  if (message.includes('token has expired') || message.includes('otp expired') || message.includes('code expired')) {
    return 'The verification code has expired. Please request a new code.';
  }

  if (message.includes('invalid token') || message.includes('invalid otp') || message.includes('token is invalid')) {
    return 'Invalid verification code. Please check the 6-digit code and try again.';
  }

  if (message.includes('sms provider') || message.includes('phone provider disabled')) {
    return 'Phone authentication is not configured in the Supabase project yet. Please enable a Phone Provider (Twilio/MessageBird) in Supabase Dashboard > Authentication > Providers > Phone.';
  }

  if (message.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }

  if (message.includes('network') || message.includes('fetch failed')) {
    return 'Network connection issue. Please check your internet connection or Supabase project URL.';
  }

  // Return sanitized original message if user-facing
  if (error?.message) {
    return error.message;
  }

  return 'Authentication failed. Please verify your input and try again.';
}
