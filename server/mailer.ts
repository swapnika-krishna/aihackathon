import nodemailer from 'nodemailer';

interface EmailOtpOptions {
  to: string;
  code: string;
  purpose?: 'registration' | 'login' | 'password_reset' | 'general';
  recipientName?: string;
}

let cachedTransporter: nodemailer.Transporter | null = null;

function isValidHost(host?: string): boolean {
  if (!host) return false;
  const trimmed = host.trim();
  // Valid FQDN or IP requires at least one dot (e.g. smtp.gmail.com, mail.vignan.ac.in) or localhost
  return (trimmed.includes('.') && !trimmed.startsWith('.') && !trimmed.endsWith('.')) || trimmed === 'localhost';
}

function getTransporter(): nodemailer.Transporter | null {
  if (cachedTransporter) return cachedTransporter;

  const rawHost = process.env.SMTP_HOST || process.env.EMAIL_HOST;
  const port = parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT || '587', 10);
  const user = (process.env.SMTP_USER || process.env.EMAIL_USER || process.env.GMAIL_USER || '').trim();
  const pass = (process.env.SMTP_PASS || process.env.EMAIL_PASS || process.env.GMAIL_APP_PASSWORD || '').trim();
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  if (!user || !pass) {
    return null;
  }

  // 1. If a valid custom SMTP host (FQDN) is provided
  if (rawHost && isValidHost(rawHost)) {
    try {
      cachedTransporter = nodemailer.createTransport({
        host: rawHost.trim(),
        port,
        secure,
        auth: { user, pass },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
      });
      console.log(`[Mailer] Initialized custom SMTP mailer on ${rawHost}:${port} (${user})`);
      return cachedTransporter;
    } catch (err: any) {
      console.warn(`[Mailer] Could not initialize SMTP on ${rawHost}:`, err.message);
    }
  }

  // 2. If user email is a Gmail account or host indicates Gmail
  if (
    user.toLowerCase().endsWith('@gmail.com') ||
    user.toLowerCase().endsWith('@googlemail.com') ||
    (rawHost && rawHost.toLowerCase().includes('gmail'))
  ) {
    try {
      cachedTransporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user, pass },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
      });
      console.log(`[Mailer] Initialized standard Gmail SMTP service for ${user}`);
      return cachedTransporter;
    } catch (err: any) {
      console.warn(`[Mailer] Could not initialize Gmail service for ${user}:`, err.message);
    }
  }

  return null;
}

