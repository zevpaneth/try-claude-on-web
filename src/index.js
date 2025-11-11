import express from 'express';
import dotenv from 'dotenv';
import VideoDownloader from './downloaders/videoDownloader.js';
import ImageDownloader from './downloaders/imageDownloader.js';
import EmailService from './services/emailService.js';

// טעינת משתני סביבה
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// יצירת instances של השירותים
const videoDownloader = new VideoDownloader();
const imageDownloader = new ImageDownloader();
const emailService = new EmailService();

// דף בית
app.get('/', (req, res) => {
  res.json({
    message: '🎬 מערכת הורדת סרטונים ותמונות למייל',
    endpoints: {
      '/download': 'POST - הורדה ושליחה למייל',
      '/health': 'GET - בדיקת תקינות'
    },
    usage: {
      method: 'POST',
      url: '/download',
      body: {
        url: 'https://example.com/video-or-page',
        email: 'your-email@example.com',
        type: 'video | image | auto'
      }
    }
  });
});

// Endpoint ראשי להורדה ושליחה
app.post('/download', async (req, res) => {
  const { url, email, type = 'auto' } = req.body;

  // ולידציה
  if (!url || !email) {
    return res.status(400).json({
      error: 'חסרים פרמטרים: url ו-email הם חובה'
    });
  }

  console.log(`\n📬 בקשה חדשה:`);
  console.log(`   URL: ${url}`);
  console.log(`   Email: ${email}`);
  console.log(`   Type: ${type}`);

  let downloadedFiles = [];

  try {
    // זיהוי אוטומטי של סוג התוכן
    let detectedType = type;
    if (type === 'auto') {
      if (imageDownloader.isDirectImageUrl(url)) {
        detectedType = 'image';
      } else if (url.includes('youtube.com') || url.includes('youtu.be') ||
                 url.includes('vimeo.com') || url.includes('facebook.com') ||
                 url.includes('instagram.com') || url.includes('tiktok.com')) {
        detectedType = 'video';
      } else {
        detectedType = 'image'; // ברירת מחדל - ניסיון להוריד תמונות מהדף
      }
    }

    console.log(`🔍 זוהה סוג תוכן: ${detectedType}`);

    // הורדה לפי הסוג
    if (detectedType === 'video') {
      const videoFile = await videoDownloader.downloadVideo(url);
      downloadedFiles.push(videoFile);
    } else if (detectedType === 'image') {
      if (imageDownloader.isDirectImageUrl(url)) {
        const imageFile = await imageDownloader.downloadSingleImage(url);
        downloadedFiles.push(imageFile);
      } else {
        const imageFiles = await imageDownloader.downloadImagesFromPage(url, 10);
        downloadedFiles.push(...imageFiles);
      }
    }

    // שליחת מייל
    if (downloadedFiles.length > 0) {
      await emailService.sendEmail(
        email,
        `הורדה מ: ${url}`,
        `שלום,\n\nבצרוף ${downloadedFiles.length} קבצים שהורדו מ:\n${url}\n\nבברכה,\nמערכת ההורדות`,
        downloadedFiles
      );

      // ניקוי קבצים לאחר השליחה
      setTimeout(() => {
        downloadedFiles.forEach(file => {
          if (detectedType === 'video') {
            videoDownloader.deleteFile(file);
          } else {
            imageDownloader.deleteFile(file);
          }
        });
      }, 5000); // מחכה 5 שניות לוודא שהמייל נשלח

      res.json({
        success: true,
        message: 'קבצים הורדו ונשלחו בהצלחה!',
        filesCount: downloadedFiles.length,
        type: detectedType
      });
    } else {
      throw new Error('לא הצלחתי להוריד קבצים');
    }

  } catch (error) {
    console.error('❌ שגיאה:', error);

    // ניקוי קבצים במקרה של שגיאה
    downloadedFiles.forEach(file => {
      try {
        videoDownloader.deleteFile(file);
      } catch (e) {}
    });

    res.status(500).json({
      error: 'שגיאה בהורדה או שליחה',
      details: error.message
    });
  }
});

// בדיקת תקינות
app.get('/health', async (req, res) => {
  const ytdlpInstalled = await videoDownloader.checkYtDlpInstalled();
  const emailConnected = await emailService.verifyConnection();

  res.json({
    status: 'running',
    checks: {
      'yt-dlp': ytdlpInstalled ? '✅ מותקן' : '❌ לא מותקן',
      'email': emailConnected ? '✅ מחובר' : '❌ לא מחובר'
    }
  });
});

// הפעלת השרת
app.listen(PORT, () => {
  console.log(`\n🚀 השרת רץ על פורט ${PORT}`);
  console.log(`📍 פתח בדפדפן: http://localhost:${PORT}`);
  console.log(`\n💡 דוגמה לשימוש:`);
  console.log(`curl -X POST http://localhost:${PORT}/download \\`);
  console.log(`  -H "Content-Type: application/json" \\`);
  console.log(`  -d '{"url":"https://www.youtube.com/watch?v=dQw4w9WgXcQ","email":"your@email.com"}'`);
  console.log(`\n✋ עצור את השרת עם Ctrl+C\n`);
});

// ניקוי קבצים ישנים כל שעה
setInterval(() => {
  console.log('🧹 מנקה קבצים ישנים...');
  videoDownloader.cleanDownloads();
}, 3600000);
