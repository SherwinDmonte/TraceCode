# TraceCode ⚡

> Language-agnostic static code intelligence engine with AI Visualize.

Paste any code → get complexity score, Big-O estimates, issue detection, and AI-powered insights. No build step. No install.

---

## ✨ Features

- 🌍 Language-agnostic — Python, JavaScript, Java, C++, Rust, Go, Ruby and more
- 📊 Complexity score — Easy / Medium / Hard rating
- ⏱ Time & Space Big-O — structure-based inference
- 🚨 Issue detection — nesting, recursion risks, oversized blocks
- 💡 Smart suggestions — actionable refactor tips
- ✨ AI Visualize — explain complexity, smart refactor, ASCII flowchart

---

## 🚀 Quick Start

**1. Get a free Gemini API key**
→ [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) — no credit card needed

**2. Add your key to `config.js`**
```js
window.GEMINI_API_KEY = "AIzaSy...your_key";
```

**3. Run locally**
```bash
# Windows
python -m http.server 8080

# Mac / Linux
python3 -m http.server 8080
```
Open **http://localhost:8080**

---

## 📁 Project Structure

```
tracecode/
├── index.html          ← Landing page + analyzer
├── styles.css          ← Styling
├── script.js           ← Analyzer engine + AI logic
├── config.js           
├── .gitignore
└── README.md
```

---

## 🧠 How It Works

1. **Tokenizer** — detects functions, loops, and nesting depth universally
2. **Structure graph** — builds pseudo-AST without language-specific parsers
3. **Feature engine** — computes LOC, Big-O, issues, and suggestions

AI Visualize sends code to **Google Gemini** for explanations, refactoring, and flowcharts.

---

## 🛠 Tech Stack

- HTML5 · CSS3 · Vanilla JS (ES2020+)
- Google Gemini API (`gemini-2.5-flash`)
- Tabler Icons · DM Sans · Space Grotesk

---