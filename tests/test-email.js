#!/usr/bin/env node
'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const nodemailer = require('nodemailer');

async function sendTestEmail() {
  console.log('🚀 Starting SMTP test...\n');
  
  // Create transporter with SMTP config
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  try {
    // Verify connection
    console.log('📧 Verifying SMTP connection...');
    await transporter.verify();
    console.log('✅ SMTP server connection verified!\n');

    // Prepare test email
    const mailOptions = {
      from: `"${process.env.EMAIL_FROM_NAME || 'FYP System'}" <${process.env.EMAIL_FROM}>`,
      to: process.env.SMTP_USER,
      subject: 'SMTP Configuration Test Email - FYP Application',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="UTF-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9; border: 1px solid #ddd; border-radius: 5px; }
              .header { background: #000; color: #fff; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
              .content { padding: 20px; background: #fff; }
              .success { color: #28a745; font-weight: bold; }
              .details { background: #f0f0f0; padding: 15px; border-radius: 5px; margin: 15px 0; }
              .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🎉 SMTP Configuration Test</h1>
                <p>${process.env.EMAIL_FROM_NAME || 'FYP'} Application</p>
              </div>
              
              <div class="content">
                <h2>Test Email Successful! <span class="success">✓</span></h2>
                
                <p>Your SMTP configuration is working correctly. This is a test email sent from your FYP application.</p>
                
                <div class="details">
                  <h3>Configuration Details:</h3>
                  <ul>
                    <li><strong>SMTP Host:</strong> ${process.env.SMTP_HOST}</li>
                    <li><strong>SMTP Port:</strong> ${process.env.SMTP_PORT}</li>
                    <li><strong>From Email:</strong> ${process.env.EMAIL_FROM}</li>
                    <li><strong>App Name:</strong> ${process.env.EMAIL_FROM_NAME}</li>
                    <li><strong>Date/Time:</strong> ${new Date().toLocaleString()}</li>
                  </ul>
                </div>
                
                <p>You can now use the email service in your application to send notifications, verification emails, and other communications.</p>
              </div>
              
              <div class="footer">
                <p>This is an automated test email. No action is required.</p>
                <p>&copy; 2024 FYP Application. All rights reserved.</p>
              </div>
            </div>
          </body>
        </html>
      `,
      text: `SMTP test email - Configuration successful. Sent to: ${process.env.SMTP_USER}`,
    };

    // Send email
    console.log('📤 Sending test email...');
    const result = await transporter.sendMail(mailOptions);
    
    console.log('✅ Email sent successfully!\n');
    console.log('📧 Email Details:');
    console.log(`   To: ${process.env.SMTP_USER}`);
    console.log(`   From: ${process.env.EMAIL_FROM}`);
    console.log(`   Subject: ${mailOptions.subject}`);
    console.log(`   Message ID: ${result.messageId}\n`);
    
    console.log('🎉 Your SMTP configuration is working correctly!');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error sending test email:\n');
    console.error(`Error Type: ${error.code || 'UNKNOWN'}`);
    console.error(`Message: ${error.message}\n`);
    
    console.log('🔧 Troubleshooting Tips:');
    console.log('1. Check if SMTP credentials are correct in .env file');
    console.log('2. Verify SMTP host and port are correct');
    console.log('3. For Gmail, you may need to use an "App Password" instead of your regular password');
    console.log('4. Ensure 2-factor authentication is enabled on Gmail if using app passwords');
    console.log('5. Check firewall/network settings that might block SMTP port 587\n');
    
    process.exit(1);
  }
}

// Run the test
sendTestEmail();
