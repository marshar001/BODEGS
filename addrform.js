// addrform.js — delivery address helpers shared by checkout.html and profile.html.
// One place for: the 3-address limit, the Home/Work choice, the "use my current location"
// button, the add-address form, and the "are you sure?" pop-up before removing.
(function () {
  var MAX = 3;
  var STATES = ["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT Abuja","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara"];

  var css = document.createElement("style");
  css.textContent =
    ".bx-form label{display:block;margin-bottom:12px;font-size:14px}" +
    ".bx-form input,.bx-form select{display:block;width:100%;box-sizing:border-box;margin-top:5px;padding:12px;border:1px solid rgba(0,0,0,.25);border-radius:10px;font:inherit;background:transparent;color:inherit}" +
    "[data-theme=dark] .bx-form input,[data-theme=dark] .bx-form select{border-color:rgba(255,255,255,.25)}" +
    "[data-theme=dark] .bx-form select option{color:#1b1b1b}" +
    ".bx-form .bx-row{display:flex;gap:10px}.bx-form .bx-row label{flex:1;min-width:0}" +
    ".bx-err{color:#a3392f;font-size:13px;min-height:1em;margin:0 0 8px}" +
    ".bx-loc{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;border:1.5px solid #173b32;background:transparent;color:inherit;border-radius:12px;padding:12px 14px;font:inherit;font-weight:600;cursor:pointer;margin:0 0 14px}" +
    ".bx-loc svg{width:18px;height:18px;flex:none}" +
    ".bx-loc[disabled]{opacity:.6}" +
    ".bx-locbox{display:none;border:1px solid #e0b3ad;background:rgba(163,57,47,.08);border-radius:12px;padding:12px 14px;margin:-4px 0 14px;font-size:13.5px;line-height:1.45}" +
    ".bx-locbox b{display:block;margin-bottom:3px;font-size:14px}" +
    ".bx-locbox button{margin-top:8px;border:0;background:#173b32;color:#fff;border-radius:18px;padding:7px 16px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}" +
    ".bx-save{width:100%;border:0;border-radius:12px;padding:14px;background:#173b32;color:#fff;font:inherit;font-weight:700;cursor:pointer;margin-top:4px}" +
    ".bx-limit{font-size:13.5px;line-height:1.45;opacity:.8;margin:6px 0 0}" +
    ".bx-confirm{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:3000;display:flex;align-items:center;justify-content:center;padding:20px}" +
    ".bx-confirm .bx-box{background:#fff;color:#1b1b1b;border-radius:16px;max-width:340px;width:100%;padding:20px;box-sizing:border-box}" +
    "[data-theme=dark] .bx-confirm .bx-box{background:#2c2c2c;color:#f0f0f0}" +
    ".bx-confirm h4{margin:0 0 6px;font-size:17px}.bx-confirm p{margin:0 0 16px;font-size:14px;line-height:1.45;opacity:.85}" +
    ".bx-confirm .bx-btns{display:flex;gap:10px}" +
    ".bx-confirm button{flex:1;border-radius:12px;padding:12px;font:inherit;font-weight:700;cursor:pointer;border:1.5px solid #173b32;background:transparent;color:inherit}" +
    ".bx-confirm button.bx-yes{background:#a3392f;border-color:#a3392f;color:#fff}";
  document.head.appendChild(css);

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function who(user) { return String((user && user.email) || "guest").toLowerCase(); }
  function key(email) { return "weraeAddresses:" + email; }

  // Load the saved list. Gives every address its own id (older ones had none or shared one),
  // and keeps only the first 3.
  function load(email, meta) {
    var list = [];
    try { var v = JSON.parse(localStorage.getItem(key(email)) || "[]"); if (Array.isArray(v)) list = v; } catch (e) {}
    if (!list.length && meta && Array.isArray(meta.bodegs_addresses)) list = meta.bodegs_addresses.slice();
    var seen = {};
    list.forEach(function (a, i) {
      if (!a.id || seen[a.id]) a.id = "old" + i;
      seen[a.id] = 1;
      if (a.label !== "Home" && a.label !== "Work") a.label = a.label || "Address " + (i + 1);
    });
    return list.slice(0, MAX);
  }

  function save(email, list) {
    try { localStorage.setItem(key(email), JSON.stringify(list)); } catch (e) {}
    try { if (typeof sb !== "undefined" && sb.auth) sb.auth.updateUser({ data: { bodegs_addresses: list } }); } catch (e) {}
  }

  // "Are you sure?" pop-up. onYes runs only if they tap Remove.
  function confirmRemove(a, onYes) {
    var d = document.createElement("div");
    d.className = "bx-confirm";
    d.innerHTML = '<div class="bx-box" role="dialog" aria-modal="true"><h4>Remove this address?</h4>' +
      '<p><b>' + esc(a.label || "Address") + '</b><br>' + esc([a.line, a.city].filter(Boolean).join(", ")) + '</p>' +
      '<div class="bx-btns"><button type="button" class="bx-no">Cancel</button><button type="button" class="bx-yes">Remove</button></div></div>';
    document.body.appendChild(d);
    function close() { if (d.parentNode) d.parentNode.removeChild(d); }
    d.querySelector(".bx-no").addEventListener("click", close);
    d.querySelector(".bx-yes").addEventListener("click", function () { close(); onYes(); });
    d.addEventListener("click", function (e) { if (e.target === d) close(); });
  }

  function matchState(s) {
    s = String(s || "").toLowerCase().replace(/ state$/, "").trim();
    if (!s) return "";
    if (s.indexOf("federal capital") === 0 || s === "abuja") return "FCT Abuja";
    for (var i = 0; i < STATES.length; i++) if (STATES[i].toLowerCase() === s) return STATES[i];
    return "";
  }

  // Fill the street / city / state boxes from the phone's location.
  function locate(box, root) {
    var btn = root.querySelector(".bx-loc");
    var note = root.querySelector(".bx-locbox");
    var err = root.querySelector(".bx-err");
    function showHelp(title, text) {
      note.innerHTML = "<b>" + esc(title) + "</b>" + esc(text) + '<br><button type="button" class="bx-retry">Try again</button>';
      note.style.display = "block";
      note.querySelector(".bx-retry").addEventListener("click", function () { locate(box, root); });
    }
    note.style.display = "none";
    err.textContent = "";
    if (!navigator.geolocation) { showHelp("Location is not available", "This phone or browser cannot share its location. Please type your address."); return; }
    btn.disabled = true;
    var label = btn.querySelector("span");
    var old = label.textContent;
    label.textContent = "Finding your location...";
    function done() { btn.disabled = false; label.textContent = old; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      var url = "https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=" +
        pos.coords.latitude + "&lon=" + pos.coords.longitude;
      fetch(url, { headers: { "Accept": "application/json" } }).then(function (r) { return r.json(); }).then(function (j) {
        done();
        var ad = (j && j.address) || {};
        var street = [ad.house_number, ad.road || ad.pedestrian || ad.neighbourhood].filter(Boolean).join(" ");
        var city = ad.suburb || ad.city_district || ad.town || ad.city || ad.county || ad.village || "";
        var st = matchState(ad.state);
        if (!street && !city && !st) { showHelp("We could not find an address here", "Please type it in yourself."); return; }
        if (street) box.line.value = street;
        if (city) box.city.value = city;
        if (st) box.state.value = st;
        err.textContent = "Location filled in. Please check it, and add your house number if it is missing.";
        err.style.color = "#173b32";
      }).catch(function () {
        done();
        showHelp("Could not read your address", "Check your internet connection, or type your address yourself.");
      });
    }, function (e) {
      done();
      if (e && e.code === 1) showHelp("Turn on location services", "Allow BODEGS to use your location: open your phone's Settings, then Location, and allow it for this app or browser. Then tap Try again.");
      else showHelp("Could not get your location", "Make sure your phone's location is on and you are not indoors with no signal, then try again.");
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  }

  // Builds the add-address form inside `container`.
  // opts: { name, phone, usedLabels:[...], onSave(address), submitText }
  function renderForm(container, opts) {
    opts = opts || {};
    var used = opts.usedLabels || [];
    var firstLabel = used.indexOf("Home") === -1 ? "Home" : "Work";
    container.innerHTML =
      '<div class="bx-form">' +
      '<button type="button" class="bx-loc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8"/></svg><span>Use my current location</span></button>' +
      '<div class="bx-locbox"></div>' +
      '<label>Address type<select id="bxLabel"><option value="Home">Home</option><option value="Work">Work</option></select></label>' +
      '<label>Full name<input id="bxName" type="text" placeholder="Full name" autocomplete="name"></label>' +
      '<label>Phone number<input id="bxPhone" type="tel" placeholder="Phone number" autocomplete="tel"></label>' +
      '<label>House number, street name<input id="bxLine" type="text" placeholder="House number, street name, landmark"></label>' +
      '<div class="bx-row"><label>City / Area<input id="bxCity" type="text" placeholder="City or area"></label>' +
      '<label>State<select id="bxState"><option value="">Select state</option>' +
      STATES.map(function (s) { return '<option value="' + s + '">' + s + '</option>'; }).join("") + '</select></label></div>' +
      '<p class="bx-err"></p>' +
      '<button type="button" class="bx-save">' + esc(opts.submitText || "Save address") + '</button></div>';
    var q = function (s) { return container.querySelector(s); };
    q("#bxLabel").value = firstLabel;
    q("#bxName").value = opts.name || "";
    q("#bxPhone").value = opts.phone || "";
    var box = { line: q("#bxLine"), city: q("#bxCity"), state: q("#bxState") };
    q(".bx-loc").addEventListener("click", function () { locate(box, container); });
    q(".bx-save").addEventListener("click", function () {
      var a = {
        label: q("#bxLabel").value,
        name: q("#bxName").value.trim(),
        phone: q("#bxPhone").value.trim(),
        line: box.line.value.trim(),
        city: box.city.value.trim(),
        state: box.state.value
      };
      var err = q(".bx-err");
      err.style.color = "";
      if (!a.name || !a.phone || !a.line || !a.city || !a.state) { err.textContent = "Please fill in every box."; return; }
      if (a.phone.replace(/\D/g, "").length < 10) { err.textContent = "Please enter a valid phone number."; return; }
      a.id = String(Date.now());
      opts.onSave(a);
    });
  }

  window.BodegsAddr = {
    MAX: MAX, STATES: STATES, who: who, load: load, save: save,
    confirmRemove: confirmRemove, renderForm: renderForm,
    limitText: "You can save up to " + MAX + " addresses. Remove one to add another."
  };
})();
