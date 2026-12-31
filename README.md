# Learn ML: interactive machine learning course

A free website that teaches machine learning, computer vision, object detection and large language models to anyone who is curious. It has 44 lessons in 9 modules, from "what is machine learning" to CNNs, YOLO, segmentation, zero-shot detection, LLMs, transformers, GANs and diffusion. School math is enough to start, and nothing needs to be installed to read it: Python runs in the browser.

![The home page of Learn ML](docs/images/home.png)

## What is in it

| | |
|---|---|
| 44 lessons in 9 modules | Foundations, neural networks, training, computer vision, detection and segmentation, language models, tools and libraries, transformers and generative models, inside YOLO |
| 67 interactive demos and 138 diagrams and animations | Drag, slide and step through each idea; every animation has a Pause button |
| 73 coding exercises and 83 quizzes | Exercises are checked by hidden tests that run in the browser |
| 44 Google Colab notebooks | One per lesson, built from the lesson text by `npm run notebooks` |
| Guides | A short "How to use" at the top of every page and lesson, 195 ready-made examples that move the controls of the 66 interactive demos and say what to look at, and a map of the site at `/guide` |
| Playground | 38 core algorithms step by step (convolution, sliding window, region proposals, IoU, RoI pooling, NMS, AP, k-NN, SVM, softmax, backpropagation, attention, tokenization, vector search, a GAN step, diffusion, the box losses of YOLO and more) with the running line of Python and a Predict mode, six classifiers side by side, a lab that trains a model on your own camera pictures, twelve broken models to diagnose and repair, image operations with editable numbers, an image lab, a detection lab, a real YOLOX detector running in the browser, 63 Python examples, all lesson demos, 51 guided missions, and a search over all of it |
| Learning paths and module tests | 6 paths by goal, and a test at the end of every module |
| Also | Overview, real-world applications, an illustrated history of AI, a glossary of 170 terms, search, dark and light themes |

Reading needs no account. A free account keeps progress across devices. Instructors listed in the settings get a dashboard and a CSV export.

![A lesson page: the course outline on the left, the lesson in the middle, and the sections of the lesson on the right](docs/images/lesson.png)

![The Playground: image operations step by step](docs/images/playground.png)

## Install on a new computer

