# AURA Firebase Setup

## 1) Firebase Config
- افتح الملف `assets/js/firebase-config.js`
- ضع بيانات مشروعك من Firebase Console:
  - `apiKey`
  - `authDomain`
  - `projectId`
  - `storageBucket`
  - `messagingSenderId`
  - `appId`

## 2) إنشاء المستخدمين
- من Firebase Auth أنشئ المستخدمين (Email/Password).
- في Firestore أنشئ وثيقة لكل مستخدم داخل `users` بنفس UID.
  - `name` (string)
  - `email` (string)
  - `role` (string) مثل: `CEO`, `CONTENT_MANAGER`, `SUPPORT`, `FINANCE`

## 3) القواعد
- انسخ محتوى `firestore.rules` إلى Rules في Firestore.
- انسخ محتوى `storage.rules` إلى Rules في Storage.

## 4) تشغيل الواجهة
- افتح `login.html` وسجّل الدخول.