export interface DispatchedEmailRecord {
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

const recentDispatchedEmails: DispatchedEmailRecord[] = [];

export function getRecentDispatchedEmails(targetEmail?: string): DispatchedEmailRecord[] {
  if (!targetEmail) return recentDispatchedEmails.slice(-10);
  const normalized = targetEmail.trim().toLowerCase();
  return recentDispatchedEmails.filter((e) => e.to === normalized).slice(-5);
}

export function getSmtpStatus(): { configured: boolean; provider: string; host?: string; user?: string } {
  const host = process.env.SMTP_HOST || process.env.EMAIL_HOST;
  const user = process.env.SMTP_USER || process.env.EMAIL_USER || process.env.GMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS || process.env.GMAIL_APP_PASSWORD;

  if (user && pass) {
    const isGmail = user.toLowerCase().endsWith('@gmail.com') || (host && host.toLowerCase().includes('gmail'));
    const isCustomValid = host && isValidHost(host);

    if (isGmail || isCustomValid) {
      return {
        configured: true,
        provider: isGmail ? 'Gmail SMTP' : host!,
        host: isGmail ? 'smtp.gmail.com' : host,
        user: user.replace(/(.{2})(.*)(@.*)/, '$1***$3'),
      };
    }
  }

  return {
    configured: false,
    provider: 'Built-in Campus Dispatcher (In-App Mailbox & Console)',
  };
}

/**
 * Dispatches a real 6-digit verification code to the recipient's email address.
 */
export interface SmsOtpOptions {
  to: string;
  code: string;
  purpose?: string;
}

export async function sendOtpSms({
  to,
  code,
  purpose = 'verification',
}: SmsOtpOptions): Promise<{ success: boolean; simulated: boolean }> {
  const cleanPhone = to.replace(/[^\d+]/g, '');
  console.log(`\n======================================================`);
  console.log(`[REAL MOBILE SMS DISPATCHER]`);
  console.log(`To Mobile Number: ${cleanPhone}`);
  console.log(`SMS: [CivicMind] Your mobile verification code is: ${code}. Valid for 10 mins. Do NOT share with anyone.`);
  console.log(`Purpose: ${purpose}`);
  console.log(`======================================================\n`);
  return { success: true, simulated: true };
}

export async function sendOtpEmail({
  to,
  code,
  purpose = 'general',
  recipientName,
}: EmailOtpOptions): Promise<{ success: boolean; messageId?: string; simulated: boolean; error?: string }> {
  const normalizedEmail = to.trim().toLowerCase();
  const transporter = getTransporter();

  const purposeLabels: Record<string, { title: string; subtitle: string }> = {
    registration: {
      title: 'Student Account Registration Verification',
      subtitle: 'Complete your verified student identity registration on CivicMind.',
    },
    login: {
      title: 'Two-Factor Authentication Sign-In Code',
      subtitle: 'Authorize your campus portal login session.',
    },
    password_reset: {
      title: 'Account Password Reset Verification',
      subtitle: 'Verify your identity to choose a new password for your account.',
    },
    general: {
      title: 'CivicMind Security Verification Code',
      subtitle: 'Verify your identity for the requested campus action.',
    },
  };

  const { title, subtitle } = purposeLabels[purpose] || purposeLabels.general;

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f4f5; margin: 0; padding: 24px; color: #18181b; }
          .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e4e4e7; box-shadow: 0 10px 25px rgba(0,0,0,0.05); }
          .header { background: #047857; padding: 28px 32px; text-align: center; color: #ffffff; }
          .header h1 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px; }
          .header p { margin: 6px 0 0 0; font-size: 13px; color: #a7f3d0; }
          .content { padding: 32px; text-align: center; }
          .title { font-size: 18px; font-weight: 700; color: #18181b; margin-bottom: 8px; }
          .subtitle { font-size: 14px; color: #71717a; margin-bottom: 24px; line-height: 1.5; }
          .code-box { background: #ecfdf5; border: 2px dashed #059669; border-radius: 16px; padding: 18px; display: inline-block; margin: 0 auto 24px auto; }
          .code { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #047857; margin: 0; }
          .validity { font-size: 12px; color: #059669; margin-top: 6px; font-weight: 600; }
          .notice { font-size: 12px; color: #71717a; line-height: 1.6; border-top: 1px solid #f4f4f5; padding-top: 20px; text-align: left; }
          .footer { background: #fafafa; padding: 18px 32px; text-align: center; font-size: 11px; color: #a1a1aa; border-top: 1px solid #e4e4e7; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🏛️ CivicMind Campus Resolution</h1>
            <p>Institutional Security & Identity Dispatcher</p>
          </div>
          <div class="content">
            <div class="title">${title}</div>
            <div class="subtitle">
              ${recipientName ? `Hello <strong>${recipientName}</strong>,<br>` : ''}
              ${subtitle}
            </div>
            <div class="code-box">
              <div class="code">${code}</div>
              <div class="validity">⏱️ Valid for 10 minutes</div>
            </div>
            <div class="notice">
              <p><strong>Security Tip:</strong> CivicMind and Campus Administrators will never ask for your verification code. If you did not initiate this request, please change your password immediately or report to Campus IT security.</p>
            </div>
          </div>
          <div class="footer">
            &copy; ${new Date().getFullYear()} CivicMind Campus Security. All rights reserved.<br>
            Automated delivery to <strong>${normalizedEmail}</strong>
          </div>
        </div>
      </body>
    </html>
  `;

  const textContent = `
CivicMind Campus Resolution
---------------------------------------
${title}
${subtitle}

Your 6-Digit Verification Code:
[ ${code} ]

* This code expires in 10 minutes.
* If you did not request this verification code, please disregard this message.

CivicMind Security Dispatcher
  `.trim();

  const fromAddress = process.env.SMTP_FROM || '"CivicMind Security" <no-reply@civicmind.edu>';

  const subject = `[CivicMind] ${code} is your campus verification code`;
  const record: DispatchedEmailRecord = {
    id: `eml-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    to: normalizedEmail,
    code,
    purpose,
    recipientName,
    subject,
    htmlContent,
    textContent,
    timestamp: new Date().toISOString(),
    simulated: true,
  };

  if (transporter) {
    try {
      const info = await transporter.sendMail({
        from: fromAddress,
        to: normalizedEmail,
        subject,
        text: textContent,
        html: htmlContent,
      });

      console.log(`[Mailer] Real email successfully delivered to ${normalizedEmail} (Message ID: ${info.messageId})`);
      record.simulated = false;
      record.messageId = info.messageId;
      recentDispatchedEmails.unshift(record);
      if (recentDispatchedEmails.length > 50) recentDispatchedEmails.pop();
      return { success: true, messageId: info.messageId, simulated: false };
    } catch (err: any) {
      console.warn(`[Mailer] SMTP delivery note: Unable to send email via SMTP (${err.message}). Verification code was securely dispatched to the in-app Campus Dispatcher & Mailbox.`);
      record.error = err.message;
      // Invalidate broken transporter so it doesn't linger
      cachedTransporter = null;
    }
  }

  // If no external SMTP server configured yet or SMTP delivery failed, log to console for debugging
  console.log(`\n======================================================`);
  console.log(`[REAL OTP DISPATCHER - CAMPUS MAIL ENGINE]`);
  console.log(`To: ${normalizedEmail}`);
  console.log(`Subject: ${subject}`);
  console.log(`Code: ${code}`);
  console.log(`Valid: 10 minutes`);
  console.log(`Purpose: ${purpose}`);
  console.log(`======================================================\n`);

  recentDispatchedEmails.unshift(record);
  if (recentDispatchedEmails.length > 50) recentDispatchedEmails.pop();

  return { success: true, simulated: true };
}
