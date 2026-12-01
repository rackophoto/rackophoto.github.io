# RACKOPHOTO: Beginner's Guide

This folder holds your whole website. It's built to be **free**: GitHub stores the files and publishes the site, and **Pages CMS** gives you a simple admin screen where you can add photos without touching any code.

---

## How it works

```
 You (Pages CMS in the browser)
        │  Save
        ▼
 GitHub repository  ── stores your text (content/) and photos (media/)
        │  automatic, about 1–5 minutes
        ▼
 GitHub Actions     ── resizes each photo (AVIF + WebP), builds the pages
        │
        ▼
 GitHub Pages       ── publishes the website at your address
```

* **No password or secret key is stored in the website.** When you log in to Pages CMS, you use your GitHub account. Pages CMS gets access through the official *GitHub App*, which you install and limit to this one repository. The website's code never sees or holds that access.
* **Cost:** GitHub, GitHub Pages, GitHub Actions (for public repositories) and the hosted Pages CMS are free. Pages CMS also sells an optional "Pro" plan, but you don't need it. You only pay for your own domain name (about €10–15 per year from any domain seller).
* **Limits to know about:** GitHub recommends keeping a repository under about 1 GB, and the published site can be at most 1 GB. Upload photos exported at **about 2500–3000 px on the long side, JPEG quality 85–90** (roughly 1–3 MB each). Don't upload 50 MB RAW files or full-size originals. The website makes its own smaller copies automatically.

---

## 1. Create a GitHub account

1. Go to **https://github.com/signup**.
2. Enter your email, a password and a username (for example `rackophoto`), then confirm your email.

## 2. Create the repository (the website's storage)

1. When you're logged in, click **+** (top right), then **New repository**.
2. **Repository name:** `rackophoto` (any name works).
3. Choose **Public**. GitHub Pages and Actions are free for public repositories.
4. Don't tick any of the "Add a README / .gitignore / license" boxes.
5. Click **Create repository**.

## 3. Upload the project

1. Unzip `rackophoto.zip` on your computer.
2. On the empty repository page, click the link **"uploading an existing file"**.
3. Open the unzipped `rackophoto` folder, select **everything inside it**, and drag it into the browser window.
   * ⚠️ Some files start with a dot (`.pages.yml` and the `.github` folder). Your computer may hide them. They're **required**.
     * **Mac:** in Finder, press `Cmd + Shift + .` to show hidden files.
     * **Windows:** File Explorer → *View* → tick *Hidden items*.
   * If dragging folders doesn't work, install **GitHub Desktop** (https://desktop.github.com), choose *Add an existing repository* → the folder → *Publish*.
4. Scroll down and click **Commit changes**.
5. Check that `.github/workflows/deploy.yml` and `.pages.yml` now appear in the repository.

## 4. Turn on GitHub Pages

1. In the repository, open **Settings** → **Pages** (left menu).
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Open the **Actions** tab. You'll see a run called *Build & deploy website*. If nothing is running, click it, then click **Run workflow**.
4. Wait until it shows a green ✓. The first build is the slowest (2–4 minutes).
5. Go back to **Settings → Pages**. Your address is shown at the top, for example `https://yourname.github.io/rackophoto/`.

## 5. Connect your own domain (for example rackophoto.com)

1. Buy the domain from any seller (for example Websupport, Forpsi, Namecheap or Cloudflare).
2. On GitHub: **Settings → Pages → Custom domain**. Type `rackophoto.com` and click **Save**.
3. At your domain seller, open the **DNS settings** and add these records:

| Type  | Name / Host | Value                    |
|-------|-------------|--------------------------|
| A     | @           | 185.199.108.153          |
| A     | @           | 185.199.109.153          |
| A     | @           | 185.199.110.153          |
| A     | @           | 185.199.111.153          |
| CNAME | www         | `yourname.github.io`     |

4. Wait between 30 minutes and 24 hours. Then go back to **Settings → Pages** and tick **Enforce HTTPS**.
5. In the CMS, under *Site settings*, enter `https://rackophoto.com` as the **Website address**. Sharing previews on Instagram, Facebook and Messenger will then use it.

> Tip: to prove the domain belongs to you, go to GitHub → your profile picture → **Settings → Pages → Add a domain** and follow the steps. This stops anyone else from taking over your domain.

