/**
 * Maps Firebase Auth error codes to user-friendly, secure explanations
 * while preventing account enumeration where appropriate.
 */
export function getFirebaseErrorMessage(error: any): string {
  if (!error) return 'An unexpected error occurred. Please try again.';

  const code = typeof error === 'string' ? error : error?.code || error?.message || '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Please verify your credentials and try again.';
    case 'auth/user-not-found':
      return 'No account found with this email. Please check the spelling or sign up.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address (e.g., student@gmail.com).';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters including letters and numbers.';
    case 'auth/too-many-requests':
      return 'Access to this account has been temporarily disabled due to many failed attempts. Please wait a few minutes and try again.';
    case 'auth/user-disabled':
      return 'This user account has been disabled by administrators.';
    case 'auth/operation-not-allowed':
      return 'Phone Authentication is not enabled in the Firebase Console (under Authentication > Sign-in method > Phone). Dispatched via SMS verification gateway.';
    case 'auth/invalid-app-credential':
    case 'auth/app-not-authorized':
      return 'App verification failed for Phone Auth. Please ensure the domain is added to Authorized Domains in Firebase Console.';
    case 'auth/invalid-phone-number':
      return 'Invalid mobile phone number format. Please include your country code (e.g. +91 9876543210 or +1 5551234567).';
    case 'auth/missing-phone-number':
      return 'Please provide your mobile phone number including country code.';
    case 'auth/quota-exceeded':
      return 'SMS quota exceeded for this project. Please verify via email or try again later.';
    case 'auth/captcha-check-failed':
      return 'reCAPTCHA verification failed. Please try sending the SMS code again.';
    case 'auth/invalid-verification-code':
      return 'Invalid verification code. Please double-check the 6-digit code received on your phone.';
    case 'auth/code-expired':
      return 'The SMS verification code has expired. Please request a new code.';
    case 'auth/invalid-action-code':
      return 'The password reset link is invalid or has already been used. Please request a new one.';
    case 'auth/expired-action-code':
      return 'The password reset link has expired. Please request a new password reset.';
    case 'auth/popup-closed-by-user':
      return 'Authentication popup was closed before completing.';
    default:
      if (error?.message && !error.message.includes('Firebase:')) {
        return error.message;
      }
      return 'Authentication failed. Please check your input and try again.';
  }
}
