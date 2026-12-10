# תודה לה' יתברך שמו

דף הודיה ציבורי: אנשים כותבים תודה, והתודות מוצגות מיד לכולם.

- האתר עצמו: HTML, CSS ו-JavaScript פשוטים, מתפרסמים ב-GitHub Pages.
- הנתונים: Worker קטן ב-Cloudflare עם KV (הודעות, הסתרה, נבחרת, עריכה, מחיקה, הגבלת קצב).
- סיסמת המנהל נשמרת כ-Secret של ה-Worker בשם `ADMIN_PASSWORD`. היא לא נמצאת בקוד.

## מה יש בתיקייה

| נתיב | מה זה |
| --- | --- |
| `index.html` | דף הבית |
| `assets/styles.css` | העיצוב |
| `assets/app.js` | טופס, רשימה, טעינה בגלילה |
| `assets/config.js` | הכתובת של ה-Worker (ציבורי, בלי סודות) |
| `admin/index.html` | ממשק הניהול (נסתר, אין קישור אליו) |
| `assets/admin.js` | פעולות המנהל |
| `worker/` | קוד ה-Worker והגדרותיו |

## שלב 1: לפרוס את ה-Worker

צריך חשבון Cloudflare חינמי.

1. פותחים טרמינל ונכנסים לתיקיית `worker`:

   ```bash
   cd worker
   npm install
   npx wrangler login
   ```

2. יוצרים את מקום השמירה (KV) ושומרים את ה-id שמודפס:

   ```bash
   npx wrangler kv namespace create MESSAGES
   ```

3. מדביקים את ה-id בקובץ `worker/wrangler.toml` במקום `PASTE_KV_NAMESPACE_ID_HERE`.

4. מגדירים את סיסמת המנהל. הפקודה מבקשת להקליד סיסמה, והיא נשמרת ב-Cloudflare בלבד:

   ```bash
   npx wrangler secret put ADMIN_PASSWORD
   ```

5. מפרסמים:

   ```bash
   npx wrangler deploy
   ```

   בסוף הפקודה מודפסת כתובת, למשל `https://todah-api.NAME.workers.dev`.

## שלב 2: לחבר את האתר ל-Worker

פותחים את `assets/config.js` ומחליפים את הכתובת בכתובת שקיבלתם:

```js
window.TODAH_CONFIG = {
  apiBase: "https://todah-api.NAME.workers.dev"
};
```

## שלב 3: לפרסם את האתר ב-GitHub Pages

1. מעלים את הקבצים לריפו `todah-site` בענף `main`.
2. ב-GitHub: Settings → Pages.
3. תחת Source בוחרים `Deploy from a branch`, ענף `main`, תיקייה `/ (root)`, ושומרים.
4. אחרי דקה האתר עולה בכתובת `https://lifecohen20-oss.github.io/todah-site/`.

## ממשק הניהול

הכתובת היא `https://lifecohen20-oss.github.io/todah-site/admin/`.

- כניסה עם הסיסמה שהגדרתם ב-`ADMIN_PASSWORD`.
- אפשר לערוך, להסתיר, לסמן "נבחרת" ולמחוק הודעות. מחיקה מבקשת אישור.
- הכניסה מחזירה טוקן חתום שתקף 8 שעות. אין סיסמה בקובץ שיורד לדפדפן.

## הגנה משפאם

- שדה נסתר (honeypot) בטופס. אם הוא מלא, ההודעה לא נשמרת.
- הגבלת קצב בצד השרת: עד 5 תודות ל-10 דקות מכתובת IP אחת.
- אין קפצ'ה ואין אנליטיקס.

## עדכון האתר

אחרי שינוי קבצים:

```bash
git add -A
git commit -m "עדכון"
git push
```

GitHub Pages מתפרסם מחדש לבד תוך דקה.

## אבטחה

- `.gitignore` מונע העלאת `.env` ו-`.dev.vars`.
- אין סודות בהיסטוריית הקומיטים. סיסמה מוגדרת רק כ-Secret ב-Cloudflare.
