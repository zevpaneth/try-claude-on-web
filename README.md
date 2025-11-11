# 🎬 מערכת הורדת סרטונים ותמונות למייל

מערכת אוטומטית שמורידה סרטונים ותמונות מקישורים ושולחת אותם במייל כקבצים מצורפים.

## ✨ תכונות

- 📹 **הורדת סרטונים** - תמיכה ביוטיוב, פייסבוק, אינסטגרם, טיקטוק ועוד (באמצעות yt-dlp)
- 🖼️ **הורדת תמונות** - הורדה מכל אתר או קישור ישיר לתמונה
- 📧 **שליחה אוטומטית** - שליחת הקבצים למייל עם קבצים מצורפים
- 🤖 **זיהוי אוטומטי** - זיהוי סוג התוכן (סרטון/תמונה) אוטומטית
- 🧹 **ניקוי אוטומטי** - מחיקת קבצים זמניים לאחר השליחה

## 📋 דרישות מקדימות

### 1. Node.js
```bash
# התקנת Node.js (גרסה 18 או חדשה יותר)
# הורד מ: https://nodejs.org/
node --version  # לבדיקה
```

### 2. yt-dlp (להורדת סרטונים)
```bash
# Linux/Mac:
pip install yt-dlp

# או עם Homebrew (Mac):
brew install yt-dlp

# Windows:
# הורד מ: https://github.com/yt-dlp/yt-dlp/releases

# בדיקה:
yt-dlp --version
```

### 3. חשבון Gmail עם App Password
1. עבור להגדרות חשבון Google שלך
2. הפעל **אימות דו-שלבי** (2FA)
3. צור **App Password** עבור "Mail"
4. שמור את הסיסמה לשימוש במערכת

## 🚀 התקנה

### 1. הורד את הפרויקט
```bash
git clone <repository-url>
cd try-claude-on-web
```

### 2. התקן dependencies
```bash
npm install
```

### 3. הגדר משתני סביבה
```bash
# העתק את הקובץ .env.example
cp .env.example .env

# ערוך את הקובץ .env עם הפרטים שלך:
nano .env
```

**תוכן קובץ .env:**
```env
PORT=3000

# הגדרות Gmail
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password-here

# הגדרות נוספות
MAX_FILE_SIZE_MB=100
DOWNLOAD_TIMEOUT_MS=300000
```

## 🎮 שימוש

### הפעלת השרת
```bash
npm start
```

השרת יפעל על `http://localhost:3000`

### שליחת בקשה

#### דרך curl:
```bash
# הורדת סרטון מיוטיוב
curl -X POST http://localhost:3000/download \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "email": "your-email@gmail.com"
  }'

# הורדת תמונות מאתר
curl -X POST http://localhost:3000/download \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/gallery",
    "email": "your-email@gmail.com",
    "type": "image"
  }'

# הורדת תמונה ישירה
curl -X POST http://localhost:3000/download \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/image.jpg",
    "email": "your-email@gmail.com"
  }'
```

#### דרך Postman או כל כלי HTTP:
```
POST http://localhost:3000/download
Content-Type: application/json

{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "email": "your-email@gmail.com",
  "type": "auto"
}
```

### פרמטרים

| פרמטר | סוג | חובה | תיאור |
|-------|-----|------|-------|
| `url` | string | ✅ | קישור לסרטון או אתר |
| `email` | string | ✅ | כתובת מייל לשליחה |
| `type` | string | ❌ | `auto` (ברירת מחדל), `video`, `image` |

### בדיקת תקינות
```bash
curl http://localhost:3000/health
```

תקבל תשובה:
```json
{
  "status": "running",
  "checks": {
    "yt-dlp": "✅ מותקן",
    "email": "✅ מחובר"
  }
}
```

## 📁 מבנה הפרויקט

```
.
├── src/
│   ├── index.js                    # שרת Express ראשי
│   ├── downloaders/
│   │   ├── videoDownloader.js      # לוגיקת הורדת סרטונים
│   │   └── imageDownloader.js      # לוגיקת הורדת תמונות
│   └── services/
│       └── emailService.js         # שירות שליחת מיילים
├── downloads/                      # תיקייה זמנית לקבצים
├── package.json
├── .env                           # משתני סביבה (לא ב-git)
├── .env.example                   # דוגמה למשתני סביבה
└── README.md
```

## 🎯 אתרים נתמכים

### סרטונים (דרך yt-dlp):
- ✅ YouTube
- ✅ Facebook
- ✅ Instagram
- ✅ TikTok
- ✅ Vimeo
- ✅ Twitter/X
- ✅ [ועוד מאות אתרים](https://github.com/yt-dlp/yt-dlp/blob/master/supportedsites.md)

### תמונות:
- ✅ כל קישור ישיר לתמונה (.jpg, .png, .gif, וכו')
- ✅ כל דף אינטרנט עם תמונות (ימצא וירד אוטומטית)

## 🔧 פתרון בעיות

### yt-dlp לא עובד
```bash
# עדכן yt-dlp לגרסה האחרונה
pip install --upgrade yt-dlp

# בדוק שהוא בpath
which yt-dlp
```

### שגיאות מייל
1. ודא שהפעלת **אימות דו-שלבי** ב-Gmail
2. יצרת **App Password** (לא הסיסמה הרגילה!)
3. הפרטים ב-.env נכונים
4. נסה לשלוח מייל ידנית לבדוק את החיבור

### קבצים גדולים מדי
ערוך את `MAX_FILE_SIZE_MB` ב-.env:
```env
MAX_FILE_SIZE_MB=500  # למשל 500MB
```

### זמן המתנה ארוך
ערוך את `DOWNLOAD_TIMEOUT_MS` ב-.env:
```env
DOWNLOAD_TIMEOUT_MS=600000  # 10 דקות
```

## 🔒 אבטחה

- ⚠️ **לא לחשוף את קובץ .env** - הוא מכיל את סיסמת המייל שלך
- 🔐 השתמש ב-**App Password** ולא בסיסמה האמיתית
- 🚫 המערכת **לא שומרת** קבצים - הם נמחקים אוטומטית
- 🌐 אם אתה חושף את השרת לאינטרנט, הוסף אימות!

## 📝 רישיון

MIT License - אתה חופשי לעשות מה שאתה רוצה עם הקוד

## 🙋 תמיכה

יש בעיה? פתח Issue או צור קשר!

---

**נוצר עם ❤️ בעזרת Claude**
