# Reyad Hossain — Personal Portfolio & Dynamic Admin CMS

[![Live Demo](https://img.shields.io/badge/Live%20Site-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://reyads-portfolio.netlify.app/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%26%20Auth-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](#tech-stack)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](#tech-stack)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](#tech-stack)

A responsive personal portfolio website built with vanilla HTML, CSS, and modular JavaScript, upgraded with a **hidden single-admin CRUD dashboard (`/admin`)**, **Firebase Authentication**, **real-time Cloud Firestore synchronization**, and a **direct email contact system**.

**Live Portfolio:** [https://reyads-portfolio.netlify.app/](https://reyads-portfolio.netlify.app/)

---

## Features

### Public Portfolio
* **Comprehensive Showcase:** Dedicated sections for About Me, Technical Skills & Competencies, Education, Projects, Thesis & Research, Certifications & Workshops, and a 10-Semester Academic Journey.
* **Quick Pages & Modals:** Dedicated subpages (`projects.html`, `thesis-research.html`, `sites.html`, `links.html`, `all-contact-number.html`, `personal.html`) for projects, bookmarks, contacts, and personal resources.
* **Direct Email Contact Form:** Visitor and recruiter messages submitted through the **Contact Me** section are delivered directly to Gmail via **Web3Forms** (with automatic `Reply-To` headers) and backed up in Cloud Firestore.

### Hidden Admin CMS (`/admin`)
* **Unlisted Single-Admin Gate:** Accessible only by navigating directly to `/admin` (with `noindex, nofollow` meta tags and zero public links on the site). Sign-in is locked to a single authorized Firebase admin account with no public registration.
* **Interactive Lamp Login UI:** Custom animated desk lamp login screen featuring a draggable/clickable pull cord, spring physics, lighting transitions, and Web Audio switch click feedback.
* **Full Real-Time CRUD:** Create, read, update, delete, and search entries across 6 Firestore collections:
  * **Projects** (with client-side auto-compressed image upload or image URL, live link, GitHub link, tags, and homepage featured toggle)
  * **Certificates** (image upload/URL, title, issuer, certificate/folder link)
  * **Sites** (important web apps & bookmarked sites)
  * **Important Links** (profiles, CV, and key URLs)
  * **Contact Numbers** (phone, WhatsApp, email, and quick action links)
  * **Personal Info** (custom notes, details, and links)
* **Native Design Sync (`portfolio-sync.js`):** Subscribes to Firestore via `onSnapshot` and clones existing native card templates so newly added items appear in real time while matching the portfolio's exact grid layout and styling.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript (ES Modules) |
| **Database** | Firebase Cloud Firestore (v11.0.1 Modular ESM CDN) |
| **Authentication** | Firebase Authentication (Single-Admin Email/Password) |
| **Email Delivery** | Web3Forms API + Firestore `messages` backup |
| **Hosting** | Netlify |

---

## Project Structure

```text
my-portfolio/
├── admin/
│   ├── index.html             # Hidden /admin login gate & CRUD dashboard
│   ├── admin.css              # Admin dashboard styles
│   ├── admin.js               # Firebase Auth & 6-collection CRUD logic
│   ├── lamp.css               # Interactive pull-cord lamp login styles
│   └── lamp.js                # Pull-cord drag physics, light toggle & sound
├── js/
│   ├── firebase-config.js     # Firebase SDK initialization & admin email config
│   ├── portfolio-sync.js      # Real-time Firestore-to-DOM card sync
│   └── contact-email.js       # Web3Forms email sender & Firestore backup
├── images/                    # Static portfolio & certificate assets
├── index.html                 # Main portfolio landing page
├── projects.html              # Full projects gallery
├── thesis-research.html       # Thesis & ongoing research showcase
├── sites.html                 # Sites & web applications page
├── links.html                 # Profiles & important links page
├── all-contact-number.html    # Contact numbers directory
├── personal.html              # Personal info page
├── styles.css                 # Main portfolio stylesheet
├── script.js                  # Typing animation, navigation & UI interactions
└── README.md
```

---

## Local Setup & Configuration

### 1. Run Locally
Because the project uses ES Modules and Firebase CDN imports, serve it over HTTP rather than opening files directly via `file://`:

```bash
# Using Node.js (recommended)
npx serve .

# Or using Python
python -m http.server 3000
```

* Public site: `http://localhost:3000/`
* Hidden Admin Panel: `http://localhost:3000/admin`

### 2. Firebase Configuration
1. Create a Firebase project and enable **Authentication (Email/Password)** and **Cloud Firestore**.
2. Manually add your single administrator account under **Authentication → Users**.
3. Update `js/firebase-config.js` with your Firebase project config and `ADMIN_EMAIL`.
4. Apply the following **Firestore Security Rules** so visitors can read public portfolio data and send contact messages, while only the admin can modify content or read inbox messages:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null && request.auth.token.email == 'your-admin-email@example.com';
    }

    match /{collection}/{docId} {
      allow read: if collection != 'messages' || isAdmin();
      allow create: if collection == 'messages' || isAdmin();
      allow update, delete: if isAdmin();
    }
  }
}
```

### 3. Contact Form Email Setup
1. Generate a free access key at [web3forms.com](https://web3forms.com/).
2. Paste your access key into `WEB3FORMS_ACCESS_KEY` inside `js/contact-email.js`.

---

## Deployment

Deploy directly to **Netlify** by pushing this repository to GitHub (connected to Netlify) or dragging and dropping the `my-portfolio/` folder into Netlify Drop. Once deployed, all future content updates can be managed directly from `https://reyads-portfolio.netlify.app/admin` without redeploying code.

---

## Author

**Reyad Hossain**
* **Portfolio:** [reyads-portfolio.netlify.app](https://reyads-portfolio.netlify.app/)
* **GitHub:** [github.com/reyadhossainevon](https://github.com/reyadhossainevon)
* **LinkedIn:** [linkedin.com/in/reyad-hossain-evon](https://www.linkedin.com/in/reyad-hossain-evon)
* **Email:** reyadhasan266@gmail.com