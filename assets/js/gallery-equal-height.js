/* Explore the Portfolio gallery: show every artwork at the same height.
   Each piece keeps its own proportions and stays fully visible. Pieces are packed
   into rows that fill the gallery width. Each row gets its own artwork height, the
   height at which that row fills the full width, so every full row is flush left
   and flush right with even gaps. A short last row uses the previous row height. */
(function () {
  var grid = document.getElementById("bz-gallery-grid");
  if (!grid) return;
  var mobileMq = window.matchMedia("(max-width: 640px)");
  var tabletMq = window.matchMedia("(max-width: 1000px)");
  var ratios = {};
  var busy = false;
  var pending = false;
  var lastCols = 0;

  function cards() {
    return Array.prototype.slice.call(grid.querySelectorAll(".bz-card"));
  }

  function ratioOf(card) {
    var img = card.querySelector("img");
    if (!img) return 1;
    var key = img.getAttribute("src");
    if (img.naturalWidth && img.naturalHeight) ratios[key] = img.naturalWidth / img.naturalHeight;
    if (!ratios[key]) {
      if (!img.__eqHook) {
        img.__eqHook = true;
        img.addEventListener("load", schedule);
      }
      return 1;
    }
    return ratios[key];
  }

  function unwrap() {
    var rows = grid.querySelectorAll(".bz-eq-row");
    Array.prototype.forEach.call(rows, function (row) {
      while (row.firstChild) grid.insertBefore(row.firstChild, row);
      row.remove();
    });
  }

  function needsRewrap(cols) {
    if (cols !== lastCols) return true;
    var directCards = Array.prototype.slice.call(grid.children).filter(function (el) {
      return el.classList && el.classList.contains("bz-card");
    });
    if (directCards.length > 0) return true;
    return grid.querySelectorAll(".bz-eq-row").length === 0;
  }

  function layout() {
    pending = false;
    var list = cards();
    if (!list.length) return;
    busy = true;

    var mobile = mobileMq.matches;
    var cols = mobile ? 2 : (tabletMq.matches ? 3 : 4);
    var gap = mobile ? 10 : 18;
    var W = grid.clientWidth;
    if (!W) { busy = false; return; }

    var rewrap = needsRewrap(cols);
    if (rewrap) {
      unwrap();
      lastCols = cols;
    }

    var items = list.map(function (card) { return { card: card, r: ratioOf(card) }; });

    var first = list[0];
    var media = first.querySelector(".bz-card__media");
    var ms = getComputedStyle(media);
    var cs = getComputedStyle(first);
    var padX = parseFloat(ms.paddingLeft) + parseFloat(ms.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
    var padY = parseFloat(ms.paddingTop) + parseFloat(ms.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);

    var refH = (W - gap * (cols - 1)) / cols - padX;
    var maxH = refH * 1.2;

    function rowSum(row) { return row.reduce(function (s, it) { return s + it.r; }, 0); }
    function fitH(row) { return (W - gap * (row.length - 1) - padX * row.length) / rowSum(row); }

    var rows = [];
    for (var i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols));
    var prevH = null;

    rows.forEach(function (row) {
      var wrap = null;
      if (rewrap) {
        wrap = document.createElement("div");
        wrap.className = "bz-eq-row";
        grid.appendChild(wrap);
      }
      var rowH = row.length === cols ? fitH(row) : Math.min(prevH || maxH, fitH(row), maxH);
      prevH = rowH;

      row.forEach(function (it) {
        var artW = it.r * rowH;
        it.card.style.width = (artW + padX) + "px";
        var m = it.card.querySelector(".bz-card__media");
        if (m) m.style.height = (rowH + padY) + "px";
        if (wrap) wrap.appendChild(it.card);
      });
    });

    grid.classList.add("bz-eq");
    busy = false;
  }

  function schedule() {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(layout);
  }

  new MutationObserver(function () {
    if (busy) return;
    schedule();
  }).observe(grid, { childList: true });

  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(schedule, 80); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  schedule();
})();
