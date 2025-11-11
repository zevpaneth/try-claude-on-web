import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';

const execAsync = promisify(exec);

class VideoDownloader {
  constructor(downloadDir = './downloads') {
    this.downloadDir = downloadDir;
    this.ensureDownloadDir();
  }

  ensureDownloadDir() {
    if (!fs.existsSync(this.downloadDir)) {
      fs.mkdirSync(this.downloadDir, { recursive: true });
    }
  }

  /**
   * בודק אם yt-dlp מותקן במערכת
   */
  async checkYtDlpInstalled() {
    try {
      await execAsync('yt-dlp --version');
      return true;
    } catch (error) {
      console.error('❌ yt-dlp לא מותקן. נא להתקין עם: pip install yt-dlp');
      return false;
    }
  }

  /**
   * מוריד סרטון מ-URL
   * @param {string} url - קישור לסרטון
   * @returns {Promise<string>} - נתיב הקובץ שהורד
   */
  async downloadVideo(url) {
    console.log(`📥 מוריד סרטון מ: ${url}`);

    // בדיקה שyt-dlp מותקן
    const isInstalled = await this.checkYtDlpInstalled();
    if (!isInstalled) {
      throw new Error('yt-dlp לא מותקן במערכת');
    }

    // יצירת שם קובץ ייחודי
    const timestamp = Date.now();
    const outputTemplate = path.join(this.downloadDir, `video_${timestamp}.%(ext)s`);

    try {
      // הרצת yt-dlp
      const command = `yt-dlp -o "${outputTemplate}" --no-playlist --max-filesize ${process.env.MAX_FILE_SIZE_MB || 100}M "${url}"`;

      console.log(`🔄 מפעיל: ${command}`);
      const { stdout, stderr } = await execAsync(command, {
        timeout: parseInt(process.env.DOWNLOAD_TIMEOUT_MS) || 300000
      });

      if (stderr) {
        console.log('ℹ️  פלט שגיאות:', stderr);
      }

      // מציאת הקובץ שהורד
      const files = fs.readdirSync(this.downloadDir)
        .filter(f => f.startsWith(`video_${timestamp}`))
        .map(f => path.join(this.downloadDir, f));

      if (files.length === 0) {
        throw new Error('לא נמצא קובץ שהורד');
      }

      const downloadedFile = files[0];
      console.log(`✅ סרטון הורד בהצלחה: ${downloadedFile}`);
      return downloadedFile;
    } catch (error) {
      console.error('❌ שגיאה בהורדת סרטון:', error.message);
      throw error;
    }
  }

  /**
   * מוחק קובץ
   */
  deleteFile(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`🗑️  קובץ נמחק: ${filePath}`);
      }
    } catch (error) {
      console.error('❌ שגיאה במחיקת קובץ:', error);
    }
  }

  /**
   * מנקה את תיקיית ההורדות
   */
  cleanDownloads(olderThanMs = 3600000) { // ברירת מחדל: שעה
    try {
      const now = Date.now();
      const files = fs.readdirSync(this.downloadDir);

      files.forEach(file => {
        const filePath = path.join(this.downloadDir, file);
        const stats = fs.statSync(filePath);

        if (now - stats.mtimeMs > olderThanMs) {
          this.deleteFile(filePath);
        }
      });
    } catch (error) {
      console.error('❌ שגיאה בניקוי קבצים:', error);
    }
  }
}

export default VideoDownloader;
