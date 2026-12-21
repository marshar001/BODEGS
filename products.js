/* BODEGS — CENTRAL PRODUCT DATA
   Products now come from the BODEGS database (Supabase).
   If the database cannot be reached, the list stays empty and the pages say so.

   Pages that use this file must load these two scripts BEFORE it:
     <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
     <script src="supabase.js"></script>
   and must wait for  window.BODEGS.ready  before reading products.
*/

/* No built-in demo products any more: the shop shows only what real sellers have added. */
const BODEGS_FALLBACK_PRODUCTS = [];

/* The live list. It starts empty and is filled with the
   database products as soon as they arrive. The same array object is kept so
   anything holding a reference to it sees the update. */
const BODEGS_PRODUCTS = BODEGS_FALLBACK_PRODUCTS.slice();

function getAllProducts() {
  return BODEGS_PRODUCTS.slice();
}

function getProductById(productId) {
  return BODEGS_PRODUCTS.find(product => product.id === productId) || null;
}

function getProductBySlug(slug) {
  return BODEGS_PRODUCTS.find(product => product.slug === slug) || null;
}

function formatCurrency(amount, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
}

/* Percent off and naira saved, worked out from the real prices. */
function discountInfo(product) {
  const was = Number(product.wasPrice) || 0;
  const saved = Math.round(was - (Number(product.price) || 0));
  const pct = was > 0 ? Math.max(1, Math.round(saved / was * 100)) : (Number(product.discountPercent) || 0);
  return { pct: pct, saved: saved, money: formatCurrency(saved, product.currency || "NGN") };
}

/* Product page only: a red "30% discount" box and a green "₦13,050 saved" box on one line. */
function saleChips(product) {
  if (!product || !product.onSale || !product.wasPrice) { return null; }
  const d = discountInfo(product);
  const row = document.createElement("div");
  row.className = "sale-chips";
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 8px;";
  function chip(text, strong) {
    const s = document.createElement("span");
    s.className = "sale-chip";
    s.textContent = text;
    s.style.fontWeight = strong ? "700" : "500";
    return s;
  }
  if (!document.getElementById("saleChipCss")) {
    const st = document.createElement("style");
    st.id = "saleChipCss";
    st.textContent = ".sale-chip{display:inline-block;padding:5px 11px;border-radius:9px;font-size:13px;line-height:1.3;color:#14633a;background:rgba(31,157,85,.13)}" +
      "[data-theme=dark] .sale-chip{color:#5fe39a;background:rgba(95,227,154,.14)}";
    document.head.appendChild(st);
  }
  row.appendChild(chip(d.pct + "% discount", true));
  row.appendChild(chip(d.money + " saved", false));
  return row;
}

/* A small "was price + percent off" line for a product on promotion (null when there is none). */
function saleLine(product) {
  if (!product || !product.onSale || !product.wasPrice) { return null; }
  const el = document.createElement("span");
  el.className = "sale-line";
  el.style.cssText = "display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:500;";
  const off = document.createElement("b");
  off.textContent = "-" + discountInfo(product).pct + "%";
  off.style.cssText = "border:1px solid #d9480f;color:#d9480f;border-radius:4px;padding:1px 6px;font-weight:700;line-height:1.3;";
  const was = document.createElement("s");
  was.textContent = formatCurrency(product.wasPrice, product.currency || "NGN");
  was.style.cssText = "color:#8a8a8a;";
  el.appendChild(off); el.appendChild(was);
  return el;
}

/* Old (struck-through) price that sits beside the sale price, and the "35% discount" words that go under it. */
function saleOld(product) {
  if (!product || !product.onSale || !product.wasPrice) { return null; }
  const was = document.createElement("s");
  was.className = "sale-old";
  was.textContent = formatCurrency(product.wasPrice, product.currency || "NGN");
  was.style.cssText = "color:#8a8a8a;font-weight:500;font-size:.72em;margin-left:7px;white-space:nowrap;";
  return was;
}
function saleText(product) {
  if (!product || !product.onSale || !product.wasPrice) { return null; }
  const t = document.createElement("div");
  t.className = "sale-text";
  t.textContent = discountInfo(product).pct + "% discount";
  t.style.cssText = "color:#d9480f;font-weight:700;font-size:12px;line-height:1.3;";
  return t;
}

/* Writes a price into an element with a smaller currency sign (the naira sign looks too big at full size). */
function setPrice(element, amount, currency = "NGN") {
  const text = formatCurrency(amount, currency);
  element.textContent = "";
  const match = text.match(/^([^0-9\s]+)\s*(.*)$/);
  if (!match) { element.textContent = text; return; }
  const sign = document.createElement("span");
  sign.className = "cur";
  sign.textContent = match[1];
  element.appendChild(sign);
  element.appendChild(document.createTextNode(match[2]));
}

/* Temporary migration helper (kept from the old file). */
function getProductLegacyUrl(productId) {
  const legacyUrls = {
    prod_premium_handbag: "product.html",
    prod_classic_sneakers: "product-sneakers.html",
    prod_designer_jacket: "product-jacket.html",
    prod_leather_shoes: "product-leather-shoes.html"
  };
  return legacyUrls[productId] || "product.html";
}

