import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT),
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });
  }

  /**
   * שולח מייל עם קבצים מצורפים
   * @param {string} to - כתובת המייל של הנמען
   * @param {string} subject - נושא המייל
   * @param {string} text - תוכן המייל
   * @param {Array<string>} filePaths - מערך של נתיבי קבצים לצרף
   */
  async sendEmail(to, subject, text, filePaths = []) {
    try {
      // בדיקת קבצים קיימים
      const attachments = [];
      for (const filePath of filePaths) {
        if (fs.existsSync(filePath)) {
          attachments.push({
            filename: path.basename(filePath),
            path: filePath
          });
        } else {
          console.warn(`⚠️  קובץ לא נמצא: ${filePath}`);
        }
      }

      if (attachments.length === 0) {
        throw new Error('אין קבצים תקינים לשליחה');
      }

      const mailOptions = {
        from: process.env.EMAIL_USER,
        to,
        subject,
        text,
        attachments
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log(`✅ מייל נשלח בהצלחה: ${info.messageId}`);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('❌ שגיאה בשליחת מייל:', error);
      throw error;
    }
  }

  /**
   * בודק את החיבור לשרת המייל
   */
  async verifyConnection() {
    try {
      await this.transporter.verify();
      console.log('✅ חיבור לשרת המייל הצליח');
      return true;
    } catch (error) {
      console.error('❌ שגיאה בחיבור לשרת המייל:', error);
      return false;
    }
  }
}

export default EmailService;
