/* ============================================
   TRACECODE — Analyzer Engine + AI Visualize
   ============================================ */

const SAMPLE_CODE = `function mergeSort(arr) {
  if (arr.length <= 1) return arr;
  const mid = Math.floor(arr.length / 2);
  const left = mergeSort(arr.slice(0, mid));
  const right = mergeSort(arr.slice(mid));
  return merge(left, right);
}

function merge(left, right) {
  const result = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) result.push(left[i++]);
    else result.push(right[j++]);
  }
  return result.concat(left.slice(i)).concat(right.slice(j));
}`;

// ----- INIT -----
window.addEventListener("DOMContentLoaded", () => {
  document.getElementById("codeInput").value = SAMPLE_CODE;
  runAnalysis();
});

function scrollToAnalyzer() {
  document.getElementById("analyzer").scrollIntoView({ behavior: "smooth" });
}

function loadSample() {
  document.getElementById("codeInput").value = SAMPLE_CODE;
  runAnalysis();
}

function clearCode() {
  document.getElementById("codeInput").value = "";
  document.getElementById("resultsEmpty").classList.remove("hidden");
  document.getElementById("resultsContent").classList.add("hidden");
  document.getElementById("insightsRow").classList.add("hidden");
  document.getElementById("aiPanel").classList.add("hidden");
}

