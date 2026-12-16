/* مكوّنات A-Frame مشتركة لمشروع «رحلة قطّور»
   ar-label: يرسم نصًّا عربيًّا سليم التشكيل على لوحة ثلاثية الأبعاد عبر Canvas
   (لأن نصوص A-Frame الافتراضية لا تدعم وصل الحروف العربية). */
(function () {
  function wrap(ctx, text, maxW) {
    var out = [];
    text.split("\n").forEach(function (para) {
      var words = para.split(" "), line = "";
      words.forEach(function (w) {
        var test = line ? line + " " + w : w;
        if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
      });
      out.push(line);
    });
    return out;
  }
  AFRAME.registerComponent("ar-label", {
    schema: {
      text: { type: "string", default: "" },
      width: { type: "number", default: 1.6 },      /* عرض اللوحة بالمتر */
      px: { type: "number", default: 640 },          /* دقة الرسم */
      size: { type: "number", default: 40 },
      color: { type: "color", default: "#0C4A6E" },
      bg: { type: "string", default: "rgba(255,255,255,0.93)" },
      border: { type: "color", default: "#0284C7" },
      bold: { type: "boolean", default: true }
    },
    init: function () { this.render = this.render.bind(this); },
    update: function () {
      var self = this, d = this.data;
      var f = (d.bold ? "700 " : "400 ") + d.size + "px Cairo";
      (document.fonts && document.fonts.load ? document.fonts.load(f) : Promise.resolve()).then(self.render, self.render);
    },
    render: function () {
      var d = this.data, c = document.createElement("canvas"), ctx = c.getContext("2d");
      var font = (d.bold ? "700 " : "400 ") + d.size + "px Cairo, sans-serif";
      ctx.font = font;
      var lines = wrap(ctx, d.text, d.px - 60);
      var lh = d.size * 1.55, h = Math.ceil(lines.length * lh + 50);
      c.width = d.px; c.height = h;
      ctx = c.getContext("2d");
      ctx.fillStyle = d.bg;
      var r = 28;
      ctx.beginPath(); ctx.moveTo(r, 0); ctx.arcTo(d.px, 0, d.px, h, r); ctx.arcTo(d.px, h, 0, h, r); ctx.arcTo(0, h, 0, 0, r); ctx.arcTo(0, 0, d.px, 0, r); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 8; ctx.strokeStyle = d.border; ctx.stroke();
      ctx.font = font; ctx.fillStyle = d.color; ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      lines.forEach(function (l, i) { ctx.fillText(l, d.px / 2, 25 + lh * (i + 0.5)); });
      var tex = new THREE.CanvasTexture(c);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace; else tex.encoding = THREE.sRGBEncoding;
      var geo = new THREE.PlaneGeometry(d.width, d.width * h / d.px);
      var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
      if (this.mesh) { this.el.removeObject3D("label"); }
      this.mesh = new THREE.Mesh(geo, mat);
      this.el.setObject3D("label", this.mesh);
    },
    remove: function () { this.el.removeObject3D("label"); }
  });

  /* يجعل الكيان يواجه الكاميرا دائمًا (للوحات النصية) */
  AFRAME.registerComponent("face-camera", {
    tick: function () {
      var cam = this.el.sceneEl.camera;
      if (!cam) return;
      var p = new THREE.Vector3(); cam.getWorldPosition(p);
      this.el.object3D.lookAt(p);
    }
  });
})();
