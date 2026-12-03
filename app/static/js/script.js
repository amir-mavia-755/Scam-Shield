// ScamShield — Interactive navigation, transitions, and scanner integrations

document.addEventListener("DOMContentLoaded", function () {
    // =========================================================
    // 1. Navigation & View Switching
    // =========================================================
    const VIEW_HASH_MAP = {
        home: "#home",
        message: "#message-check",
        url: "#url-check",
        apk: "#apk-check",
        about: "#about",
    };

    const HASH_VIEW_MAP = {
        "#home": "home",
        "#message-check": "message",
        "#url-check": "url",
        "#apk-check": "apk",
        "#about": "about",
        "#awareness": "about",
    };

    const EXAMPLE_MESSAGES = {
        bank: "URGENT: Your bank account will be blocked today. Act immediately and verify your card details at http://192.168.1.10/verify",
        kyc: "Dear customer, your KYC verification is pending. Share your OTP immediately to avoid account suspension via http://bit.ly/kyc-update",
        lottery: "Congratulations! You won a cash prize of Rs 50,000. Pay processing fee now to claim prize at http://paypal-claim-prize.example.com",
        job: "Part-time remote job offer! Earn daily income instantly. Message HR now and send your password and bank details to activate your profile.",
    };

    const MAX_APK_BYTES = 100 * 1024 * 1024;
    const GAUGE_RADIUS = 46;
    const GAUGE_CIRCUMFERENCE = 2 * Math.PI * GAUGE_RADIUS;

    const views = document.querySelectorAll(".app-view[data-view]");
    const navLinks = document.querySelectorAll(".nav-link[data-target]");
    const viewTriggers = document.querySelectorAll("[data-target]");
    const navToggle = document.getElementById("nav-toggle");
    const navMenu = document.getElementById("primary-nav");

    function closeMobileNav() {
        if (navMenu && navToggle) {
            navMenu.classList.remove("is-open");
            navToggle.setAttribute("aria-expanded", "false");
        }
    }

    function switchView(viewName, updateHash = true) {
        const targetView = document.querySelector(`.app-view[data-view="${viewName}"]`);
        if (!targetView) return;

        views.forEach(function (view) {
            const isTarget = view === targetView;
            view.classList.toggle("is-active", isTarget);
            view.hidden = !isTarget;
        });

        navLinks.forEach(function (link) {
            const isTarget = link.getAttribute("data-target") === viewName;
            link.classList.toggle("is-active", isTarget);
            if (isTarget) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        closeMobileNav();

        if (updateHash && VIEW_HASH_MAP[viewName]) {
            const nextHash = VIEW_HASH_MAP[viewName];
            if (window.location.hash !== nextHash) {
                history.pushState(null, "", nextHash);
            }
        }

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    viewTriggers.forEach(function (trigger) {
        trigger.addEventListener("click", function (event) {
            const target = trigger.getAttribute("data-target");
            if (!target) return;
            event.preventDefault();
            switchView(target, true);
        });
    });

    if (navToggle && navMenu) {
        navToggle.addEventListener("click", function () {
            const isOpen = navMenu.classList.toggle("is-open");
            navToggle.setAttribute("aria-expanded", String(isOpen));
        });
    }

    function syncViewFromHash() {
        const mapped = HASH_VIEW_MAP[window.location.hash] || "home";
        switchView(mapped, false);
    }

    window.addEventListener("hashchange", syncViewFromHash);
    syncViewFromHash();

    // =========================================================
    // 2. Shared UI Component Helpers
    // =========================================================
    function getRiskClass(riskLevel) {
        const normalized = String(riskLevel || "").toLowerCase();
        if (normalized === "high") return "risk-high";
        if (normalized === "medium") return "risk-medium";
        return "risk-low";
    }

    function getRiskDescription(riskLevel, itemNoun) {
        const normalized = String(riskLevel || "").toLowerCase();
        if (normalized === "high") {
            return `This ${itemNoun} shows multiple scam indicators and may be harmful.`;
        }
        if (normalized === "medium") {
            return `This ${itemNoun} contains suspicious patterns that warrant caution.`;
        }
        return `No major warning signs were triggered, though verification is still advised.`;
    }

    function createSvgElement(tag, attrs) {
        const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
        Object.keys(attrs).forEach(function (key) {
            node.setAttribute(key, String(attrs[key]));
        });
        return node;
    }

    function createLoadingCard(label) {
        const card = document.createElement("div");
        card.className = "loading-card";

        const spinner = document.createElement("span");
        spinner.className = "spinner";
        spinner.setAttribute("aria-hidden", "true");

        const text = document.createElement("span");
        text.textContent = label;

        card.appendChild(spinner);
        card.appendChild(text);
        return card;
    }

    function createErrorBanner(message) {
        const banner = document.createElement("div");
        banner.className = "error-banner";
        banner.textContent = message;
        return banner;
    }

    function createRiskBadge(riskLevel) {
        const badge = document.createElement("span");
        badge.className = "risk-badge " + getRiskClass(riskLevel);
        badge.textContent = riskLevel || "Low";
        return badge;
    }

    function createRiskGauge(score, riskLevel) {
        const clampedScore = Math.max(0, Math.min(100, Number(score) || 0));
        const offset = GAUGE_CIRCUMFERENCE * (1 - clampedScore / 100);
        const riskClass = getRiskClass(riskLevel);

        const wrap = document.createElement("div");
        wrap.className = "risk-gauge";

        const svg = createSvgElement("svg", { viewBox: "0 0 112 112", "aria-hidden": "true" });
        svg.appendChild(createSvgElement("circle", {
            class: "risk-gauge-track",
            cx: 56,
            cy: 56,
            r: GAUGE_RADIUS,
        }));
        svg.appendChild(createSvgElement("circle", {
            class: "risk-gauge-fill " + riskClass,
            cx: 56,
            cy: 56,
            r: GAUGE_RADIUS,
            "stroke-dasharray": GAUGE_CIRCUMFERENCE.toFixed(2),
            "stroke-dashoffset": offset.toFixed(2),
        }));

        const center = document.createElement("div");
        center.className = "risk-gauge-center";

        const scoreEl = document.createElement("span");
        scoreEl.className = "risk-gauge-score";
        scoreEl.textContent = clampedScore + "/100";

        const labelEl = document.createElement("span");
        labelEl.className = "risk-gauge-label";
        labelEl.textContent = "Risk Score";

        center.appendChild(scoreEl);
        center.appendChild(labelEl);
        wrap.appendChild(svg);
        wrap.appendChild(center);
        return wrap;
    }

    function createShieldEmblem(riskLevel) {
        const emblem = document.createElement("div");
        emblem.className = "result-shield-emblem " + getRiskClass(riskLevel);
        emblem.setAttribute("aria-hidden", "true");

        const svg = createSvgElement("svg", {
            width: 28,
            height: 28,
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            "stroke-width": 2,
            "stroke-linejoin": "round",
        });
        svg.appendChild(createSvgElement("path", {
            d: "M12 3L4 6.5V12.5C4 17.5 7.4 22 12 23.2C16.6 22 20 17.5 20 12.5V6.5L12 3Z",
        }));
        svg.appendChild(createSvgElement("path", {
            d: getRiskClass(riskLevel) === "risk-low"
                ? "M9.5 12.5L11.3 14.3L15 10.6"
                : "M12 8.5V13M12 16.5H12.01",
            "stroke-linecap": "round",
        }));

        emblem.appendChild(svg);
        return emblem;
    }

    function createSummaryCard(score, riskLevel, itemNoun) {
        const card = document.createElement("div");
        card.className = "result-card result-summary-card";

        const main = document.createElement("div");
        main.className = "result-summary-main";
        main.appendChild(createRiskGauge(score, riskLevel));

        const info = document.createElement("div");
        const row = document.createElement("div");
        row.className = "risk-level-row";

        const heading = document.createElement("h3");
        heading.className = "risk-level-heading";
        heading.textContent = "Risk Level:";

        row.appendChild(heading);
        row.appendChild(createRiskBadge(riskLevel));

        const desc = document.createElement("p");
        desc.className = "result-summary-text";
        desc.textContent = getRiskDescription(riskLevel, itemNoun);

        info.appendChild(row);
        info.appendChild(desc);
        main.appendChild(info);

        card.appendChild(main);
        card.appendChild(createShieldEmblem(riskLevel));
        return card;
    }

    function createSafetyBanner(text) {
        const banner = document.createElement("div");
        banner.className = "safety-banner";

        const svg = createSvgElement("svg", {
            width: 22,
            height: 22,
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            "stroke-width": 2,
            "stroke-linejoin": "round",
            "aria-hidden": "true",
        });
        svg.appendChild(createSvgElement("path", {
            d: "M12 3L4 6.5V12.5C4 17.5 7.4 22 12 23.2C16.6 22 20 17.5 20 12.5V6.5L12 3Z",
        }));
        svg.appendChild(createSvgElement("path", {
            d: "M9.5 12.5L11.3 14.3L15 10.6",
            "stroke-linecap": "round",
        }));

        const content = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = "Safety Advice";
        const body = document.createElement("p");
        body.textContent = text;

        content.appendChild(title);
        content.appendChild(body);
        banner.appendChild(svg);
        banner.appendChild(content);
        return banner;
    }

    function createIndicatorChips(indicators, emptyMessage) {
        if (!indicators || indicators.length === 0) {
            const none = document.createElement("p");
            none.className = "empty-note";
            none.textContent = emptyMessage;
            return none;
        }

        const list = document.createElement("div");
        list.className = "chip-list";

        indicators.forEach(function (indicator) {
            const chip = document.createElement("span");
            chip.className = "indicator-chip";

            const cat = document.createElement("strong");
            cat.textContent = indicator.category;

            const matched =
                indicator.matched_phrase ||
                indicator.matched_value ||
                "Detected";

            chip.appendChild(cat);
            chip.appendChild(document.createTextNode(": " + matched));
            list.appendChild(chip);
        });

        return list;
    }

    function formatBytes(bytes) {
        if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
        if (bytes < 1024) return bytes + " B";
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
        return (bytes / (1024 * 1024)).toFixed(2) + " MB";
    }

    async function parseJsonSafe(response) {
        try {
            return await response.json();
        } catch (_error) {
            return null;
        }
    }

    // =========================================================
    // 3. Message Checker (/analyze-message)
    // =========================================================
    const messageForm = document.getElementById("message-form");
    const messageInput = document.getElementById("message-input");
    const messageClear = document.getElementById("message-clear");
    const characterCount = document.getElementById("character-count");
    const messageResult = document.getElementById("message-result");
    const exampleButtons = document.querySelectorAll("[data-example-key]");

    function updateMessageCounter() {
        if (!messageInput || !characterCount) return;
        const length = messageInput.value.length;
        characterCount.textContent = length + " / 5000 characters";
        characterCount.classList.toggle("is-near-limit", length >= 4500);
    }

    if (messageInput) {
        messageInput.addEventListener("input", updateMessageCounter);
        updateMessageCounter();
    }

    exampleButtons.forEach(function (btn) {
        btn.addEventListener("click", function () {
            if (!messageInput) return;
            const key = btn.getAttribute("data-example-key");
            if (!EXAMPLE_MESSAGES[key]) return;
            messageInput.value = EXAMPLE_MESSAGES[key];
            updateMessageCounter();
            messageInput.focus();
        });
    });

    if (messageClear && messageInput && messageResult) {
        messageClear.addEventListener("click", function () {
            messageInput.value = "";
            updateMessageCounter();
            messageResult.replaceChildren();
            messageInput.focus();
        });
    }

    if (messageForm && messageInput && messageResult) {
        messageForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const message = messageInput.value.trim();
            messageResult.replaceChildren();

            if (!message) {
                messageResult.appendChild(createErrorBanner("Please enter a message to analyze."));
                return;
            }

            if (message.length > 5000) {
                messageResult.appendChild(createErrorBanner("Message must be 5000 characters or fewer."));
                return;
            }

            const messageButton = document.getElementById("message-submit");
            messageButton.disabled = true;
            messageButton.textContent = "Analyzing...";
            messageResult.appendChild(createLoadingCard("Analyzing message and extracted URLs..."));

            try {
                const response = await fetch("/analyze-message", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ message: message }),
                });

                const result = await parseJsonSafe(response);
                messageResult.replaceChildren();

                if (!response.ok || !result) {
                    messageResult.appendChild(
                        createErrorBanner((result && result.error) || "Unable to analyze this message.")
                    );
                    return;
                }

                // 1. Summary card with gauge
                messageResult.appendChild(
                    createSummaryCard(result.overall_risk_score, result.overall_risk_level, "message")
                );

                // 2. Detected warning indicators
                const indicatorsCard = document.createElement("div");
                indicatorsCard.className = "result-card";
                const signsHeading = document.createElement("h4");
                signsHeading.textContent = "Detected Warning Indicators";
                indicatorsCard.appendChild(signsHeading);
                indicatorsCard.appendChild(
                    createIndicatorChips(result.combined_indicators, "No known suspicious indicators detected.")
                );
                messageResult.appendChild(indicatorsCard);

                // 3. Extracted URLs + Individual URL Analysis
                const splitGrid = document.createElement("div");
                splitGrid.className = "result-two-col";

                const extractedCard = document.createElement("div");
                extractedCard.className = "result-card";
                const extractedHeading = document.createElement("h4");
                extractedHeading.textContent = "Extracted URLs";
                extractedCard.appendChild(extractedHeading);

                const extractedUrls = result.extracted_urls || [];
                if (extractedUrls.length > 0) {
                    const pillWrap = document.createElement("div");
                    pillWrap.className = "chip-list";
                    extractedUrls.forEach(function (url) {
                        const pill = document.createElement("span");
                        pill.className = "url-pill";
                        pill.textContent = url;
                        pillWrap.appendChild(pill);
                    });
                    extractedCard.appendChild(pillWrap);
                } else {
                    const none = document.createElement("p");
                    none.className = "empty-note";
                    none.textContent = "No URLs found in this message.";
                    extractedCard.appendChild(none);
                }

                const urlAnalysisCard = document.createElement("div");
                urlAnalysisCard.className = "result-card";
                const analysisHeading = document.createElement("h4");
                analysisHeading.textContent = "Individual URL Analysis";
                urlAnalysisCard.appendChild(analysisHeading);

                const urlAnalyses = result.url_analysis || [];
                if (urlAnalyses.length > 0) {
                    urlAnalyses.forEach(function (urlResult) {
                        const subcard = document.createElement("div");
                        subcard.className = "url-subcard";

                        const urlTitle = document.createElement("p");
                        urlTitle.className = "url-subcard-title";
                        urlTitle.textContent = urlResult.url;
                        subcard.appendChild(urlTitle);

                        const meta = document.createElement("div");
                        meta.className = "url-subcard-meta";
                        meta.appendChild(document.createTextNode("Risk: " + urlResult.risk_score + " / 100 | Level: "));
                        meta.appendChild(createRiskBadge(urlResult.risk_level));
                        subcard.appendChild(meta);

                        subcard.appendChild(
                            createIndicatorChips(
                                urlResult.detected_indicators,
                                "No known suspicious URL indicators detected."
                            )
                        );
                        urlAnalysisCard.appendChild(subcard);
                    });
                } else {
                    const none = document.createElement("p");
                    none.className = "empty-note";
                    none.textContent = "No individual URLs to analyze.";
                    urlAnalysisCard.appendChild(none);
                }

                splitGrid.appendChild(extractedCard);
                splitGrid.appendChild(urlAnalysisCard);
                messageResult.appendChild(splitGrid);

                // 4. Safety advice
                messageResult.appendChild(
                    createSafetyBanner(
                        "Risk scores are indicators, not guarantees. Stay cautious and verify the sender before taking action."
                    )
                );
            } catch (error) {
                messageResult.replaceChildren();
                messageResult.appendChild(
                    createErrorBanner("Could not connect to the server. Please try again.")
                );
                console.error(error);
            } finally {
                messageButton.disabled = false;
                messageButton.textContent = "Analyze Message";
            }
        });
    }

    // =========================================================
    // 4. URL Checker (/analyze-url) — Preserved Multi-URL Support
    // =========================================================
    const urlForm = document.getElementById("url-form");
    const urlInput = document.getElementById("url-input");
    const urlClear = document.getElementById("url-clear");
    const urlResult = document.getElementById("url-result");

    if (urlClear && urlInput && urlResult) {
        urlClear.addEventListener("click", function () {
            urlInput.value = "";
            urlResult.replaceChildren();
            urlInput.focus();
        });
    }

    if (urlForm && urlInput && urlResult) {
        urlForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const urls = urlInput.value
                .split(/\r?\n/)
                .map(function (url) {
                    return url.trim();
                })
                .filter(function (url) {
                    return url.length > 0;
                });

            urlResult.replaceChildren();

            if (urls.length === 0) {
                urlResult.appendChild(createErrorBanner("Please enter at least one URL."));
                return;
            }

            const checkButton = document.getElementById("url-submit");
            checkButton.disabled = true;
            checkButton.textContent = "Analyzing...";

            try {
                for (const url of urls) {
                    const card = document.createElement("div");
                    card.className = "result-card";
                    card.appendChild(createLoadingCard("Checking " + url + "..."));
                    urlResult.appendChild(card);

                    try {
                        const response = await fetch("/analyze-url", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ url: url }),
                        });

                        const result = await parseJsonSafe(response);
                        card.replaceChildren();

                        const heading = document.createElement("h3");
                        heading.textContent = "URL: " + url;
                        card.appendChild(heading);

                        if (!response.ok || !result) {
                            card.appendChild(
                                createErrorBanner((result && result.error) || "Unable to check this URL.")
                            );
                            continue;
                        }

                        const meta = document.createElement("div");
                        meta.className = "url-subcard-meta";
                        meta.appendChild(document.createTextNode("Risk Score: " + result.risk_score + " / 100 | Risk Level: "));
                        meta.appendChild(createRiskBadge(result.risk_level));
                        card.appendChild(meta);

                        if (result.message) {
                            const statusMsg = document.createElement("p");
                            statusMsg.className = "result-summary-text";
                            statusMsg.style.marginBottom = "12px";
                            statusMsg.textContent = result.message;
                            card.appendChild(statusMsg);
                        }

                        const warningHeading = document.createElement("h4");
                        warningHeading.textContent = "Detected Warning Indicators";
                        card.appendChild(warningHeading);

                        card.appendChild(
                            createIndicatorChips(
                                result.detected_indicators,
                                "No known suspicious URL indicators detected."
                            )
                        );
                    } catch (error) {
                        card.replaceChildren();
                        card.appendChild(
                            createErrorBanner("Could not analyze " + url + ". Please try again.")
                        );
                        console.error(error);
                    }
                }

                urlResult.appendChild(
                    createSafetyBanner(
                        "Risk scores are indicators, not guarantees. Verify the website before sharing personal information."
                    )
                );
            } finally {
                checkButton.disabled = false;
                checkButton.textContent = "Analyze URL";
            }
        });
    }

    // =========================================================
    // 5. APK Checker (/analyze-apk)
    // =========================================================
    const apkForm = document.getElementById("apk-form");
    const apkDropzone = document.getElementById("apk-dropzone");
    const apkFileInput = document.getElementById("apk-file-input");
    const apkFileInfo = document.getElementById("apk-file-info");
    const apkFileName = document.getElementById("apk-file-name");
    const apkFileSize = document.getElementById("apk-file-size");
    const apkRemoveBtn = document.getElementById("apk-remove-file");
    const apkClearBtn = document.getElementById("apk-clear");
    const apkResult = document.getElementById("apk-result");

    let selectedApkFile = null;

    function setSelectedApk(file) {
        if (!apkResult) return;
        apkResult.replaceChildren();

        if (!file) {
            selectedApkFile = null;
            if (apkFileInput) apkFileInput.value = "";
            if (apkFileInfo) apkFileInfo.hidden = true;
            return;
        }

        if (!file.name.toLowerCase().endsWith(".apk")) {
            selectedApkFile = null;
            if (apkFileInput) apkFileInput.value = "";
            if (apkFileInfo) apkFileInfo.hidden = true;
            apkResult.appendChild(createErrorBanner("Please select a valid .apk file."));
            return;
        }

        if (file.size > MAX_APK_BYTES) {
            selectedApkFile = null;
            if (apkFileInput) apkFileInput.value = "";
            if (apkFileInfo) apkFileInfo.hidden = true;
            apkResult.appendChild(createErrorBanner("APK file exceeds the 100 MB size limit."));
            return;
        }

        selectedApkFile = file;
        if (apkFileName) apkFileName.textContent = file.name;
        if (apkFileSize) apkFileSize.textContent = formatBytes(file.size);
        if (apkFileInfo) apkFileInfo.hidden = false;
    }

    if (apkDropzone && apkFileInput) {
        apkDropzone.addEventListener("click", function () {
            apkFileInput.click();
        });

        apkDropzone.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                apkFileInput.click();
            }
        });

        apkDropzone.addEventListener("dragover", function (event) {
            event.preventDefault();
            apkDropzone.classList.add("is-dragover");
        });

        apkDropzone.addEventListener("dragleave", function () {
            apkDropzone.classList.remove("is-dragover");
        });

        apkDropzone.addEventListener("drop", function (event) {
            event.preventDefault();
            apkDropzone.classList.remove("is-dragover");
            const files = event.dataTransfer && event.dataTransfer.files;
            if (files && files.length > 0) {
                setSelectedApk(files[0]);
            }
        });

        apkFileInput.addEventListener("change", function () {
            if (apkFileInput.files && apkFileInput.files.length > 0) {
                setSelectedApk(apkFileInput.files[0]);
            }
        });
    }

    if (apkRemoveBtn) {
        apkRemoveBtn.addEventListener("click", function () {
            setSelectedApk(null);
        });
    }

    if (apkClearBtn) {
        apkClearBtn.addEventListener("click", function () {
            setSelectedApk(null);
        });
    }

    if (apkForm && apkResult) {
        apkForm.addEventListener("submit", async function (event) {
            event.preventDefault();
            apkResult.replaceChildren();

            if (!selectedApkFile) {
                apkResult.appendChild(createErrorBanner("Please select or drop an APK file to scan."));
                return;
            }

            const scanButton = document.getElementById("apk-submit");
            scanButton.disabled = true;
            scanButton.textContent = "Scanning...";
            apkResult.appendChild(createLoadingCard("Performing static APK inspection..."));

            try {
                const formData = new FormData();
                formData.append("file", selectedApkFile);

                const response = await fetch("/analyze-apk", {
                    method: "POST",
                    body: formData,
                });

                const result = await parseJsonSafe(response);
                apkResult.replaceChildren();

                if (!response.ok || !result || result.success === false) {
                    const fallbackError =
                        response.status === 404
                            ? "The /analyze-apk backend route is not available on this server."
                            : "Unable to analyze this APK file.";
                    apkResult.appendChild(
                        createErrorBanner((result && result.error) || fallbackError)
                    );
                    return;
                }

                // 1. Summary card with gauge
                apkResult.appendChild(
                    createSummaryCard(result.risk_score, result.risk_level, "APK file")
                );

                // 2. App metadata
                const meta = result.metadata || {};
                const metaCard = document.createElement("div");
                metaCard.className = "result-card";
                const metaHeading = document.createElement("h4");
                metaHeading.textContent = "APK Metadata";
                metaCard.appendChild(metaHeading);

                const metaGrid = document.createElement("div");
                metaGrid.className = "metadata-grid";
                const metaFields = [
                    ["App Name", meta.app_name || "Unknown"],
                    ["Package Name", meta.package_name || "Unknown"],
                    ["Version", [meta.version_name, meta.version_code].filter(Boolean).join(" (Code ") + (meta.version_code ? ")" : "") || "Unknown"],
                    ["Declared Permissions", String((meta.permissions || []).length)],
                ];

                metaFields.forEach(function (pair) {
                    const item = document.createElement("div");
                    item.className = "metadata-item";

                    const label = document.createElement("span");
                    label.className = "metadata-label";
                    label.textContent = pair[0];

                    const val = document.createElement("span");
                    val.className = "metadata-value";
                    val.textContent = pair[1] || "Unknown";

                    item.appendChild(label);
                    item.appendChild(val);
                    metaGrid.appendChild(item);
                });

                metaCard.appendChild(metaGrid);
                apkResult.appendChild(metaCard);

                // 3. Suspicious Permissions & Combination Matches
                const splitGrid = document.createElement("div");
                splitGrid.className = "result-two-col";

                const permCard = document.createElement("div");
                permCard.className = "result-card";
                const permHeading = document.createElement("h4");
                permHeading.textContent = "Suspicious Permissions";
                permCard.appendChild(permHeading);

                const suspiciousPerms = result.suspicious_permissions || [];
                if (suspiciousPerms.length > 0) {
                    const list = document.createElement("ul");
                    list.className = "detail-list";
                    suspiciousPerms.forEach(function (entry) {
                        const li = document.createElement("li");
                        li.className = "detail-list-item";
                        const title = document.createElement("strong");
                        title.textContent = entry.permission;
                        const reason = document.createElement("p");
                        reason.textContent = entry.reason;
                        li.appendChild(title);
                        li.appendChild(reason);
                        list.appendChild(li);
                    });
                    permCard.appendChild(list);
                } else {
                    const none = document.createElement("p");
                    none.className = "empty-note";
                    none.textContent = "No high-risk permissions detected.";
                    permCard.appendChild(none);
                }

                const comboCard = document.createElement("div");
                comboCard.className = "result-card";
                const comboHeading = document.createElement("h4");
                comboHeading.textContent = "Permission Combination Alerts";
                comboCard.appendChild(comboHeading);

                const combos = result.combination_matches || [];
                if (combos.length > 0) {
                    const list = document.createElement("ul");
                    list.className = "detail-list";
                    combos.forEach(function (match) {
                        const li = document.createElement("li");
                        li.className = "detail-list-item";
                        const title = document.createElement("strong");
                        title.textContent = "+" + match.bonus + " Risk Bonus: " + (match.permissions || []).join(" + ");
                        const reason = document.createElement("p");
                        reason.textContent = match.reason;
                        li.appendChild(title);
                        li.appendChild(reason);
                        list.appendChild(li);
                    });
                    comboCard.appendChild(list);
                } else {
                    const none = document.createElement("p");
                    none.className = "empty-note";
                    none.textContent = "No risky permission combinations matched.";
                    comboCard.appendChild(none);
                }

                splitGrid.appendChild(permCard);
                splitGrid.appendChild(comboCard);
                apkResult.appendChild(splitGrid);

                // 4. Safety advice
                apkResult.appendChild(
                    createSafetyBanner(
                        "APK results are based on static permission analysis only and do not guarantee an app is safe or malicious. Install apps only from trusted official stores."
                    )
                );
            } catch (error) {
                apkResult.replaceChildren();
                apkResult.appendChild(
                    createErrorBanner("Could not connect to the server. Please try again.")
                );
                console.error(error);
            } finally {
                scanButton.disabled = false;
                scanButton.textContent = "Scan APK";
            }
        });
    }
});
