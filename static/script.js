const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1];
const DEFINITIONS = {
  binary: "A binary number is how computers count using only two digits: 0 (OFF) and 1 (ON), like tiny light switches.",
  byte: "A byte is a group of 8 switches (8 bits) together. Usually, 1 letter or symbol takes 1 byte.",
  dns: "DNS is the internet's phonebook. It turns a website name like api.open-meteo.com into a server's number address.",
  ip: "An IP address (like 94.130.x.x) is a server's street address on the internet so packets know where to go."
};

let trace = null;
let currentStep = 0;
let userQuery = "";
let selectedCharIdx = 0;
let customBits = null;
let openDef = null;
let inspectedWord = null;
let selectedHop = "dns";
let playTimer = null;

const inputEl = document.getElementById("request-input");
const dotsEl = document.getElementById("step-dots");
const progressEl = document.getElementById("progress-fill");
const visualEl = document.getElementById("visual-stage");
const metaEl = document.getElementById("step-meta");
const titleEl = document.getElementById("stage-title");
const summaryEl = document.getElementById("stage-summary");
const analogyEl = document.getElementById("stage-analogy");
const receiptEl = document.getElementById("journey-receipt");
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const playBtn = document.getElementById("play-btn");

function esc(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function defButtonHTML(key, label) {
  const isOpen = openDef === key;
  return `
    <button type="button" class="def-btn ${isOpen ? "open" : ""}" data-def="${key}">
      <span class="def-icon">?</span>
      <span>${label}</span>
    </button>
  `;
}

function stopPlay() {
  if (playTimer) {
    clearInterval(playTimer);
    playTimer = null;
    playBtn.textContent = "Play";
  }
}

function triggerStageAnimation() {
  visualEl.classList.remove("stage-animate");
  void visualEl.offsetWidth;
  visualEl.classList.add("stage-animate");
}

function drawBinaryStage() {
  const chars = Array.from(userQuery.slice(0, 14));
  const ch = chars[selectedCharIdx] || " ";
  if (!customBits) {
    customBits = ch.charCodeAt(0).toString(2).padStart(8, "0").split("");
  }
  const total = WEIGHTS.reduce((sum, w, i) => sum + (customBits[i] === "1" ? w : 0), 0);
  const activeChar = total >= 32 && total <= 126 ? String.fromCharCode(total) : "?";
  const added = WEIGHTS.filter((w, i) => customBits[i] === "1").join(" + ") || "0";
  const fullBinary = customBits.join("");

  visualEl.innerHTML = `
    <div class="before-after">
      <span>You typed: <strong>"${esc(userQuery)}"</strong></span>
      <span>Byte preview: <code>${fullBinary}</code></span>
    </div>
    <div class="char-row">
      ${chars.map((c, i) => `<button type="button" class="char-pick ${i === selectedCharIdx ? "active" : ""}" data-ci="${i}">${c === " " ? "␣" : esc(c)}</button>`).join("")}
    </div>
    <div style="font-size:14px;">
      Switches add up to <strong>${total}</strong> (${added}) → Character: <strong>'${activeChar === " " ? "space" : esc(activeChar)}'</strong>
      <span style="color:#64748b;font-size:12px;"> (tap any switch below to test!)</span>
    </div>
    <div class="bits-grid">
      ${WEIGHTS.map((w, i) => `
        <button type="button" class="bit-card ${customBits[i] === "1" ? "on" : ""}" data-bi="${i}">
          <div style="font-size:12px;color:#64748b;">${w}</div>
          <div class="bit-val">${customBits[i]}</div>
          <div style="font-size:11px;font-weight:600;">${customBits[i] === "1" ? "ON" : "OFF"}</div>
        </button>
      `).join("")}
    </div>
    <div class="def-links">
      ${defButtonHTML("binary", "What is a binary number?")}
      ${defButtonHTML("byte", "What is a byte?")}
    </div>
    ${openDef ? `<div class="def-box">${DEFINITIONS[openDef]}</div>` : ""}
  `;

  visualEl.querySelectorAll(".char-pick").forEach(b => b.onclick = () => {
    stopPlay();
    selectedCharIdx = Number(b.dataset.ci);
    customBits = null;
    drawBinaryStage();
  });
  visualEl.querySelectorAll(".bit-card").forEach(b => b.onclick = () => {
    stopPlay();
    const i = Number(b.dataset.bi);
    customBits[i] = customBits[i] === "1" ? "0" : "1";
    drawBinaryStage();
  });
  visualEl.querySelectorAll(".def-btn").forEach(b => b.onclick = () => {
    openDef = openDef === b.dataset.def ? null : b.dataset.def;
    drawBinaryStage();
  });
}

function drawStageVisual(stage) {
  const d = stage.data || {};

  // Stage 2: Interactive Word Filter + Signal Meter
  if (currentStep === 1) {
    const all = d.all_words || [];
    const kept = new Set(d.keywords || []);
    const signalPct = all.length ? Math.round((kept.size / all.length) * 100) : 0;

    visualEl.innerHTML = `
      <div class="before-after">
        <span>Split into <strong>${all.length} words</strong> → Kept <strong>${kept.size} keywords</strong></span>
        <span>Useful signal: <strong>${signalPct}%</strong></span>
      </div>
      <div class="signal-bar"><div class="signal-fill" style="width:${signalPct}%"></div></div>
      <div class="word-grid">
        ${all.map(w => `
          <button type="button" class="word-card ${kept.has(w) ? "kept" : "dropped"}" data-word="${esc(w)}">
            <strong>${esc(w)}</strong>
            <div style="font-size:12px;margin-top:4px;color:${kept.has(w) ? "#0f766e" : "#64748b"};">
              ${kept.has(w) ? "Keyword → Keep" : "Filler → Drop"}
            </div>
          </button>
        `).join("")}
      </div>
      ${inspectedWord ? `
        <div class="def-box">
          <strong>"${esc(inspectedWord)}":</strong>
          ${kept.has(inspectedWord)
            ? "Kept as a keyword because it helps the computer decide what action or topic you want."
            : "Ignored because common grammar words ('what', 'is', 'the') don't tell the program which tool to run."}
        </div>
      ` : `<div style="font-size:12px;color:#64748b;">Tip: Click any word card above to see why it was kept or dropped.</div>`}
    `;

    visualEl.querySelectorAll(".word-card").forEach(b => b.onclick = () => {
      inspectedWord = inspectedWord === b.dataset.word ? null : b.dataset.word;
      drawStageVisual(stage);
    });
    return;
  }

  // Stage 3: Checklist
  if (currentStep === 2) {
    const rules = [
      { id: "math", text: "1. Contains numbers & math symbols (+, -, *, /)?" },
      { id: "search", text: "2. Contains search or university keywords?" },
      { id: "weather", text: '3. Contains "weather"?' }
    ];
    const activeRule = trace.type === "search_online" ? "search" : trace.type;
    visualEl.innerHTML = `
      <div class="before-after">
        <span>Checking rules top-to-bottom</span>
        <span>Decision: <strong>${esc(trace.type === "search_online" ? "ONLINE SEARCH" : trace.type.toUpperCase())}</strong></span>
      </div>
      <div class="checklist">
        ${rules.map(r => {
          const hit = activeRule === r.id;
          return `<div class="rule-row ${hit ? "matched" : ""}"><span>${r.text}</span><strong>${hit ? (trace.type === "search_online" ? "TRUE → Going Online" : "TRUE → Chosen") : "FALSE"}</strong></div>`;
        }).join("")}
      </div>
      ${!trace.supported ? `<div class="final-box error"><strong>Stopped Honestly:</strong> ${esc(trace.result)}</div>` : ""}
    `;
    return;
  }

  // Stage 4: Interactive Execution
  if (currentStep === 3 && (trace.type === "weather" || trace.type === "search_online")) {
    const serviceName = d.service || "Open-Meteo";
    const domainName = d.domain || "api.open-meteo.com";
    const hopDetails = {
      wifi: "Your laptop turns the request into network packets and sends them through your Wi-Fi router onto the internet.",
      dns: `Your computer asked DNS: "What is the number address for ${domainName}?" DNS replied with real IP ${d.ip_address}.`,
      server: `${serviceName}'s server received your request, looked up its live database, and sent back results in ${d.time_ms} ms.`
    };

    visualEl.innerHTML = `
      <div class="before-after">
        <span>Left your laptop via Wi-Fi → Click any hop to inspect</span>
        <span>Time: <strong>${d.time_ms} ms</strong></span>
      </div>
      <div class="flow-row">
        <button type="button" class="node-box ${selectedHop === "wifi" ? "selected" : ""}" data-hop="wifi">
          <strong>1. Wi-Fi Router</strong>
          <div style="font-size:12px;color:#64748b;margin-top:2px;">Leaves your device</div>
        </button>
        <div class="arrow">→</div>
        <button type="button" class="node-box amber ${selectedHop === "dns" ? "selected" : ""}" data-hop="dns">
          <strong>2. DNS Lookup</strong>
          <div style="font-size:12px;margin-top:2px;">IP: <code>${esc(d.ip_address)}</code></div>
        </button>
        <div class="arrow">→</div>
        <button type="button" class="node-box success ${selectedHop === "server" ? "selected" : ""}" data-hop="server">
          <strong>3. ${esc(serviceName)}</strong>
          <div style="font-size:12px;margin-top:2px;">Returned live data</div>
        </button>
      </div>
      <div class="def-box">${esc(hopDetails[selectedHop])}</div>
      <div class="def-links">
        ${defButtonHTML("dns", "What is DNS?")}
        ${defButtonHTML("ip", "What is an IP address?")}
      </div>
      ${openDef ? `<div class="def-box">${DEFINITIONS[openDef]}</div>` : ""}
    `;
    visualEl.querySelectorAll(".node-box").forEach(b => b.onclick = () => {
      selectedHop = b.dataset.hop;
      drawStageVisual(stage);
    });
    visualEl.querySelectorAll(".def-btn").forEach(b => b.onclick = () => {
      openDef = openDef === b.dataset.def ? null : b.dataset.def;
      drawStageVisual(stage);
    });
    return;
  }

  if (currentStep === 3 && trace.type === "math") {
    visualEl.innerHTML = `
      <div class="before-after">
        <span>Stayed 100% offline inside your CPU</span>
        <span>Speed: <strong>${d.time_ms} ms</strong></span>
      </div>
      <div class="flow-row">
        <div class="node-box"><strong>Input</strong><div style="margin-top:2px;">${esc(trace.stages[2].data.expression)}</div></div>
        <div class="arrow">→</div>
        <div class="node-box accent"><strong>Laptop CPU</strong><div style="font-size:12px;margin-top:2px;">0 bytes sent to internet</div></div>
        <div class="arrow">→</div>
        <div class="node-box success"><strong>Answer</strong><div style="margin-top:2px;"><strong>${esc(d.answer)}</strong></div></div>
      </div>
    `;
    return;
  }

  if (currentStep === 3 && trace.type === "search") {
    const scores = d.scores || [];
    const maxScore = Math.max(1, ...scores.map(s => s.score));
    visualEl.innerHTML = `
      <div class="before-after">
        <span>Scanned local records (no internet)</span>
        <span>Speed: <strong>${d.time_ms} ms</strong></span>
      </div>
      <div class="score-list">
        ${scores.map(item => {
          const pct = Math.round((item.score / maxScore) * 100);
          return `
            <div class="score-row ${item.score > 0 ? "hit" : ""}">
              <div class="score-head">
                <span>${esc(item.title)}</span>
                <strong>${item.score} match${item.score === 1 ? "" : "es"}</strong>
              </div>
              <div class="score-bar-track"><div class="score-bar-fill" style="width:${pct}%"></div></div>
            </div>
          `;
        }).join("")}
      </div>
      <div class="final-box">
        <div style="font-size:12px;font-weight:700;margin-bottom:4px;">TOP RESULTS DELIVERED</div>
        <div style="white-space:pre-line;font-size:14px;">${esc(trace.result)}</div>
      </div>
    `;
    return;
  }

  // Final Stage: Weather Answer Delivered
  visualEl.innerHTML = `
    <div class="final-box">
      <div style="font-size:12px;font-weight:700;margin-bottom:4px;">ANSWER DELIVERED TO SCREEN</div>
      <div style="white-space:pre-line;font-size:17px;font-weight:700;">${esc(trace.result)}</div>
    </div>
  `;
}

function getStepShortLabel(idx) {
  const labels = ["1. Binary", "2. Words", "3. Route", "4. Process", "5. Answer"];
  return labels[idx] || `Step ${idx + 1}`;
}

function updateReceipt() {
  if (!trace || currentStep < trace.stages.length - 1) {
    receiptEl.classList.add("hidden");
    return;
  }
  const timeMs = trace.stages[3]?.data?.time_ms ?? "< 1";
  const online = trace.type === "weather"
    ? "Yes (Wi-Fi + DNS + Open-Meteo)"
    : trace.type === "search_online"
    ? "Yes (Wi-Fi + DNS + OpenAlex)"
    : "No (100% Local)";
  receiptEl.classList.remove("hidden");
  receiptEl.innerHTML = `
    <div class="receipt-item"><span>Path Taken</span><strong>${esc(trace.type.toUpperCase())}</strong></div>
    <div class="receipt-item"><span>Left Your Computer?</span><strong>${online}</strong></div>
    <div class="receipt-item"><span>Total Time</span><strong>${timeMs} ms</strong></div>
  `;
}

function render() {
  if (!trace) return;
  const stages = trace.stages;
  const stage = stages[currentStep];

  dotsEl.innerHTML = stages.map((st, idx) => `
    <button type="button" class="step-dot ${idx === currentStep ? "active" : idx < currentStep ? "done" : ""}" data-idx="${idx}">
      ${getStepShortLabel(idx)}
    </button>
  `).join("");
  dotsEl.querySelectorAll(".step-dot").forEach(b => b.onclick = () => {
    stopPlay();
    openDef = null;
    inspectedWord = null;
    currentStep = Number(b.dataset.idx);
    render();
  });

  if (progressEl) {
    progressEl.style.width = `${((currentStep + 1) / stages.length) * 100}%`;
  }

  const badgeClass = stage.badge === "External Service" ? "badge-ext" : "badge-real";
  metaEl.innerHTML = `Step ${currentStep + 1} of ${stages.length} <span class="badge-pill ${badgeClass}">${esc(stage.badge)}</span>`;
  titleEl.textContent = stage.title;
  summaryEl.textContent = stage.summary;

  const analogies = [
    "Analogy: Like 8 light switches on a wall—different ON/OFF patterns represent different letters.",
    "Analogy: Like highlighting only the important words in a textbook sentence and skipping 'the' or 'is'.",
    "Analogy: Like a receptionist checking a 3-line checklist to send you to the right desk.",
    trace.type === "weather" || trace.type === "search_online"
      ? "Analogy: Like checking your phone contacts (DNS) to get a friend's number (IP) before calling them."
      : "Analogy: Like solving a puzzle at your own desk instead of calling someone outside.",
    "Analogy: Like receiving the final written reply back in plain English."
  ];
  analogyEl.textContent = analogies[currentStep] || "";

  triggerStageAnimation();
  if (currentStep === 0) {
    drawBinaryStage();
  } else {
    drawStageVisual(stage);
  }

  updateReceipt();
  prevBtn.disabled = currentStep === 0;
  nextBtn.disabled = currentStep === stages.length - 1;
}

async function runTrace(query) {
  stopPlay();
  openDef = null;
  inspectedWord = null;
  userQuery = query.trim();
  if (!userQuery) return;
  visualEl.innerHTML = "Tracing your request...";
  receiptEl.classList.add("hidden");
  try {
    const res = await fetch(`/api/trace?q=${encodeURIComponent(userQuery)}`);
    if (!res.ok) throw new Error(`Server returned ${res.status}`);
    trace = await res.json();
    currentStep = 0;
    selectedCharIdx = 0;
    customBits = null;
    render();
  } catch (err) {
    visualEl.innerHTML = `<div class="final-box error"><strong>Error:</strong> ${esc(err.message)} — make sure <code>python app.py</code> is running.</div>`;
  }
}

document.getElementById("request-form").addEventListener("submit", e => {
  e.preventDefault();
  runTrace(inputEl.value);
});
document.querySelectorAll(".example-btn").forEach(b => b.addEventListener("click", () => {
  inputEl.value = b.dataset.example;
  runTrace(b.dataset.example);
}));
prevBtn.onclick = () => {
  stopPlay();
  openDef = null;
  inspectedWord = null;
  if (currentStep > 0) { currentStep--; render(); }
};
nextBtn.onclick = () => {
  stopPlay();
  openDef = null;
  inspectedWord = null;
  if (trace && currentStep < trace.stages.length - 1) { currentStep++; render(); }
};
playBtn.onclick = () => {
  if (playTimer) { stopPlay(); return; }
  openDef = null;
  inspectedWord = null;
  if (trace && currentStep === trace.stages.length - 1) currentStep = 0;
  playBtn.textContent = "Pause";
  render();
  playTimer = setInterval(() => {
    openDef = null;
    inspectedWord = null;
    if (trace && currentStep < trace.stages.length - 1) { currentStep++; render(); }
    else stopPlay();
  }, 2400);
};

// Privacy & How It Works Modals
document.querySelectorAll("[data-modal]").forEach(btn => {
  btn.addEventListener("click", () => {
    document.getElementById(btn.dataset.modal)?.classList.remove("hidden");
  });
});
document.querySelectorAll(".modal-backdrop").forEach(modal => {
  modal.addEventListener("click", e => {
    if (e.target === modal || e.target.classList.contains("modal-close")) {
      modal.classList.add("hidden");
    }
  });
});

runTrace(inputEl.value);
