# תודה לה' יתברך שמו — אתר תודות

אתר ציבורי שבו אנשים כותבים תודה, וכל התודות מופיעות ברשימה. יש ממשק מנהל נסתר לעריכה ולמחיקה.

## הכתובות

- האתר: https://lifecohen20-oss.github.io/todah-site/
- ממשק המנהל: https://lifecohen20-oss.github.io/todah-site/admin/
- השרת ששומר את ההודעות: https://todah-api.pai-fb1f7fd2.workers.dev

## איפה הנתונים נשמרים

ההודעות נשמרות ב-Cloudflare (שירות אחסון בענן) ב-KV בשם `MESSAGES`. הסיסמה של המנהל נשמרת בסוד של Cloudflare בשם `ADMIN_PASSWORD` — לא בקוד ולא בדפדפן.

## איך נכנסים לממשק המנהל

1. נכנסים לכתובת `/admin/`.
2. מקישים את סיסמת הניהול.
3. שם אפשר לערוך, להסתיר, לסמן כ"נבחרת", למחוק, ולייצא את כל ההודעות לקובץ.

## איך מפרסמים שינוי באתר

כל שינוי בקובץ שנשמר במאגר מתפרסם לבד תוך דקה-שתיים.

## איך מפרסים שינוי בשרת (Worker)

```bash
cd worker
npm install
export CLOUDFLARE_API_TOKEN=<טוקן>
export CLOUDFLARE_ACCOUNT_ID=<חשבון>
npx wrangler deploy
```

## איך מחליפים סיסמת מנהל

```bash
cd worker
npx wrangler secret put ADMIN_PASSWORD
```

## גיבוי

בממשק המנהל יש כפתור "ייצוא כל ההודעות" — מוריד קובץ CSV עם כל התודות.
