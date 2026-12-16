/* أدوات مشتركة لمشروع «رحلة قطّور» */
(function () {
  var Q = (window.Q = {});
  var ROOT = (document.currentScript && document.currentScript.src.replace(/assets\/js\/qattour\.js.*$/, "")) || "../";
  Q.root = ROOT;

  /* ---------- الدعم الصوتي (قراءة النص بصوت عربي من الجهاز) ---------- */
  var arVoice = null;
  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    var vs = speechSynthesis.getVoices();
    arVoice = vs.filter(function (v) { return /^ar/i.test(v.lang); })[0] || null;
  }
  if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  Q.say = function (text) {
    if (!("speechSynthesis" in window)) { alert("جهازك لا يدعم القراءة الصوتية، اطلب من معلمك أو أحد أفراد أسرتك قراءة النص لك."); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "ar-SA"; u.rate = 0.85;
    if (arVoice) u.voice = arVoice;
    speechSynthesis.speak(u);
  };
  /* كل زر يحمل data-say يقرأ النص المرتبط به */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-say]");
    if (!b) return;
    var t = b.getAttribute("data-say");
    if (t.charAt(0) === "#") { var el = document.querySelector(t); t = el ? el.innerText : ""; }
    Q.say(t);
  });

  /* ---------- شارات الإنجاز ---------- */
  Q.badgeSVG = function (icon, color) {
    return '<svg class="badge" viewBox="0 0 160 160" aria-hidden="true"><defs><radialGradient id="bg' + color.slice(1) + '"><stop offset="0" stop-color="#FDE68A"/><stop offset="1" stop-color="' + color + '"/></radialGradient></defs>' +
      '<path d="M80 6l18 14 22-3 8 21 20 10-3 22 13 18-13 18 3 22-20 10-8 21-22-3-18 14-18-14-22 3-8-21-20-10 3-22L6 92l13-18-3-22 20-10 8-21 22 3z" fill="url(#bg' + color.slice(1) + ')" stroke="#fff" stroke-width="4"/>' +
      '<circle cx="80" cy="80" r="46" fill="#fff" opacity=".9"/><text x="80" y="98" font-size="52" text-anchor="middle">' + icon + "</text></svg>";
  };
  Q.award = function (opts) {
    try {
      var b = JSON.parse(localStorage.getItem("qattour_badges") || "{}");
      b[opts.id] = { name: opts.name, at: new Date().toISOString() };
      localStorage.setItem("qattour_badges", JSON.stringify(b));
    } catch (e) {}
    var m = document.getElementById("qmodal");
    if (!m) { m = document.createElement("div"); m.id = "qmodal"; m.className = "modal"; document.body.appendChild(m); }
    m.innerHTML = '<div class="box" role="dialog" aria-modal="true">' + Q.badgeSVG(opts.icon || "🏅", opts.color || "#F59E0B") +
      '<h2 style="margin:.3em 0;color:var(--ink)">' + opts.name + "</h2><p>" + (opts.text || "") + "</p>" +
      '<div class="row" style="justify-content:center">' + (opts.actions || "") +
      '<button class="btn ghost" onclick="document.getElementById(\'qmodal\').classList.remove(\'show\')">إغلاق</button></div></div>';
    m.classList.add("show");
    Q.say(opts.name + ". " + (opts.text || "").replace(/<[^>]+>/g, ""));
  };

  /* ---------- تقييم «السؤال الواحد» مع تغذية راجعة لكل بديل ---------- */
  /* cfg: {el, stem, options:[{t, ok, fb}], success:{id,name,icon,color,text,actions}, retryHint} */
  Q.oneQuestion = function (cfg) {
    var el = typeof cfg.el === "string" ? document.querySelector(cfg.el) : cfg.el;
    var letters = ["أ", "ب", "ج", "د"];
    var tries = 0, done = false, chosen = -1;
    var html = '<p id="stem" style="font-weight:700;font-size:1.2rem">' + cfg.stem + '</p>' +
      '<button class="btn say" data-say="#stem">🔊 استمع إلى السؤال</button><div class="opts" role="radiogroup">';
    cfg.options.forEach(function (o, i) {
      html += '<button class="opt" role="radio" aria-checked="false" data-i="' + i + '"><b>' + letters[i] + "</b><span>" + o.t + "</span></button>";
    });
    html += '</div><div class="row"><button class="btn" id="check">تحقّق من إجابتي ✔</button><span class="muted" id="tries"></span></div><div class="fb" id="fb" aria-live="polite"></div>';
    el.innerHTML = html;
    var opts = el.querySelectorAll(".opt"), fb = el.querySelector("#fb");
    opts.forEach(function (b) {
      b.addEventListener("click", function () {
        if (done) return;
        opts.forEach(function (x) { x.classList.remove("sel", "wrong"); x.setAttribute("aria-checked", "false"); });
        b.classList.add("sel"); b.setAttribute("aria-checked", "true"); chosen = +b.dataset.i;
      });
    });
    el.querySelector("#check").addEventListener("click", function () {
      if (done) return;
      if (chosen < 0) { fb.className = "fb show hint"; fb.innerHTML = "اختر إجابة واحدة أولًا 👆"; return; }
      tries++;
      var o = cfg.options[chosen];
      if (o.ok) {
        done = true;
        opts[chosen].classList.add("right");
        fb.className = "fb show ok";
        fb.innerHTML = "✅ <b>أحسنت!</b> " + o.fb;
        el.querySelector("#tries").textContent = "عدد المحاولات: " + tries;
        if (cfg.success) setTimeout(function () { Q.award(cfg.success); }, 700);
      } else {
        opts[chosen].classList.add("wrong");
        fb.className = "fb show no";
        fb.innerHTML = "🔁 <b>ليست الإجابة الصحيحة بعد.</b> " + o.fb + (tries >= 2 && cfg.retryHint ? '<br>💡 <b>تلميح:</b> ' + cfg.retryHint : "") + "<br>جرّب مرة أخرى.";
        el.querySelector("#tries").textContent = "عدد المحاولات: " + tries;
      }
    });
  };
})();