// ============== ANALYZER ENGINE ==============
function stripNoise(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "")
    .replace(/#.*$/gm, "")
    .replace(/(["'`])(?:\\.|(?!\1)[\s\S])*\1/g, "\"\"");
}

function extractFunctionNames(code) {
  const names = new Set();
  const patterns = [
    /\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g,
    /\bdef\s+([A-Za-z_]\w*)\s*\(/g,
    /\bfunc\s+([A-Za-z_]\w*)\s*\(/g,
    /\bfn\s+([A-Za-z_]\w*)\s*\(/g,
    /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g,
    /\b(?:public|private|protected|static|\s)+[\w<>\[\],\s]+\s+([A-Za-z_]\w*)\s*\(/g,
  ];

  patterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(code)) !== null) {
      if (match[1] && !["if", "for", "while", "switch", "catch"].includes(match[1])) {
        names.add(match[1]);
      }
    }
  });

  return names;
}

function getMaxDepth(lines) {
  let braceDepth = 0;
  let maxBraceDepth = 0;
  let maxIndentDepth = 0;

  lines.forEach(line => {
    const indent = line.match(/^(\s*)/)?.[1] || "";
    maxIndentDepth = Math.max(maxIndentDepth, Math.floor(indent.replace(/\t/g, "  ").length / 2));

    for (const ch of line) {
      if (ch === "{") {
        braceDepth++;
        maxBraceDepth = Math.max(maxBraceDepth, braceDepth);
      } else if (ch === "}") {
        braceDepth = Math.max(0, braceDepth - 1);
      }
    }
  });

  return Math.max(maxBraceDepth, maxIndentDepth);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findFunctionBody(code, name) {
  const escapedName = escapeRegExp(name);
  const declarationPattern = new RegExp(
    `(?:function\\s+${escapedName}|def\\s+${escapedName}|func\\s+${escapedName}|fn\\s+${escapedName}|(?:public|private|protected|static|final|async|synchronized|export|\\s)*[A-Za-z_$][\\w$<>\\[\\],]*\\s+${escapedName})\\s*\\(`,
    "g"
  );
  let match;

  while ((match = declarationPattern.exec(code)) !== null) {
    const openBrace = code.indexOf("{", match.index);
    const nextStatement = code.indexOf(";", match.index);
    if (openBrace === -1 || (nextStatement !== -1 && nextStatement < openBrace)) continue;

    let depth = 0;
    for (let i = openBrace; i < code.length; i++) {
      if (code[i] === "{") depth++;
      if (code[i] === "}") depth--;
      if (depth === 0) return code.slice(openBrace + 1, i);
    }
  }

  return "";
}

function getLoopStats(lines, code) {
  const loopPattern = /\b(for|while|do|repeat|loop|forEach|each|map|filter|reduce)\b/;
  const loopPatternGlobal = /\b(for|while|do|repeat|loop|forEach|each|map|filter|reduce)\b/g;
  const logarithmicPattern = /(\/=\s*2|\*=\s*2|>>=|<<=|Math\.floor\s*\([^)]*\/\s*2|mid\s*=|middle\s*=)/i;
  const binarySearchPattern = /\bwhile\s*\([^)]*(left|low|start|lo)\s*<=?\s*(right|high|end|hi)[^)]*\)[\s\S]*(mid|middle)[\s\S]*=\s*(mid|middle)\s*[+-]\s*1/i;

  let loops = 0;
  let logLoops = binarySearchPattern.test(code) ? 1 : 0;
  let braceDepth = 0;
  let maxLoopDepth = 0;
  const loopStack = [];
  const indentStack = [];

  lines.forEach(line => {
    const trimmed = line.trim();
    const indent = line.match(/^(\s*)/)?.[1] || "";
    const indentDepth = indent.replace(/\t/g, "  ").length;
    const closes = (trimmed.match(/}/g) || []).length;
    braceDepth = Math.max(0, braceDepth - closes);

    while (loopStack.length && braceDepth < loopStack[loopStack.length - 1]) {
      loopStack.pop();
    }
    while (indentStack.length && indentDepth <= indentStack[indentStack.length - 1]) {
      indentStack.pop();
    }

    const loopMatches = trimmed.match(loopPatternGlobal) || [];
    if (loopMatches.length > 0) {
      const sameLineNestedLoops = loopMatches.length > 1 && /\{[^}]*\b(for|while|do|repeat|loop|forEach|each|map|filter|reduce)\b/.test(trimmed);
      loops += loopMatches.length;
      if (logarithmicPattern.test(trimmed)) logLoops++;
      const currentLoopDepth = Math.max(
        loopStack.length + (sameLineNestedLoops ? loopMatches.length : 1),
        indentStack.length + (sameLineNestedLoops ? loopMatches.length : 1)
      );
      maxLoopDepth = Math.max(maxLoopDepth, currentLoopDepth);
      loopStack.push(braceDepth + Math.max(1, (trimmed.match(/{/g) || []).length));
      indentStack.push(indentDepth);
    }

    const opens = (trimmed.match(/{/g) || []).length;
    braceDepth += opens;
  });

  if (maxLoopDepth === 0 && loops > 0) maxLoopDepth = 1;
  return { loops, logLoops: Math.min(logLoops, loops), maxLoopDepth };
}

function getRecursionStats(code, funcNames) {
  let hasRecursion = false;
  let maxSelfCalls = 0;

  funcNames.forEach(name => {
    const body = findFunctionBody(code, name);
    const selfCalls = body ? (body.match(new RegExp(`\\b${escapeRegExp(name)}\\s*\\(`, "g")) || []).length : 0;
    if (selfCalls > 0) {
      hasRecursion = true;
      maxSelfCalls = Math.max(maxSelfCalls, selfCalls);
    }
  });

  const dividesInput = /(slice|substring|substr|mid|middle|\/\s*2|>>\s*1)/i.test(code);
  const hasMemo = /\b(memo|cache|dp|Map|dictionary|dict)\b/i.test(code);
  return { hasRecursion, maxSelfCalls, dividesInput, hasMemo };
}

function inferTimeComplexity({ loops, logLoops, maxLoopDepth, recursion }) {
  if (recursion.hasRecursion) {
    if (recursion.hasMemo) return loops > 0 ? "O(n^2)" : "O(n)";
    if (recursion.maxSelfCalls >= 2 && recursion.dividesInput) return loops > 0 ? "O(n log n)" : "O(n)";
    if (recursion.maxSelfCalls >= 2) return "O(2^n)";
    if (recursion.dividesInput) return loops > 0 ? "O(n log n)" : "O(log n)";
    return loops > 0 ? "O(n^2)" : "O(n)";
  }

  if (maxLoopDepth >= 3) return `O(n^${Math.min(maxLoopDepth, 4)})`;
  if (maxLoopDepth === 2) return "O(n^2)";
  if (loops > 0 && logLoops === loops) return "O(log n)";
  if (loops > 0 && logLoops > 0) return "O(n log n)";
  if (loops > 0) return "O(n)";
  return "O(1)";
}

function analyzeCode(code) {
  if (!code.trim()) return null;

  const cleanCode = stripNoise(code);
  const lines = cleanCode.split("\n");
  const nonEmpty = lines.filter(l => l.trim().length > 0);
  const loc = nonEmpty.length;
  const funcNames = extractFunctionNames(cleanCode);
  const functions = Math.max(1, Math.min(funcNames.size || (cleanCode.match(/\b\w+\s*\([^)]*\)\s*\{/g) || []).length, 20));
  const { loops, logLoops, maxLoopDepth } = getLoopStats(lines, cleanCode);
  const maxDepth = getMaxDepth(lines);
  const recursion = getRecursionStats(cleanCode, funcNames);
  const hasRecursion = recursion.hasRecursion;

  const hasArray = /\[\s*\]|\[[^\]]*,[^\]]*\]|\bnew\s+\w+\[|\bnew\s+Array\b|\b(Array|ArrayList|vector|list)\s*\(/i.test(cleanCode);
  const hasMatrix = /\[\s*\[|\bmatrix\b|\bgrid\b|\[\]\[\]/i.test(cleanCode);
  const hasHash = /\b(Set|Map|HashMap|HashSet|dict|dictionary|set)\b/i.test(cleanCode);

  const codeDensity = loc > 0 ? (cleanCode.replace(/\s/g, "").length / loc) / 20 : 1;
  const score = Math.min(100, Math.round(
    maxDepth * 3 + loops * 2 + maxLoopDepth * 7 + functions * 1.5 + codeDensity * 2 + (hasRecursion ? 12 : 0)
  ));
  const level = score < 25 ? "Easy" : score < 55 ? "Medium" : "Hard";
  const levelColor = score < 25 ? "#22c55e" : score < 55 ? "#f59e0b" : "#ef4444";

  const time = inferTimeComplexity({ loops, logLoops, maxLoopDepth, recursion });

  let space = "O(1)";
  if (hasMatrix) space = "O(n^2)";
  else if (hasRecursion || hasArray || hasHash) space = "O(n)";

  const issues = [];
  if (maxDepth > 4) issues.push({ type: "warn", msg: `Deep nesting detected (depth ${maxDepth}) - consider refactoring into smaller functions.` });
  if (maxLoopDepth > 1) issues.push({ type: "warn", msg: `Nested loops detected (depth ${maxLoopDepth}) - this usually increases time complexity.` });
  if (loops > 4) issues.push({ type: "warn", msg: `${loops} loop constructs found - review for unnecessary iterations.` });
  if (hasRecursion && !/\breturn\b/.test(cleanCode)) issues.push({ type: "error", msg: "Recursive pattern detected without explicit return - potential infinite loop." });
  if (loc > 60) issues.push({ type: "info", msg: "Large function body - consider splitting into focused modules." });
  if (functions > 6) issues.push({ type: "info", msg: `${functions} functions detected - ensure single-responsibility principle.` });

  const suggestions = [];
  if (time.includes("n^2") || time.includes("n^")) suggestions.push("Consider hashing, sorting, or divide-and-conquer to reduce repeated scans.");
  if (hasRecursion && !recursion.hasMemo) suggestions.push("Add memoization/caching when recursive calls recompute the same subproblems.");
  if (maxDepth > 3) suggestions.push("Extract nested blocks into named helper functions.");
  if (hasArray && !hasMatrix && time === "O(n)") suggestions.push("This uses O(n) extra storage; if you only need to print or return the final value, track the previous two values to reduce space to O(1).");
  else if (hasArray && !hasMatrix) suggestions.push("Use typed arrays (Int32Array, Float64Array) for numeric-heavy operations.");
  if (loops > 2 && maxLoopDepth <= 1) suggestions.push("Consider merging adjacent loops that iterate over the same data.");
  if (suggestions.length === 0) suggestions.push("Code structure looks clean - no major optimizations needed.");

  return { loc, functions, loops, maxDepth, score, level, levelColor, time, space, issues, suggestions, hasRecursion };
}

// ============== RENDER ANALYSIS ==============
function runAnalysis() {
  const btn = document.getElementById("analyzeBtn");
  const code = document.getElementById("codeInput").value;
  if (!code.trim()) return;

  btn.disabled = true;
  btn.innerHTML = `<i class="ti ti-loader-2 spinning"></i><span>Analyzing...</span>`;

  setTimeout(() => {
    const r = analyzeCode(code);
    renderResults(r);
    btn.disabled = false;
    btn.innerHTML = `<i class="ti ti-chart-dots"></i><span>Analyze Code</span>`;
  }, 350);
}

function renderResults(r) {
  if (!r) return;

  document.getElementById("resultsEmpty").classList.add("hidden");
  document.getElementById("resultsContent").classList.remove("hidden");
  document.getElementById("insightsRow").classList.remove("hidden");
  document.getElementById("aiPanel").classList.remove("hidden");

  document.getElementById("m-loc").textContent = r.loc;
  document.getElementById("m-func").textContent = r.functions;
  document.getElementById("m-loops").textContent = r.loops;
  document.getElementById("m-depth").textContent = r.maxDepth;
  document.getElementById("m-time").textContent = r.time;
  document.getElementById("m-space").textContent = r.space;

  // Gauge
  const circ = 2 * Math.PI * 44;
  const dash = (r.score / 100) * circ * 0.75;
  const gaugeFill = document.getElementById("gauge-fill");
  gaugeFill.setAttribute("stroke", r.levelColor);
  gaugeFill.setAttribute("stroke-dasharray", `${dash} ${circ - dash}`);
  document.getElementById("gauge-score").textContent = r.score;
  const lvl = document.getElementById("gauge-level");
  lvl.textContent = r.level;
  lvl.setAttribute("fill", r.levelColor);

  // Recursive badge
  const recBadge = document.getElementById("m-recursive-badge");
  recBadge.classList.toggle("hidden", !r.hasRecursion);

  // Issues
  const issueIcon = t => t === "error" ? "ti-alert-circle" : t === "warn" ? "ti-alert-triangle" : "ti-info-circle";
  const issueColor = t => t === "error" ? "icon-error" : t === "warn" ? "icon-warn" : "icon-info";

  const issuesList = document.getElementById("issuesList");
  const issueCount = document.getElementById("issues-count");
  issueCount.textContent = r.issues.length || "None";
  issueCount.classList.toggle("zero", r.issues.length === 0);

  if (r.issues.length === 0) {
    issuesList.innerHTML = `<p class="insight-item-success"><i class="ti ti-check"></i> No major issues detected</p>`;
  } else {
    issuesList.innerHTML = r.issues.map(iss => `
      <div class="insight-item">
        <i class="ti ${issueIcon(iss.type)} ${issueColor(iss.type)}"></i>
        <span>${iss.msg}</span>
      </div>
    `).join("");
  }

  // Suggestions
  const suggList = document.getElementById("suggestionsList");
  suggList.innerHTML = r.suggestions.map(s => `
    <div class="insight-item">
      <i class="ti ti-arrow-right icon-info"></i>
      <span>${s}</span>
    </div>
  `).join("");

  // Store result for AI
  window.__lastResult = r;
  window.__lastCode = document.getElementById("codeInput").value;
}

// ============== AI VISUALIZE ==============
let currentAiMode = "explain";

function setAiMode(mode) {
  currentAiMode = mode;
  document.querySelectorAll(".ai-mode").forEach(b => {
    b.classList.toggle("active", b.dataset.mode === mode);
  });
}

async function runAi() {
  const code = window.__lastCode;
  const result = window.__lastResult;
  if (!code || !result) return;

  const btn = document.getElementById("aiRunBtn");
  const output = document.getElementById("aiOutput");
  btn.disabled = true;
  btn.innerHTML = `<i class="ti ti-loader-2 spinning"></i><span>Analyzing...</span>`;
  output.classList.remove("hidden");
  output.classList.remove("mono");
  output.textContent = "Thinking...";

  const prompts = {
    explain: `You are TraceCode Engine. Independently analyze this code and explain the time and space complexity accurately. The local analyzer estimated time ${result.time} and space ${result.space}; correct those estimates if the code shows a different complexity. Be specific about loops, recursion, input-size changes, and data structures. Return the complete explanation.\n\nCode:\n${code}`,
    refactor: `You are TraceCode Engine. Independently analyze this code, then provide an optimized version when a real optimization is possible. Correct the local estimate (${result.time} time, ${result.space} space) if needed. Include brief comments explaining each meaningful improvement. Return the complete refactored code.\n\nCode:\n${code}`,
    flowchart: `You are TraceCode Engine. Output a complete plain-text ASCII flowchart showing the logical flow of this code. Use boxes like [ ] for steps, < > for decisions, and arrows ->. Include all important branches, loops, recursion, and returns.\n\nCode:\n${code}`,
  };

  if (currentAiMode === "refactor" || currentAiMode === "flowchart") {
    output.classList.add("mono");
  }

  // ===== GOOGLE GEMINI API =====
  // Get a FREE key at: https://aistudio.google.com/app/apikey
  // Then create a file called `config.js` (already in .gitignore) with:
  //   window.GEMINI_API_KEY = "your_key_here";
  const apiKey = window.GEMINI_API_KEY;

  if (!apiKey || apiKey === "your_key_here") {
    output.textContent = "⚠️ No API key configured.\n\nTo enable AI Visualize:\n1. Get a free key at https://aistudio.google.com/app/apikey\n2. Create a file called `config.js` in this folder\n3. Add this line:\n   window.GEMINI_API_KEY = \"your_key_here\";\n4. Refresh the page\n\nThe config.js file is git-ignored, so your key stays private.";
    btn.disabled = false;
    btn.innerHTML = `<i class="ti ti-player-play"></i><span>Run AI Analysis</span>`;
    return;
  }

  try {
    const model = "gemini-2.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompts[currentAiMode] }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 4096 },
      }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message || "API returned an error");
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response received.";
    output.textContent = text;
  } catch (e) {
    output.textContent = "Error: Could not reach the AI service.\n\nDetails: " + e.message + "\n\nMake sure your API key is valid and you have an internet connection.";
  }

  btn.disabled = false;
  btn.innerHTML = `<i class="ti ti-player-play"></i><span>Run AI Analysis</span>`;
}
