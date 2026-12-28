/* Valve — app logic.
   The model writes: the two-sentence explanation per part, the distractors for one question,
   and the four quiz descriptions. Parts, materials and facts are fixed in data.js. */
(function () {
    "use strict";

    var ENDPOINT = "https://gen.pollinations.ai/v1/chat/completions";
    var MODEL = "openai/gpt-5.4-nano";
    var IMAGE_MODEL = "black-forest-labs/flux.1-schnell";
    var LS_SEEN = "valve:v1:seen";
    var LS_BEST = "valve:v1:best";

    var ITEMS = window.VALVE_ITEMS || [];
    var DRAW = window.VALVE_DRAW;

    function $(id) { return document.getElementById(id); }
    function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function AppError(m) { this.name = "AppError"; this.message = m; }
    AppError.prototype = Object.create(Error.prototype);

    var state = {
        key: null,
        itemId: null,
        item: null,
        opened: [],
        seenParts: {},
        roundCost: 0,
        costs: [],
        quiz: null,
        answers: []
    };

    /* ============================== storage ============================== */
    function loadJson(k, d) { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (e) { return d; } }
    function saveJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
    var seenStore = loadJson(LS_SEEN, {});
    function markSeen(itemId, partId) {
        if (!seenStore[itemId]) seenStore[itemId] = {};
        if (seenStore[itemId][partId]) return;
        seenStore[itemId][partId] = 1;
        saveJson(LS_SEEN, seenStore);
    }
    function seenCount(itemId) {
        var row = seenStore[itemId] || {};
        return Object.keys(row).length;
    }

    function toast(msg) {
        var t = $("toast");
        t.textContent = msg;
        t.classList.add("show");
        clearTimeout(toast._t);
        toast._t = setTimeout(function () { t.classList.remove("show"); }, 2200);
    }

    /* ============================== connection ============================== */
    var connectEl = $("connect");
    function readKey() {
        var k = null;
        try { k = connectEl && connectEl.apiKey ? String(connectEl.apiKey) : null; } catch (e) { k = null; }
        if (k !== state.key) {
            state.key = k;
            $("connDot").classList.toggle("on", Boolean(k));
            $("pickHint").hidden = Boolean(k);
            renderGrid();
        }
    }
    if (connectEl) connectEl.addEventListener("change", readKey);
    setInterval(readKey, 700);

    /* ============================== model calls ============================== */
    async function call(messages, opt) {
        var lastErr = null;
        for (var attempt = 0; attempt < 3; attempt++) {
            var res;
            try {
                res = await fetch(ENDPOINT, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: "Bearer " + state.key },
                    body: JSON.stringify({ model: MODEL, temperature: opt.temperature, max_tokens: opt.maxTokens, seed: opt.seed, messages: messages })
                });
            } catch (e) {
                lastErr = e;
                await sleep(700 * (attempt + 1));
                continue;
            }
            if (res.status === 401 || res.status === 403) {
                throw new AppError("Your Pollinations connection was rejected or expired. Reconnect in the top right, then try again.");
            }
            if (res.status === 402) {
                throw new AppError("Your Pollinations balance could not cover this call. Top up or reconnect your account, then try again.");
            }
            if (res.status === 429) {
                throw new AppError("Pollinations is rate-limiting this connection right now (too many requests). Wait a few seconds, then try again.");
            }
            if (!res.ok) {
                lastErr = new Error("HTTP " + res.status);
                await sleep(700 * (attempt + 1));
                continue;
            }
            var data = await res.json().catch(function () { return null; });
            var raw = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
            if (Array.isArray(raw)) raw = raw.map(function (p) { return typeof p === "string" ? p : (p && p.text) || ""; }).join("");
            var used = data && data.usage ? data.usage : null;
            if (used && (used.prompt_tokens || used.completion_tokens)) {
                var c = (used.prompt_tokens || 0) * 0.00000015 + (used.completion_tokens || 0) * 0.0000009375;
                state.roundCost += c;
                state.costs.push(c);
            }
            if (typeof raw === "string" && raw.trim()) return raw;
            lastErr = new Error("empty reply");
            await sleep(500);
        }
        throw new AppError("Pollinations did not answer just now. Check your connection and try again.");
    }

    function grabJson(text) {
        var s = String(text || "").trim().replace(/^```[a-z]*\s*/i, "").replace(/```\s*$/i, "").trim();
        var a = s.indexOf("{"), b = s.lastIndexOf("}");
        if (a < 0 || b < a) throw new Error("no json");
        var raw = s.slice(a, b + 1);
        try { return JSON.parse(raw); } catch (e) { /* repair below */ }
        try { return JSON.parse(raw.replace(/,\s*([}\]])/g, "$1")); } catch (e) { /* give up */ }
        throw new Error("bad json");
    }

    async function jsonCall(messages, opt, validate) {
        for (var attempt = 0; attempt < 3; attempt++) {
            var raw = await call(messages, { seed: (opt.seed || 7) + attempt, temperature: opt.temperature, maxTokens: opt.maxTokens });
            var obj;
            try { obj = grabJson(raw); } catch (e) { continue; }
            var ok = validate(obj);
            if (ok) return ok;
        }
        throw new AppError("The model answered in an unexpected shape. Please try again.");
    }

    function seedOf(str) {
        var h = 2166136261;
        for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
        return Math.abs(h) % 1000000;
    }

    /* ============================== views ============================== */
    function show(name) {
        ["pick", "open", "load", "quiz", "result"].forEach(function (v) { $("view-" + v).hidden = v !== name; });
        window.scrollTo({ top: 0, behavior: "auto" });
    }

    /* ============================== pick ============================== */
    function heroArt() {
        var it = ITEMS[0];
        var host = $("heroArt");
        if (!it || !host) return;
        host.innerHTML = DRAW(it.id, it.parts[0].id);
    }

    function renderGrid() {
        var host = $("itemGrid");
        if (!host) return;
        host.innerHTML = "";
        ITEMS.forEach(function (it) {
            var best = loadJson(LS_BEST, {})[it.id];
            var seen = seenCount(it.id);
            var b = document.createElement("button");
            b.type = "button";
            b.className = "card";
            b.innerHTML = '<div class="card-art">' + DRAW(it.id, it.parts[0].id) + "</div>" +
                "<h3>" + esc(it.name) + "</h3><p>" + esc(it.tagline) + "</p>" +
                '<div class="meta"><span class="tag">' + it.parts.length + " parts</span>" +
                "<span class='tag'>3 layers</span>" +
                (seen ? "<span class='tag' style='color:var(--mint);border-color:rgba(126,224,178,.45)'>" + seen + " read</span>" : "") +
                (best != null ? "<span class='tag' style='color:var(--sand);border-color:rgba(255,217,160,.4)'>quiz " + best + "/" + it.parts.length + "</span>" : "") +
                "</div>";
            b.addEventListener("click", function () {
                if (!state.key) { toast("Connect Pollinations first — top right."); return; }
                startItem(it.id);
            });
            host.appendChild(b);
        });
    }

    /* ============================== open view ============================== */
    var LAYER_NAMES = [
        { t: "What you see", s: "The parts that touch the outside world" },
        { t: "How it moves", s: "The pieces that turn a small action into a bigger one" },
        { t: "The smallest pieces", s: "Bits you only find once the thing is really open" }
    ];

    function startItem(id) {
        var it = ITEMS.filter(function (x) { return x.id === id; })[0];
        if (!it) return;
        state.item = it;
        state.itemId = id;
        state.opened = [];
        state.costs = [];
        state.roundCost = 0;
        $("openKicker").textContent = "SPECIMEN · " + it.parts.length + " PARTS";
        $("openTitle").textContent = it.name;
        $("openBlurb").textContent = it.blurb;
        renderLayers();
        updateMeter();
        show("open");
    }

    function renderLayers() {
        var host = $("layers");
        host.innerHTML = "";
        [0, 1, 2].forEach(function (ln) {
            var parts = state.item.parts.filter(function (p) { return p.layer === ln; });
            if (!parts.length) return;
            var isOpen = state.opened.indexOf(ln) >= 0;
            var locked = ln > 0 && state.opened.indexOf(ln - 1) < 0;
            var readInLayer = parts.filter(function (p) { return (seenStore[state.itemId] || {})[p.id]; }).length;

            var box = document.createElement("div");
            box.className = "layer" + (isOpen ? " open" : "");
            box.setAttribute("data-locked", locked ? "1" : "0");

            var head = document.createElement("button");
            head.type = "button";
            head.className = "layer-head";
            head.innerHTML = '<span class="layer-no">L' + ln + "</span>" +
                '<span><span class="layer-name">' + esc(LAYER_NAMES[ln].t) + "</span>" +
                '<span class="layer-sub">' + esc(LAYER_NAMES[ln].s) + "</span></span>" +
                '<span class="layer-count">' + readInLayer + "/" + parts.length + " read</span>" +
                '<span class="layer-chev">›</span>';
            head.addEventListener("click", function () {
                if (locked) {
                    toast("Open layer " + (ln - 1) + " first — the parts inside need something to sit in.");
                    return;
                }
                var i = state.opened.indexOf(ln);
                if (i >= 0) state.opened.splice(i, 1); else state.opened.push(ln);
                renderLayers();
                updateMeter();
            });
            box.appendChild(head);

            if (isOpen) {
                var grid = document.createElement("div");
                grid.className = "parts";
                parts.forEach(function (p, i) {
                    var b = document.createElement("button");
                    b.type = "button";
                    b.className = "part";
                    b.style.animationDelay = (i * 45) + "ms";
                    b.setAttribute("data-seen", (seenStore[state.itemId] || {})[p.id] ? "1" : "0");
                    b.innerHTML = '<div class="part-art">' + DRAW(state.itemId, p.id) + "</div>" +
                        '<span class="part-name">' + esc(p.name) + "</span>" +
                        '<span class="part-hint">' + ((seenStore[state.itemId] || {})[p.id] ? "READ · OPEN AGAIN" : "CLICK TO OPEN") + "</span>";
                    b.addEventListener("click", function () { openPart(p); });
                    grid.appendChild(b);
                });
                box.appendChild(grid);
            }
            host.appendChild(box);
        });
    }

    function updateMeter() {
        var total = state.item.parts.length;
        var seen = seenCount(state.itemId);
        var pct = Math.round((seen / total) * 100);
        var ring = $("meterRing");
        ring.style.setProperty("--p", String(pct));
        $("meterNum").textContent = pct + "%";
        $("quizBtn").disabled = seen < total;
        $("quizBtn").textContent = seen < total ? "Read every part first (" + seen + "/" + total + ")" : "Reassemble quiz →";
    }

    /* ============================== part sheet ============================== */
    var sheetBusy = false;

    function openPart(p) {
        if (sheetBusy) return;
        state._part = p;
        $("sheetPaintBox").hidden = true;
        $("sheetImg").hidden = true;
        $("sheetImg").removeAttribute("data-part-id");
        $("sheetPaint").disabled = false;
        $("sheetPaint").textContent = "Paint it with the model";
        $("sheetArt").innerHTML = DRAW(state.itemId, p.id);
        $("sheetLayer").textContent = "LAYER " + p.layer + (p.opens ? " · OPENS INTO MORE" : "");
        $("sheetName").textContent = p.name;
        $("sheetRole").textContent = p.role;
        $("sheetMat").textContent = p.material;
        $("sheetFact").textContent = p.fact;
        $("sheetQ").hidden = true;
        $("sheetFb").hidden = true;
        $("sheetOpts").innerHTML = "";
        var ex = $("sheetExplain");
        ex.textContent = "Writing the explanation…";
        ex.className = "sheet-explain loading";
        $("sheetDone").disabled = true;
        $("sheet").hidden = false;

        var others = state.item.parts.filter(function (x) { return x.id !== p.id; });
        var seed = seedOf(state.itemId + ":" + p.id);

        Promise.all([
            explainPart(p, seed).catch(function (e) { return { error: e }; }),
            questionFor(p, others, seed + 13).catch(function (e) { return { error: e }; })
        ]).then(function (out) {
            var exo = out[0], q = out[1];
            if (exo.error) {
                ex.className = "sheet-explain";
                ex.textContent = p.role + " — " + p.fact;
                toast(exo.error.message || "Explanation failed; showing the fixed text.");
            } else {
                ex.className = "sheet-explain";
                ex.textContent = exo;
            }
            if (!q.error && q.options && q.options.length === 4) renderQuestion(p, q);
            markSeen(state.itemId, p.id);
            $("sheetDone").disabled = false;
            renderLayers();
            updateMeter();
        });
    }

    function explainPart(p, seed) {
        var sys = "You explain single parts of everyday objects to a curious adult. Use only the facts you are given; " +
            "never invent a part, a material or a measurement. Two sentences, at most 45 words total, plain English, no lists, " +
            "no headings, no praise. Explain what the part does to the other parts around it.";
        var user = [
            "OBJECT: " + state.item.name,
            "PART: " + p.name,
            "WHAT IT IS FOR: " + p.role,
            "MATERIAL: " + p.material,
            "KNOWN FACT: " + p.fact,
            "Write two sentences explaining this part using only the above."
        ].join("\n");
        return call([{ role: "system", content: sys }, { role: "user", content: user }], { seed: seed, temperature: 0.5, maxTokens: 160 })
            .then(function (txt) {
                var t = String(txt).replace(/\s+/g, " ").trim();
                if (t.length > 420) t = t.slice(0, 410).replace(/[,;:\s]\S*$/, "") + ".";
                return t;
            });
    }

    function questionFor(p, others, seed) {
        var want = Math.min(3, others.length);
        var sys = "You write one multiple-choice question for a reader who just learned about a single part of an object. " +
            "The question asks WHICH PART is being described. The correct option must describe the real part accurately using " +
            "only the facts given. The three wrong options must each accurately describe a DIFFERENT real part from the list, " +
            "and must not fit the described part at all. No option may be longer than 18 words. Reply with JSON only.";
        var user = [
            "OBJECT: " + state.item.name,
            "THE PART BEING ASKED ABOUT: " + p.name,
            "WHAT IT IS FOR: " + p.role,
            "OTHER REAL PARTS, each with what it is for:",
            others.map(function (o) { return "- " + o.name + ": " + o.role; }).join("\n"),
            "",
            'Reply ONLY JSON: {"question":"Which part ...?", "right":"<what this part does, 18 words max>", "wrong":["<a different part does this>", ... ' + want + " items]}"
        ].join("\n");
        return jsonCall([{ role: "system", content: sys }, { role: "user", content: user }], { seed: seed, temperature: 0.6, maxTokens: 260 },
            function (o) {
                if (!o || typeof o.question !== "string" || typeof o.right !== "string" || !Array.isArray(o.wrong)) return null;
                var wrong = o.wrong.filter(function (w) { return typeof w === "string" && w.trim() && w.trim() !== o.right.trim(); })
                    .map(function (w) { return w.trim().slice(0, 160); });
                if (wrong.length < 2) return null;
                var q = o.question.replace(/\s+/g, " ").trim().slice(0, 140);
                if (!/\?$/.test(q)) q += "?";
                var opts = [o.right.trim().slice(0, 160)].concat(wrong.slice(0, 3));
                var correctText = opts[0];
                // stable shuffle by seed so the right answer isn't always first
                var order = opts.map(function (v, i) { return { v: v, k: (seed * 31 + i * 17) % 97 }; })
                    .sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.v; });
                return { question: q, options: order, correctText: correctText };
            });
    }

    function renderQuestion(p, q) {
        var box = $("sheetQ"), opts = $("sheetOpts"), fb = $("sheetFb");
        box.hidden = false;
        fb.hidden = true;
        opts.innerHTML = "";
        var old = box.querySelector(".q-text");
        if (old) old.remove();
        var qText = document.createElement("p");
        qText.className = "q-text";
        qText.textContent = q.question;
        opts.parentNode.insertBefore(qText, opts);

        q.options.forEach(function (text) {
            var b = document.createElement("button");
            b.type = "button";
            b.className = "q-opt";
            b.textContent = text;
            b.addEventListener("click", function () {
                var isRight = text === q.correctText;
                Array.prototype.forEach.call(opts.querySelectorAll(".q-opt"), function (el) {
                    el.disabled = true;
                    if (el.textContent === q.correctText) el.classList.add("right");
                });
                if (!isRight) b.classList.add("wrong");
                fb.hidden = false;
                fb.className = "q-feedback " + (isRight ? "ok" : "no");
                fb.textContent = isRight ? "Yes — that is " + p.name + "." : "Not quite. The answer is: " + q.correctText;
            });
            opts.appendChild(b);
        });
    }

    /* ============================== optional illustration ============================== */
    function paintPart(p) {
        var box = $("sheetPaintBox"), img = $("sheetImg"), errBox = $("sheetPaintErr"), btn = $("sheetPaint");
        if (!state.key) { toast("Connect Pollinations first."); return; }
        if (img.dataset.partId === p.id) { box.hidden = false; return; }
        box.hidden = false;
        errBox.hidden = true;
        img.hidden = true;
        btn.disabled = true;
        btn.textContent = "Painting…";
        var prompt = [
            "Technical illustration on a plain dark background: " + p.name + ", the " + p.name + " of a " + state.item.name + ".",
            "It is made of " + p.material + ".",
            "Show it in profile, labelled nothing, no text, no lettering, studio lighting, clean silhouette.",
            "This is a diagram of a real object part, not a fantasy design."
        ].join(" ");
        var url = "https://gen.pollinations.ai/image/" + encodeURIComponent(prompt) +
            "?model=" + encodeURIComponent(IMAGE_MODEL) + "&width=768&height=384&nologo=true&seed=" + seedOf(state.itemId + ":" + p.id);
        var out = new Image();
        out.crossOrigin = "anonymous";
        out.onload = function () {
            img.src = url;
            img.dataset.partId = p.id;
            img.hidden = false;
            btn.disabled = false;
            btn.textContent = "Paint it again";
        };
        out.onerror = function () {
            errBox.hidden = false;
            errBox.textContent = "The image endpoint did not answer. The line drawing above is the reliable view.";
            btn.disabled = false;
            btn.textContent = "Paint it with the model";
        };
        out.src = url;
    }


    function startQuiz() {
        var parts = state.item.parts.slice();
        var seed = seedOf(state.itemId + ":quiz");
        show("load");
        $("loadWhat").textContent = state.item.name;
        $("loadTitle").textContent = "Writing the reassembly test…";
        $("loadSub").textContent = "One call: four descriptions, four real names.";
        $("loadErr").hidden = true;
        $("loadRetry").hidden = true;
        $("loadBar").style.width = "18%";

        buildQuiz(parts, seed).then(function (rows) {
            $("loadBar").style.width = "100%";
            state.quiz = rows;
            state.answers = [];
            renderQuiz();
            show("quiz");
        }).catch(function (err) {
            $("loadErr").hidden = false;
            $("loadErr").textContent = err && err.message ? err.message : "Something went wrong.";
            $("loadRetry").hidden = false;
            $("loadRetry").onclick = startQuiz;
        });
    }

    function buildQuiz(parts, seed) {
        var sys = "You write a short reassembly test about the parts of an object. For each round you describe what ONE real " +
            "part does, using only the given facts, and provide the four real part names as options. The description must not " +
            "contain the part's own name. Exactly one option is correct. Reply with JSON only.";
        var rounds = Math.min(4, parts.length);
        var picked = parts.slice(0, rounds);
        var user = [
            "OBJECT: " + state.item.name,
            "PARTS, each with what it is for:",
            parts.map(function (p, i) { return (i + 1) + ". " + p.name + " — " + p.role; }).join("\n"),
            "",
            "Write " + rounds + " rounds, one per part listed here: " + picked.map(function (p) { return p.name; }).join(", ") + ".",
            'Reply ONLY JSON: {"rounds":[{"desc":"<what the part does, 20 words max, no name>","answer":"<exact part name>","options":["<4 exact part names>"]}]}'
        ].join("\n");
        return jsonCall([{ role: "system", content: sys }, { role: "user", content: user }], { seed: seed, temperature: 0.5, maxTokens: 700 },
            function (o) {
                if (!o || !Array.isArray(o.rounds) || o.rounds.length < rounds) return null;
                var names = parts.map(function (p) { return p.name.toLowerCase(); });
                var out = [];
                o.rounds.forEach(function (r) {
                    if (!r || typeof r.desc !== "string" || typeof r.answer !== "string" || !Array.isArray(r.options)) return;
                    var opts = r.options.filter(function (x) { return typeof x === "string" && x.trim(); })
                        .map(function (x) { return x.trim(); });
                    if (opts.length !== 4) return;
                    if (opts.map(function (x) { return x.toLowerCase(); }).indexOf(r.answer.trim().toLowerCase()) < 0) return;
                    var missing = opts.filter(function (x) { return names.indexOf(x.toLowerCase()) < 0; });
                    if (missing.length) return;
                    out.push({ desc: r.desc.replace(/\s+/g, " ").trim().slice(0, 220), answer: r.answer.trim(), options: opts });
                });
                return out.length >= rounds ? out.slice(0, rounds) : null;
            });
    }

    function renderQuiz() {
        var i = state.answers.length;
        var row = state.quiz[i];
        $("quizItem").textContent = state.item.name;
        $("quizQ").textContent = row.desc;
        var host = $("quizOpts");
        host.innerHTML = "";
        var dots = $("quizDots");
        dots.innerHTML = "";
        state.quiz.forEach(function (_, k) {
            var d = document.createElement("i");
            if (k < i) d.className = "done"; else if (k === i) d.className = "now";
            dots.appendChild(d);
        });
        row.options.forEach(function (text) {
            var b = document.createElement("button");
            b.type = "button";
            b.className = "quiz-opt";
            b.textContent = text;
            b.addEventListener("click", function () {
                Array.prototype.forEach.call(host.querySelectorAll(".quiz-opt"), function (el) {
                    el.disabled = true;
                    if (el.textContent === row.answer) el.classList.add("right");
                });
                if (text !== row.answer) b.classList.add("wrong");
                state.answers.push({ desc: row.desc, answer: row.answer, picked: text, ok: text === row.answer });
                setTimeout(function () {
                    if (state.answers.length < state.quiz.length) renderQuiz();
                    else finishQuiz();
                }, 620);
            });
            host.appendChild(b);
        });
    }

    function finishQuiz() {
        var right = state.answers.filter(function (a) { return a.ok; }).length;
        var total = state.quiz.length;
        $("resItem").textContent = state.item.name;
        $("resScore").textContent = right;
        $("resTotal").textContent = total;
        var tag = right === total ? "Reassembled without a mistake. You actually read the parts." :
            right >= total - 1 ? "Nearly whole — one screw left over." :
            right >= Math.ceil(total / 2) ? "It works, but you'd need the manual for the rest." :
            "The thing is still in pieces on the table.";
        $("resTag").textContent = tag;
        var list = $("resList");
        list.innerHTML = "";
        state.answers.forEach(function (a) {
            var row = document.createElement("div");
            row.className = "res-row " + (a.ok ? "ok" : "no");
            row.innerHTML = '<span class="mark">' + (a.ok ? "✓" : "✗") + "</span>" +
                "<span>" + esc(a.desc) + (a.ok ? "" : '<br><span class="sub">you picked ' + esc(a.picked) + " · it is " + esc(a.answer) + "</span>") + "</span>" +
                '<span class="mono sub">' + (a.ok ? "1" : "0") + "</span>";
            list.appendChild(row);
        });
        $("resCost").textContent = "this object cost about $" + state.roundCost.toFixed(4) + " of your own Pollinations balance";

        var best = loadJson(LS_BEST, {});
        if (best[state.itemId] == null || right > best[state.itemId]) { best[state.itemId] = right; saveJson(LS_BEST, best); }
        show("result");
    }

    $("resCost").addEventListener("dblclick", function () {
        toast("calls: " + state.costs.map(function (c) { return "$" + c.toFixed(5); }).join(" · "));
    });

    /* ============================== wiring ============================== */
    $("sheetX").addEventListener("click", function () { $("sheet").hidden = true; });
    $("sheetDone").addEventListener("click", function () { $("sheet").hidden = true; });
    $("sheetPaint").addEventListener("click", function () { if (state._part) paintPart(state._part); });
    $("sheet").addEventListener("click", function (e) { if (e.target === $("sheet")) $("sheet").hidden = true; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") $("sheet").hidden = true; });

    $("backBtn").addEventListener("click", function () { renderGrid(); show("pick"); });
    $("quizBtn").addEventListener("click", function () {
        if (seenCount(state.itemId) < state.item.parts.length) { toast("Read every part first."); return; }
        startQuiz();
    });
    $("againBtn").addEventListener("click", function () { renderGrid(); show("pick"); });
    $("copyBtn").addEventListener("click", function () {
        var right = state.answers.filter(function (a) { return a.ok; }).length;
        var text = "Valve · " + state.item.name + "\nReassembled " + right + "/" + state.answers.length +
            " — " + $("resTag").textContent + "\nhttps://baimoyan2005.github.io/valve/";
        function done() { toast("Copied."); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(function () { toast("Copy blocked by the browser."); });
        else toast("Copy not available.");
    });

    heroArt();
    renderGrid();
    readKey();
    show("pick");
})();