You need **Node.js 22.13 or newer** (the site stores accounts with `node:sqlite`, which is built into Node). Check with `node -v`. Install the LTS version from [nodejs.org](https://nodejs.org) if needed. Git is only needed to download the code.

```bash
git clone https://github.com/CostiCatargiu/MachineLearningBasics.git
cd MachineLearningBasics
```

Then run the setup script once. It checks the Node.js version, installs the exact package versions from `package-lock.json` (`npm ci`), creates `.env.local` from `.env.example`, and builds the site.

| System | Setup | Start |
|---|---|---|
| Windows | double-click `setup.bat` | double-click `start.bat` |
| Linux or macOS | `chmod +x setup.sh && ./setup.sh` | `npm start` |

Then open http://localhost:3000.

The same steps by hand:

```bash
npm ci                 # install the exact package versions
cp .env.example .env.local
npm run build          # about a minute
npm start              # http://localhost:3000
```

Behind a company proxy, tell npm about it first: `npm config set proxy http://host:port` and `npm config set https-proxy http://host:port`.

## Everyday use

| Command | What it does |
|---|---|
| `start.bat` | Builds the site only if something changed, then starts it at http://localhost:3000 and opens the browser |
| `start-dev.bat` or `npm run dev` | Editing mode: changes to lessons appear at once, pages load more slowly |
| `npm run build`, then `npm start` | Production build and server, for a permanent setup |
| `npm run build:pages`, then `npm run preview:pages` | The static version for GitHub Pages, and a preview of it |
| `npm run lint` | ESLint |
| `npm run notebooks` | Rebuilds the Colab notebooks in `public/notebooks/` |
| `node scripts/check-lessons.mjs <slug>` | Runs every code cell and exercise of a lesson in Edge (site must be running; set `BASE_URL` for another port) |
| `node scripts/check-procedures.mjs` | Runs every procedure of the Playground at every setting and compares its animation with its Python code (needs Python with NumPy) |
| `python scripts/build-cases.py` | Runs the experiments behind the "Fix the model" lab and writes their numbers (needs NumPy and scikit-learn) |
| `python scripts/train-small-models.py` | Trains the small transformers, the vision transformer, the GAN and the diffusion model of module 8 (needs PyTorch) |
| `python scripts/train-mini-yolo.py` | Trains the small YOLO of module 9 and saves it at seven moments (needs PyTorch) |
| `python scripts/build-xray.py` | Adds the maps inside YOLOX-nano as outputs, for the demos of module 9 (needs onnx) |
| `python scripts/build-features.py` | Cuts the feature network of the "Train your own" lab out of `yolox_nano.onnx` (needs `onnx`) |
| `node scripts/check-guides.mjs` | Checks that every interactive demo has a guide and that the links of the page guides exist (also runs before each build) |
| `node scripts/check-gallery.mjs` | Checks that every lesson demo is in the Playground gallery (also runs before each build) |

## Settings (`.env.local`)

Both settings are optional. `.env.example` lists them.

| Variable | Meaning |
|---|---|
| `TEACHER_EMAILS` | Comma-separated e-mail addresses that get the instructor dashboard |
| `CLASS_CODE` | Access code needed to create an account. Empty: anyone can register |

## How it is built

- **Next.js 16** (App Router) with **React 19**, **TypeScript** and **Tailwind CSS 4**.
- Lessons are **MDX** files with **KaTeX** math. Demos and diagrams are React components; most diagrams are SVG.
- **Python in the browser** with Pyodide in a Web Worker, downloaded from the jsDelivr CDN on first use (about 30 MB with NumPy and Matplotlib, then cached). The server never runs visitors' code.
- **Live detector**: YOLOX-nano, tiny and s (Megvii, Apache-2.0) in `public/models/yolox/`, run with ONNX Runtime Web on the visitor's CPU. The runtime files are copied from `node_modules` into `public/ort/` before each build by `scripts/copy-ort.mjs`.
- **Accounts and progress**: one SQLite file, `data/course.db`, created on first use. Back it up by copying the file while the site is stopped. It is not in Git.

## Where things are

| Area | Where |
|---|---|
| Course plan: modules, lesson order, metadata | `src/content/lessons.ts` |
| Lesson texts | `src/content/lessons/*.mdx` (imported in `src/content/lesson-content.ts`) |
| Lesson goals, glossary, learning paths, module tests | `src/content/objectives.ts`, `glossary.ts`, `paths.ts`, `moduleTests.ts` |
| Interactive demos | `src/components/demos/` |
| Diagrams and animations | `src/components/diagrams/` |
| Python in the browser | `public/pyodide-worker.mjs`, `src/lib/python.ts`, `src/components/python/` |
| Exercises with automatic checks | `src/components/exercises/` |
| Playground and missions | `src/app/playground/`, `src/components/playground/` |
| Accounts, progress, feedback | `src/lib/db.ts`, `src/lib/auth.ts`, `src/app/api/` |
| Instructor dashboard | `src/app/teacher/` |
| Check scripts and notebook builder | `scripts/` |

## Guides

- [Running the site](docs/RUNNING.md): settings, accounts, the instructor dashboard, presenting, putting it online.
- [The site on GitHub Pages](docs/GITHUB-PAGES.md): switching it on, what is left out, links in new code.
- [Writing lessons](docs/AUTHORING.md): lesson structure, every component with examples, exercise format, diagrams and animations, how to check a lesson.

## Notes

- Exercise tests run in the browser, so a determined reader can find them in the page source. They are for learning, not for exams.
- The models and datasets mentioned in the lessons keep their own licences; the YOLOX licence is in `public/models/yolox/LICENSE`.
- The repository holds the three YOLOX model files (3.5, 19.3 and 34.2 MB), so the first clone downloads about 60 MB.
