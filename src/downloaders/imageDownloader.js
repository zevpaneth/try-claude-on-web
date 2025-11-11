import axios from 'axios';
import * as cheerio from 'cheerio';
import fs from 'fs';
import path from 'path';
import { URL } from 'url';

class ImageDownloader {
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
   * מוריד תמונה אחת מ-URL
   * @param {string} imageUrl - קישור ישיר לתמונה
   * @param {string} filename - שם הקובץ (אופציונלי)
   */
  async downloadSingleImage(imageUrl, filename = null) {
    try {
      if (!filename) {
        const urlPath = new URL(imageUrl).pathname;
        filename = `image_${Date.now()}_${path.basename(urlPath)}`;
      }

      const filePath = path.join(this.downloadDir, filename);

      const response = await axios({
        method: 'GET',
        url: imageUrl,
        responseType: 'stream',
        timeout: 30000
      });

      const writer = fs.createWriteStream(filePath);
      response.data.pipe(writer);

      return new Promise((resolve, reject) => {
        writer.on('finish', () => {
          console.log(`✅ תמונה הורדה: ${filePath}`);
          resolve(filePath);
        });
        writer.on('error', reject);
      });
    } catch (error) {
      console.error(`❌ שגיאה בהורדת תמונה ${imageUrl}:`, error.message);
      throw error;
    }
  }

  /**
   * מוצא ומוריד את כל התמונות מדף אינטרנט
   * @param {string} pageUrl - קישור לדף
   * @param {number} maxImages - מספר מקסימלי של תמונות להוריד
   */
  async downloadImagesFromPage(pageUrl, maxImages = 10) {
    console.log(`📥 מוריד תמונות מ: ${pageUrl}`);

    try {
      // קבלת HTML של הדף
      const response = await axios.get(pageUrl, {
        timeout: 15000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      const $ = cheerio.load(response.data);
      const baseUrl = new URL(pageUrl);

      // מציאת כל התמונות
      const imageUrls = [];
      $('img').each((i, elem) => {
        const src = $(elem).attr('src') || $(elem).attr('data-src');
        if (src) {
          try {
            // המרת URL יחסי למוחלט
            const absoluteUrl = new URL(src, baseUrl.origin).href;
            // סינון תמונות קטנות/אייקונים
            const width = $(elem).attr('width');
            const height = $(elem).attr('height');
            if (!width || parseInt(width) > 100) {
              imageUrls.push(absoluteUrl);
            }
          } catch (e) {
            // התעלמות מ-URLs לא תקינים
          }
        }
      });

      console.log(`🔍 נמצאו ${imageUrls.length} תמונות`);

      // הורדת התמונות (מוגבל למספר מקסימלי)
      const downloadedFiles = [];
      const imagesToDownload = imageUrls.slice(0, maxImages);

      for (const [index, url] of imagesToDownload.entries()) {
        try {
          const filePath = await this.downloadSingleImage(url, `image_${Date.now()}_${index}${path.extname(url.split('?')[0]) || '.jpg'}`);
          downloadedFiles.push(filePath);
        } catch (error) {
          console.warn(`⚠️  דילוג על תמונה: ${url}`);
        }
      }

      if (downloadedFiles.length === 0) {
        throw new Error('לא הצלחתי להוריד תמונות מהדף');
      }

      console.log(`✅ הורדו ${downloadedFiles.length} תמונות בהצלחה`);
      return downloadedFiles;
    } catch (error) {
      console.error('❌ שגיאה בהורדת תמונות מהדף:', error.message);
      throw error;
    }
  }

  /**
   * זיהוי אם ה-URL הוא קישור ישיר לתמונה
   */
  isDirectImageUrl(url) {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
    const urlPath = new URL(url).pathname.toLowerCase();
    return imageExtensions.some(ext => urlPath.endsWith(ext));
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
}

export default ImageDownloader;
