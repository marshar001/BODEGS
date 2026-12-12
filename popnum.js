/* BODEGS number pop: counts a price up to its value with a small pop.
   BODEGSPop(element, key, {origin}) - with a key, it only animates when the value changed since last time. */
(function () {
  var last = {};
  var reduce = false;
  try { reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  function parse(txt) {
    var m = /\d[\d,]*(\.\d+)?/.exec(txt);
    if (!m) return null;
    return { start: m.index, end: m.index + m[0].length, dec: m[1] ? m[1].length - 1 : 0, val: parseFloat(m[0].replace(/,/g, "")) };
  }
  window.BODEGSPop = function (el, key, opts) {
    if (!el) return;
    var txt = el.textContent, p = parse(txt);
    if (!p || !isFinite(p.val)) return;
    var from = 0;
    if (key) {
      if (last[key] && last[key].txt === txt) return;
      if (last[key]) from = last[key].val;
      last[key] = { txt: txt, val: p.val };
    }
    if (reduce || from === p.val) return;
    var pre = txt.slice(0, p.start), post = txt.slice(p.end), dec = p.dec, t0 = null, dur = 650;
    if (el.__popRaf) cancelAnimationFrame(el.__popRaf);
    el.style.display = el.style.display || "inline-block";
    el.style.transformOrigin = (opts && opts.origin) || "center";
    try { el.animate([{ transform: "scale(1)" }, { transform: "scale(1.14)", offset: 0.55 }, { transform: "scale(1)" }], { duration: dur, easing: "ease-out" }); } catch (e) {}
    function fmt(n) { return n.toLocaleString("en-NG", { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = k >= 1 ? txt : pre + fmt(from + (p.val - from) * e) + post;
      if (k < 1) el.__popRaf = requestAnimationFrame(step); else el.__popRaf = 0;
    }
    el.__popRaf = requestAnimationFrame(step);
  };
})();
