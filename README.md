# TraceCode ⚡

> **Understand any code in seconds.**
> Language-agnostic static code intelligence engine with AI Visualize.

TraceCode parses code using pure structural analysis (no language-specific parsers) and computes complexity scores, Big-O estimates, issues, and AI-powered insights via Google Gemini.

---

## ✨ Features

- 🌍 **Language-agnostic** — Python, JavaScript, Java, C++, Rust, Go, Ruby, and more
- 📊 **Complexity score** — Easy / Medium / Hard rating
- ⏱ **Time & Space Big-O** — structure-based inference
- 🚨 **Issue detection** — deep nesting, oversized blocks, recursion risks
- 💡 **Smart suggestions** — actionable refactor tips
- ✨ **AI Visualize** — explain complexity, smart refactor, ASCII flowchart (powered by Google Gemini)

---

## 🚀 Quick Start

### 1. Get a FREE Gemini API key
Visit **[aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)** → Sign in with Google → Click **"Create API Key"** → Copy it.

> ✅ Free tier: 60 requests/minute. No credit card required.

### 2. Add the key to `config.js`
Open `config.js` and replace `"your_key_here"`:

```js
window.GEMINI_API_KEY = "AIzaSy...your_actual_key";
```

### 3. Run a local server
```bash
# Python 3
python3 -m http.server 8080

# Or Node.js
npx serve

# Or PHP
php -S localhost:8080
```

Open **http://localhost:8080** in your browser. Done! 🎉

> 💡 You can also just double-click `index.html`, but a local server is recommended for the AI panel to work properly.

---

## 📁 Project Structure

```
tracecode/
├── index.html             ← Landing page + analyzer
├── styles.css             ← All styling
├── script.js              ← Analyzer engine + AI logic
├── config.js              ← 🔒 Your API key (git-ignored)
├── config.example.js      ← ✅ Template (safe to commit)
├── .gitignore             ← Tells git to ignore config.js
└── README.md
```

---

## 🔒 Pushing to GitHub Safely

Your API key is in `config.js`, which is **already listed in `.gitignore`**. Follow these steps to push safely:

### Step 1 — Verify your key won't be uploaded
```bash
git status
```
You should **NOT** see `config.js` listed. If you do, something's wrong — check `.gitignore` exists.

### Step 2 — Initialize git
```bash
git init
git add .
git commit -m "feat: initial TraceCode project"
```

### Step 3 — Double-check what's being committed
```bash
git ls-files
```
Look at the list. ✅ You should see `config.example.js` but ❌ NOT `config.js`.

If `config.js` shows up, STOP and run:
```bash
git rm --cached config.js
echo "config.js" >> .gitignore
git add .gitignore
git commit -m "chore: ignore config.js"
```

### Step 4 — Create the GitHub repo
Option A — using GitHub CLI:
```bash
gh repo create tracecode --public --source=. --remote=origin --push
```

Option B — manually:
1. Go to [github.com/new](https://github.com/new) and create a repo named `tracecode`
2. Don't add a README or .gitignore (you already have them)
3. Then run:
```bash
git remote add origin https://github.com/YOUR_USERNAME/tracecode.git
git branch -M main
git push -u origin main
```

### Step 5 — Final verification
Visit your GitHub repo in a browser. **Confirm `config.js` is NOT there**, only `config.example.js`.

---

## ⚠️ If You Accidentally Committed Your Key

This is critical — **a leaked key can be abused and rack up charges**.

1. **Immediately revoke the key** at [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Generate a new one and update your local `config.js`
3. Scrub it from git history:
```bash
git rm --cached config.js
git commit -m "chore: remove leaked key"
# Force-rewrite history (if repo is solo/new)
git push --force
```

For a thorough cleanup of git history, use [BFG Repo-Cleaner](https://rtyley.github.io/bfg-repo-cleaner/).

---

## 🌐 Deploying to Production

For a **public deployment**, you should NOT embed your API key in frontend code (anyone can view source and steal it). Instead:

### Recommended: Vercel/Netlify Serverless Function
1. Move the Gemini API call to a backend serverless function
2. Store `GEMINI_API_KEY` as an environment variable in your hosting dashboard
3. Have your frontend call YOUR function, not Gemini directly

### Quick Demo Deploy (Personal use only)
You can deploy as-is to GitHub Pages if you understand the key will be visible:
```bash
# Create a separate config.js with a restricted key (set HTTP referrer limits in Google Cloud Console)
# Then deploy:
npm install -g gh-pages
gh-pages -d .
```

> 🔐 In Google Cloud Console, you can lock your API key to specific HTTP referrers (like `yourusername.github.io/*`), making it useless if stolen.

---

## 🧠 How It Works

Three-stage pipeline:

1. **Universal tokenizer** — regex detects function patterns, loop keywords, and bracket/indent depth across syntaxes
2. **Structure graph** — builds pseudo-AST from depth, nesting, and scope grouping
3. **Feature engine** — computes LOC, complexity score, Big-O bounds, issues, and suggestions

The AI Visualize panel sends the analyzed code to **Google Gemini** for natural-language explanations, optimized refactorings, and ASCII flowcharts.

---

## 🛠 Tech Stack

- Pure HTML5
- Modern CSS (custom properties, grid, flexbox)
- Vanilla JavaScript (ES2020+)
- Google Gemini API (`gemini-2.0-flash` model)
- Tabler Icons + DM Sans + Space Grotesk (via CDN)

**Zero build step. Zero npm install.**

---

## 📝 License

MIT — feel free to use, modify, and share.

---

**Built for engineers who like to ship.** ⚡
