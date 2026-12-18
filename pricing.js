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
          .select("id, price_ngn, reference_price, discount_percent, discount_amount, promo_start, promo_end")
          .in("id", ids).then(function (res) {
            if (res.error || !res.data) { return resolve(false); }
            var map = {}, refMap = {};
            res.data.forEach(function (r) { map[String(r.id)] = P.sell(r); refMap[String(r.id)] = P.ref(r); });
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
  window.BODEGSPrice = P;
})();
