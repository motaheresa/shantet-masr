// شنطة مصر: التنقل بين الصفحات وكل صفحة ليها render و bind
(function () {
  const D = window.DATA, S = window.Store;
  const app = document.getElementById("app");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- عناصر مشتركة ----------
  const ICON = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    lahga: '<path d="M4 5h16v10H9l-5 4z"/>',
    akl: '<path d="M3 12h18M5 12a7 7 0 0 0 14 0M12 4v4"/>',
    adat: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    amaken: '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    mosa3ed: '<path d="M12 3a8 8 0 0 0-7 12l-1 5 5-1a8 8 0 1 0 3-16z"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  const icon = (k, c = "currentColor", s = 22) =>
    `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

  const NAV = [
    ["home", "الرئيسية"], ["lahga", "اللهجة"], ["akl", "الاكل"], ["adat", "العادات"],
    ["amaken", "الاماكن"], ["mosa3ed", "المساعد"], ["me", "ملفي"]
  ];

  let toastTimer;
  function toast(msg, pts) {
    const t = $("#toast");
    t.innerHTML = esc(msg) + (pts ? ` <b>+${pts} نقطة</b>` : "");
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
    refreshChrome();
  }
  function reward(pts, msg) { S.add(pts); toast(msg, pts); }

  function refreshChrome() {
    const st = S.get();
    const p = $("#hdr-pts"); if (p) p.textContent = st.points + " نقطة";
    const a = $("#hdr-av"); if (a && st.user) a.textContent = st.user.name.trim()[0] || "؟";
  }

  function chrome(route) {
    const st = S.get();
    const links = NAV.map(([k, n]) => `<a href="#/${k}" class="${route === k ? "active" : ""}">${n}</a>`).join("");
    const tabs = NAV.filter(([k]) => k !== "me").map(([k, n]) =>
      `<a href="#/${k}" class="${route === k ? "active" : ""}" aria-label="${n}">${icon(k)}${n}</a>`).join("");
    return `
      <header class="topbar"><div class="topbar-in">
        <a class="logo" href="#/home"><span class="logo-mark">${icon("lahga", "#13233A", 20)}</span>شنطة مصر</a>
        <nav class="nav" aria-label="الصفحات">${links}</nav>
        <a class="me-chip" href="#/me" aria-label="ملفي"><span class="pts" id="hdr-pts">${st.points} نقطة</span><span class="avatar" id="hdr-av">${esc(st.user.name.trim()[0] || "؟")}</span></a>
      </div></header>
      <main id="main"></main>
      <nav class="tabbar" aria-label="الصفحات">${tabs}</nav>`;
  }

  const dayIndex = () => Math.floor(Date.now() / 86400000);
  const wordOfDay = () => D.words[dayIndex() % D.words.length];

  // ---------- التسجيل ----------
  function onboarding() {
    let city = null;
    app.innerHTML = `
      <div class="onb-wrap"><div class="card onb page">
        <div style="text-align:center;margin-bottom:6px"><span class="logo-mark" style="display:inline-grid;width:52px;height:52px;border-radius:16px">${icon("lahga", "#13233A", 28)}</span></div>
        <h1>اهلا بيك في شنطة مصر</h1>
        <p class="sub">خلي مصر معاك وانت برا. خلينا نتعرف عليك الاول</p>
        <div class="field"><label for="f-name">اسمك</label><input id="f-name" class="input" maxlength="20" autocomplete="off" placeholder="مثلا: يوسف"></div>
        <div class="field"><span class="flabel">عايش في انهي مدينة في السعودية؟</span>
          <div class="chips" id="f-city">${D.cities.map((c) => `<button type="button" class="chip" data-v="${c}">${c}</button>`).join("")}</div></div>
        <div class="field"><label for="f-origin">اصلك منين في مصر؟</label>
          <select id="f-origin" class="input">${D.origins.map((o) => `<option>${o}</option>`).join("")}</select></div>
        <p class="err" id="f-err" role="alert"></p>
        <button class="btn gold" id="f-go" style="width:100%;margin-top:6px">يلا نبدا</button>
      </div></div>`;
    $$("#f-city .chip").forEach((b) => b.onclick = () => {
      $$("#f-city .chip").forEach((x) => x.classList.remove("on"));
      b.classList.add("on"); city = b.dataset.v;
    });
    $("#f-go").onclick = () => {
      const name = $("#f-name").value.trim();
      if (!name) return ($("#f-err").textContent = "اكتب اسمك الاول");
      if (!city) return ($("#f-err").textContent = "اختار مدينتك");
      S.setUser({ name, city, origin: $("#f-origin").value });
      location.hash = "#/home";
      render();
    };
  }

  // ---------- الرئيسية ----------
  function home(main) {
    const st = S.get(), w = wordOfDay();
    const hr = new Date().getHours();
    const greet = hr < 12 ? "صباح الخير" : "مساء الخير";
    const secs = [
      ["lahga", "اللهجة المصرية", st.learned.length, D.words.length, "كلمة", "var(--teal2)", "#1F7A6E"],
      ["akl", "الاكل المصري", st.missions.length, D.foods.length, "مهمة", "var(--red2)", "#C2553C"],
      ["adat", "عادات ومناسبات", st.occasions.length, D.occasions.length, "مناسبة", "var(--gold2)", "#8A6414"],
      ["amaken", "اماكن لازم تعرفها", st.trip.length, D.places.length, "مكان في رحلتك", "var(--nile2)", "#3D7FB8"]
    ];
    const low = secs.slice().sort((a, b) => a[2] / a[3] - b[2] / b[3])[0];
    main.innerHTML = `<section class="page">
      <div class="page-head"><div><h1>${greet} يا ${esc(st.user.name)}</h1><p class="sub">من ${esc(st.user.city)} وجذورك في ${esc(st.user.origin)}</p></div>
        <div class="chips"><span class="pill red">${st.streak.count} ${st.streak.count === 1 ? "يوم" : "ايام"} ورا بعض</span><span class="pill gold">${st.points} نقطة</span></div></div>
      <div class="home-top">
        <div class="wod"><span class="k">كلمة النهارده</span><span class="w">${w.eg}</span><span class="s">في السعودية بيقولوا: ${w.sa}</span>
          <a class="btn gold small" href="#/lahga/${w.id}">اتعلمها</a></div>
        <div class="sections">${secs.map(([k, n, d, t, u, bg, c]) => `
          <a class="card sec" href="#/${k}"><span class="ic" style="background:${bg}">${icon(k, c, 28)}</span>
            <span style="flex:1"><b>${n}</b><small>${d} ${u} من ${t}</small><span class="bar"><i style="width:${Math.round((d / t) * 100)}%;background:${c}"></i></span></span></a>`).join("")}
        </div>
      </div>
      <div class="card cont"><b style="color:var(--navy)">كمل من مكان ما وقفت: ${low[1]}</b><span class="bar"><i style="width:${Math.round((low[2] / low[3]) * 100)}%"></i></span><a class="btn small" href="#/${low[0]}">كمل</a></div>
      <div class="card ask-card"><div><b style="color:var(--navy);font-size:18px">عندك سؤال عن مصر؟</b><div style="color:var(--gold-ink)">اسال مساعد شنطة مصر</div></div><a class="btn small" href="#/mosa3ed">اسال دلوقتي</a></div>
    </section>`;
  }

  // ---------- اللهجة ----------
  // النطق بالWeb Speech API: بنختار احسن صوت عربي موجود في المتصفح
  // الترتيب: مصري طبيعي (زي Salma في Edge) ← عربي طبيعي/اونلاين ← صوت Google العربي ← اي صوت عربي
  let voices = [];
  const loadVoices = () => { voices = "speechSynthesis" in window ? speechSynthesis.getVoices() : []; };
  if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.addEventListener("voiceschanged", loadVoices); }
  function bestArabicVoice(lang = "ar-EG") {
    const ar = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith("ar"));
    const natural = (v) => /natural|online|neural/i.test(v.name);
    return ar.find((v) => v.lang === lang && natural(v))
      || ar.find(natural)
      || ar.find((v) => /google/i.test(v.name))
      || ar.find((v) => v.lang === lang)
      || ar[0] || null;
  }
  // النطق: ملف صوت متولد بedge-tts (audio/<id>-eg.mp3 او -sa.mp3)، ولو مش موجود نرجع لصوت المتصفح
  let currentAudio = null;
  function play(file, text, lang, btn) {
    if (currentAudio) currentAudio.pause();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    $$(".listen.playing").forEach((x) => x.classList.remove("playing"));
    const a = new Audio(file);
    currentAudio = a;
    btn.classList.add("playing");
    const done = () => btn.classList.remove("playing");
    let fell = false;
    const fallback = () => { if (fell) return; fell = true; done(); speak(text, btn, lang); };
    a.onended = done;
    a.onerror = fallback;
    const p = a.play();
    if (p && p.catch) p.catch((e) => { if (e && e.name !== "AbortError") fallback(); });
  }
  function speak(text, btn, lang = "ar-EG") {
    if (!("speechSynthesis" in window)) return toast("المتصفح ده مش بيدعم النطق");
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = bestArabicVoice(lang);
    if (v) u.voice = v;
    u.lang = v ? v.lang : lang;
    u.rate = 0.85;
    btn.classList.add("playing");
    u.onend = u.onerror = () => btn.classList.remove("playing");
    speechSynthesis.speak(u);
    if (!v) toast("مفيش صوت عربي على الجهاز ده، جرب متصفح Edge او Chrome");
  }

  function lahga(main, param) {
    const st = S.get();
    let i = Math.max(0, D.words.findIndex((w) => w.id === param));
    main.innerHTML = `<section class="page">
      <div class="page-head"><div><h1>اللهجة المصرية</h1><p class="sub">كلمة مصرية، ومعناها، وبيقولوها ازاي هنا في السعودية</p></div><span class="pill teal" id="l-count"></span></div>
      <div class="lah">
        <div>
          <div class="card flash" id="flash"></div>
          <div class="card quiz" id="quiz"></div>
        </div>
        <div class="card words"><h3>كل الكلمات</h3><div class="wlist" id="wlist"></div></div>
      </div></section>`;

    function draw() {
      const w = D.words[i], done = st.learned.includes(w.id);
      $("#flash").innerHTML = `
        <div class="w">${w.eg}</div><div class="m">${w.meaning}</div>
        <div class="cmp">
          <div class="eg"><small>في مصر</small><span class="big">${w.eg}</span><div>${w.egEx}</div>
            <button class="listen" id="l-say-eg">اسمعها بالمصري <span class="wave"><i></i><i></i><i></i><i></i></span></button></div>
          <div class="sa"><small>في السعودية</small><span class="big">${w.sa}</span><div>${w.saEx}</div>
            <button class="listen" id="l-say-sa">اسمعها بالسعودي <span class="wave"><i></i><i></i><i></i><i></i></span></button></div>
        </div>
        <div class="flash-actions">
          <button class="btn ghost small" id="l-prev">السابقة</button>
          <button class="btn teal" id="l-ok" ${done ? "disabled" : ""}>${done ? "حفظتها قبل كده" : "حفظتها"}</button>
          <button class="btn ghost small" id="l-next">الجاية</button>
        </div>`;
      $("#l-say-eg").onclick = (e) => play(`audio/${w.id}-eg.mp3`, `${w.eg}. ${w.egEx}`, "ar-EG", e.currentTarget);
      $("#l-say-sa").onclick = (e) => play(`audio/${w.id}-sa.mp3`, `${w.sa.split("/")[0].trim()}. ${w.saEx}`, "ar-SA", e.currentTarget);
      $("#l-prev").onclick = () => { i = (i - 1 + D.words.length) % D.words.length; draw(); };
      $("#l-next").onclick = () => { i = (i + 1) % D.words.length; draw(); };
      $("#l-ok").onclick = () => {
        if (S.pushOnce("learned", w.id)) { st.week.words++; S.save(); reward(10, `برافو! حفظت «${w.eg}»`); }
        i = (i + 1) % D.words.length; draw();
      };
      $("#wlist").innerHTML = D.words.map((x, k) => {
        const ok = st.learned.includes(x.id);
        return `<button class="wrow ${k === i ? "cur" : ""}" data-k="${k}"><span>${x.eg}</span><span class="st ${ok ? "ok" : ""}">${ok ? "اتعلمتها" : "لسه"}</span></button>`;
      }).join("");
      $$("#wlist .wrow").forEach((b) => b.onclick = () => { i = +b.dataset.k; draw(); window.scrollTo({ top: 0 }); });
      $("#l-count").textContent = `${st.learned.length} كلمة من ${D.words.length}`;
    }

    function quiz() {
      if (!document.getElementById("quiz")) return; // المستخدم خرج من الصفحة
      const w = D.words[Math.floor(Math.random() * D.words.length)];
      const others = D.words.filter((x) => x.id !== w.id).sort(() => Math.random() - 0.5).slice(0, 2);
      const opts = [w, ...others].sort(() => Math.random() - 0.5);
      $("#quiz").innerHTML = `<div class="q">اختبر نفسك: «${w.eg}» بيقولوها ازاي في السعودية؟</div>
        <div class="opts">${opts.map((o) => `<button class="opt" data-id="${o.id}">${o.sa}</button>`).join("")}</div>
        <div class="qfb" id="qfb"></div>`;
      $$("#quiz .opt").forEach((b) => b.onclick = () => {
        const right = b.dataset.id === w.id;
        $$("#quiz .opt").forEach((x) => { x.disabled = true; if (x.dataset.id === w.id) x.classList.add("right"); });
        if (!right) b.classList.add("wrong");
        $("#qfb").innerHTML = right ? '<span style="color:var(--teal)">اجابة صح!</span>' : '<span style="color:var(--red-ink)">قربت! الاجابة الصح باللون الاخضر</span>';
        if (right) reward(5, "اجابة صح");
        setTimeout(quiz, 1800);
      });
    }
    draw(); quiz();
  }

  // ---------- الاكل ----------
  const plateSvg = (f) => `<svg width="74" height="74" viewBox="0 0 70 70" aria-hidden="true"><circle cx="35" cy="35" r="31" fill="${f.plate}"/><circle cx="35" cy="35" r="17" fill="${f.color}"/><circle cx="27" cy="29" r="3" fill="#fff" opacity=".35"/></svg>`;

  function akl(main, param) {
    const st = S.get();
    let sel = param || null, tab = "ing";
    main.innerHTML = `<section class="page">
      <div class="page-head"><div><h1>الاكل المصري</h1><p class="sub">كل اكلة ليها حكاية، ومهمة تعملها مع اهلك</p></div><span class="pill red" id="a-count"></span></div>
      <div class="foods" id="foods"></div>
      <div id="fdet"></div></section>`;
    function draw() {
      $("#foods").innerHTML = D.foods.map((f) => `
        <button class="card food ${sel === f.id ? "sel" : ""}" data-id="${f.id}"><span class="plate">${plateSvg(f)}</span><b>${f.name}</b>
        <span class="done">${st.missions.includes(f.id) ? "خلصت المهمة" : ""}</span></button>`).join("");
      $$("#foods .food").forEach((b) => b.onclick = () => { sel = b.dataset.id; tab = "ing"; draw(); $("#fdet").scrollIntoView({ behavior: "smooth", block: "nearest" }); });
      $("#a-count").textContent = `${st.missions.length} مهمة من ${D.foods.length}`;
      const f = D.foods.find((x) => x.id === sel);
      if (!f) { $("#fdet").innerHTML = '<p class="empty" style="margin-top:16px">اختار اكلة علشان تشوف حكايتها ومهمتها</p>'; return; }
      const done = st.missions.includes(f.id);
      const body = tab === "ing" ? `<div class="ing">${f.ingredients.map((x) => `<span>${x}</span>`).join("")}</div>`
        : tab === "story" ? `<p>${f.story}</p>`
        : `<p>${f.mission}</p><button class="btn gold small" id="f-done" style="margin-top:10px" ${done ? "disabled" : ""}>${done ? "خلصت المهمة دي" : "خلصت المهمة"}</button>`;
      $("#fdet").innerHTML = `<div class="card fdet"><h2 style="font-size:26px">${f.name}</h2>
        <div class="tabs" role="tablist">${[["ing", "المكونات"], ["story", "الحكاية"], ["mission", "مهمة مع اهلك"]].map(([k, n]) =>
          `<button class="tab ${tab === k ? "on" : ""}" role="tab" aria-selected="${tab === k}" data-t="${k}">${n}</button>`).join("")}</div>
        <div class="tabbody">${body}</div></div>`;
      $$("#fdet .tab").forEach((b) => b.onclick = () => { tab = b.dataset.t; draw(); });
      const d = $("#f-done");
      if (d) d.onclick = () => { if (S.pushOnce("missions", f.id)) { st.week.missions++; S.save(); reward(20, `مهمة ${f.name} خلصت`); } draw(); };
    }
    draw();
  }

  // ---------- العادات والفانوس ----------
  const COLORS = ["#C2553C", "#D9A43A", "#1F7A6E", "#3D7FB8", "#7B4FA0", "#E07FA6"];
  function lanternSvg(colors) {
    const pane = (id, d, def) => `<path data-pane="${id}" d="${d}" fill="${colors[id] || def}" stroke="#13233A" stroke-width="3" stroke-linejoin="round"/>`;
    return `<svg id="lantern" width="200" height="270" viewBox="0 0 140 190" role="img" aria-label="فانوس رمضان للتلوين">
      <path d="M70 4v22" stroke="#13233A" stroke-width="4"/><circle cx="70" cy="6" r="4" fill="#13233A"/>
      ${pane("cap", "M40 30H100L92 46H48Z", "#E4DAC5")}
      ${pane("p1", "M48 46H70V106H36Z", "#F6F1E7")}${pane("p2", "M70 46H92L104 106H70Z", "#F6F1E7")}
      ${pane("p3", "M36 106H70V146H48Z", "#F6F1E7")}${pane("p4", "M70 106H104L92 146H70Z", "#F6F1E7")}
      ${pane("tip", "M52 146H88L70 178Z", "#E4DAC5")}</svg>`;
  }

  function adat(main) {
    const st = S.get();
    let open = null, color = COLORS[0];
    main.innerHTML = `<section class="page">
      <div class="page-head"><div><h1>عادات ومناسبات</h1><p class="sub">المناسبات المصرية على مدار السنة</p></div><span class="pill gold" id="o-count"></span></div>
      <div class="occ" id="occ"></div>
      <div class="card lantern">
        <div id="lan"></div>
        <div><h2 style="font-size:24px">نشاط: لون فانوسك</h2>
          <p class="sub">اختار لون ودوس على اي جزء في الفانوس، ولما تخلص حمله صورة وابعته لجدك او جدتك في مصر</p>
          <div class="palette" id="pal">${COLORS.map((c, k) => `<button class="sw ${k === 0 ? "on" : ""}" style="background:${c}" data-c="${c}" aria-label="لون ${k + 1}"></button>`).join("")}</div>
          <div class="actions"><button class="btn gold small" id="lan-save">حمل الفانوس صورة</button><button class="btn ghost small" id="lan-clear">امسح الالوان</button></div>
        </div>
      </div></section>`;

    function drawOcc() {
      $("#occ").innerHTML = D.occasions.map((o) => `
        <button class="card oc ${open === o.id ? "open" : ""}" data-id="${o.id}"><span class="m">${o.when}</span><b>${o.name}</b>
        <p>${open === o.id || st.occasions.includes(o.id) ? o.text : "دوس علشان تعرف الحكاية"}</p></button>`).join("");
      $$("#occ .oc").forEach((b) => b.onclick = () => {
        open = b.dataset.id;
        const o = D.occasions.find((x) => x.id === open);
        if (S.pushOnce("occasions", open)) reward(5, `عرفت حكاية ${o.name}`);
        drawOcc();
        if (o.lantern) $(".lantern").scrollIntoView({ behavior: "smooth", block: "center" });
      });
      $("#o-count").textContent = `${st.occasions.length} مناسبة من ${D.occasions.length}`;
    }
    function drawLan() {
      $("#lan").innerHTML = lanternSvg(st.lantern.colors);
      $$("#lan [data-pane]").forEach((p) => p.onclick = () => { st.lantern.colors[p.dataset.pane] = color; S.save(); drawLan(); });
    }
    $$("#pal .sw").forEach((b) => b.onclick = () => { $$("#pal .sw").forEach((x) => x.classList.remove("on")); b.classList.add("on"); color = b.dataset.c; });
    $("#lan-clear").onclick = () => { st.lantern.colors = {}; S.save(); drawLan(); };
    $("#lan-save").onclick = () => {
      if (Object.keys(st.lantern.colors).length < 3) return toast("لون 3 اجزاء على الاقل الاول");
      const svg = $("#lantern").outerHTML.replace('width="200" height="270"', 'width="560" height="760"');
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas"); c.width = 640; c.height = 840;
        const x = c.getContext("2d"); x.fillStyle = "#F6F1E7"; x.fillRect(0, 0, 640, 840); x.drawImage(img, 40, 40, 560, 760);
        try {
          const a = document.createElement("a"); a.download = "fanous-ramadan.png"; a.href = c.toDataURL("image/png"); a.click();
        } catch (e) { toast("مقدرناش نحمل الصورة من المتصفح ده"); }
      };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.includes("xmlns") ? svg : svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'));
      if (!st.lantern.saved) { st.lantern.saved = true; S.save(); reward(15, "فانوسك جاهز"); }
    };
    drawOcc(); drawLan();
  }

  // ---------- الاماكن ----------
  const EGYPT = "M40 44 L124 55 L188 77 L227 62 L245 51 L298 49 L317 59 L391 58 L416 137 L391 215 L362 170 L326 117 L336 150 L348 187 L374 238 L393 286 L416 332 L439 381 L492 467 L40 467 Z";
  const NILE = "M277 113 L272 156 L258 198 L275 239 L295 266 L333 284 L330 304 L340 375 L325 420 L317 467";
  function amaken(main) {
    const st = S.get();
    let sel = D.places[0].id;
    main.innerHTML = `<section class="page">
      <div class="page-head"><div><h1>اماكن لازم تعرفها</h1><p class="sub">دوس على اي مكان في الخريطة، وضيف اللي نفسك تزوره لرحلة احلامك</p></div><span class="pill nile" id="p-count"></span></div>
      <div class="places">
        <div class="mapbox" id="map"><svg viewBox="0 0 560 500" aria-hidden="true">
          <path d="${EGYPT}" fill="#EFE3C6" stroke="#C9B48A" stroke-width="3" stroke-linejoin="round"/>
          <path d="M277 113 L245 53 M277 113 L298 51" fill="none" stroke="#3D7FB8" stroke-width="4" stroke-linecap="round"/>
          <path d="${NILE}" fill="none" stroke="#3D7FB8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <div><div class="card plc" id="plc"></div><div class="card trip" id="trip"></div></div>
      </div></section>`;
    const map = $("#map");
    D.places.forEach((p) => {
      const b = document.createElement("button");
      b.className = "pin"; b.dataset.id = p.id; b.setAttribute("aria-label", p.name);
      b.style.left = (p.x / 560) * 100 + "%"; b.style.top = (p.y / 500) * 100 + "%";
      b.onclick = () => { sel = p.id; draw(); };
      map.appendChild(b);
    });
    function draw() {
      const p = D.places.find((x) => x.id === sel), inTrip = st.trip.includes(p.id);
      $$("#map .pin").forEach((b) => { b.classList.toggle("on", b.dataset.id === sel); b.classList.toggle("intrip", st.trip.includes(b.dataset.id)); });
      $("#plc").innerHTML = `<span class="pill nile">${p.city}</span><h2>${p.name}</h2><p>${p.text}</p>
        <button class="btn ${inTrip ? "ghost" : "gold"} small" id="p-add" style="margin-top:14px">${inTrip ? "في رحلة احلامك" : "ضيفها لرحلة احلامي"}</button>`;
      $("#p-add").onclick = () => {
        if (st.trip.includes(p.id)) S.remove("trip", p.id);
        else { st.trip.push(p.id); S.save(); reward(5, `ضفت ${p.city} لرحلتك`); }
        draw();
      };
      $("#trip").innerHTML = `<h3>رحلة احلامي في مصر</h3>` + (st.trip.length ? st.trip.map((id) => {
        const x = D.places.find((y) => y.id === id);
        return `<div class="trow"><i></i><span>${x.name}</span><button data-rm="${id}" aria-label="شيل ${x.name}">شيل</button></div>`;
      }).join("") : '<p class="empty">لسه مضفتش اماكن</p>');
      $$("#trip [data-rm]").forEach((b) => b.onclick = () => { S.remove("trip", b.dataset.rm); draw(); });
      $("#p-count").textContent = `${st.trip.length} مكان في رحلتك`;
    }
    draw();
  }

  // ---------- المساعد ----------
  const norm = (t) => t.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[ً-ْ]/g, "").replace(/[؟?!.,،]/g, " ").trim();
  function answer(q) {
    const nq = " " + norm(q) + " ";
    const w = D.words.find((x) => nq.includes(" " + norm(x.eg) + " "));
    let best = null, score = 0;
    D.qa.forEach((item) => {
      const s = item.k.filter((k) => nq.includes(norm(k))).length;
      if (s > score) { score = s; best = item; }
    });
    if (w && (!best || best.g)) return `«${w.eg}» ${w.meaning}، زي ما بنقول «${w.egEx}». وفي السعودية بيقولوا «${w.sa}»، زي «${w.saEx}».`;
    if (best) return best.a;
    return "سؤال حلو! لسه معنديش اجابته، بس بتعلم كل يوم. جرب تسالني عن الاكل المصري او المناسبات او الاماكن او معنى كلمة مصرية.";
  }
  const chatLog = [];
  function mosa3ed(main) {
    const st = S.get();
    main.innerHTML = `<section class="page chat-wrap">
      <div class="page-head" style="justify-content:center;text-align:center"><div><h1>اسال مساعد شنطة مصر</h1><p class="sub">بيجاوب بلهجة مصرية بسيطة عن الاكل والمناسبات والاماكن والكلمات</p></div></div>
      <div class="card chat" id="chat" aria-live="polite"></div>
      <div class="sugs" id="sugs">${D.suggestions.map((s) => `<button class="sug">${s}</button>`).join("")}</div>
      <form class="composer" id="cf"><input class="input" id="cq" placeholder="اكتب سؤالك هنا" autocomplete="off" aria-label="سؤالك"><button class="btn" type="submit">اسال</button></form>
      <p class="note">المساعد بيجاوب من قاعدة معلومات جوه الموقع، وممكن يتوصل بذكاء اصطناعي بعدين</p></section>`;
    const chat = $("#chat");
    const add = (who, html) => { const d = document.createElement("div"); d.className = "bb " + who; d.innerHTML = html; chat.appendChild(d); chat.scrollTop = chat.scrollHeight; return d; };
    if (!chatLog.length) chatLog.push(["bot", `اهلا يا ${esc(st.user.name)}! اسالني اي سؤال عن مصر.`]);
    chatLog.forEach(([w, t]) => add(w, t));
    function ask(q) {
      q = q.trim(); if (!q) return;
      chatLog.push(["me", esc(q)]); add("me", esc(q));
      const t = add("bot", '<span class="typing"><i></i><i></i><i></i></span>');
      setTimeout(() => {
        const a = esc(answer(q)); t.innerHTML = a; chatLog.push(["bot", a]); chat.scrollTop = chat.scrollHeight;
        st.asked++; S.save();
        if (st.asked <= 10) reward(2, "سؤال حلو");
      }, 700);
    }
    $("#cf").onsubmit = (e) => { e.preventDefault(); ask($("#cq").value); $("#cq").value = ""; };
    $$("#sugs .sug").forEach((b) => b.onclick = () => ask(b.textContent));
  }

  // ---------- ملفي ----------
  const BADGES = [
    ["وسام اللهجة", "حفظت 10 كلمات", "#1F7A6E", (s) => s.learned.length >= 10],
    ["طباخ صغير", "خلصت مهمة اكل", "#C2553C", (s) => s.missions.length >= 1],
    ["مستكشف", "3 اماكن في رحلتك", "#3D7FB8", (s) => s.trip.length >= 3],
    ["فنان الفانوس", "حملت فانوسك", "#D9A43A", (s) => s.lantern.saved],
    ["فضولي", "سالت المساعد 5 مرات", "#7B4FA0", (s) => s.asked >= 5],
    ["سفير مصر", "وصلت المستوى 4", "#13233A", () => S.level().n >= 4]
  ];
  function me(main) {
    const st = S.get(), lv = S.level();
    const report = `${st.user.name} الاسبوع ده في شنطة مصر: اتعلم ${st.week.words} ${st.week.words === 1 ? "كلمة" : "كلمات"} مصرية، وعمل ${st.week.missions} ${st.week.missions === 1 ? "مهمة" : "مهمات"} مع العيلة، ومعاه ${st.points} نقطة ووصل لمستوى «${lv.name}».`;
    main.innerHTML = `<section class="page">
      <div class="prof">
        <div class="card pcard"><div class="avatar">${esc(st.user.name.trim()[0] || "؟")}</div>
          <h1 style="font-size:26px">${esc(st.user.name)}</h1><p class="sub">${esc(st.user.city)} • جذوره في ${esc(st.user.origin)}</p>
          <div class="lvl"><b style="color:var(--navy)">المستوى ${lv.n}: ${lv.name}</b><div class="bar" style="margin:8px 0"><i style="width:${lv.pct}%"></i></div>
            <small style="color:var(--muted)">${lv.next ? `فاضلك ${lv.toNext} نقطة وتبقى «${lv.next}»` : "وصلت لاعلى مستوى"}</small></div>
          <button class="danger" id="rst">ابدا من الاول</button></div>
        <div>
          <div class="stats">
            <div class="card st"><b>${st.learned.length}</b><span>كلمة</span></div>
            <div class="card st"><b>${st.missions.length}</b><span>مهمة اكل</span></div>
            <div class="card st"><b>${st.occasions.length}</b><span>مناسبة</span></div>
            <div class="card st"><b>${st.streak.count}</b><span>ايام ورا بعض</span></div>
          </div>
          <div class="badges">${BADGES.map(([n, d, c, ok]) => `<div class="card bd ${ok(st) ? "" : "locked"}"><div class="medal" style="background:${c}">${n[0]}</div><b>${n}</b><small>${ok(st) ? "اخدته" : d}</small></div>`).join("")}</div>
          <div class="card report"><h3 style="font-size:19px">تقرير الاسبوع للاهل</h3><p id="rep">${esc(report)}</p>
            <div class="actions"><a class="btn teal small" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(report)}">ابعته على واتساب</a><button class="btn ghost small" id="cp">انسخ التقرير</button></div></div>
        </div>
      </div></section>`;
    $("#cp").onclick = () => {
      if (navigator.clipboard) navigator.clipboard.writeText(report).then(() => toast("اتنسخ"), () => toast("مقدرناش ننسخ"));
      else toast("مقدرناش ننسخ");
    };
    let armed = false;
    $("#rst").onclick = (e) => {
      if (!armed) { armed = true; e.currentTarget.textContent = "متاكد؟ دوس تاني علشان تمسح كل حاجة"; return; }
      S.reset(); location.hash = "#/start"; render();
    };
  }

  // ---------- الراوتر ----------
  const PAGES = { home, lahga, akl, adat, amaken, mosa3ed, me };
  function render() {
    const st = S.get();
    const [route, param] = (location.hash.replace(/^#\/?/, "") || "home").split("/");
    if (!st.user) { document.title = "شنطة مصر"; return onboarding(); }
    const key = PAGES[route] ? route : "home";
    S.touch();
    app.innerHTML = chrome(key);
    PAGES[key]($("#main"), param ? decodeURIComponent(param) : null);
    const label = (NAV.find(([k]) => k === key) || [])[1];
    document.title = label ? `${label} | شنطة مصر` : "شنطة مصر";
    window.scrollTo({ top: 0 });
  }
  window.addEventListener("hashchange", render);
  render();
})();
