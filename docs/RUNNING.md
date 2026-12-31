# Running the site

How to run the course site, manage accounts, and use the optional instructor tools.

The site is open to everyone. Visitors can read every lesson, run the code and do the exercises without an account. An account (free, e-mail and password) only keeps their progress across devices.

## 1. Settings

Edit `.env.local` in the `ml-course` folder with any text editor:

```
# Instructor accounts: comma-separated e-mail addresses that get the instructor dashboard.
TEACHER_EMAILS=your.name@example.com

# Optional access code for creating an account. Leave empty so anyone can register.
CLASS_CODE=
```

Restart the site after a change (close the `start.bat` window and start it again).

- Leave `CLASS_CODE` empty for a public site. Set it only if you want to run a closed group (a class or a company workshop) where only people with the code can create accounts. Reading the lessons stays open in both cases.
- Accounts whose e-mail is listed in `TEACHER_EMAILS` see **Instructor dashboard** in the account menu. Nobody else can open it.

## 2. What is saved for people with an account

| What | When |
|---|---|
| Lesson completed | They click "Mark lesson as complete" |
| Quiz answer | Their first answer to each quiz question |
| Exercise score | Every "Run & check"; the best score is kept, attempts are counted |
| Feedback | "Was this lesson clear?" at the end of each lesson (anonymous visitors can send it too) |

Everything is stored in one file, `data/course.db` (SQLite). Back it up by copying that file while the site is stopped.

## 3. The instructor dashboard

Sign in with an address from `TEACHER_EMAILS` and open **Instructor dashboard** (or go to `/teacher`). It refreshes every minute.

- **Lessons**: completions, the share of correct quiz answers, the exercise pass rate and feedback counts per lesson. A lesson with many 🤔 needs a clearer explanation.
- **Learners**: one row per account with one square per lesson (green: done, yellow: started). Click a row for details.
- **Exercises by difficulty**: the exercises with the lowest pass rate first.
- **Feedback and questions**: what people wrote, newest first.
- **Export (CSV for Excel)**: one row per learner with completion, quiz and exercise percentages per lesson. Useful when you run the course for a class.

## 4. Presenting

Open any lesson and click **Present**. The lesson becomes full-screen slides, one `##` section per slide. Use the arrow keys or the buttons at the bottom; Esc leaves. Demos and code cells keep working.

## 5. Putting it online

The project is a git repository (branch `main`). The database (`data/`), the settings (`.env.local`), `node_modules` and the build (`.next`) are not in it, so they never leave this computer by accident.

### Choose how to host it

| Option | What works | What does not | Cost |
|---|---|---|---|
| Your own server with Node.js 24 (a VM, or a computer that stays on) | Everything: accounts, saved progress, the instructor dashboard, feedback | | A small VM; the server does little work, because Python and the detectors run in each visitor's browser |
| A Node host (for example Render, Railway or Fly.io) with a persistent disk for `data/` | Everything, if `data/` is on a disk that survives restarts | Without a persistent disk, accounts and progress are lost on each restart | Free tiers exist; a disk usually costs a little |
| Quick test on your network | Everything, while `start.bat` runs | Only people on the same network | Free |

GitHub Pages is the free way to publish the lessons, demos and Playground without a server: see [The site on GitHub Pages](GITHUB-PAGES.md). Accounts, progress on every device, the feedback box and the instructor dashboard need the Node server and its SQLite file, so they are left out there.

### Steps for your own server

1. On the server: install Node.js 24 and git.
2. Copy the project there (`git clone` from your repository, or copy the folder without `node_modules`, `.next` and `data`).
3. Create `.env.local` with `TEACHER_EMAILS` (and `CLASS_CODE` if you want an access code).
4. Run `npm install`, `npm run build`, then `npm start` (port 3000). Keep it running with a service (for example `pm2 start npm --name learn-ml -- start`, or a Windows service).
5. Put HTTPS in front (Caddy or nginx with a Let's Encrypt certificate, or the host's proxy), so passwords travel encrypted.
6. Back up `data/course.db` regularly (copy it while the site is stopped, or use `sqlite3 data/course.db ".backup backup.db"`).

### The "Open in Colab" buttons

Colab opens a notebook only from a public address. Once the project is in a public GitHub repository:

1. Push the repository (it contains `public/notebooks/*.ipynb`).
2. In `.env.local`, set `NEXT_PUBLIC_COLAB_GITHUB=<user>/<repository>/blob/main/public/notebooks` (your GitHub user and repository name).
3. Build again (`npm run build`). The buttons then open each lesson's notebook directly in Colab.

Until then, the buttons download the notebook, and you upload it in Colab with File, Upload notebook.

### Licences to keep

- The in-browser detector uses YOLOX-nano from Megvii under the Apache-2.0 licence (`public/models/yolox/LICENSE`); keep that file and the credit on the page.
- The sample photos of the detector list their source and licence in `public/models/yolox/SAMPLES.md`; keep the credits.
- The lessons describe Ultralytics models (AGPL-3.0) and show their code for Colab, but the site does not ship Ultralytics weights.
- DOTA images and labels (lesson 23) are for academic use only; the site only describes the dataset.

### Before going public

- Run `npm run build`; it builds the notebooks, checks that the Playground gallery lists every lesson demo, and copies the ONNX Runtime files.
- With the site running, run `node scripts/check-lessons.mjs` and `node scripts/check-notebooks.mjs`; both must pass.

## 6. Checking lessons after edits

With the site running:

```bash
node scripts/check-lessons.mjs
```

It runs every code cell and exercise in Edge and reports anything broken. See `docs/AUTHORING.md` for how to write and change lessons.
