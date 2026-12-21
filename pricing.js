/* BODEGS prices for the cart and checkout.
   The buyer sees one price per item. There is no service fee line.
   When an item is on promotion, the cart shows the normal price, the amount taken off, and the price to pay.
   The real amounts are always worked out again on the server when the order is placed. */
(function () {
  var P = { feePercent: 0 };

  function money(n) {
    n = Number(n) || 0;
    var whole = Math.abs(n - Math.round(n)) < 0.005;
    return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
  }
  function r2(n) { return Math.round((Number(n) + Number.EPSILON) * 100) / 100; }

  /* Normal price of one item (seller's price + the markup set in the admin page). */
  P.ref = function (row) {
    var base = Number(row.price_ngn) || 0;
    var ref = row.reference_price != null ? Number(row.reference_price) : base;
    return ref < base ? base : ref;
  };

  /* Price the buyer pays for one item right now. */
  P.sell = function (row) {
    var ref = P.ref(row);
    var d = Number(row.discount_percent) || 0;
    var now = Date.now();
    var on = d > 0 && row.promo_start && row.promo_end &&
             now >= new Date(row.promo_start).getTime() && now <= new Date(row.promo_end).getTime();
    if (!on) { return ref; }
    var off = row.discount_amount != null ? Number(row.discount_amount) : r2(ref * d / 100);
    var base = Number(row.price_ngn) || 0;
    var s = r2(ref - off);
    return s < base ? base : s;
  };

  /* lines: [{price, ref, quantity}] -> { list, discount, items, fee, total }
     list = normal prices added up, discount = what is taken off, items = what the buyer pays. */
  P.totals = function (lines) {
    var items = 0, list = 0;
    lines.forEach(function (l) {
      var q = Number(l.quantity) || 1, p = Number(l.price) || 0;
      var rf = Number(l.ref) || p;
      if (rf < p) { rf = p; }
      items += r2(p * q);
      list += r2(rf * q);
    });
    items = r2(items); list = r2(list);
    return { list: list, discount: r2(list - items), items: items, fee: 0, total: items };
  };
  P.money = money;

  /* Refreshes the saved cart with today's prices. Resolves true when something changed. */
  P.syncCart = function (key) {
    key = key || "weraeCart";
    return new Promise(function (resolve) {
      try {
        if (typeof sb === "undefined") { return resolve(false); }
        var cart = JSON.parse(localStorage.getItem(key) || "[]");
        if (!cart.length) { return resolve(false); }
        var ids = cart.map(function (i) { return i.productId; });
        var changed = false;
        sb.from("products")
          .select("id, name, active, inventory, size_stock, price_ngn, reference_price, discount_percent, discount_amount, promo_start, promo_end")
          .in("id", ids).then(function (res) {
            if (res.error || !res.data) { return resolve(false); }
            var map = {}, refMap = {}, rowMap = {}, notes = [];
            res.data.forEach(function (r) { map[String(r.id)] = P.sell(r); refMap[String(r.id)] = P.ref(r); rowMap[String(r.id)] = r; });
            /* Sold-out sizes: take them out of the cart now, so the buyer never finds out at Pay now. */
            cart = cart.filter(function (i) {
              var r = rowMap[String(i.productId)];
              if (!r) { return true; }
              var label = (r.name || i.name || "An item") + (i.size ? " (size " + i.size + ")" : "");
              if (r.active === false) { notes.push(label + " is no longer available and was removed."); changed = true; return false; }
              var left = null;
              if (r.size_stock && typeof r.size_stock === "object" && Object.keys(r.size_stock).length) {
                left = i.size ? Number(r.size_stock[i.size]) : null;
                if (i.size && !isFinite(left)) { left = 0; }
              } else if (r.inventory != null) { left = Number(r.inventory); }
              if (left === null || !isFinite(left)) { return true; }
              if (left <= 0) { notes.push(label + " just sold out and was removed."); changed = true; return false; }
              if ((Number(i.quantity) || 1) > left) { i.quantity = left; notes.push("Only " + left + " left of " + label + ". We changed the quantity."); changed = true; }
              return true;
            });
            if (notes.length) { try { sessionStorage.setItem("bodegsCartNotice", notes.join("\n")); } catch (e) {} }
            cart.forEach(function (i) {
              var np = map[String(i.productId)];
              var nr = refMap[String(i.productId)];
              if (np != null && Number(i.numericPrice) !== np) { i.numericPrice = np; i.price = np; changed = true; }
              if (nr != null && Number(i.refPrice) !== nr) { i.refPrice = nr; changed = true; }
            });
            if (changed) { localStorage.setItem(key, JSON.stringify(cart)); }
            resolve(changed);
          }, function () { resolve(false); });
      } catch (e) { resolve(false); }
    });
  };
  /* Shows (once) the note left by syncCart. */
  P.showNotice = function () {
    try {
      var t = sessionStorage.getItem("bodegsCartNotice");
      if (!t) { return; }
      sessionStorage.removeItem("bodegsCartNotice");
      var d = document.createElement("div");
      d.setAttribute("role", "alert");
      d.style.cssText = "position:fixed;left:12px;right:12px;top:12px;z-index:99999;background:#fff4e5;color:#7a3b00;border:1px solid #f0b36b;border-radius:12px;padding:12px 14px;font:500 14px/1.4 Arial,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.18);white-space:pre-line";
      d.textContent = t;
      d.onclick = function () { d.remove(); };
      document.body.appendChild(d);
      setTimeout(function () { d.remove(); }, 9000);
    } catch (e) {}
  };
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", P.showNotice); } else { P.showNotice(); }
  window.BODEGSPrice = P;
})();
