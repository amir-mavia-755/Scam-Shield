// ScamShield — interactive layer (background scam feed, reticle cursor,
// text decode, scroll-lit manifesto, tilt/spotlight cards, scanning state).
// Purely presentational: it never touches the scanner logic in script.js.

(function () {
    "use strict";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const pointer = { x: -9999, y: -9999, active: false };

    window.addEventListener("pointermove", function (e) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
    }, { passive: true });
    document.addEventListener("pointerleave", function () {
        pointer.active = false;
        pointer.x = pointer.y = -9999;
    });

    // =========================================================
    // 1. Scam feed — scam bait (fake alerts, phishing links, OTP
    //    requests, hooks) drifts up behind the page. The pointer and
    //    a sweeping scan line flag it as SCAM, then BLOCKED.
    // =========================================================
    const ThreatGrid = (function () {
        const canvas = document.getElementById("threat-grid");
        if (!canvas || !canvas.getContext) return { setMood: function () {} };

        const ctx = canvas.getContext("2d");
        const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';
        const SCAN_RADIUS = 110;
        const FLAG_MS = 1500;
        const MOODS = {
            calm: [56, 189, 248],
            high: [248, 113, 113],
            medium: [251, 191, 36],
            low: [74, 222, 128],
        };
        const BAIT = {
            phrase: [
                "URGENT: account suspended",
                "Verify your KYC now",
                "Share your OTP to continue",
                "You've WON ₹10,00,000!",
                "Your parcel is on hold",
                "Final notice: pay now",
                "Update your PAN details",
                "Claim your free gift",
                "Your card has been blocked",
                "Act within 24 hours",
                "Confirm your UPI PIN",
                "Refund pending: click here",
                "Congratulations, winner!",
                "Lottery prize unclaimed",
                "Work from home: ₹5000/day",
                "Electricity cut tonight",
            ],
            link: [
                "http://secure-bank-login.co",
                "bit.ly/claim-n0w",
                "paypa1.com/verify",
                "http://192.168.4.20/login",
                "amaz0n-gift.xyz",
                "kyc-update.online",
                "netbanking-help.top",
                "tinyurl.com/prize-77",
            ],
            symbol: ["OTP", "****", "₹", "$", "@", "!!", "PIN", "CVV"],
        };

        let tokens = [];
        let rings = [];
        let width = 0;
        let height = 0;
        let mood = MOODS.calm;
        let moodUntil = 0;
        let sweepY = -200;
        let gridLayer = null;
        let lastNow = 0;

        function pick(list) {
            return list[(Math.random() * list.length) | 0];
        }

        function makeToken(y) {
            const roll = Math.random();
            const kind = roll < 0.45 ? "phrase" : roll < 0.75 ? "link" : roll < 0.9 ? "symbol" : "hook";
            const size = kind === "symbol" ? 15 + Math.random() * 6 : kind === "hook" ? 18 + Math.random() * 8 : 11 + Math.random() * 2.5;
            const text = kind === "hook" ? "" : pick(BAIT[kind]);
            ctx.font = `${kind === "symbol" ? 600 : 400} ${size}px ${MONO}`;
            const w = kind === "hook" ? size * 0.7 : ctx.measureText(text).width;
            return {
                kind: kind,
                text: text,
                size: size,
                w: w,
                x: Math.random() * Math.max(1, width - w),
                y: y,
                speed: 7 + Math.random() * 13,
                sway: 6 + Math.random() * 10,
                phase: Math.random() * Math.PI * 2,
                alpha: 0.08 + Math.random() * 0.08,
                flagged: 0,
            };
        }

        function buildGrid(dpr) {
            gridLayer = document.createElement("canvas");
            gridLayer.width = width * dpr;
            gridLayer.height = height * dpr;
            const g = gridLayer.getContext("2d");
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            g.fillStyle = "rgba(56, 189, 248, 0.07)";
            for (let y = 14; y < height; y += 28) {
                for (let x = 14; x < width; x += 28) {
                    g.fillRect(x, y, 1.5, 1.5);
                }
            }
        }

        function resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            canvas.style.width = width + "px";
            canvas.style.height = height + "px";
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            buildGrid(dpr);

            const count = Math.max(12, Math.min(34, Math.round((width * height) / 42000)));
            tokens = [];
            for (let i = 0; i < count; i++) tokens.push(makeToken(Math.random() * height));
            rings = [];
            if (reduceMotion) draw(performance.now());
        }

        function drawHook(t, color, alpha) {
            const s = t.size;
            const cx = t.x + s * 0.35;
            const top = t.y - s;
            ctx.strokeStyle = `rgba(${color}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.6;
            ctx.lineCap = "round";
            ctx.beginPath();
            // fishing line + shank
            ctx.moveTo(cx, top - s * 1.6);
            ctx.lineTo(cx, top + s * 0.55);
            // bend
            ctx.arc(cx - s * 0.28, top + s * 0.55, s * 0.28, 0, Math.PI, false);
            // point + barb
            ctx.lineTo(cx - s * 0.56, top + s * 0.3);
            ctx.lineTo(cx - s * 0.38, top + s * 0.42);
            ctx.stroke();
        }

        function drawTag(label, x, y, rgb, alpha) {
            ctx.font = `600 9px ${MONO}`;
            const w = ctx.measureText(label).width + 8;
            ctx.fillStyle = `rgba(${rgb}, ${(alpha * 0.9).toFixed(3)})`;
            ctx.fillRect(x, y - 11, w, 12);
            ctx.fillStyle = `rgba(4, 10, 22, ${alpha.toFixed(3)})`;
            ctx.fillText(label, x + 4, y - 2);
        }

        function draw(now) {
            const dt = lastNow ? Math.min(64, now - lastNow) / 1000 : 0;
            lastNow = now;
            ctx.clearRect(0, 0, width, height);
            if (gridLayer) ctx.drawImage(gridLayer, 0, 0, width, height);

            const tint = (now < moodUntil ? mood : MOODS.calm).join(", ");
            const RED = "248, 113, 113";
            const GREEN = "74, 222, 128";

            // Scan line sweeping down the screen
            sweepY += 140 * dt;
            if (sweepY > height + 300) sweepY = -300;
            const grad = ctx.createLinearGradient(0, sweepY - 60, 0, sweepY + 2);
            grad.addColorStop(0, `rgba(${tint}, 0)`);
            grad.addColorStop(1, `rgba(${tint}, 0.05)`);
            ctx.fillStyle = grad;
            ctx.fillRect(0, sweepY - 60, width, 62);
            ctx.fillStyle = `rgba(${tint}, 0.18)`;
            ctx.fillRect(0, sweepY, width, 1);

            ctx.textBaseline = "alphabetic";
            for (let i = 0; i < tokens.length; i++) {
                const t = tokens[i];
                t.y -= t.speed * dt;
                const sx = Math.sin(now / 1800 + t.phase) * t.sway;
                const x = t.x + sx;
                const cy = t.y - t.size * 0.35;

                if (!t.flagged) {
                    const d = Math.hypot(x + t.w / 2 - pointer.x, cy - pointer.y);
                    const swept = Math.abs(cy - sweepY) < 3 && Math.random() < 0.08;
                    if (d < SCAN_RADIUS || swept) {
                        t.flagged = now;
                        rings.push({ x: x + t.w / 2, y: cy, born: now });
                    }
                }

                let rgb = tint;
                let alpha = t.alpha;
                let k = 0;
                if (t.flagged) {
                    k = (now - t.flagged) / FLAG_MS;
                    if (k >= 1) {
                        tokens[i] = makeToken(height + 20 + Math.random() * 80);
                        continue;
                    }
                    const caught = k < 0.4;
                    rgb = caught ? RED : GREEN;
                    alpha = caught ? 0.85 : 0.75 * (1 - (k - 0.4) / 0.6);
                } else if (t.y < -40) {
                    tokens[i] = makeToken(height + 20 + Math.random() * 80);
                    continue;
                }

                if (t.kind === "hook") {
                    drawHook({ x: x, y: t.y, size: t.size }, rgb, alpha);
                } else {
                    ctx.font = `${t.kind === "symbol" ? 600 : 400} ${t.size}px ${MONO}`;
                    ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
                    ctx.fillText(t.text, x, t.y);
                    if (t.kind === "link") {
                        ctx.fillRect(x, t.y + 3, t.w, 1);
                    }
                }

                if (t.flagged) {
                    const pad = 5;
                    const top = t.kind === "hook" ? t.y - t.size * 2.6 : t.y - t.size - 1;
                    const h = t.kind === "hook" ? t.size * 2.8 : t.size + 8;
                    const left = x - pad;
                    const w = t.w + pad * 2;
                    // corner brackets
                    ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
                    ctx.lineWidth = 1.2;
                    const c = 6;
                    ctx.beginPath();
                    ctx.moveTo(left, top + c); ctx.lineTo(left, top); ctx.lineTo(left + c, top);
                    ctx.moveTo(left + w - c, top); ctx.lineTo(left + w, top); ctx.lineTo(left + w, top + c);
                    ctx.moveTo(left, top + h - c); ctx.lineTo(left, top + h); ctx.lineTo(left + c, top + h);
                    ctx.moveTo(left + w - c, top + h); ctx.lineTo(left + w, top + h); ctx.lineTo(left + w, top + h - c);
                    ctx.stroke();
                    if (k >= 0.4 && t.kind !== "hook") {
                        // strike-through once blocked
                        const prog = Math.min(1, (k - 0.4) / 0.2);
                        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
                        ctx.fillRect(x, t.y - t.size * 0.32, t.w * prog, 1.5);
                    }
                    drawTag(k < 0.4 ? "SCAM" : "BLOCKED", left, top - 3, rgb, alpha);
                }
            }

            // Pulse rings where bait was caught
            for (let i = rings.length - 1; i >= 0; i--) {
                const ring = rings[i];
                const k = (now - ring.born) / 700;
                if (k >= 1) { rings.splice(i, 1); continue; }
                ctx.strokeStyle = `rgba(248, 113, 113, ${(0.6 * (1 - k)).toFixed(3)})`;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(ring.x, ring.y, 8 + k * 40, 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        function loop(now) {
            if (!document.hidden) draw(now);
            else lastNow = 0;
            requestAnimationFrame(loop);
        }

        window.addEventListener("resize", resize);
        resize();
        if (!reduceMotion) requestAnimationFrame(loop);
        // Re-measure once the web font has loaded so widths are right.
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);

        return {
            setMood: function (level) {
                mood = MOODS[level] || MOODS.calm;
                moodUntil = performance.now() + 2600;
                if (reduceMotion) draw(performance.now());
            },
        };
    })();

    // =========================================================
    // 2. Reticle cursor (desktop, motion allowed)
    // =========================================================
    (function () {
        const reticle = document.querySelector(".reticle");
        if (!reticle || !finePointer || reduceMotion) return;

        const label = reticle.querySelector(".reticle-label");
        const HOVER = "a, button, [role='button'], [data-cursor], label[for]";
        const TEXT = "input, textarea, select";
        // The dot sits exactly on the pointer; only the corner brackets trail a touch.
        let bx = -100, by = -100, lastT = 0;

        document.body.classList.add("has-reticle");

        window.addEventListener("pointermove", function (e) {
            reticle.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
        }, { passive: true });

        function tick(now) {
            const dt = lastT ? Math.min(64, now - lastT) : 16.7;
            lastT = now;
            const k = 1 - Math.pow(1 - 0.5, dt / 16.7);
            bx += (pointer.x - bx) * k;
            by += (pointer.y - by) * k;
            reticle.style.setProperty("--lag-x", (bx - pointer.x).toFixed(1) + "px");
            reticle.style.setProperty("--lag-y", (by - pointer.y).toFixed(1) + "px");
            requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);

        document.addEventListener("pointerover", function (e) {
            const target = e.target;
            const inText = target.closest(TEXT);
            const hit = !inText && target.closest(HOVER);
            reticle.classList.toggle("is-hidden", Boolean(inText));
            reticle.classList.toggle("is-hover", Boolean(hit));
            const text = hit && hit.getAttribute("data-cursor");
            label.textContent = text || "";
            reticle.classList.toggle("has-label", Boolean(text));
        });
        document.addEventListener("pointerdown", function () { reticle.classList.add("is-down"); });
        document.addEventListener("pointerup", function () { reticle.classList.remove("is-down"); });
        document.addEventListener("pointerleave", function () { reticle.classList.add("is-hidden"); });
        document.addEventListener("pointerenter", function () { reticle.classList.remove("is-hidden"); });
    })();

    // =========================================================
    // 3. Decode effect for headings with [data-scramble]
    // =========================================================
    function scramble(el) {
        if (reduceMotion || el.dataset.scrambled) return;
        el.dataset.scrambled = "1";
        const GLYPHS = "01<>/#$%&*▓▒░{}";
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) {
            if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode);
        }
        const finals = nodes.map(function (n) { return n.nodeValue; });
        const total = finals.join("").length;
        if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", el.textContent.trim());
        const start = performance.now();
        const DURATION = 1100;

        function frame(now) {
            const progress = Math.min(1, (now - start) / DURATION);
            const resolved = Math.floor(progress * total);
            let index = 0;
            nodes.forEach(function (node, i) {
                const text = finals[i];
                let out = "";
                for (let j = 0; j < text.length; j++, index++) {
                    const ch = text[j];
                    out += index < resolved || ch === " " ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
                }
                node.nodeValue = out;
            });
            if (progress < 1) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }
    document.querySelectorAll("[data-scramble]").forEach(scramble);

    // =========================================================
    // 4. Scroll-lit manifesto: words light up as you scroll
    // =========================================================
    const litBlocks = [];
    document.querySelectorAll("[data-light-words]").forEach(function (block) {
        const lines = block.querySelectorAll(".manifesto-line");
        const words = [];
        lines.forEach(function (line) {
            const parts = line.textContent.trim().split(/\s+/);
            line.textContent = "";
            parts.forEach(function (word, i) {
                const span = document.createElement("span");
                span.className = "lit-word";
                span.textContent = word;
                line.appendChild(span);
                if (i < parts.length - 1) line.appendChild(document.createTextNode(" "));
                words.push(span);
            });
        });
        litBlocks.push({ block: block, words: words });
    });

    function updateLitWords() {
        const vh = window.innerHeight;
        litBlocks.forEach(function (item) {
            const rect = item.block.getBoundingClientRect();
            if (!rect.height) return;
            const progress = reduceMotion ? 1 : (vh * 0.82 - rect.top) / (rect.height + vh * 0.15);
            const count = Math.round(Math.max(0, Math.min(1, progress)) * item.words.length);
            item.words.forEach(function (w, i) { w.classList.toggle("is-lit", i < count); });
        });
    }
    let litQueued = false;
    window.addEventListener("scroll", function () {
        if (litQueued) return;
        litQueued = true;
        requestAnimationFrame(function () { litQueued = false; updateLitWords(); });
    }, { passive: true });
    window.addEventListener("resize", updateLitWords);

    // =========================================================
    // 5. Reveal-on-scroll for [data-reveal]
    // =========================================================
    const revealTargets = document.querySelectorAll("[data-reveal]");
    if ("IntersectionObserver" in window && !reduceMotion) {
        const io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15 });
        revealTargets.forEach(function (el) { io.observe(el); });
    } else {
        revealTargets.forEach(function (el) { el.classList.add("is-visible"); });
    }

    // =========================================================
    // 6. Spotlight + tilt cards, parallax hero, magnetic buttons
    // =========================================================
    if (finePointer && !reduceMotion) {
        document.querySelectorAll("[data-tilt]").forEach(function (card) {
            card.addEventListener("pointermove", function (e) {
                const rect = card.getBoundingClientRect();
                const px = (e.clientX - rect.left) / rect.width;
                const py = (e.clientY - rect.top) / rect.height;
                card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
                card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
                card.style.setProperty("--rx", ((0.5 - py) * 8).toFixed(2) + "deg");
                card.style.setProperty("--ry", ((px - 0.5) * 10).toFixed(2) + "deg");
            });
            card.addEventListener("pointerleave", function () {
                card.style.setProperty("--rx", "0deg");
                card.style.setProperty("--ry", "0deg");
            });
        });

        const heroVisual = document.querySelector("[data-parallax]");
        if (heroVisual) {
            let hx = 0, hy = 0;
            (function follow() {
                const tx = pointer.active ? (pointer.x / window.innerWidth - 0.5) : 0;
                const ty = pointer.active ? (pointer.y / window.innerHeight - 0.5) : 0;
                hx += (tx - hx) * 0.06;
                hy += (ty - hy) * 0.06;
                heroVisual.style.setProperty("--px", hx.toFixed(4));
                heroVisual.style.setProperty("--py", hy.toFixed(4));
                requestAnimationFrame(follow);
            })();
        }

        document.querySelectorAll(".btn-primary, [data-magnetic]").forEach(function (btn) {
            btn.addEventListener("pointermove", function (e) {
                const rect = btn.getBoundingClientRect();
                const dx = e.clientX - (rect.left + rect.width / 2);
                const dy = e.clientY - (rect.top + rect.height / 2);
                btn.style.translate = `${(dx * 0.18).toFixed(1)}px ${(dy * 0.28).toFixed(1)}px`;
            });
            btn.addEventListener("pointerleave", function () { btn.style.translate = ""; });
        });
    }

    // =========================================================
    // 7. Scanning state + verdict tint, by watching result areas
    // =========================================================
    document.querySelectorAll(".result-area").forEach(function (area) {
        const panel = area.closest(".panel-card");
        const observer = new MutationObserver(function () {
            const loading = Boolean(area.querySelector(".loading-card"));
            if (panel) panel.classList.toggle("is-scanning", loading);
            if (loading) return;
            const badge = area.querySelector(".risk-badge");
            if (!badge) return;
            if (badge.classList.contains("risk-high")) ThreatGrid.setMood("high");
            else if (badge.classList.contains("risk-medium")) ThreatGrid.setMood("medium");
            else ThreatGrid.setMood("low");
        });
        observer.observe(area, { childList: true, subtree: true });
    });

    updateLitWords();
})();
