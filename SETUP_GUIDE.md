# 🙏 Ram Swarna Trust — Backend Setup (Simple Steps)

This backend saves everything permanently and handles real Razorpay payments + instant chat.
Total time: about 30-40 minutes. All free.

---

## PART 1 — Free Database (MongoDB Atlas) — 10 min

1. Go to **mongodb.com/cloud/atlas/register** → sign up (free)
2. Click **Build a Database** → choose **FREE (M0)** → click Create
3. **Username & Password:** create one, WRITE IT DOWN
4. **Network Access:** click "Add IP Address" → choose **Allow from Anywhere** (0.0.0.0/0) → Confirm
5. Click **Connect** → **Drivers** → copy the connection string. Looks like:
   `mongodb+srv://yourname:<password>@cluster0.xxxxx.mongodb.net/`
6. Replace `<password>` with your real password. Add `ramswarna` before the `?`:
   `mongodb+srv://yourname:YOURPASS@cluster0.xxxxx.mongodb.net/ramswarna?retryWrites=true&w=majority`
7. Save this — you'll paste it into Render in Part 3.

---

## PART 2 — Get Razorpay Keys — 3 min

1. Go to **dashboard.razorpay.com** → Settings → **API Keys**
2. Click **Generate Live Key** (you're KYC-verified, so live works)
3. Copy **Key ID** (starts `rzp_live_`) and **Key Secret**
4. Save both — you'll paste into Render next.

---

## PART 3 — Deploy Backend (Render) — 15 min

1. Put this `RSCTBackend` folder on **GitHub**:
   - Go to **github.com** → sign up → click **New repository** → name it `rsct-backend` → Create
   - On the repo page click **uploading an existing file** → drag ALL files from RSCTBackend folder → Commit

2. Go to **render.com** → sign up (use "Sign in with GitHub")
3. Click **New +** → **Web Service** → connect your `rsct-backend` repo
4. Settings:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
5. Scroll to **Environment Variables** → click **Add** for each of these:

   | Key | Value |
   |-----|-------|
   | MONGO_URI | (your Atlas string from Part 1) |
   | JWT_SECRET | any_long_random_text_here_2026 |
   | RAZORPAY_KEY_ID | rzp_live_xxxxx (from Part 2) |
   | RAZORPAY_KEY_SECRET | xxxxx (from Part 2) |
   | ADMIN_EMAIL | admin@rsct.org |
   | ADMIN_PASSWORD | rsct@admin2024 |
   | ADMIN_NAME | Trust Admin |
   | ADMIN_PHONE | 9999999999 |
   | EMAIL_USER | youremail@gmail.com (optional) |
   | EMAIL_PASS | gmail app password (optional) |
   | FRONTEND_URL | * |

6. Click **Create Web Service**. Wait ~5 min.
7. When done, you get a URL like: **https://rsct-backend.onrender.com**
8. Open that URL in browser — you should see:
   `{"success":true,"message":"Ram Swarna Charitable Trust API is running 🙏"}`

✅ Your backend is now LIVE and saving data permanently!

---

## PART 4 — Connect Your App

Tell me your Render URL (e.g. https://rsct-backend.onrender.com) and I will:
- Update your app's App.js to use the real backend
- Wire up real login, donations, chat, events
- Give you the final app ready to build into APK

---

## Notes
- Free Render "sleeps" after 15 min idle, takes ~30 sec to wake on first open. Normal.
- Admin login: admin@rsct.org / rsct@admin2024 (change ADMIN_PASSWORD anytime)
- Gmail receipts need an "App Password" from myaccount.google.com → Security → App Passwords

---

## ⚠️ IMPORTANT: Email is now REQUIRED (for password reset)

Since members and admin use **email + password** with **Forgot Password**, the backend must be able to send emails. Without this, the reset code can't reach anyone.

### Set up free Gmail sending (5 min):

1. Use a Gmail account (make a new one like `ramswarna.trust@gmail.com` if you want)
2. Turn on **2-Step Verification**: myaccount.google.com → Security → 2-Step Verification → enable
3. Create an **App Password**: myaccount.google.com → Security → App Passwords
   - App: "Mail", Device: "Other" → name it "RSCT" → Generate
   - Copy the 16-character password (looks like `abcd efgh ijkl mnop`)
4. In Render → your service → **Environment**, set:

   | Key | Value |
   |-----|-------|
   | EMAIL_HOST | smtp.gmail.com |
   | EMAIL_PORT | 587 |
   | EMAIL_USER | youremail@gmail.com |
   | EMAIL_PASS | the16charapppassword (no spaces) |
   | EMAIL_FROM | Ram Swarna Charitable Trust <youremail@gmail.com> |

5. Save → backend restarts. Forgot Password now works.

### Password features now available:
- **Register:** name + phone + email + password
- **Login:** email + password (members AND admin)
- **Forgot Password:** emailed 6-digit code, valid 15 min → set new password
- **Change Password:** while logged in (knows current password)

Admin still logs in via the same screen: admin@rsct.org / your ADMIN_PASSWORD