## 6. Open the CMS (your admin area)

1. Go to **https://app.pagescms.org** and click **Sign in with GitHub**.
2. When it asks, **install the Pages CMS GitHub App**. Choose **Only select repositories** and pick `rackophoto`. That way Pages CMS can only touch this one repository.
3. Click your repository. You'll see two sections in the left menu:
   * **Projects**: your concerts and events
   * **Site settings, About & Contact**: your name, bio, email, Instagram and so on

Bookmark `https://app.pagescms.org`. That's your admin address from now on.

## 7. First steps in the CMS

1. Open **Site settings, About & Contact**:
   * Enter your **email** and your **Instagram link** (the full address, for example `https://www.instagram.com/yourname/`).
   * Rewrite the **Biography**.
   * Turn **off** *Show "demo content" notice* once your own projects are online.
   * Click **Save**.
2. Delete the 4 demo projects (see below). You can also delete the folder `media/demo` in the CMS media library, or on GitHub.

## 8. Add a new project

1. **Projects → Add an entry** (or *New*).
2. Fill in **Project title**, **Artist / event**, **Venue**, **Location** and **Date**.
3. Under **Photographs**, click **Add** once for each photo. In each item:
   * **Photo**: upload the image (or pick one you already uploaded).
   * **Show on homepage**: tick it for the photos that should float on the homepage (2–3 per project looks best; about 8–12 in total).
   * **Alt text**: a short description, for example *"Singer with raised microphone under red light"*. It helps blind visitors and Google.
   * **Caption**: optional.
   * **Size on project page**: leave it on *Automatic*, or force *Full width / Large / Small*.
4. **Cover photograph**: pick one of the photos you uploaded. It's shown on the WORK page.
5. **Page layout style**: *Automatic*, *Cinematic*, *Editorial* or *Sequence*. Each gives the project page a different rhythm. Try them out.
6. Click **Save**. After 1–5 minutes the website updates on its own. You can watch the progress in the repository's **Actions** tab.

## 9. Edit, reorder or delete

* **Edit:** open the project, change it, click **Save**.
* **Change photo order:** in the *Photographs* list, move items up or down. The order in the list is the order on the website.
* **Hide without deleting:** switch off **Published**.
* **Project order on the WORK page:** newest date first. To force an order, fill in **Sort position** (1 = first).
* **Delete a project:** open it, then use the **Delete** option in the entry's menu. Photos you uploaded stay in the media library. You can delete them there too if you don't need them anymore.
* **Homepage photos:** tick or untick **Show on homepage** on any photo.

---

## What's in this folder (for the curious)

| Path | What it is |
|---|---|
| `content/projects/*.json` | One file per project (edited by the CMS) |
| `content/site.json` | Name, bio, email, Instagram (edited by the CMS) |
| `media/` | Uploaded photos (originals) |
| `src/` | Design: page templates, `assets/css/main.css`, `assets/js/*` |
| `scripts/build.mjs` | Turns content + photos into the finished website |
| `.pages.yml` | Tells Pages CMS which fields to show |
| `.github/workflows/deploy.yml` | Automatic build & publish on GitHub |

**Design system:** background #000, text #fff, greys #8f8f8f / #5e5e5e, accent *oxide* #c4532f (used sparingly). Typefaces from Google Fonts, all under the SIL Open Font License 1.1: **Archivo** (display, variable width, from extra-condensed to expanded), **Instrument Sans** (navigation and text), **JetBrains Mono** (metadata).

**Run it on your own computer (optional, needs Node.js 20+):** `npm install`, then `npm run build`, then `npm run serve` and open http://localhost:8080

**Troubleshooting**
* *The site didn't update:* open the **Actions** tab. A red ✗ means the build failed. Click it to read the message. Usually a photo is missing or a file was deleted by mistake.
* *The page shows without styling at `yourname.github.io/rackophoto/`:* make sure *Settings → Pages → Source* is set to **GitHub Actions**, not "Deploy from a branch".
* *A photo is the wrong way up:* the build applies the camera's rotation info automatically. If it's still wrong, rotate and re-export the file.
* *Privacy:* GPS and camera data are removed from all the resized images the website shows. The original upload in `media/` still contains them, so if that matters, remove location data when you export.
