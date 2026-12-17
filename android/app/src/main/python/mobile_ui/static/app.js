/* ScamShield, app interface logic. Talks to the same /analyze-* endpoints as the website. */
(function () {
    "use strict";

    const $ = (sel, root) => (root || document).querySelector(sel);
    const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
    const android = window.ScamShieldAndroid || null;   // bridge provided by MainActivity (optional)

    const ICONS = {
        message: '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
        link: '<svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
        apk: '<svg viewBox="0 0 24 24"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/></svg>',
        alert: '<svg viewBox="0 0 24 24"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
        check: '<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
        key: '<svg viewBox="0 0 24 24"><circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.3-9.3M17 6l3 3M14 9l2 2"/></svg>',
        clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
        money: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>',
        mask: '<svg viewBox="0 0 24 24"><path d="M2 9c3-2 6-2 10 0 4-2 7-2 10 0-1 5-4 7-7 7-2 0-2-2-3-2s-1 2-3 2c-3 0-6-2-7-7z"/></svg>',
        lock: '<svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0"/></svg>',
        shield: '<svg viewBox="0 0 24 24"><path d="M12 2 20 5v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5l8-3Z"/></svg>',
        layers: '<svg viewBox="0 0 24 24"><path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/></svg>',
    };

    // Plain-language names for the detectors' indicator categories.
    const CATEGORY = {
        urgent_language: ["Pressure to act fast", ICONS.clock],
        urgency: ["Pressure to act fast", ICONS.clock],
        sensitive_information: ["Asks for private details", ICONS.key],
        financial_threats: ["Money or prize bait", ICONS.money],
        financial_activity: ["Asks for money", ICONS.money],
        threats: ["Threats or scare tactics", ICONS.alert],
        impersonation: ["Pretends to be official", ICONS.mask],
        identity_verification: ["Asks you to verify your identity", ICONS.mask],
        url_shortener: ["Short link hides the real site", ICONS.link],
        unencrypted_http: ["Not a secure link (http)", ICONS.lock],
        ip_address: ["Uses a raw IP address, not a name", ICONS.link],
        brand_impersonation: ["Fake brand name in the link", ICONS.mask],
        prize_bait: ["Prize or lottery you never entered", ICONS.money],
        job_bait: ["Easy-money job offer", ICONS.money],
        remote_access: ["Asks you to install a screen-sharing app", ICONS.alert],
        callback_request: ["Pushes you to call or message a number", ICONS.alert],
        suspicious_tld: ["Link uses a cheap, risky web ending", ICONS.link],
        apk_download: ["Link downloads an app file (APK)", ICONS.alert],
    };
    const labelFor = (cat) => (CATEGORY[cat] || [String(cat || "Warning sign").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), ICONS.alert]);

    const escapeHtml = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const levelKey = (level) => (/high/i.test(level) ? "high" : /medium/i.test(level) ? "medium" : "low");
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    /* ------------------------------------------------------------------ ripple */
    document.addEventListener("pointerdown", (e) => {
        const el = e.target.closest(".ripple");
        if (!el || el.disabled) return;
        const r = el.getBoundingClientRect();
        const size = Math.max(r.width, r.height) * 2;
        const wave = document.createElement("span");
        wave.className = "ripple-wave";
        wave.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
        el.appendChild(wave);
        setTimeout(() => wave.remove(), 520);
    });

    /* ------------------------------------------------------------------ snackbar */
    const snackbar = $("#snackbar");
    let snackTimer;
    function toast(text, isError) {
        snackbar.textContent = text;
        snackbar.classList.toggle("snackbar--error", !!isError);
        snackbar.classList.add("is-shown");
        clearTimeout(snackTimer);
        snackTimer = setTimeout(() => snackbar.classList.remove("is-shown"), isError ? 4200 : 2600);
    }

    /* ------------------------------------------------------------------ navigation
       Tabs and overlays use history entries so the phone's back button works like in any app:
       back closes a result or sheet, then returns to Home, then leaves the app. */
    const appbar = $(".appbar");
    const appbarTitle = $("#appbar-title");
    let currentTab = "home";

    function setTab(tab) {
        currentTab = tab;
        $$(".screen").forEach((s) => s.classList.toggle("is-active", s.id === "screen-" + tab));
        $$(".tab").forEach((t) => t.classList.toggle("is-active", t.dataset.tab === tab));
        const screen = $("#screen-" + tab);
        appbarTitle.textContent = screen.dataset.title;
        appbar.classList.toggle("is-raised", screen.scrollTop > 4);
        if (tab === "home") renderHistory();
    }

    function goTab(tab) {
        if (tab === currentTab) {
            $("#screen-" + tab).scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        const state = history.state || {};
        if (tab === "home") {
            if (state.view && state.view !== "home") { history.back(); return; }
            history.replaceState({ view: "home" }, "");
        } else if (currentTab === "home") {
            history.pushState({ view: tab }, "");
        } else {
            history.replaceState({ view: tab }, "");
        }
        setTab(tab);
    }

    // Runs fn once the back navigation has actually happened.
    let afterBack = null;
    function backThen(fn) {
        afterBack = fn;
        history.back();
    }

    window.addEventListener("popstate", (e) => {
        if (scanning) { history.pushState(e.state && e.state.overlay ? e.state : { view: currentTab, overlay: "scan" }, ""); return; }
        const state = e.state || { view: "home" };
        if (state.overlay !== "result") hideResult();
        if (state.overlay !== "member") hideMember();
        if (state.view && state.view !== currentTab) setTab(state.view);
        if (afterBack) { const fn = afterBack; afterBack = null; fn(); }
    });
    history.replaceState({ view: "home" }, "");

    $$(".tab").forEach((t) => t.addEventListener("click", () => goTab(t.dataset.tab)));
    $$("[data-go]").forEach((b) => b.addEventListener("click", () => goTab(b.dataset.go)));
    $$(".screen").forEach((s) => s.addEventListener("scroll", () => appbar.classList.toggle("is-raised", s.scrollTop > 4), { passive: true }));

    // Hide the bottom bar while the keyboard is open (the window shrinks with adjustResize).
    let fullHeight = window.innerHeight;
    window.addEventListener("resize", () => {
        if (window.innerHeight > fullHeight) fullHeight = window.innerHeight;
        $("#tabbar").hidden = window.innerHeight < fullHeight - 150;
    });

    /* ------------------------------------------------------------------ inputs */
    const msgInput = $("#msg-input");
    const linkInput = $("#link-input");
    const apkInput = $("#apk-input");
    const msgBtn = $("#msg-check");
    const linkBtn = $("#link-check");
    const apkBtn = $("#apk-check");

    function syncInputs() {
        const msg = msgInput.value;
        $("#msg-count").textContent = `${msg.length} / 5000`;
        msgBtn.disabled = !msg.trim();
        linkBtn.disabled = !linkInput.value.trim();
        $$("[data-clear]").forEach((b) => { b.hidden = !$("#" + b.dataset.clear).value; });
    }
    [msgInput, linkInput].forEach((el) => el.addEventListener("input", syncInputs));

    $$("[data-clear]").forEach((b) => b.addEventListener("click", () => {
        const el = $("#" + b.dataset.clear);
        el.value = "";
        syncInputs();
        el.focus();
    }));

    $$("[data-example]").forEach((b) => b.addEventListener("click", () => {
        msgInput.value = b.textContent.trim();
        syncInputs();
        msgInput.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }));

    async function readClipboard() {
        if (android && android.readClipboard) return android.readClipboard() || "";
        if (navigator.clipboard && navigator.clipboard.readText) return await navigator.clipboard.readText();
        throw new Error("no clipboard");
    }
    $$("[data-paste]").forEach((b) => b.addEventListener("click", async () => {
        const el = $("#" + b.dataset.paste);
        try {
            const text = (await readClipboard()).trim();
            if (!text) { toast("Clipboard is empty"); return; }
            el.value = el.tagName === "INPUT" ? text.split(/\s+/)[0] : text.slice(0, 5000);
            syncInputs();
        } catch (err) {
            toast("Couldn't read the clipboard. Long-press the box and choose Paste.", true);
        }
    }));

    let apkFile = null;
    apkInput.addEventListener("change", () => {
        const file = apkInput.files && apkInput.files[0];
        apkInput.value = "";
        if (!file) return;
        if (!/\.apk$/i.test(file.name)) { toast("That isn't an .apk file. Pick an app file ending in .apk.", true); return; }
        if (file.size > 100 * 1024 * 1024) { toast("That file is over the 100 MB limit.", true); return; }
        apkFile = file;
        $("#apk-picker").classList.add("has-file");
        $("#apk-title").textContent = file.name;
        $("#apk-sub").textContent = `${(file.size / 1048576).toFixed(1)} MB · tap to choose a different file`;
        apkBtn.disabled = false;
    });

    function resetApk() {
        apkFile = null;
        $("#apk-picker").classList.remove("has-file");
        $("#apk-title").textContent = "Choose an APK file";
        $("#apk-sub").textContent = "Usually in your Downloads folder · up to 100 MB";
        apkBtn.disabled = true;
    }

    /* ------------------------------------------------------------------ scanning overlay */
    const SCAN_COPY = {
        message: { title: "Checking message", steps: ["Reading the message", "Looking for pressure tactics", "Checking requests for OTPs and passwords", "Checking links inside", "Scoring the risk"] },
        link: { title: "Checking link", steps: ["Reading the link", "Checking the domain", "Looking for fake brand names", "Scoring the risk"] },
        apk: { title: "Scanning app", steps: ["Opening the app file", "Reading the manifest", "Checking permissions", "Looking for risky combinations", "Scoring the risk"] },
    };

    // Original blocky "scammer" face: hood, headset, eye mask and a red bandana.
    const FACE = [
        "....PPPPPPPP....", "...PHHHHHHHHP...", "..PHHHHHHHHHHP..", ".PHhddddddBdhHP.",
        ".PHhsBBssBsshHP.", ".PHMMMMMMMMMMHP.", "CCCMMWWMMWWMMCCC", "CcCMMMMMMMMMMCcC",
        "CcChsssddssshCcC", "CcCRRRRRRRRRRCcC", "CCCRwRRwRRwRRCCC", ".HhRRRwRRTmmmmH.",
        ".HhhRRRRwRRRhhH.", ".HhhhRRRRRRhhhH.", "..HhhhrRRrhhhH..", "...HHHHrrHHHH...",
    ];
    const FACE_COLORS = {
        H: "#1e293b", h: "#0f172a", s: "#e3a77b", d: "#c58758", B: "#3b2416", M: "#05080f", W: "#f1f5f9",
        R: "#dc2626", r: "#991b1b", w: "#fecaca", P: "#64748b", C: "#475569", c: "#22d3ee", m: "#64748b", T: "#22d3ee",
    };
    (function buildFace() {
        let svg = "";
        FACE.forEach((row, y) => row.split("").forEach((k, x) => {
            if (FACE_COLORS[k]) svg += `<rect x="${x * 10}" y="${y * 10}" width="10.6" height="10.6" fill="${FACE_COLORS[k]}"/>`;  // overlap: no hairline seams
        }));
        svg += '<g class="scan-pupils"><rect x="60" y="60" width="10" height="10" fill="#0b1220"/><rect x="100" y="60" width="10" height="10" fill="#0b1220"/></g>';
        svg += '<rect class="scan-beam" x="0" y="0" width="160" height="3"/>';
        $("#scan-face").innerHTML = svg;
    })();

    let scanning = false;
    function startScan(kind) {
        const copy = SCAN_COPY[kind];
        const el = $("#scan");
        const fill = $("#scan-fill");
        const pct = $("#scan-pct");
        const step = $("#scan-step");
        $("#scan-title").textContent = copy.title;
        el.classList.remove("is-done");
        el.hidden = false;
        scanning = true;
        document.activeElement && document.activeElement.blur();

        const MIN_MS = 1700;
        const start = performance.now();
        let shown = 0, real = 0, done = false, raf, resolveFinish;
        const finished = new Promise((r) => (resolveFinish = r));

        function frame(now) {
            const t = now - start;
            const idle = 0.9 * (1 - Math.exp(-t / 1100));
            const target = done && t >= MIN_MS ? 1 : Math.min(0.94, Math.max(idle, real * 0.94));
            shown += (target - shown) * (done ? 0.22 : 0.12);
            if (target === 1 && shown > 0.995) shown = 1;
            fill.style.width = (shown * 100).toFixed(1) + "%";
            pct.textContent = Math.floor(shown * 100) + "%";
            step.textContent = !done && t > 8000
                ? "Big files can take a little longer…"
                : copy.steps[Math.min(copy.steps.length - 1, Math.floor(shown * copy.steps.length))];
            if (shown >= 1) {
                el.classList.add("is-done");
                step.textContent = "Done";
                setTimeout(resolveFinish, 320);
                return;
            }
            raf = requestAnimationFrame(frame);
        }
        raf = requestAnimationFrame(frame);

        return {
            setProgress(p) { real = Math.max(real, Math.min(1, p)); },
            async finish() {
                done = true;
                await finished;
                cancelAnimationFrame(raf);
                el.hidden = true;
                scanning = false;
            },
            cancel() {
                cancelAnimationFrame(raf);
                el.hidden = true;
                scanning = false;
            },
        };
    }

    /* ------------------------------------------------------------------ API */
    async function postJson(url, body) {
        let res;
        try {
            res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        } catch (err) {
            throw new Error("The scanning engine isn't responding. Close and reopen the app.");
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.error) throw new Error(data.error || "Something went wrong. Please try again.");
        return data;
    }

    function uploadApk(file, onProgress) {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open("POST", "/analyze-apk");
            xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total * 0.6);
            xhr.onload = () => {
                let data = {};
                try { data = JSON.parse(xhr.responseText); } catch (e) { /* not JSON */ }
                if (xhr.status >= 200 && xhr.status < 300 && data.success !== false) resolve(data);
                else reject(new Error(data.error || "This file couldn't be scanned."));
            };
            xhr.onerror = () => reject(new Error("The scanning engine isn't responding. Close and reopen the app."));
            const form = new FormData();
            form.append("file", file, file.name);
            xhr.send(form);
        });
    }

    async function runCheck(kind, request, toEntry) {
        const scan = startScan(kind);
        try {
            const data = await request(scan);
            await scan.finish();
            const entry = Object.assign({ id: Date.now(), type: kind, time: Date.now() }, toEntry(data));
            saveEntry(entry);
            openResult(entry);
        } catch (err) {
            scan.cancel();
            toast(err.message || "Something went wrong.", true);
        }
    }

    msgBtn.addEventListener("click", () => {
        const text = msgInput.value.trim();
        if (!text) return;
        runCheck("message", () => postJson("/analyze-message", { message: text }), (data) => ({
            title: text.replace(/\s+/g, " ").slice(0, 90),
            input: text,
            level: data.overall_risk_level,
            score: data.overall_risk_score,
            data,
        }));
    });

    linkBtn.addEventListener("click", () => {
        const url = linkInput.value.trim();
        if (!url) return;
        if (/\s/.test(url)) { toast("Enter just one link, without spaces.", true); return; }
        runCheck("link", () => postJson("/analyze-url", { url }), (data) => ({
            title: data.url || url,
            input: url,
            level: data.risk_level,
            score: data.risk_score,
            data,
        }));
    });
    linkInput.addEventListener("keydown", (e) => { if (e.key === "Enter" && !linkBtn.disabled) linkBtn.click(); });

    apkBtn.addEventListener("click", () => {
        if (!apkFile) return;
        const file = apkFile;
        runCheck("apk", (scan) => uploadApk(file, (p) => scan.setProgress(p)), (data) => {
            const meta = data.metadata || {};
            // Keep history small: the full permission list is only kept for the result on screen.
            return {
                title: meta.app_name || file.name,
                input: file.name,
                level: data.risk_level,
                score: data.risk_score,
                data,
            };
        });
    });

    /* ------------------------------------------------------------------ history */
    const HISTORY_KEY = "scamshield.history.v1";
    const STATS_KEY = "scamshield.stats.v1";
    const loadJson = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } };

    function saveEntry(entry) {
        const list = loadJson(HISTORY_KEY, []);
        list.unshift(entry);
        try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 25))); } catch (e) { /* storage full */ }
        const stats = loadJson(STATS_KEY, { total: 0, risky: 0 });
        stats.total += 1;
        if (levelKey(entry.level) !== "low") stats.risky += 1;
        localStorage.setItem(STATS_KEY, JSON.stringify(stats));
        renderHistory();
    }

    function timeAgo(ts) {
        const s = Math.round((Date.now() - ts) / 1000);
        if (s < 60) return "Just now";
        const m = Math.round(s / 60);
        if (m < 60) return `${m} min ago`;
        const h = Math.round(m / 60);
        if (h < 24) return `${h} h ago`;
        const d = Math.round(h / 24);
        return d === 1 ? "Yesterday" : new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short" });
    }

    const TYPE_NAME = { message: "Message", link: "Link", apk: "App" };
    const LEVEL_NAME = { low: "Low risk", medium: "Medium risk", high: "High risk" };

    function renderHistory() {
        const list = loadJson(HISTORY_KEY, []);
        const stats = loadJson(STATS_KEY, { total: 0, risky: 0 });
        $("#stat-total").textContent = stats.total;
        $("#stat-risky").textContent = stats.risky;
        const ul = $("#history");
        ul.innerHTML = list.slice(0, 8).map((e, i) => {
            const lk = levelKey(e.level);
            return `<li><button class="history-item ripple" data-index="${i}">
                <span class="history-icon">${ICONS[e.type] || ICONS.shield}</span>
                <span class="history-text"><strong>${escapeHtml(e.title)}</strong><small>${e.auto ? `${escapeHtml(e.source || "SMS")} from ${escapeHtml(e.sender)}<span class="tag-auto">Auto</span>` : TYPE_NAME[e.type] || ""} · ${timeAgo(e.time)}</small></span>
                <span class="pill pill--${lk}">${LEVEL_NAME[lk]}</span></button></li>`;
        }).join("");
        $("#history-empty").hidden = list.length > 0;
        $("#clear-history").hidden = list.length === 0;
    }
    $("#history").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-index]");
        if (!btn) return;
        const entry = loadJson(HISTORY_KEY, [])[Number(btn.dataset.index)];
        if (entry) openResult(entry);
    });
    $("#clear-history").addEventListener("click", () => {
        localStorage.removeItem(HISTORY_KEY);
        localStorage.removeItem(STATS_KEY);
        renderHistory();
        toast("History cleared");
    });

    /* ------------------------------------------------------------------ result screen */
    const VERDICT = {
        message: {
            low: ["Looks safe", "No known scam signs found. Still be careful with unexpected requests."],
            medium: ["Be careful", "This message has some warning signs."],
            high: ["Likely a scam", "Strong scam signs found. Don't reply, click or pay."],
        },
        link: {
            low: ["Looks safe", "No warning signs found in this link."],
            medium: ["Be careful", "This link has some warning signs."],
            high: ["Dangerous link", "This link shows strong signs of a scam site. Don't open it."],
        },
        apk: {
            low: ["Low risk app", "No dangerous permissions found."],
            medium: ["Be careful", "This app asks for some sensitive permissions."],
            high: ["Risky app", "This app asks for dangerous permissions. Don't install it unless you fully trust the source."],
        },
    };
    const ADVICE = {
        message: {
            low: ["Verify the sender if the message is unexpected.", "Never share OTPs, PINs or passwords. No bank will ask for them."],
            medium: ["Don't click links in the message. Open the official app or website yourself.", "Call the company on the number from its official website, not the one in the message.", "Never share OTPs, PINs or passwords."],
            high: ["Don't reply, click any link, or pay anything.", "Block the sender and delete the message.", "If you already shared details, call your bank right away and report it at cybercrime.gov.in or 1930 (India)."],
        },
        link: {
            low: ["Check that the address is spelled exactly right before you log in.", "When in doubt, type the website address yourself."],
            medium: ["Don't enter passwords, card numbers or OTPs on this site.", "Open the official app or type the real address instead."],
            high: ["Don't open this link.", "If you already entered details, change your password and contact your bank."],
        },
        apk: {
            low: ["Only install apps from sources you trust, ideally the Play Store."],
            medium: ["Only install it if you trust where it came from.", "After installing, check its permissions in Settings > Apps."],
            high: ["Don't install this app unless you are sure it's genuine.", "Banks and delivery companies never send apps over SMS or WhatsApp.", "If it's already installed, uninstall it and change your banking passwords."],
        },
    };

    const shortPerm = (p) => String(p || "").replace(/^android\.permission\./, "").replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());

    function finding(icon, title, detail, extraClass, pill) {
        return `<li class="finding ${extraClass || ""}"><span class="finding-icon">${icon}</span>
            <span class="finding-text"><strong>${title}</strong>${detail ? `<small>${detail}</small>` : ""}</span>${pill || ""}</li>`;
    }
    function indicatorItems(indicators, cls) {
        return (indicators || []).map((ind) => {
            const [label, icon] = labelFor(ind.category);
            const val = ind.matched_phrase || ind.matched_value;
            return finding(icon, label, val ? `Found: <q>${escapeHtml(val)}</q>` : "", cls);
        }).join("");
    }

    function buildResult(entry) {
        const lk = levelKey(entry.level);
        const d = entry.data || {};
        const score = Math.max(0, Math.min(100, Number(entry.score) || 0));
        const [title, sub] = VERDICT[entry.type][lk];
        const color = { low: "#22c55e", medium: "#f59e0b", high: "#ef4444" }[lk];
        const C = 2 * Math.PI * 54;

        let html = `<div class="verdict verdict--${lk}">
            <div class="gauge"><svg viewBox="0 0 132 132"><circle class="track" cx="66" cy="66" r="54"/>
                <circle class="value" cx="66" cy="66" r="54" stroke="${color}" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-offset="${C * (1 - score / 100)}"/></svg>
                <span class="gauge-num"><strong>${score}</strong><small>Risk score</small></span></div>
            <p class="verdict-title">${title}</p><p class="verdict-sub">${sub}</p>
            <span class="pill pill--${lk}">${LEVEL_NAME[lk]}</span></div>`;

        if (entry.type === "message") {
            const heading = entry.auto ? `${escapeHtml(entry.source || "SMS")} from ${escapeHtml(entry.sender)}` : "You checked";
            html += `<p class="section-title">${heading}</p><div class="subject">${escapeHtml(entry.input)}</div>`;
            const items = indicatorItems((d.message_analysis || {}).detected_indicators, lk === "high" ? "" : "finding--medium");
            const links = (d.url_analysis || []).map((u) => {
                const ulk = levelKey(u.risk_level);
                const reasons = (u.detected_indicators || []).map((i) => labelFor(i.category)[0]).join(" · ") || "No warning signs";
                return finding(ICONS.link, escapeHtml(u.url), escapeHtml(reasons), ulk === "low" ? "finding--ok" : ulk === "medium" ? "finding--medium" : "", `<span class="pill pill--${ulk}">${ulk}</span>`);
            }).join("");
            html += `<p class="section-title">What we found</p><ul class="findings">${items || finding(ICONS.check, "No scam phrases found", "The text doesn't match known scam patterns.", "finding--ok")}</ul>`;
            if (links) html += `<p class="section-title">Links in the message</p><ul class="findings">${links}</ul>`;
        } else if (entry.type === "link") {
            html += `<p class="section-title">You checked</p><div class="subject">${escapeHtml(d.url || entry.input)}</div>`;
            const items = indicatorItems(d.detected_indicators, lk === "high" ? "" : "finding--medium");
            html += `<p class="section-title">What we found</p><ul class="findings">${items || finding(ICONS.check, "No warning signs", "The link doesn't match known scam patterns.", "finding--ok")}</ul>`;
        } else {
            const m = d.metadata || {};
            html += `<p class="section-title">App details</p><dl class="kv">
                <dt>Name</dt><dd>${escapeHtml(m.app_name || "Unknown")}</dd>
                <dt>Package</dt><dd>${escapeHtml(m.package_name || "Unknown")}</dd>
                <dt>Version</dt><dd>${escapeHtml(m.version_name || "?")}${m.version_code ? ` (${escapeHtml(m.version_code)})` : ""}</dd>
                <dt>File</dt><dd>${escapeHtml(entry.input)}</dd></dl>`;
            const perms = (d.suspicious_permissions || []).map((p) => finding(ICONS.key, escapeHtml(shortPerm(p.permission)), escapeHtml(p.reason), lk === "high" ? "" : "finding--medium")).join("");
            const combos = (d.combination_matches || []).map((c) => finding(ICONS.layers, escapeHtml(c.reason), escapeHtml((c.permissions || []).map(shortPerm).join(" + ")), lk === "high" ? "" : "finding--medium")).join("");
            html += `<p class="section-title">Sensitive permissions</p><ul class="findings">${perms || finding(ICONS.check, "None found", "The app doesn't ask for permissions known to be abused.", "finding--ok")}</ul>`;
            if (combos) html += `<p class="section-title">Risky combinations</p><ul class="findings">${combos}</ul>`;
            const all = m.permissions || [];
            if (all.length) html += `<p class="section-title">All permissions</p><details class="perms"><summary>${all.length} permissions</summary><ul>${all.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul></details>`;
        }

        html += `<p class="section-title">What to do</p><div class="advice"><ul>${ADVICE[entry.type][lk].map((a) => `<li>${a}</li>`).join("")}</ul></div>`;
        return html;
    }

    const resultEl = $("#result");
    let resultEntry = null;
    function openResult(entry) {
        resultEntry = entry;
        $("#result-heading").textContent = entry.auto ? `${entry.source || "SMS"} check` : { message: "Message result", link: "Link result", apk: "App scan result" }[entry.type];
        const body = $("#result-body");
        body.innerHTML = buildResult(entry);
        body.scrollTop = 0;
        resultEl.classList.remove("is-closing");
        resultEl.hidden = false;
        history.pushState({ view: currentTab, overlay: "result" }, "");
        requestAnimationFrame(() => requestAnimationFrame(() => {
            const v = $(".gauge .value", body);
            if (v) v.style.strokeDashoffset = v.dataset.offset;
        }));
    }
    function hideResult() {
        if (resultEl.hidden || resultEl.classList.contains("is-closing")) return;
        resultEl.classList.add("is-closing");
        setTimeout(() => { resultEl.hidden = true; resultEl.classList.remove("is-closing"); }, 210);
    }
    $("#result-close").addEventListener("click", () => history.back());
    $("#result-done").addEventListener("click", () => history.back());
    $("#result-again").addEventListener("click", () => {
        const type = resultEntry && resultEntry.type;
        backThen(() => {
            if (type === "message") { msgInput.value = ""; syncInputs(); goTab("message"); }
            else if (type === "link") { linkInput.value = ""; syncInputs(); goTab("link"); }
            else { resetApk(); goTab("apk"); }
        });
    });

    /* ------------------------------------------------------------------ team */
    const memberModal = $("#member-modal");
    $$("[data-member]").forEach((btn) => btn.addEventListener("click", () => {
        const li = btn.closest("li");
        $("#member-avatar").innerHTML = $(".avatar", btn).innerHTML;
        $("#member-name").textContent = $(".member-text strong", btn).textContent;
        $("#member-role").textContent = $(".member-text small", btn).textContent;
        $("#member-desc").textContent = $("template", li).innerHTML.trim().replace(/&amp;/g, "&");
        memberModal.classList.remove("is-closing");
        memberModal.hidden = false;
        history.pushState({ view: currentTab, overlay: "member" }, "");
    }));
    function hideMember() {
        if (memberModal.hidden || memberModal.classList.contains("is-closing")) return;
        memberModal.classList.add("is-closing");
        setTimeout(() => { memberModal.hidden = true; memberModal.classList.remove("is-closing"); }, 200);
    }
    $$("[data-close-modal]").forEach((el) => el.addEventListener("click", () => history.back()));

    /* ------------------------------------------------------------------ text shared from other apps */
    window.onSharedText = function () {
        const text = android && android.takeSharedText ? (android.takeSharedText() || "").trim() : "";
        if (!text) return;
        if (/^(https?:\/\/|www\.)\S+$/i.test(text)) {
            linkInput.value = text;
            syncInputs();
            goTab("link");
        } else {
            msgInput.value = text.slice(0, 5000);
            syncInputs();
            goTab("message");
        }
        toast("Shared text added. Tap Check when ready.");
    };

    /* ------------------------------------------------------------------ automatic SMS and WhatsApp checks
       The Android side checks messages from unsaved numbers in the background and queues
       the results; here they are moved into Recent checks. */
    const smsCard = $("#sms-card");
    const smsSwitch = $("#sms-switch");
    let smsBusy = false;

    window.onSmsState = function (state) {
        smsBusy = false;
        smsSwitch.disabled = false;
        const on = !!state.enabled;
        smsSwitch.setAttribute("aria-checked", on ? "true" : "false");
        smsCard.classList.toggle("is-on", on);
        $("#sms-sub").textContent = on
            ? "On · checking texts from numbers not in your contacts"
            : "Checks texts from numbers not in your contacts";
        const waOn = !!(state.whatsapp && state.whatsappAccess);
        const watching = [on && "SMS", waOn && "WhatsApp"].filter(Boolean).join(" and ");
        $("#status-sub").textContent = watching
            ? `Watching ${watching} from unknown numbers. Nothing leaves this device.`
            : "Checks run on your phone. Nothing you scan leaves this device.";
        showWhatsApp(state, waOn);

        let warn = "";
        let fix = false;
        if (state.blocked) {
            warn = "Android blocked SMS access. In Settings, open Permissions > SMS > Allow. If it's greyed out, tap ⋮ > Allow restricted settings first.";
            fix = true;
        } else if (on && !state.contacts) {
            warn = "Contacts access is off, so every number is treated as unknown.";
            fix = true;
        } else if (on && !state.notifications) {
            warn = "Notifications are off. Results will only show up in Recent checks.";
            fix = true;
        }
        $("#sms-warn").hidden = !warn;
        $("#sms-warn-text").textContent = warn;
        $("#sms-fix").hidden = !fix;
    };

    const waCard = $("#wa-card");
    const waSwitch = $("#wa-switch");

    function showWhatsApp(state, on) {
        waSwitch.setAttribute("aria-checked", on ? "true" : "false");
        waCard.classList.toggle("is-on", on);
        $("#wa-sub").textContent = on
            ? "On · checking chats from numbers you haven't saved"
            : "Checks chats from numbers you haven't saved";
        const needsAccess = !!state.whatsapp && !state.whatsappAccess;
        let warn = "";
        if (needsAccess) {
            warn = "Allow ScamShield under Notification access. If it's greyed out, open App info, tap ⋮ > Allow restricted settings, then try again.";
        } else if (on && !state.notifications) {
            warn = "Notifications are off. Results will only show up in Recent checks.";
        }
        $("#wa-warn").hidden = !warn;
        $("#wa-warn-text").textContent = warn;
        $("#wa-access").hidden = !needsAccess;
        $("#wa-info").hidden = !warn;
    }

    waSwitch.addEventListener("click", () => {
        if (!android) return;
        if (waSwitch.getAttribute("aria-checked") === "true") {
            android.disableWhatsAppScan();
            toast("Auto-check WhatsApp is off");
        } else {
            android.enableWhatsAppScan();
        }
    });
    $("#wa-access").addEventListener("click", () => android && android.openNotificationAccessSettings());
    $("#wa-info").addEventListener("click", () => android && android.openAppSettings());

    smsSwitch.addEventListener("click", () => {
        if (smsBusy || !android) return;
        smsBusy = true;
        smsSwitch.disabled = true;
        if (smsSwitch.getAttribute("aria-checked") === "true") {
            android.disableSmsScan();
            toast("Auto-check SMS is off");
        } else {
            android.enableSmsScan();
        }
    });
    $("#sms-fix").addEventListener("click", () => android && android.openAppSettings());

    window.onAutoScans = function () {
        if (!android || !android.takeAutoScans) return;
        let fresh = [];
        try { fresh = JSON.parse(android.takeAutoScans() || "[]"); } catch (e) { fresh = []; }
        const known = new Set(loadJson(HISTORY_KEY, []).map((e) => e.id));
        fresh.reverse().forEach((entry) => { if (!known.has(entry.id)) saveEntry(entry); });   // oldest first

        const openId = android.takeOpenScanId ? android.takeOpenScanId() : "";
        if (openId) {
            const entry = loadJson(HISTORY_KEY, []).find((e) => String(e.id) === openId);
            if (entry) {
                if (!resultEl.hidden) history.back();
                setTimeout(() => openResult(entry), resultEl.hidden ? 0 : 260);
                return;
            }
        }
        if (fresh.length === 1) {
            const e = fresh[0];
            toast(`${e.source || "SMS"} from ${e.sender} checked: ${LEVEL_NAME[levelKey(e.level)]}`, levelKey(e.level) === "high");
        } else if (fresh.length > 1) {
            toast(`${fresh.length} new messages checked. See Recent checks.`);
        }
    };

    if (android && android.getSmsState) {
        smsCard.hidden = false;
        waCard.hidden = !android.enableWhatsAppScan;
        try { window.onSmsState(JSON.parse(android.getSmsState())); } catch (e) { /* bridge not ready */ }
    }

    syncInputs();
    renderHistory();
    window.onSharedText();
    window.onAutoScans();
})();
