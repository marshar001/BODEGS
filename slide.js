/* BODEGS page slide (like Temu / Shein): opening a product is normal (no slide);
   going back slides the product page out to the right. Uses the browser's own page-transition feature;
   browsers that don't have it simply open the page normally. Add in <head> of Home and the product page. */
(function () {
  try {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var st = document.createElement("style");
    st.textContent =
      "@view-transition{navigation:auto}" +
      "::view-transition-group(root){animation-duration:.32s;animation-timing-function:cubic-bezier(.22,.8,.3,1)}" +
      "::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}" +
      /* forward: new page slides in from the right over the old one, which moves left a little */
      "::view-transition-old(root){animation:bdgOldFwd .32s cubic-bezier(.22,.8,.3,1) both}" +
      "::view-transition-new(root){animation:bdgNewFwd .32s cubic-bezier(.22,.8,.3,1) both}" +
      "@keyframes bdgOldFwd{to{transform:translateX(-22%);opacity:.6}}" +
      "@keyframes bdgNewFwd{from{transform:translateX(100%)}to{transform:none}}" +
      /* back: the page you are leaving slides out to the right, uncovering the one underneath */
      "html.bdg-back::view-transition-old(root){animation:bdgOldBack .32s cubic-bezier(.22,.8,.3,1) both;z-index:2}" +
      "html.bdg-back::view-transition-new(root){animation:bdgNewBack .32s cubic-bezier(.22,.8,.3,1) both;z-index:1}" +
      "@keyframes bdgOldBack{from{transform:none}to{transform:translateX(100%)}}" +
      "@keyframes bdgNewBack{from{transform:translateX(-22%);opacity:.6}to{transform:none;opacity:1}}";
    (document.head || document.documentElement).appendChild(st);

    window.addEventListener("pagereveal", function (e) {
      try {
        var a = window.navigation && navigation.activation;
        if (!a || !e.viewTransition) return;
        var v0 = e.viewTransition;
        try { v0.ready.catch(function () {}); v0.finished.catch(function () {}); v0.updateCallbackDone.catch(function () {}); } catch (x) {}
        var back = a.navigationType === "traverse" && a.from && a.entry && a.from.index > a.entry.index;
        if (!back) { try { var vt = e.viewTransition; vt.ready.catch(function () {}); vt.finished.catch(function () {}); vt.updateCallbackDone.catch(function () {}); vt.skipTransition(); } catch (x) {} return; }   /* opening a page: normal, no slide */
        if (back) {
          document.documentElement.classList.add("bdg-back");
          e.viewTransition.finished.then(function () { document.documentElement.classList.remove("bdg-back"); }, function () { document.documentElement.classList.remove("bdg-back"); });
        }
      } catch (err) {}
    });
  } catch (e) {}
})();