/* Turn one database row into the shape the pages already expect. */
function fromDatabaseRow(row) {
  const seller = row.sellers || {};
  const images =
    Array.isArray(row.images) && row.images.length
      ? row.images
      : (row.image_url ? [row.image_url] : []);

  // What the buyer pays: the promotion price while a promotion is running, otherwise the normal price.
  const base = Number(row.price_ngn);
  const ref = row.reference_price != null ? Number(row.reference_price) : base;
  const pct = Number(row.discount_percent) || 0;
  const nowMs = Date.now();
  const onSale = pct > 0 && !!row.promo_start && !!row.promo_end &&
    nowMs >= new Date(row.promo_start).getTime() && nowMs <= new Date(row.promo_end).getTime();
  const offAmt = row.discount_amount != null ? Number(row.discount_amount) : Math.round(ref * pct / 100 * 100) / 100;
  const sellPrice = onSale ? Math.max(Math.round((ref - offAmt) * 100) / 100, base) : ref;

  return {
    id: row.id,
    name: row.name,
    slug: row.id,
    price: sellPrice,
    wasPrice: onSale ? ref : null,
    discountPercent: onSale ? pct : 0,
    onSale: onSale,
    currency: "NGN",
    description: row.description || "",
    category: row.category,
    audience: row.audience || "",
    subtype: row.subtype || "",
    sellerId: row.seller_id,
    sellerName: seller.boutique_name || "BODEGS Seller",
    sellerVerified: !!seller.verified,
    productVerified: !!seller.verified,
    condition: row.condition || undefined,
    inventory: row.inventory,
    images: images,
    colors: Array.isArray(row.colors) ? row.colors : [],
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    sizeStock: (row.size_stock && typeof row.size_stock === "object") ? row.size_stock : null,
    material: row.material || "",
    composition: row.composition || "",
    fit: row.fit || "",
    care: row.care || ""
  };
}

/* Load products from the database. Never rejects: resolves "database" when the
   products loaded, or "fallback" when they could not be reached. */
const PRODUCTS_CACHE_KEY = "bodegsProductsCache2";
const PRODUCTS_CACHE_MS = 2 * 60 * 1000;

function readProductsCache() {
  try {
    const v = JSON.parse(sessionStorage.getItem(PRODUCTS_CACHE_KEY) || "null");
    /* Coming BACK to Home (browser history carries a saved spot): use the saved products even if older,
       so the page appears at once instead of waiting for the network. */
    let back = false;
    try { back = !!(history.state && history.state.bodegsHome) || ((document.referrer || "").indexOf(location.origin) === 0 && !!sessionStorage.getItem("bodegsHomeState")); } catch (e) {}
    const maxAge = back ? 30 * 60 * 1000 : PRODUCTS_CACHE_MS;
    if (v && Array.isArray(v.rows) && Date.now() - Number(v.t || 0) < maxAge) return v.rows;
  } catch (e) {}
  return null;
}

function writeProductsCache(rows) {
  try { sessionStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify({ t: Date.now(), rows: rows })); } catch (e) {}
}

/* Normal page loads reuse products fetched in the last 2 minutes (fast, light on
   the server). Pull-to-refresh and "Try again" always ask the database (force). */
function loadProductsFromDatabase(force) {
  if (!force) {
    const cached = readProductsCache();
    if (cached) {
      BODEGS_PRODUCTS.splice(0, BODEGS_PRODUCTS.length, ...cached.map(fromDatabaseRow));
      return Promise.resolve("database");
    }
  }
  // One quick retry helps on slow or dropping mobile networks.
  return fetchProductsFromDatabase().then(status =>
    status === "fallback" ? fetchProductsFromDatabase() : status
  );
}

function fetchProductsFromDatabase() {
  const TIMEOUT_MS = 12000;

  if (typeof sb === "undefined") {
    return Promise.resolve("fallback");
  }

  const BASE_COLUMNS =
    "id, name, description, price_ngn, category, condition, inventory, " +
    "images, colors, image_url, seller_id, sellers(boutique_name, verified)";

  function query(columns) {
    return sb
      .from("products")
      .select(columns)
      .eq("active", true)
      .order("created_at", { ascending: false });
  }

  // Ask for the newer detail columns (sizes, material...). If the database
  // does not have them yet, quietly fall back to the basic columns.
  const PRICE_COLUMNS = ", reference_price, discount_percent, discount_amount, promo_start, promo_end";
  const DETAIL_COLUMNS = ", sizes, size_stock, material, composition, fit, care";
  const DETAIL_OLD = ", sizes, material, composition, fit, care";
  const FOR_COLUMNS = ", audience, subtype";
  const request = query(BASE_COLUMNS + DETAIL_COLUMNS + PRICE_COLUMNS + FOR_COLUMNS)
    .then(result => result.error ? query(BASE_COLUMNS + DETAIL_OLD + PRICE_COLUMNS + FOR_COLUMNS) : result)
    .then(result => result.error ? query(BASE_COLUMNS + DETAIL_OLD + PRICE_COLUMNS) : result)
    .then(result => result.error ? query(BASE_COLUMNS + DETAIL_OLD) : result)
    .then(result => result.error ? query(BASE_COLUMNS) : result)
    .then(result => {
      if (result.error) { throw result.error; }
      BODEGS_PRODUCTS.splice(
        0,
        BODEGS_PRODUCTS.length,
        ...result.data.map(fromDatabaseRow)
      );
      writeProductsCache(result.data);
      return "database";
    });

  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS)
  );

  return Promise.race([request, timeout]).catch(error => {
    console.warn("BODEGS: could not load products.", error);
    return "fallback";
  });
}

window.BODEGS = {
  products: BODEGS_PRODUCTS,
  ready: loadProductsFromDatabase(false),
  reload: function () { return loadProductsFromDatabase(true); },
  getAllProducts,
  getProductById,
  getProductBySlug,
  formatCurrency,
  setPrice,
  saleLine,
  saleOld,
  saleText,
  saleChips,
  getProductLegacyUrl
};
