'use strict';
const nodemailer = require('nodemailer');
const logger = require('./logger');

// ─────────────────────────────────────────────────────────
// Brand configuration (Second Home)
// ─────────────────────────────────────────────────────────
const BRAND = {
  name: process.env.BRAND_NAME || 'Second Home',
  tagline: process.env.BRAND_TAGLINE || 'Your home away from home',
  supportEmail: process.env.BRAND_SUPPORT_EMAIL || process.env.EMAIL_FROM || 'support@secondhome.com',
  primary: '#111111', // black
  accent: '#f5b301', // professional yellow
  accentSoft: '#fffae6', // soft yellow tint for note backgrounds
  text: '#1a1a1a',
  muted: '#6b7280',
  border: '#ececec',
};

// ─────────────────────────────────────────────────────────
// Transporter (created once, reused across requests)
// ─────────────────────────────────────────────────────────
const isEmailConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASSWORD);

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for 587
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });
};

let transporter;
const getTransporter = () => {
  if (!transporter) {
    transporter = createTransporter();
  }
  return transporter;
};

// ─────────────────────────────────────────────────────────
// HTML Email Templates
// ─────────────────────────────────────────────────────────

/**
 * Base email wrapper with Second Home branding
 */
const baseTemplate = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${BRAND.name}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(31,59,92,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:${BRAND.primary};padding:34px 24px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:27px;font-weight:800;letter-spacing:0.5px;">
                Second<span style="color:${BRAND.accent};">Home</span>
              </h1>
              <p style="margin:9px 0 0;color:${BRAND.accent};font-size:12px;font-weight:600;letter-spacing:2px;text-transform:uppercase;">
                ${BRAND.tagline}
              </p>
            </td>
          </tr>

          <!-- Yellow accent strip -->
          <tr>
            <td style="background:${BRAND.accent};height:4px;line-height:4px;font-size:0;">&nbsp;</td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="background:#ffffff;padding:40px 36px;">
              ${content}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f9fafb;border-top:1px solid #edf0f3;padding:22px 36px;text-align:center;">
              <p style="margin:0 0 6px;color:${BRAND.muted};font-size:12px;line-height:1.6;">
                Need help? Contact us at
                <a href="mailto:${BRAND.supportEmail}" style="color:${BRAND.primary};text-decoration:none;font-weight:600;">${BRAND.supportEmail}</a>
              </p>
              <p style="margin:0;color:${BRAND.muted};font-size:11px;line-height:1.6;">
                This is an automated message — please do not reply directly to this email.<br/>
                © ${new Date().getFullYear()} ${BRAND.name}. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

/**
 * OTP box component
 */
const otpBox = (otp) => `
<div style="text-align:center;margin:28px 0;">
  <div style="display:inline-block;background:#ffffff;border:2px solid ${BRAND.primary};border-radius:12px;overflow:hidden;">
    <div style="background:${BRAND.accent};padding:7px 40px;">
      <p style="margin:0;color:${BRAND.primary};font-size:11px;text-transform:uppercase;letter-spacing:2px;font-weight:700;">
        One-Time Password
      </p>
    </div>
    <div style="padding:18px 40px;">
      <span style="font-size:42px;font-weight:800;letter-spacing:12px;color:${BRAND.primary};font-family:'Courier New',monospace;">
        ${otp}
      </span>
      <p style="margin:8px 0 0;color:${BRAND.muted};font-size:12px;font-weight:500;">
        Valid for 10 minutes
      </p>
    </div>
  </div>
</div>`;

/**
 * Status badge component.
 * variant: 'positive' (filled yellow / black text) or 'negative' (filled black / white text)
 */
const statusBadge = (text, variant = 'positive') => {
  const styles =
    variant === 'negative'
      ? `background:${BRAND.primary};color:#ffffff;`
      : `background:${BRAND.accent};color:${BRAND.primary};`;
  return `
<div style="${styles}border-radius:8px;padding:15px 24px;text-align:center;margin:24px 0;">
  <p style="margin:0;font-size:15px;font-weight:800;letter-spacing:1px;text-transform:uppercase;">
    ${text}
  </p>
</div>`;
};

/**
 * Call-to-action button (black button, yellow label)
 */
const ctaButton = (label, url) => `
<div style="text-align:center;margin:28px 0;">
  <a href="${url}" style="display:inline-block;background:${BRAND.primary};color:${BRAND.accent};text-decoration:none;font-size:15px;font-weight:700;padding:14px 36px;border-radius:8px;letter-spacing:0.3px;">
    ${label}
  </a>
</div>`;

/**
 * Note / warning box component
 */
const noteBox = (text) => `
<div style="background:${BRAND.accentSoft};border-left:4px solid ${BRAND.accent};border-radius:6px;padding:14px 18px;margin-top:24px;">
  <p style="margin:0;color:${BRAND.text};font-size:13px;line-height:1.6;">${text}</p>
</div>`;

const greeting = (name) =>
  `<p style="margin:0 0 18px;color:${BRAND.text};font-size:15px;line-height:1.6;">Dear ${name},</p>`;

// ─────────────────────────────────────────────────────────
// Email Templates
// ─────────────────────────────────────────────────────────

const templates = {
  verifyEmail: (name, otp) => baseTemplate(`
    <h2 style="margin:0 0 8px;color:${BRAND.primary};font-size:22px;font-weight:700;">Verify your email address</h2>
    ${greeting(name)}
    <p style="margin:0 0 4px;color:${BRAND.text};font-size:15px;line-height:1.6;">
      Welcome to <strong>${BRAND.name}</strong>! We're glad to have you. Please verify your email address
      using the one-time password below to activate your account.
    </p>
    ${otpBox(otp)}
    <p style="color:${BRAND.text};font-size:14px;line-height:1.6;">
      Enter this code on the verification screen to complete your registration.
    </p>
    ${noteBox('If you did not create a ' + BRAND.name + ' account, please disregard this email.')}
  `),

  forgotPassword: (name, otp) => baseTemplate(`
    <h2 style="margin:0 0 8px;color:${BRAND.primary};font-size:22px;font-weight:700;">Reset your password</h2>
    ${greeting(name)}
    <p style="margin:0 0 4px;color:${BRAND.text};font-size:15px;line-height:1.6;">
      We received a request to reset your ${BRAND.name} account password.
      Use the one-time password below to continue.
    </p>
    ${otpBox(otp)}
    <p style="color:${BRAND.text};font-size:14px;line-height:1.6;">
      Enter this code along with your new password to finish resetting your account.
    </p>
    ${noteBox('If you did not request a password reset, please ignore this email or contact support if you have concerns.')}
  `),

  welcome: (name) => baseTemplate(`
    <h2 style="margin:0 0 8px;color:${BRAND.primary};font-size:24px;font-weight:700;">Welcome to ${BRAND.name}, ${name}!</h2>
    <p style="margin:0 0 8px;color:${BRAND.text};font-size:15px;line-height:1.6;">
      Your email has been verified successfully.
    </p>
    ${statusBadge('ACCOUNT VERIFIED', 'positive')}
    <p style="color:${BRAND.text};font-size:14px;line-height:1.6;">
      Your registration is now pending review by our administration team. Once approved, you'll be able to
      complete your profile, upload documents, and access all resident services at ${BRAND.name}.
    </p>
    ${noteBox('You will receive another email as soon as your account has been approved.')}
  `),

  credentials: (name, { email, password, role, loginUrl }) => baseTemplate(`
    <h2 style="margin:0 0 8px;color:${BRAND.primary};font-size:24px;font-weight:700;">Welcome to ${BRAND.name}, ${name}!</h2>
    <p style="margin:0 0 8px;color:${BRAND.text};font-size:15px;line-height:1.6;">
      An administrator has created a ${role} account for you. Your account is active and ready to use —
      no verification needed.
    </p>
    ${statusBadge('ACCOUNT READY', 'positive')}
    <div style="margin:18px 0;border:1px solid ${BRAND.border};border-radius:12px;overflow:hidden;">
      <div style="padding:12px 16px;border-bottom:1px solid ${BRAND.border};">
        <p style="margin:0;color:${BRAND.muted};font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:700;">Email</p>
        <p style="margin:2px 0 0;color:${BRAND.text};font-size:15px;font-weight:600;">${email}</p>
      </div>
      <div style="padding:12px 16px;">
        <p style="margin:0;color:${BRAND.muted};font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:700;">Temporary password</p>
        <p style="margin:2px 0 0;color:${BRAND.text};font-size:15px;font-weight:600;font-family:'Courier New',monospace;">${password}</p>
      </div>
    </div>
    <div style="text-align:center;margin:8px 0 16px;">
      <a href="${loginUrl}" style="display:inline-block;background:${BRAND.primary};color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 28px;border-radius:10px;">Log in to ${BRAND.name}</a>
    </div>
    ${noteBox('For your security, please change your password after your first login.')}
  `),

  accountApproved: (name) => baseTemplate(`
    <h2 style="margin:0 0 8px;color:${BRAND.primary};font-size:24px;font-weight:700;">You're all set, ${name}!</h2>
    <p style="margin:0 0 8px;color:${BRAND.text};font-size:15px;line-height:1.6;">
      Great news — your ${BRAND.name} account has been approved by our administration team.
    </p>
    ${statusBadge('ACCOUNT APPROVED', 'positive')}
    <p style="color:${BRAND.text};font-size:14px;line-height:1.6;">
      You can now log in to complete your profile, upload your documents, request a room, and enjoy all of the
      services we offer to make ${BRAND.name} feel just like home.
    </p>
  `),

  accountRejected: (name, reason) => baseTemplate(`
    <h2 style="margin:0 0 8px;color:${BRAND.primary};font-size:22px;font-weight:700;">Update on your registration</h2>
    ${greeting(name)}
    <p style="margin:0 0 8px;color:${BRAND.text};font-size:15px;line-height:1.6;">
      Thank you for your interest in ${BRAND.name}. After review, we're unable to approve your account at this time.
    </p>
    ${statusBadge('REGISTRATION NOT APPROVED', 'negative')}
    ${reason ? `<p style="color:${BRAND.text};font-size:14px;line-height:1.6;"><strong>Reason:</strong> ${reason}</p>` : ''}
    ${noteBox('If you believe this is a mistake or would like more information, please contact our support team.')}
  `),

  passwordChanged: (name) => baseTemplate(`
    <h2 style="margin:0 0 8px;color:${BRAND.primary};font-size:22px;font-weight:700;">Your password was changed</h2>
    ${greeting(name)}
    <p style="margin:0 0 8px;color:${BRAND.text};font-size:15px;line-height:1.6;">
      This is a confirmation that your ${BRAND.name} account password was successfully updated.
    </p>
    <div style="background:#f9fafb;border:1px solid #edf0f3;border-radius:8px;padding:16px 20px;margin:20px 0;">
      <p style="margin:0;color:${BRAND.text};font-size:14px;font-weight:600;">Updated on: ${new Date().toLocaleString()}</p>
    </div>
    ${noteBox('If this was not you, please contact administration immediately. For your security, all other active sessions have been signed out.')}
  `),

  allocationReserved: (name, { roomNumber, amountDue }) => baseTemplate(`
    <h2 style="margin:0 0 8px;color:${BRAND.primary};font-size:22px;font-weight:700;">Your room is reserved, ${name}</h2>
    ${greeting(name)}
    <p style="margin:0 0 8px;color:${BRAND.text};font-size:15px;line-height:1.6;">
      Good news — we've reserved <strong>Room ${roomNumber}</strong> for you. To confirm your allocation and move in,
      please complete your payment.
    </p>
    ${statusBadge('PAYMENT PENDING', 'positive')}
    <div style="background:#f9fafb;border:1px solid #edf0f3;border-radius:8px;padding:16px 20px;margin:20px 0;">
      <p style="margin:0;color:${BRAND.text};font-size:14px;">Amount due</p>
      <p style="margin:4px 0 0;color:${BRAND.primary};font-size:22px;font-weight:700;">Rs ${Number(amountDue || 0).toLocaleString()}</p>
    </div>
    ${noteBox('Your room is held for you. Once your payment is verified, your allocation is confirmed and you can move in. Log in to pay or upload your payment proof.')}
  `),

  allocationConfirmed: (name, { roomNumber }) => baseTemplate(`
    <h2 style="margin:0 0 8px;color:${BRAND.primary};font-size:24px;font-weight:700;">You're all set, ${name}!</h2>
    ${greeting(name)}
    <p style="margin:0 0 8px;color:${BRAND.text};font-size:15px;line-height:1.6;">
      Your payment has been verified and <strong>Room ${roomNumber}</strong> is now officially yours.
    </p>
    ${statusBadge('ALLOCATION CONFIRMED', 'positive')}
    <p style="color:${BRAND.text};font-size:14px;line-height:1.6;">
      Welcome home. You can log in any time to view your room details, mess plan, fees and notices. We can't wait to have you with us.
    </p>
  `),
};

// ─────────────────────────────────────────────────────────
// Send Functions
// ─────────────────────────────────────────────────────────

const FROM = `"${process.env.EMAIL_FROM_NAME || BRAND.name}" <${process.env.EMAIL_FROM || BRAND.supportEmail}>`;

/**
 * Internal helper — sends mail, but degrades gracefully when SMTP is not
 * configured (e.g. local development before credentials are added) so the
 * surrounding flow (registration, approval, etc.) never crashes.
 */
const dispatch = async ({ to, subject, html, context }) => {
  if (!isEmailConfigured()) {
    logger.warn('EMAIL', 'SMTP not configured — skipping email', { to, subject, context });
    return { skipped: true };
  }
  try {
    const info = await getTransporter().sendMail({ from: FROM, to, subject, html });
    logger.info('EMAIL', 'Email sent', { to, subject, context, messageId: info.messageId });
    return info;
  } catch (err) {
    logger.error('EMAIL', 'Failed to send email', { to, subject, context, error: err.message });
    // Do not throw — email delivery failures should not break the request flow.
    return { error: err.message };
  }
};

const sendVerifyEmail = (to, name, otp) =>
  dispatch({
    to,
    subject: `${otp} is your ${BRAND.name} verification code`,
    html: templates.verifyEmail(name, otp),
    context: 'verify-email',
  });

const sendForgotPasswordEmail = (to, name, otp) =>
  dispatch({
    to,
    subject: `${otp} — Reset your ${BRAND.name} password`,
    html: templates.forgotPassword(name, otp),
    context: 'forgot-password',
  });

const sendWelcomeEmail = (to, name) =>
  dispatch({
    to,
    subject: `Welcome to ${BRAND.name}, ${name}!`,
    html: templates.welcome(name),
    context: 'welcome',
  });

const sendCredentialsEmail = (to, name, { email, password, role }) =>
  dispatch({
    to,
    subject: `Your ${BRAND.name} account is ready`,
    html: templates.credentials(name, {
      email,
      password,
      role,
      loginUrl: process.env.FRONTEND_URL ? `${process.env.FRONTEND_URL}/login` : 'http://localhost:3000/login',
    }),
    context: 'credentials',
  });

const sendAccountApprovedEmail = (to, name) =>
  dispatch({
    to,
    subject: `Your ${BRAND.name} account has been approved`,
    html: templates.accountApproved(name),
    context: 'account-approved',
  });

const sendAccountRejectedEmail = (to, name, reason) =>
  dispatch({
    to,
    subject: `Update on your ${BRAND.name} registration`,
    html: templates.accountRejected(name, reason),
    context: 'account-rejected',
  });

const sendPasswordChangedEmail = (to, name) =>
  dispatch({
    to,
    subject: `Your ${BRAND.name} password was changed`,
    html: templates.passwordChanged(name),
    context: 'password-changed',
  });

const sendAllocationReservedEmail = (to, name, data) =>
  dispatch({
    to,
    subject: `Your room at ${BRAND.name} is reserved — payment pending`,
    html: templates.allocationReserved(name, data),
    context: 'allocation-reserved',
  });

const sendAllocationConfirmedEmail = (to, name, data) =>
  dispatch({
    to,
    subject: `Your ${BRAND.name} room is confirmed`,
    html: templates.allocationConfirmed(name, data),
    context: 'allocation-confirmed',
  });

module.exports = {
  BRAND,
  isEmailConfigured,
  sendVerifyEmail,
  sendForgotPasswordEmail,
  sendWelcomeEmail,
  sendCredentialsEmail,
  sendAccountApprovedEmail,
  sendAccountRejectedEmail,
  sendPasswordChangedEmail,
  sendAllocationReservedEmail,
  sendAllocationConfirmedEmail,
};
