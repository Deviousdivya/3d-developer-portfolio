<div align="center">

# 🖥️ Divya Bharat — 3D Developer Portfolio
### An Interactive, Scroll-Driven Virtual Desk with Live Project Previews and a Working Contact Form

[![React 19](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite_6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Motion](https://img.shields.io/badge/Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white)](https://motion.dev/)
[![Resend](https://img.shields.io/badge/Resend-000000?style=for-the-badge&logo=resend&logoColor=white)](https://resend.com/)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

<p align="center">
  <b>As you scroll, the camera glides around a real-time 3D workspace, and every stop tells a part of the story: about, toolkit, projects, experience and contact.</b>
</p>

<p align="center">
  🌐 <b>Live site:</b> <a href="https://3d-developer-portfolio-delta.vercel.app">3d-developer-portfolio-delta.vercel.app</a>
</p>

[Key Features](#-key-features) • [How It Works](#-how-it-works) • [Quick Start](#-quick-start-guide) • [API Reference](#-api-reference) • [Customising](#-customising) • [Technology Stack](#-technology-stack)

---

</div>

## 📌 Overview

A portfolio is usually a list of links. This one is a place. The page is a **virtual developer desk** rendered in WebGL: monitors, headphones, framed photos, a desk lamp and soft-drink cans. Scrolling moves a cinematic camera between **sections** of the story, and each stop pairs the 3D scene with real content.

The monitors do real work. Clicking a project shows a screenshot of that project's live UI on the 3D screen, scrolling through the real page. The final stop flies the camera up to a screen where the **contact form lives**, and messages are delivered straight to the inbox through the [Resend](https://resend.com) API.

```
                ┌───────────────────────────────────────────────┐
                │              Scroll position (Lenis)          │
                └───────────────────────┬───────────────────────┘
                                        │
                  ┌─────────────────────┴─────────────────────┐
                  ▼                                           ▼
     ┌──────────────────────────┐              ┌──────────────────────────────┐
     │  Camera keyframes         │              │  HTML sections (Motion)       │
     │  desktop & phone framing  │              │  Hero · About · Skills ·      │
     │  src/three/keyframes.js   │              │  Projects · Experience · Contact │
     └────────────┬─────────────┘              └──────────────┬───────────────┘
                  ▼                                           │
     ┌──────────────────────────┐                             │
     │  React Three Fiber scene  │◄────────── project / form ─┘
     │  Desk · screens · mouse   │            selection
     │  bloom · vignette · tone  │
     └────────────┬─────────────┘
                  ▼ (Send)
     ┌──────────────────────────┐        ┌──────────────────────────┐
     │  POST /api/contact        │ ─────► │  Resend API → your inbox  │
     │  Vercel serverless fn     │        │  reply-to = the visitor   │
     └──────────────────────────┘        └──────────────────────────┘
```

---

## ✨ Key Features

- **🎬 Scroll-driven 3D scene**: a real-time WebGL desk built with React Three Fiber, with a camera that glides between sections and reacts to the cursor, plus bloom, vignette and tone mapping for a cinematic finish.
- **🖼️ Real project previews**: click a project card and its live UI opens on the 3D monitor. Desktop screenshots fill the monitor and phone-width full-page captures scroll on the portrait screen.
- **✉️ Contact form on the monitor**: the last page flies the camera to a screen where the form lives. A looping 3D mouse clicks the Send button, and messages arrive in the inbox through Resend with *reply-to* set to the visitor.
- **📱 Responsive by design**: separate camera framing for phones and laptops, and the form moves to the portrait monitor on small screens.
- **➕ Visit more**: the project list ends with a card that opens my GitHub repositories, and the laptop on the desk follows whichever project is showing, with a caption pointing to GitHub.
- **🤝 Collaborate prompt**: a small pill in the corner (and a one-time prompt after 45 seconds) opens a card with email, LinkedIn, GitHub, a copy-email button and a shortcut to the contact form on the monitor.
- **📄 Download resume**: one click from the navigation bar, hero, contact bar and footer.
- **🧠 Skills with intent**: a dedicated *Scraping & OCR* group, a *DevOps & tools* group (Docker, Git, GitHub) and featured work such as BidVeda's Partial Builder.
- **🖥️ Boot intro**: the page opens on a desktop monitor that powers on, runs a boot log and a sign-in page, then shows a welcome portrait. The 3D scene loads in the background during the intro, and the view pushes into the screen as the landing page arrives. It can be skipped.
- **✨ Polished motion**: smooth, velocity-damped camera scrolling and Lenis page scrolling, scroll reveals and interactive hover states.
- **🛡️ Safe contact endpoint**: input validation and length limits, HTML-escaped email body and a hidden honeypot field that silently drops bots. The API key never reaches the browser.

---

## 🧩 How It Works

| Layer | What it does |
| :--- | :--- |
| **Content** | Everything shown on the page (profile, skills, projects, experience, links) lives in one file, [`src/data.js`](src/data.js). |
| **3D scene** | `src/three/Scene.jsx` and `Desk.jsx` build the desk from code (no external model files). `screens.js` maps each project to its monitor texture. |
| **Camera path** | `src/three/keyframes.js` defines one camera stop per section, with separate desktop and phone values. |
| **Sections** | `src/sections/*` render the readable content layer over the scene using Motion and Lenis. |
| **Contact** | `src/components/ScreenForm.jsx` posts to `/api/contact`; `SendMouse.jsx` animates the 3D mouse. |

---

## 🏗️ Project Structure

```
3d-developer-portfolio/
├── api/
│   └── contact.js             # Serverless endpoint: validates the form, sends via Resend
├── public/
│   ├── projects/              # Desktop (*-desk.webp) and phone (*-tall.webp) screenshots per project
│   ├── Divya_Bharat_Resume.pdf
│   └── photo-*.webp           # Framed photos shown on the desk
├── src/
│   ├── data.js                # All portfolio content
│   ├── three/                 # Scene, Desk, camera keyframes, live screens
│   ├── sections/              # Hero, About, Skills, Projects, Experience, Contact, Navbar
│   ├── components/            # Intro (boot screen), ScreenForm, SendMouse, Reveal, Interact
│   └── *.css                  # Hand-written styles
├── vite.config.js             # Vite + dev-time /api/contact middleware
└── vercel.json                # Vite framework preset
```

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js 18+** and **npm**
- A free **[Resend](https://resend.com/api-keys) API key** for the contact form

### Step 1: Clone the repository

```bash
git clone https://github.com/Deviousdivya/3d-developer-portfolio.git
cd 3d-developer-portfolio
```

### Step 2: Install and configure

```bash
npm install
cp .env.example .env.local     # then add your Resend API key
```

### Step 3: Run

```bash
npm run dev                    # http://localhost:5173
```

The dev server also serves `/api/contact`, so the contact form works locally.

| Script | Purpose |
| :--- | :--- |
| `npm run dev` | Start the Vite dev server (with the contact API). |
| `npm run build` | Create the production build in `dist/`. |
| `npm run preview` | Preview the production build locally. |

### Environment variables

| Name | Required | Description |
| :--- | :--- | :--- |
| `RESEND_API_KEY` | Yes | API key from [resend.com/api-keys](https://resend.com/api-keys). |
| `CONTACT_TO_EMAIL` | No | Where messages are delivered (defaults to the address in `api/contact.js`). |
| `CONTACT_FROM_EMAIL` | No | Sender on a domain verified in Resend (defaults to Resend's test sender). |

> With Resend's free test sender (`onboarding@resend.dev`), mail can only be delivered to the email address of your own Resend account. Verify a domain to send anywhere.

### ☁️ Deploy on Vercel

1. Import this repository in Vercel (the **Vite** preset is detected automatically).
2. Add the environment variables above under **Settings → Environment Variables**.
3. Deploy. The `api/` folder becomes a serverless function automatically.

---

## 🔌 API Reference

### `POST /api/contact`
Sends a contact-form message to the configured inbox.

**Request**

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "message": "Hi Divya, I'd love to talk about a project."
}
```

| Field | Rules |
| :--- | :--- |
| `name` | Required, trimmed, up to 120 characters |
| `email` | Required, must be a valid address, up to 200 characters |
| `message` | Required, trimmed, up to 5,000 characters |
| `company` | Hidden honeypot. If it is filled the request is accepted but silently dropped. |

**Responses**

| Status | Body | Meaning |
| :--- | :--- | :--- |
| `200` | `{ "ok": true, "id": "..." }` | Message sent. |
| `400` | `{ "error": "Please enter your name, a valid email and a message." }` | Validation failed. |
| `405` | `{ "error": "Method not allowed." }` | Only `POST` is supported. |
| `500` | `{ "error": "The email service isn't configured yet ..." }` | `RESEND_API_KEY` is missing. |
| `502` | `{ "error": "..." }` | Resend rejected the message or could not be reached. |

---

## ⚡ Performance

The scene is real-time 3D with post-processing, so it is expensive by nature. It always renders at full resolution (device pixel ratio up to 1.75, 4x anti-aliasing, bloom, real shadows). The work below removes waste around that without lowering the look.

Measured on an integrated Intel UHD GPU at 1440x810 with a 1.5 pixel ratio, scrolling the whole page with the mouse wheel:

| | Before | After |
| :--- | :--- | :--- |
| Text visible | about 11 s | about 2 s |
| 3D desk visible | about 12 s | about 7 s |
| Frame rate at rest | about 14 fps | about 30 fps |
| Frame rate while scrolling | about 10 fps (median frame 100 ms) | about 27 fps (median frame 18 ms) |
| Longest freeze while scrolling | seconds | about 150 ms |

| Area | What it does |
| :--- | :--- |
| **Shader warm-up** | Three.js compiles each material's shader the first time it is drawn, one at a time, blocking the page. The scene has about 25 large lit shaders, which froze the page for about six seconds at load and again mid-scroll when the camera first reached the monitors. All shaders are now compiled in parallel in the background (against the same buffer the scene is drawn into), every texture is uploaded once, and rendering starts only after that. |
| **Fast first paint** | The 3D stack (three.js, react-three-fiber, post-processing) is a separate chunk that loads right after the page paints, so the first load is about 130 KB of gzipped JavaScript instead of about 430 KB. |
| **Frame cap** | The scene renders at most about 60 frames a second. On 120/144 Hz displays it used to draw every refresh and do twice the work. |
| **One loop, always full resolution** | Lenis scrolling, the camera and the drawing run in a single animation loop: every frame Lenis moves the page first, then the scene is drawn from that exact position, so the two can never drift apart. The render resolution never changes while you scroll (no dynamic resolution), so there is no hitch from re-allocating buffers and no softness. |
| **Fair, light per-frame work** | The camera follows with a critically damped spring (no speed-dependent zoom or tilt). The shadow map keeps its full resolution but is redrawn about 20 times a second, because shadows only move by millimetres. The three live screens are drawn at 1.5x resolution and take turns uploading their textures, so two large uploads never land in one frame. |
| **Black glass** | The glossy glass panel of each display sat fully behind the picture and was shaded for every pixel of it. Only its thin border is ever visible, so only the border is drawn (checked pixel by pixel against the old render). |
| **Bloom** | The glow changes slowly, so its blur chain refreshes every other frame. |
| **Live screens** | The three canvas-textured screens only redraw while the camera can see them. The code listing is drawn once to an offscreen layer and moved each frame (about 4x less CPU than redrawing the text). |
| **No layout thrashing** | Section positions are measured once and re-measured only on resize. The accent colour, HUD text and form overlay are written to the DOM only when their value changes, instead of 60 times a second. |
| **Images** | Screenshots and photos are WebP at the size they are displayed. The phone screenshots are 512 px wide (the texture width), so decoded images use about half the memory. Total image weight dropped from about 2.1 MB to about 0.8 MB. |
| **Contact mouse** | The little 3D mouse on the form is created once while the page is idle, with its shaders already compiled, and only draws while the form is visible. |

## 🎨 Customising

- Edit **`src/data.js`** for text, skills, projects, experience and links.
- To change a project's preview, replace its screenshots in **`public/projects/`** (desktop `*-desk.webp` at about 1120 px wide, phone-width full page `*-tall.webp` at 512 px wide, which is the width of the monitor texture).
- The tall (`*-tall.webp`) captures should be no more than about 7,800 px high so they fit in a GPU texture. The laptop tab and the project tabs along the portrait monitor read the same `projects` list, so a new entry shows up everywhere.
- Your location is `profile.location`; the nav bar shows the part before the comma.
- Camera stops for each section live in **`src/three/keyframes.js`**.
- To update the downloadable resume, replace **`public/Divya_Bharat_Resume.pdf`** (keep the same file name).

---

## 🛠️ Technology Stack

| Domain | Technologies |
| :--- | :--- |
| **Framework** | React 19, Vite 6 |
| **3D** | Three.js, React Three Fiber, postprocessing (bloom, vignette, tone mapping) |
| **Motion** | Motion (Framer Motion), Lenis smooth scroll |
| **Backend** | Vercel serverless function (`api/contact.js`) |
| **Email** | Resend REST API |
| **Styling** | Hand-written CSS with Bricolage Grotesque (headings), Hanken Grotesk (body) and JetBrains Mono (labels). Caveat and Pacifico are drawn on the 3D screens. |
| **Deployment** | Vercel |

---

## 🙏 Credits

Fonts: Bricolage Grotesque, Hanken Grotesk, JetBrains Mono, IBM Plex Sans, Caveat and Pacifico (Google Fonts). All 3D objects are built in code with Three.js, with no external model files.

---

## 🤝 Contributing

This is a personal portfolio, but suggestions and bug reports are welcome. To contribute:

1. **Fork** the repository.
2. Create your feature branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'feat: Add AmazingFeature'`).
4. Push to the branch (`git push origin feature/AmazingFeature`).
5. Open a **Pull Request**.

---

<div align="center">

© Divya Bharat · [GitHub](https://github.com/Deviousdivya) · [LinkedIn](https://www.linkedin.com/in/divya-bharat-348868276)

</div>
