(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  var cfg = window.BRUZART_CONFIG || {
    STORE_URL: "https://2zwzfw-zs.myshopify.com",
    SHOP_COLLECTIONS: {},
    CONTACT_EMAIL: "info@bruzart.com",
    INSTAGRAM_URL: "https://www.instagram.com/bruza_art/"
  };
  var artworks = Array.isArray(window.BRUZART_ARTWORKS) ? window.BRUZART_ARTWORKS.slice() : [];

  function shopUrlFor(category) {
    var base = String(cfg.STORE_URL || "https://2zwzfw-zs.myshopify.com").replace(/\/$/, "");
    if (!category || category === "root") return base;
    var SHOP_MAP = {
      paintings: "originals", figurative: "originals", neon: "originals", abstract: "originals",
      drawings: "prints", color: "prints", pencil: "prints", ink: "prints",
      "drawing-studies": "prints", "drawing-early": "prints",
      sculpture: "more", "mixed-media": "more", "sculpture-early": "more", "sculpture-studies": "more",
      "tv-art": "friends"
    };
    var key = SHOP_MAP[category] || category;
    var path = (cfg.SHOP_COLLECTIONS && cfg.SHOP_COLLECTIONS[key]) || "";
    return path ? base + path : base;
  }

  // Hydrate all shop links from single config constant
  function hydrateShopLinks() {
    document.querySelectorAll("[data-shop-link]").forEach(function (a) {
      var cat = a.getAttribute("data-shop-link");
      a.setAttribute("href", shopUrlFor(cat));
    });
  }

  // 1. Cosmic swirl backdrop stars & cursor parallax
  function initCosmos() {
    var cosmos = document.getElementById("bz-cosmos");
    if (!cosmos) return;
    var layerA = cosmos.querySelector(".bz-cosmos__stars--a");
    var layerB = cosmos.querySelector(".bz-cosmos__stars--b");

    function sprinkle(el, count, min, max, color) {
      if (!el) return;
      var parts = [];
      for (var i = 0; i < count; i++) {
        var s = (min + Math.random() * (max - min)).toFixed(1);
        parts.push(
          (Math.random() * 100).toFixed(2) + "vw " +
          (Math.random() * 220).toFixed(2) + "vh 0 " + s + "px " + color
        );
      }
      el.style.boxShadow = parts.join(",");
    }
    sprinkle(layerA, 75, 0.4, 1.3, "rgba(245,230,255,.76)");
    sprinkle(layerB, 42, 0.8, 2.1, "rgba(196,160,255,.58)");

    if (reduceMotion) return;

    var mx = 0, my = 0, tx = 0, ty = 0, running = false;
    var stills = document.querySelectorAll("[data-bz-still]");

    function tick() {
      tx += (mx - tx) * 0.08;
      ty += (my - ty) * 0.08;
      root.style.setProperty("--mx", tx.toFixed(3));
      root.style.setProperty("--my", ty.toFixed(3));
      stills.forEach(function (el, i) {
        var depth = 6 + i * 4;
        el.style.setProperty("--px", (tx * depth).toFixed(2));
        el.style.setProperty("--py", (ty * depth * 0.55).toFixed(2));
      });
      if (Math.abs(mx - tx) > 0.001 || Math.abs(my - ty) > 0.001) {
        running = true;
        window.requestAnimationFrame(tick);
      } else {
        running = false;
      }
    }

    window.addEventListener("pointermove", function (e) {
      var w = window.innerWidth || 1;
      var h = window.innerHeight || 1;
      mx = (e.clientX / w) - 0.5;
      my = (e.clientY / h) - 0.5;
      if (!running) {
        running = true;
        window.requestAnimationFrame(tick);
      }
    }, { passive: true });
  }

  // 2. Interactive Polaroid Fan in Hero
  function initPolaroids() {
    var fan = document.querySelector("[data-bz-gallery]");
    if (!fan) return;
    var stills = fan.querySelectorAll("[data-bz-still]");
    function setActive(id) {
      fan.setAttribute("data-active", id || "");
    }
    stills.forEach(function (el) {
      var id = el.getAttribute("data-still");
      el.addEventListener("pointerenter", function () { setActive(id); });
      el.addEventListener("pointerleave", function () { setActive(""); });
      el.addEventListener("focus", function () { setActive(id); });
      el.addEventListener("blur", function () { setActive(""); });
    });
  }

  // 3. Scroll reveal
  function initReveal() {
    var els = document.querySelectorAll("[data-reveal]");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  // 4. Mobile menu drawer
  function initMobileNav() {
    var btn = document.getElementById("bz-menu-btn");
    var drawer = document.getElementById("bz-mobile-nav");
    if (!btn || !drawer) return;
    btn.addEventListener("click", function () {
      var open = drawer.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        drawer.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // 5. Interactive Gallery + Filters + Shuffle + Lightbox
  var activeCategory = "all";
  var currentList = artworks.slice();
  var lightboxIndex = 0;
  var lastTrigger = null;
  // The lightbox pages through its own list, scoped to one category,
  // so Prev/Next never wander across all works.
  var lightboxList = [];

  var gridEl = document.getElementById("bz-gallery-grid");
  var filterBtns = document.querySelectorAll(".bz-filter");
  var lbEl = document.getElementById("bz-lightbox");
  var lbImg = document.getElementById("bz-lb-img");
  var lbBadge = document.getElementById("bz-lb-badge");
  var lbTitle = document.getElementById("bz-lb-title");
  var lbMeta = document.getElementById("bz-lb-meta");
  var lbStory = document.getElementById("bz-lb-story");
  var lbShop = document.getElementById("bz-lb-shop");
  var lbCounter = document.getElementById("bz-lb-counter");

  var GROUPS = { paintings: 1, drawings: 1, sculpture: 1 };
  function matchesCat(item, cat) {
    if (cat === "all") return true;
    if (cat === "tv-art") return item.category === "tv-art" || item.tvArt === true;
    if (GROUPS[cat]) return item.group === cat;
    return item.category === cat;
  }

  function updateCounts() {
    filterBtns.forEach(function (btn) {
      var cat = btn.getAttribute("data-cat");
      var badge = btn.querySelector(".bz-count");
      if (badge) badge.textContent = String(artworks.filter(function (item) { return matchesCat(item, cat); }).length);
    });
  }

  // In-place pagination: 12 works (4 x 3) per page on desktop, 8 (2 x 4) on mobile.
  // Page height never grows, however many works a category holds.
  var mobileMq = window.matchMedia("(max-width: 640px)");
  function pageSize() { return mobileMq.matches ? 8 : 12; }
  var currentPage = 1;
  var moreWrap = document.getElementById("bz-gallery-more-wrap");
  var pagerEl = document.getElementById("bz-gallery-pager");
  var pageListEl = document.getElementById("bz-page-list");
  var pagePrevBtn = document.getElementById("bz-page-prev");
  var pageNextBtn = document.getElementById("bz-page-next");
  var shownEl = document.getElementById("bz-gallery-shown");

  function totalPages() { return Math.max(1, Math.ceil(currentList.length / pageSize())); }

  // Smart page list: 1 ... around the current page ... last
  function pageNumbers(cur, total) {
    var out = [];
    if (total <= 7) {
      for (var i = 1; i <= total; i++) out.push(i);
      return out;
    }
    var set = {};
    [1, total, cur - 1, cur, cur + 1].forEach(function (n) { if (n >= 1 && n <= total) set[n] = true; });
    if (cur <= 3) { set[2] = true; set[3] = true; set[4] = true; }
    if (cur >= total - 2) { set[total - 1] = true; set[total - 2] = true; set[total - 3] = true; }
    var nums = Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
    nums.forEach(function (n, i) {
      if (i > 0 && n - nums[i - 1] > 1) out.push("gap");
      out.push(n);
    });
    return out;
  }

  function renderPager() {
    var total = totalPages();
    var size = pageSize();
    var start = (currentPage - 1) * size;
    var end = Math.min(start + size, currentList.length);
    if (shownEl) {
      shownEl.textContent = currentList.length
        ? "Showing " + (start + 1) + "-" + end + " of " + currentList.length + " works"
        : "No works to show";
    }
    if (pagerEl) pagerEl.hidden = total <= 1;
    if (pagePrevBtn) pagePrevBtn.disabled = currentPage <= 1;
    if (pageNextBtn) pageNextBtn.disabled = currentPage >= total;
    if (!pageListEl) return;
    pageListEl.innerHTML = "";
    pageNumbers(currentPage, total).forEach(function (n) {
      if (n === "gap") {
        var g = document.createElement("span");
        g.className = "bz-pager__gap";
        g.setAttribute("aria-hidden", "true");
        g.innerHTML = "&hellip;";
        pageListEl.appendChild(g);
        return;
      }
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bz-pager__num" + (n === currentPage ? " is-active" : "");
      b.textContent = String(n);
      b.setAttribute("aria-label", "Page " + n);
      if (n === currentPage) b.setAttribute("aria-current", "page");
      b.addEventListener("click", function () { goToPage(n); });
      pageListEl.appendChild(b);
    });
  }

  // Gently bring the gallery filter bar back into view if the user has scrolled past it
  function scrollToGalleryTop() {
    var target = document.querySelector("#gallery .bz-filters") || document.getElementById("gallery");
    if (!target) return;
    var header = document.querySelector(".bz-header");
    var offset = (header ? header.getBoundingClientRect().height : 0) + 16;
    var top = target.getBoundingClientRect().top;
    if (top < offset) {
      window.scrollTo({ top: window.scrollY + top - offset, behavior: reduceMotion ? "auto" : "smooth" });
    }
  }

  function goToPage(n) {
    var total = totalPages();
    n = Math.min(Math.max(1, n), total);
    if (n === currentPage) return;
    currentPage = n;
    renderGallery(currentList, true);
    scrollToGalleryTop();
  }

  function renderGallery(list, keepPage) {
    if (!gridEl) return;
    currentList = list.slice();
    if (!keepPage) currentPage = 1;
    var size = pageSize();
    if (currentPage > totalPages()) currentPage = totalPages();
    var pageStart = (currentPage - 1) * size;
    var shown = currentList.slice(pageStart, pageStart + size);
    gridEl.innerHTML = "";
    var frag = document.createDocumentFragment();
    shown.forEach(function (item, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bz-card";
      btn.setAttribute("data-cat", item.category);
      btn.setAttribute("data-art-id", item.id);
      btn.setAttribute("aria-label", "Inspect " + item.title + ", " + item.categoryLabel);
      var altBits = [item.medium, item.year].filter(Boolean).join(", ").replace(/"/g, "&quot;");
      btn.innerHTML =
        '<div class="bz-card__media">' +
          '<img src="' + item.image + '" alt="' + item.title.replace(/"/g, "&quot;") + ' by Scott Bruza' + (altBits ? ', ' + altBits : '') + '" loading="lazy" decoding="async">' +
        '</div>' +
        '<div class="bz-card__body">' +
          '<h3 class="bz-card__title">' + item.title + '</h3>' +
          '<p class="bz-card__meta">' + [item.categoryLabel, item.year].filter(Boolean).join(' &middot; ') + '</p>' +
          (item.credit ? '<span class="bz-card__credit">&#9733; ' + item.credit + '</span>' : '') +
        '</div>';

      frag.appendChild(btn);
    });
    gridEl.appendChild(frag);
    if (moreWrap) moreWrap.hidden = currentList.length === 0;
    renderPager();
  }

  function applyFilter(cat) {
    activeCategory = cat || "all";
    filterBtns.forEach(function (btn) {
      var on = btn.getAttribute("data-cat") === activeCategory;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var filtered = artworks.filter(function (item) { return matchesCat(item, activeCategory); });
    renderGallery(filtered);
    updateFilterRows();
  }

  // Parent group for the active filter (so the parent tab stays highlighted)
  var SUB_GROUP = {
    figurative: "paintings", neon: "paintings", abstract: "paintings",
    color: "drawings", pencil: "drawings", ink: "drawings", "drawing-studies": "drawings", "drawing-early": "drawings",
    "mixed-media": "sculpture", "sculpture-early": "sculpture", "sculpture-studies": "sculpture"
  };
  function activeGroup() {
    if (GROUPS[activeCategory]) return activeCategory;
    return SUB_GROUP[activeCategory] || null;
  }
  // Show only the main row, plus the one matching sub-row for Paintings, Drawings or Sculpture
  function updateFilterRows() {
    var group = activeGroup();
    document.querySelectorAll(".bz-filters__row--sub").forEach(function (row) {
      row.hidden = row.getAttribute("data-subrow") !== group;
    });
    filterBtns.forEach(function (btn) {
      var cat = btn.getAttribute("data-cat");
      var on = cat === activeCategory || (!!GROUPS[cat] && cat === group);
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function shuffleGallery() {
    var copy = currentList.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    renderGallery(copy);
  }

  function isTvArt(item) {
    return item.category === "tv-art" || item.tvArt === true;
  }

  // A piece's own category: FRIENDS / TV Art pieces group together,
  // everything else groups by Paintings, Drawings, Sculpture or Photography.
  function categoryListFor(item) {
    if (isTvArt(item)) return artworks.filter(isTvArt);
    var g = item.group || item.category;
    return artworks.filter(function (a) { return (a.group || a.category) === g; });
  }

  function openScoped(list, item, triggerEl) {
    var idx = list.findIndex(function (a) { return a.id === item.id; });
    if (idx === -1) { list = categoryListFor(item); idx = list.findIndex(function (a) { return a.id === item.id; }); }
    if (idx === -1) { list = [item]; idx = 0; }
    lightboxList = list.slice();
    openLightbox(idx, triggerEl);
  }

  // Gallery card: a specific tab or sub-filter scopes to that list (keeping any
  // Studio Shuffle order); All Works scopes to the clicked piece's category.
  function openFromGallery(item, triggerEl) {
    if (activeCategory !== "all") openScoped(currentList, item, triggerEl);
    else openScoped(categoryListFor(item), item, triggerEl);
  }

  function renderLightboxItem(index) {
    if (!lightboxList.length) return;
    lightboxIndex = (index + lightboxList.length) % lightboxList.length;
    var item = lightboxList[lightboxIndex];
    lbImg.src = item.image;
    lbImg.alt = item.title + " by Scott Bruza, " + item.medium;
    lbBadge.textContent = item.categoryLabel;
    lbTitle.textContent = item.title;
    lbMeta.textContent = (item.year ? item.year + " · " : "") + item.medium + (item.credit ? " · " + item.credit : "");
    lbStory.textContent = item.story;
    lbShop.href = shopUrlFor(item.category);
    lbCounter.textContent = (lightboxIndex + 1) + " / " + lightboxList.length;
  }

  function openLightbox(index, triggerEl) {
    if (!lbEl) return;
    lastTrigger = triggerEl || document.activeElement;
    renderLightboxItem(index);
    lbEl.classList.add("is-open");
    lbEl.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var closeBtn = document.getElementById("bz-lb-close");
    if (closeBtn) closeBtn.focus();
  }

  // Hero Polaroids and any other artwork trigger: scope to the piece's category
  function openArtworkById(id, triggerEl) {
    var item = artworks.find(function (a) { return a.id === id; });
    if (item) openScoped(categoryListFor(item), item, triggerEl);
  }

  // Surprise me: pick any work, then scope Prev/Next to that work's category
  function openRandomArtwork(triggerEl) {
    if (!artworks.length) return;
    var current = lbEl && lbEl.classList.contains("is-open") ? lightboxList[lightboxIndex] : null;
    var item = artworks[Math.floor(Math.random() * artworks.length)];
    if (current && artworks.length > 1 && item.id === current.id) {
      item = artworks[(artworks.indexOf(item) + 1) % artworks.length];
    }
    openScoped(categoryListFor(item), item, triggerEl);
  }

  function closeLightbox() {
    if (!lbEl) return;
    lbEl.classList.remove("is-open");
    lbEl.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
  }

  function initGalleryAndLightbox() {
    if (gridEl) {
      gridEl.addEventListener("click", function (e) {
        var btn = e.target && e.target.closest ? e.target.closest(".bz-card") : null;
        if (!btn || !gridEl.contains(btn)) return;
        var id = btn.getAttribute("data-art-id");
        var item = currentList.find(function (a) { return a.id === id; }) || artworks.find(function (a) { return a.id === id; });
        if (item) openFromGallery(item, btn);
      });
    }
    updateCounts();
    applyFilter("all");

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyFilter(btn.getAttribute("data-cat"));
      });
    });

    // Hero quick-jump pills filter the gallery & scroll smoothly
    document.querySelectorAll("[data-jump-cat]").forEach(function (pill) {
      pill.addEventListener("click", function (e) {
        var cat = pill.getAttribute("data-jump-cat");
        var gallerySec = document.getElementById("gallery");
        if (gallerySec && cat) {
          e.preventDefault();
          applyFilter(cat);
          gallerySec.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
        }
      });
    });

    // Any element with data-open-art opens that artwork directly in the lightbox
    document.querySelectorAll("[data-open-art]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        openArtworkById(el.getAttribute("data-open-art"), el);
      });
    });

    // Shuffle & Surprise Me buttons
    var shuffleBtn = document.getElementById("bz-shuffle-btn");
    if (shuffleBtn) shuffleBtn.addEventListener("click", shuffleGallery);
    if (pagePrevBtn) pagePrevBtn.addEventListener("click", function () { goToPage(currentPage - 1); });
    if (pageNextBtn) pageNextBtn.addEventListener("click", function () { goToPage(currentPage + 1); });
    // Keep the same works in view when crossing the mobile breakpoint
    var onMq = function () {
      currentPage = 1;
      renderGallery(currentList, true);
    };
    if (mobileMq.addEventListener) mobileMq.addEventListener("change", onMq);
    else if (mobileMq.addListener) mobileMq.addListener(onMq);

    document.querySelectorAll("[data-surprise-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () { openRandomArtwork(btn); });
    });

    // Lightbox controls
    var prevBtn = document.getElementById("bz-lb-prev");
    var nextBtn = document.getElementById("bz-lb-next");
    var closeBtn = document.getElementById("bz-lb-close");
    var randBtn = document.getElementById("bz-lb-random");
    if (prevBtn) prevBtn.addEventListener("click", function () { renderLightboxItem(lightboxIndex - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { renderLightboxItem(lightboxIndex + 1); });
    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
    if (randBtn) randBtn.addEventListener("click", function () { openRandomArtwork(randBtn); });

    if (lbEl) {
      lbEl.addEventListener("click", function (e) {
        if (e.target === lbEl) closeLightbox();
      });
    }

    document.addEventListener("keydown", function (e) {
      if (!lbEl || !lbEl.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") renderLightboxItem(lightboxIndex - 1);
      else if (e.key === "ArrowRight") renderLightboxItem(lightboxIndex + 1);
    });

    // Touch swipe in lightbox
    var touchX = 0;
    if (lbEl) {
      lbEl.addEventListener("touchstart", function (e) {
        if (e.touches && e.touches.length) touchX = e.touches[0].clientX;
      }, { passive: true });
      lbEl.addEventListener("touchend", function (e) {
        if (!e.changedTouches || !e.changedTouches.length) return;
        var dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 48) {
          renderLightboxItem(dx > 0 ? lightboxIndex - 1 : lightboxIndex + 1);
        }
      }, { passive: true });
    }
  }

  hydrateShopLinks();
  initCosmos();

  function initScottPhotos() {
    var viewer = document.getElementById("bz-photo-viewer");
    if (!viewer) return;
    var triggers = Array.prototype.slice.call(document.querySelectorAll("[data-scott-photo]"));
    if (!triggers.length) return;
    // Unique photos in page order (the NOHO 2022 portrait also appears in the strip)
    var photos = [];
    triggers.forEach(function (el) {
      var src = el.getAttribute("data-scott-photo");
      if (!photos.some(function (p) { return p.src === src; })) {
        var img = el.querySelector("img");
        photos.push({ src: src, caption: el.getAttribute("data-scott-caption") || "", alt: img ? img.alt : "" });
      }
    });
    var imgEl = document.getElementById("bz-pv-img");
    var capEl = document.getElementById("bz-pv-cap");
    var idx = 0;
    var lastTrigger = null;
    function show(i) {
      idx = (i + photos.length) % photos.length;
      imgEl.src = photos[idx].src;
      imgEl.alt = photos[idx].alt;
      capEl.textContent = photos[idx].caption;
    }
    function open(el) {
      lastTrigger = el;
      var src = el.getAttribute("data-scott-photo");
      show(photos.findIndex(function (p) { return p.src === src; }));
      viewer.classList.add("is-open");
      viewer.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      document.getElementById("bz-pv-close").focus();
    }
    function close() {
      viewer.classList.remove("is-open");
      viewer.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastTrigger) lastTrigger.focus();
    }
    triggers.forEach(function (el) { el.addEventListener("click", function () { open(el); }); });
    document.getElementById("bz-pv-close").addEventListener("click", close);
    document.getElementById("bz-pv-prev").addEventListener("click", function () { show(idx - 1); });
    document.getElementById("bz-pv-next").addEventListener("click", function () { show(idx + 1); });
    viewer.addEventListener("click", function (e) { if (e.target === viewer) close(); });
    document.addEventListener("keydown", function (e) {
      if (!viewer.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(idx - 1);
      else if (e.key === "ArrowRight") show(idx + 1);
    });
    var tx = 0;
    viewer.addEventListener("touchstart", function (e) { if (e.touches.length) tx = e.touches[0].clientX; }, { passive: true });
    viewer.addEventListener("touchend", function (e) {
      if (!e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 48) show(dx > 0 ? idx - 1 : idx + 1);
    }, { passive: true });
  }


  function initYearsArrows() {
    var strip = document.getElementById("bz-years-strip");
    var prev = document.getElementById("bz-years-prev");
    var next = document.getElementById("bz-years-next");
    if (!strip || !prev || !next) return;
    var viewport = strip.parentElement;
    function update() {
      var max = strip.scrollWidth - strip.clientWidth;
      var x = strip.scrollLeft;
      var edge = 16; // mobile strip has 14px side padding, so allow a little slack
      prev.disabled = x <= edge;
      next.disabled = x >= max - edge;
      viewport.classList.toggle("can-prev", x > edge);
      viewport.classList.toggle("can-next", x < max - edge);
    }
    function go(dir) {
      strip.scrollBy({ left: dir * strip.clientWidth * 0.75, behavior: reduceMotion ? "auto" : "smooth" });
    }
    prev.addEventListener("click", function () { go(-1); });
    next.addEventListener("click", function () { go(1); });
    strip.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    strip.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    Array.prototype.forEach.call(strip.querySelectorAll("img"), function (img) {
      if (!img.complete) img.addEventListener("load", update);
    });
    update();
  }

  initScottPhotos();
  initYearsArrows();
  // FRIENDS & TV Art story modal: each collage piece opens its matching story
  function initStoryModal() {
    var modal = document.getElementById("bz-story-modal");
    if (!modal) return;
    var pieces = document.querySelectorAll("#friends [data-story]");
    if (!pieces.length) return;
    var STORIES = [
      {
        title: "Coffee Cup", badge: "Season 2 · Central Perk",
        img: "assets/img/still-coffee-cup-rachel.webp",
        alt: "Rachel at Central Perk on FRIENDS with Scott's Coffee Cup painting on the wall behind her",
        text: "Seen inside Central Perk during Season 2 of Friends. A New York cab-colored coffee cup hovers above Manhattan streets with glowing red neon steam for a 'Lights on Broadway' touch. Fun detail: the taxi cup was originally painted aqua, then changed to buttery gold just before filming."
      },
      {
        title: "Circle of Friends", badge: "Pilot & Seasons 1 & 4",
        img: "assets/img/still-circle-of-friends-rachel.webp",
        alt: "Rachel at Central Perk on FRIENDS with Scott's Circle of Friends painting on the wall behind her",
        text: "One of the most recognized Central Perk paintings from Friends. It hung on the back wall of the coffee house in the pilot episode (Rachel's introduction) and stayed throughout Season 1 with a glowing purple neon figure, then returned in Season 4 with the neon switched to red."
      },
      {
        title: "The Central Perk Menu Board", badge: "Warner Bros. Museum",
        img: "assets/img/still-menu-board-set.webp",
        alt: "Scott Bruza on a ladder creating the Central Perk menu board on the FRIENDS set",
        text: "Scott designed the chalkboard and wrote the text for the fictitious coffee labels made by Michael Bruza. The original board has been preserved and is on display at the Warner Bros. Film/TV museum, and it has been reproduced and sold in stores nationwide."
      },
      {
        title: "Fruit Toast", badge: "Season 3 · Central Perk",
        img: "assets/img/still-fruit-toast-set.webp",
        alt: "Matt LeBlanc as Joey with the Fruit Toast neon toaster sculpture on the FRIENDS set",
        text: "Fruit Toast, 1985. 1950\"s Toaster, Neon 14 × 24\". Seen on FRIENDS in the Coffee House in Season 3."
      },
      {
        title: "Downtown", badge: "Season 4 · Central Perk",
        img: "assets/img/still-downtown-set.webp",
        alt: "Chandler, Joey and Ross in Central Perk with the Downtown painting on the wall behind them",
        text: "Seen in Central Perk during Season 4 of Friends. Filled with characters out on dates across neon-lit New York City, it fit right into the heart of the show's Manhattan dating storylines."
      },
      {
        title: "Noah's Trip", badge: "Season 6 · Central Perk",
        img: "assets/img/still-noahs-trip.webp",
        alt: "Noah's Trip painting hanging on the Central Perk wall in Season 6 of FRIENDS",
        text: "Featured in Central Perk at the end of Season 6 of Friends. Indicative of Scott's colorful, satirical style, a playful storybook twist under swirling starry skies that matched the show's lighthearted humor."
      },
      {
        title: "Peace", badge: "Central Perk · Fourth Wall",
        img: "assets/img/still-peace-set.webp",
        alt: "The Peace painting with its yellow neon hanging on the Central Perk wall on the FRIENDS set",
        text: "An homage to the 1960s peace and love movement featuring glowing yellow neon. Seen through Central Perk's front window and used on the set's 'fourth wall' whenever reverse camera angles needed to hide the live studio audience."
      },
      {
        title: "Peace Dove", badge: "Season 2 · Central Perk",
        img: "assets/img/still-peace-dove-set.webp",
        alt: "Chandler in Central Perk with the Peace Dove drawing on the wall behind him",
        text: "A large colored pencil drawing by Scott that hung next to the Coffee Cup painting in Central Perk in Season 2 of FRIENDS."
      },
      {
        title: "House Party", badge: "Season 2 · Central Perk",
        img: "assets/img/still-house-party-set.webp",
        alt: "Phoebe in Central Perk with the House Party and Peace Dove drawings on the wall behind her",
        text: "A colored pencil drawing by Scott that hung next to the Coffee Cup painting on the back wall of Central Perk in Season 2 of FRIENDS. It is a picture of a friend's actual home."
      },
      {
        title: "Three Faces 1", badge: "Central Perk",
        img: "assets/img/still-three-faces-set.webp",
        alt: "The Three Faces drawings stacked on the Central Perk wall on the FRIENDS set",
        text: "One of the faces by Scott seen on the back wall of the Central Perk set on FRIENDS for several seasons. The faces were moved around to different spots as new artwork came in, and they are reminiscent of the thespian faces of Comedy and Tragedy."
      },
      {
        title: "Three Faces 2", badge: "Central Perk",
        img: "assets/img/still-three-faces-set.webp",
        alt: "The Three Faces drawings stacked on the Central Perk wall on the FRIENDS set",
        text: "One of the faces by Scott seen on the back wall of the Central Perk set on FRIENDS for several seasons. The faces were moved around to different spots as new artwork came in, and they are reminiscent of the thespian faces of Comedy and Tragedy."
      },
      {
        title: "Three Faces 3", badge: "Central Perk",
        img: "assets/img/still-three-faces-set.webp",
        alt: "The Three Faces drawings stacked on the Central Perk wall on the FRIENDS set",
        text: "One of the faces by Scott seen on the back wall of the Central Perk set on FRIENDS for several seasons. The faces were moved around to different spots as new artwork came in, and they are reminiscent of the thespian faces of Comedy and Tragedy."
      },
      {
        title: "Abstract 1", badge: "Season 2 · Ross's Apartment",
        img: "assets/img/still-abstract-1-set.webp",
        alt: "Ross, Chandler and Joey in Ross's apartment with the Abstract 1 drawing on the wall",
        text: "Abstract 1, 1992. Pencil, Paper 6 × 8\". Used in Ross' apartment set on FRIENDS in Season 2."
      },
      {
        title: "Abstract 2", badge: "Season 2 · Ross's Apartment",
        img: "assets/img/still-abstract-2-set.webp",
        alt: "Rachel in Ross's apartment with the Abstract 2 drawing on the wall behind her",
        text: "Abstract 2, 1992. Pencil, Paper 6 × 8\". Used in Ross' apartment set on FRIENDS in Season 2."
      },
      {
        title: "Traffic Jam", badge: "Season 2 · Ross's Hallway",
        img: "assets/img/still-traffic-jam-set.webp",
        alt: "Ross in the hallway outside his apartment with the Traffic Jam drawing on the wall",
        text: "Traffic Jam, 1989. Colored Pencil on Paper 18 × 22\". Used in the hallway outside Ross' apartment on FRIENDS during Season 2."
      },
      {
        title: "Lady Godiva", badge: "Season 6 · Strip Club Set",
        img: "assets/img/still-lady-godiva-set.webp",
        alt: "The strip club set on FRIENDS with the Lady Godiva neon painting on the wall",
        text: "Lady Godiva, 1993. Acrylic, Neon on Canvas 36 × 36\". Seen on FRIENDS in the strip club set in Season 6."
      }
    ];
    var img = document.getElementById("bz-story-img");
    var badge = document.getElementById("bz-story-badge");
    var title = document.getElementById("bz-story-title");
    var text = document.getElementById("bz-story-text");
    var counter = document.getElementById("bz-story-counter");
    var closeBtn = document.getElementById("bz-story-close");
    var prevBtn = document.getElementById("bz-story-prev");
    var nextBtn = document.getElementById("bz-story-next");
    var idx = 0;
    var lastTrigger = null;

    function render(i) {
      idx = (i + STORIES.length) % STORIES.length;
      var st = STORIES[idx];
      img.src = st.img; img.alt = st.alt;
      badge.textContent = st.badge;
      title.textContent = st.title;
      text.textContent = st.text;
      counter.textContent = (idx + 1) + " / " + STORIES.length;
    }
    function open(i, trigger) {
      lastTrigger = trigger || document.activeElement;
      render(i);
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      closeBtn.focus();
    }
    function close() {
      if (!modal.classList.contains("is-open")) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
    }
    pieces.forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        open(parseInt(el.getAttribute("data-story"), 10) || 0, el);
      });
    });
    prevBtn.addEventListener("click", function () { render(idx - 1); });
    nextBtn.addEventListener("click", function () { render(idx + 1); });
    closeBtn.addEventListener("click", close);
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    document.addEventListener("keydown", function (e) {
      if (!modal.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") render(idx - 1);
      else if (e.key === "ArrowRight") render(idx + 1);
      else if (e.key === "Tab") {
        var f = modal.querySelectorAll("button, a[href]");
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var tx = 0;
    modal.addEventListener("touchstart", function (e) { if (e.touches && e.touches.length) tx = e.touches[0].clientX; }, { passive: true });
    modal.addEventListener("touchend", function (e) {
      if (!e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 50) render(dx < 0 ? idx + 1 : idx - 1);
    }, { passive: true });
  }

  initStoryModal();

  // FRIENDS row: left/right scroll buttons, keyboard arrows
  function initFriendsScroll() {
    var row = document.getElementById("bz-tv-row");
    if (!row) return;
    var btns = document.querySelectorAll("[data-tv-scroll]");
    function step() {
      var card = row.querySelector(".bz-tv-card");
      var w = card ? card.getBoundingClientRect().width : 240;
      var gap = parseFloat(getComputedStyle(row).columnGap) || 16;
      var n = Math.max(1, Math.floor(row.clientWidth / (w + gap)) - 1);
      return n * (w + gap);
    }
    function update() {
      var max = row.scrollWidth - row.clientWidth;
      btns.forEach(function (b) {
        var dir = parseInt(b.getAttribute("data-tv-scroll"), 10);
        var off = dir < 0 ? row.scrollLeft <= 2 : row.scrollLeft >= max - 2;
        b.disabled = off;
      });
    }
    function go(dir) {
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      row.scrollBy({ left: dir * step(), behavior: reduce ? "auto" : "smooth" });
    }
    btns.forEach(function (b) {
      b.addEventListener("click", function () { go(parseInt(b.getAttribute("data-tv-scroll"), 10)); });
    });
    row.addEventListener("keydown", function (e) {
      if (e.target !== row) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    row.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    row.addEventListener("focusin", function (e) {
      var card = e.target.closest && e.target.closest(".bz-tv-card");
      if (!card) return;
      var r = card.getBoundingClientRect(), rr = row.getBoundingClientRect();
      if (r.left < rr.left) row.scrollLeft -= (rr.left - r.left) + 12;
      else if (r.right > rr.right) row.scrollLeft += (r.right - rr.right) + 12;
    });
    update();
  }
  initFriendsScroll();

  // About Bruza: interactive timeline with Scott's character face marker
  function initTimelineFace() {
    var root = document.getElementById("bz-timeline-x");
    if (!root) return;
    var track = root.querySelector(".bz-timeline");
    var items = Array.prototype.slice.call(root.querySelectorAll(".bz-timeline__item"));
    var btns = Array.prototype.slice.call(root.querySelectorAll(".bz-timeline__btn"));
    var face = root.querySelector(".bz-timeline__face");
    var spot = document.getElementById("bz-timeline-spot");
    if (!track || !items.length || !face) return;
    var spots = [
      "Born &amp; raised in Michigan; attended Escola Graduada de S&atilde;o Paulo (1972) &amp; Cousino High School (1979).",
      "Western Michigan University &amp; BFA in Sculpture at Grand Valley State University.",
      "Los Angeles studio, solo &amp; group gallery shows, and 30+ years in film &amp; TV art."
    ];
    var colors = ["var(--bz-lime)", "var(--bz-pink)", "var(--bz-orange)"];
    var current = 0;
    var landTimer = null;

    function place() {
      var node = items[current].querySelector(".bz-timeline__node");
      if (!node) return;
      var tr = track.getBoundingClientRect();
      var nr = node.getBoundingClientRect();
      face.style.left = (nr.left + nr.width / 2 - tr.left) + "px";
      face.style.top = (nr.top + nr.height / 2 - tr.top) + "px";
    }
    function select(i, animate) {
      current = (i + items.length) % items.length;
      items.forEach(function (it, k) {
        it.classList.toggle("is-active", k === current);
        var b = it.querySelector(".bz-timeline__btn");
        if (b) b.setAttribute("aria-pressed", k === current ? "true" : "false");
      });
      face.style.setProperty("--fc", colors[current]);
      place();
      if (spot) {
        var yr = items[current].querySelector(".bz-timeline__yr");
        var apply = function () {
          spot.innerHTML = "<strong>" + (yr ? yr.innerHTML : "") + "</strong> <span>" + spots[current] + "</span>";
          spot.style.setProperty("--sc", colors[current]);
          spot.classList.remove("is-swap");
        };
        if (animate) {
          spot.classList.add("is-swap");
          setTimeout(apply, 180);
        } else apply();
      }
      if (animate) {
        face.classList.remove("is-landed");
        void face.offsetWidth;
        clearTimeout(landTimer);
        landTimer = setTimeout(function () { face.classList.add("is-landed"); }, 560);
      }
    }
    btns.forEach(function (b, k) {
      b.addEventListener("click", function () { select(k, true); });
    });
    track.addEventListener("keydown", function (e) {
      var k = btns.indexOf(document.activeElement);
      if (k < 0) return;
      var n = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (k + 1) % btns.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (k - 1 + btns.length) % btns.length;
      else if (e.key === "Home") n = 0;
      else if (e.key === "End") n = btns.length - 1;
      if (n === null) return;
      e.preventDefault();
      btns[n].focus();
      select(n, true);
    });
    window.addEventListener("resize", place);
    window.addEventListener("load", place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    select(0, false);
    requestAnimationFrame(place);
  }


  // ---- Generic simple modal helper (statement, exhibits) ----
  function makeSimpleModal(modal, closeBtn) {
    let lastFocus = null;
    function open(trigger) {
      lastFocus = trigger || document.activeElement;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      setTimeout(() => closeBtn.focus(), 50);
    }
    function close() {
      if (!modal.classList.contains('is-open')) return;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    return { open, close };
  }

  // ---- EXHIBITS popups ----
  function initExhibitPopups() {
    const modal = document.getElementById('bz-exhibit-modal');
    if (!modal) return;
    const closeBtn = document.getElementById('bz-exhibit-close');
    const panel = modal.querySelector('.bz-exhibit-modal__panel');
    const media = document.getElementById('bz-exhibit-media');
    const img = document.getElementById('bz-exhibit-img');
    const tag = document.getElementById('bz-exhibit-tag');
    const title = document.getElementById('bz-exhibit-title');
    const text = document.getElementById('bz-exhibit-text');
    const photosEl = document.getElementById('bz-exhibit-photos');
    const list = document.getElementById('bz-exhibit-list');
    const link = document.getElementById('bz-exhibit-link');
    const m = bindSimpleModal(modal, closeBtn);

    const exhibitPhotos = [
      { src: 'assets/img/exhibits/exhibit-01-gvsu-2.webp', caption: 'GVSU Grand Rapids (1985)', alt: 'Grand Valley State University exhibit in Grand Rapids, 1985: neon sculptures on pedestals and framed works on a brick gallery wall', w: 1400, h: 900 },
      { src: 'assets/img/exhibits/exhibit-02-gvsu-3.webp', caption: 'GVSU Grand Rapids (1985)', alt: 'Grand Valley State University exhibit in Grand Rapids, 1985: framed paintings and mixed-media pieces on a brick gallery wall', w: 1400, h: 926 },
      { src: 'assets/img/exhibits/exhibit-03-gvsu-4.webp', caption: 'GVSU Grand Rapids (1985)', alt: 'Grand Valley State University exhibit in Grand Rapids, 1985: freestanding sculptures on white pedestals and paintings', w: 1400, h: 843 },
      { src: 'assets/img/exhibits/exhibit-04-nyc.webp', caption: 'NY Art Expo NYC (1990)', alt: 'NY Art Expo in New York City, 1990: exhibition booth filled with framed Scott Bruza drawings and prints', w: 1400, h: 1196 },
      { src: 'assets/img/exhibits/exhibit-05-la-loft-1.webp', caption: 'Downtown Loft LA (1993)', alt: 'Downtown Loft exhibition in Los Angeles, 1993: paintings and framed works arranged across the loft gallery', w: 1400, h: 986 },
      { src: 'assets/img/exhibits/exhibit-06-la-loft-2.webp', caption: 'Downtown Loft LA (1993)', alt: "Downtown Loft exhibition in Los Angeles, 1993: darkened gallery view showing Scott Bruza's glowing neon paintings", w: 1400, h: 1000 },
      { src: 'assets/img/exhibits/exhibit-07-burning-city-1995-2.webp', caption: 'Burning City Gallery, Beverly Hills (1995)', alt: 'Burning City Gallery in Beverly Hills, 1995: exhibition wall featuring Coffee Cup, Lady Godiva, and neon paintings', w: 1400, h: 1292 },
      { src: 'assets/img/exhibits/exhibit-08-burning-city-1995-1.webp', caption: 'Burning City Gallery, Beverly Hills (1995)', alt: 'Burning City Gallery in Beverly Hills, 1995: row of framed drawings above sculptures on a gallery shelf', w: 1400, h: 924 },
      { src: 'assets/img/exhibits/exhibit-09-mad-la-1.webp', caption: 'MADLA Los Angeles (1997)', alt: 'MADLA exhibition in Los Angeles, 1997: large painting flanked by two framed pieces on the gallery wall', w: 1400, h: 889 },
      { src: 'assets/img/exhibits/exhibit-10-mad-la-3.webp', caption: 'MADLA Los Angeles (1997)', alt: 'MADLA exhibition in Los Angeles, 1997: gallery walls displaying Red Boat and Coffee Cup paintings', w: 1400, h: 958 },
      { src: 'assets/img/exhibits/exhibit-11-mad-la-2.webp', caption: 'MADLA Los Angeles (1997)', alt: 'MADLA exhibition in Los Angeles, 1997: three large paintings hung across the main gallery wall', w: 1400, h: 905 },
      { src: 'assets/img/exhibits/exhibit-12-mad-la-4.webp', caption: 'MADLA Los Angeles (1997)', alt: 'MADLA exhibition in Los Angeles, 1997: Surfer and Sunbather paintings on freestanding gallery walls', w: 1400, h: 902 }
    ];

    // Full-screen exhibit photo viewer (opens on top of 14 Gallery Shows popup)
    const viewer = document.getElementById('bz-exhibit-viewer');
    const evImg = document.getElementById('bz-ev-img');
    const evCap = document.getElementById('bz-ev-cap');
    const evClose = document.getElementById('bz-ev-close');
    const evPrev = document.getElementById('bz-ev-prev');
    const evNext = document.getElementById('bz-ev-next');
    let evIdx = 0;
    let evTrigger = null;

    function showExhibitPhoto(i) {
      evIdx = (i + exhibitPhotos.length) % exhibitPhotos.length;
      if (evImg) { evImg.src = exhibitPhotos[evIdx].src; evImg.alt = exhibitPhotos[evIdx].alt; }
      if (evCap) { evCap.textContent = exhibitPhotos[evIdx].caption; }
    }
    function openExhibitViewer(i, trigger) {
      if (!viewer) return;
      evTrigger = trigger || null;
      showExhibitPhoto(i);
      viewer.classList.add('is-open');
      viewer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (evClose) evClose.focus();
    }
    function closeExhibitViewer() {
      if (!viewer) return;
      viewer.classList.remove('is-open');
      viewer.setAttribute('aria-hidden', 'true');
      if (!modal.classList.contains('is-open')) document.body.style.overflow = '';
      if (evTrigger) evTrigger.focus();
    }
    if (viewer) {
      if (evClose) evClose.addEventListener('click', closeExhibitViewer);
      if (evPrev) evPrev.addEventListener('click', () => showExhibitPhoto(evIdx - 1));
      if (evNext) evNext.addEventListener('click', () => showExhibitPhoto(evIdx + 1));
      viewer.addEventListener('click', (e) => { if (e.target === viewer) closeExhibitViewer(); });
      document.addEventListener('keydown', (e) => {
        if (!viewer.classList.contains('is-open')) return;
        if (e.key === 'Escape') { e.stopImmediatePropagation(); closeExhibitViewer(); }
        else if (e.key === 'ArrowLeft') showExhibitPhoto(evIdx - 1);
        else if (e.key === 'ArrowRight') showExhibitPhoto(evIdx + 1);
      }, true);
    }

    const shows = [
      ['2015', 'LA Art Show', 'Los Angeles'],
      ['2014', 'Spectrum', 'Miami'],
      ['2013', 'Art Basel', 'Miami'],
      ['2013', 'Spectrum', 'Miami'],
      ['2013', 'LA Art Show', 'Los Angeles'],
      ['2012', 'Hive Gallery', 'Los Angeles'],
      ['2003', 'Gallery 825', 'Los Angeles'],
      ['1997', 'Madla Gallery', 'Los Angeles'],
      ['1995', 'Burning City Gallery', 'Beverly Hills'],
      ['1994', 'No Show Gallery', 'Santa Monica'],
      ['1993', 'Downtown Loft', 'Los Angeles'],
      ['1990', 'New York Art Expo', 'New York'],
      ['1985', 'Grand Valley State University', 'Grand Rapids, MI'],
      ['1984', 'Calder Gallery', 'Grand Rapids, MI']
    ];
    const data = [
      { tag: '1994-1999', title: 'FRIENDS', text: 'Featured artist on the Central Perk coffee house set for 6 seasons.', img: 'assets/img/still-coffee-cup-rachel.webp', alt: 'Rachel at Central Perk on FRIENDS with Coffee Cup painting behind her', link: true },
      { tag: 'TV', title: 'Young Sheldon', text: 'Featured artwork on set in the CBS series.', img: 'assets/img/art-two-lines.webp', alt: 'Two Lines artwork by Scott Bruza featured on Young Sheldon', link: false },
      { tag: '1990-2020', title: 'Film & TV', text: '30 years of film & television set art, including The Neighborhood.', img: 'assets/img/still-circle-of-friends-rachel.webp', alt: 'FRIENDS scene with Scott Bruza painting Circle of Friends in the background', link: false },
      { tag: '2002', title: 'CPSA Award', text: 'Colored Pencil Society of America Award Winner, San Francisco.', img: '', alt: '', link: false },
      { tag: '1984-2015', title: '14 Gallery Shows', text: '', photos: exhibitPhotos, list: shows, link: false }
    ];
    document.querySelectorAll('.bz-xtile[data-exhibit]').forEach((tile) => {
      tile.addEventListener('click', () => {
        const d = data[parseInt(tile.getAttribute('data-exhibit'), 10)];
        if (!d) return;
        tag.textContent = d.tag;
        title.textContent = d.title;
        text.textContent = d.text || '';
        text.hidden = !d.text;
        if (d.img) { img.src = d.img; img.alt = d.alt; media.hidden = false; panel.classList.add('has-media'); }
        else { media.hidden = true; panel.classList.remove('has-media'); }
        if (photosEl) {
          photosEl.innerHTML = '';
          if (d.photos && d.photos.length) {
            d.photos.forEach((p, idx) => {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'bz-exhibit-modal__photo';
              btn.setAttribute('aria-label', 'View exhibit photo: ' + p.caption);
              const im = document.createElement('img');
              im.src = p.src;
              im.alt = p.alt;
              im.width = p.w;
              im.height = p.h;
              im.loading = 'lazy';
              btn.appendChild(im);
              btn.addEventListener('click', () => openExhibitViewer(idx, btn));
              photosEl.appendChild(btn);
            });
            photosEl.hidden = false;
            panel.classList.add('has-gallery');
          } else {
            photosEl.hidden = true;
            panel.classList.remove('has-gallery');
          }
        }
        list.innerHTML = '';
        if (d.list) {
          d.list.forEach(([y, v, c]) => {
            const li = document.createElement('li');
            const ys = document.createElement('span'); ys.className = 'yr'; ys.textContent = y;
            const box = document.createElement('span');
            const vs = document.createElement('span'); vs.className = 'vn'; vs.textContent = v;
            const cs = document.createElement('span'); cs.className = 'ct'; cs.textContent = c;
            box.append(vs, cs); li.append(ys, box); list.appendChild(li);
          });
          list.hidden = false;
        } else { list.hidden = true; }
        link.hidden = !d.link;
        m.open(tile);
      });
    });
    link.addEventListener('click', () => m.close());
  }

  initTimelineFace();
  function initExhibitGallery() {
    var track = document.getElementById("bz-exhibit-row");
    if (track) {
      var wrap = track.closest(".bz-exhibit-gallery");
      var prevScroll = wrap ? wrap.querySelector('[data-exhibit-scroll="-1"]') : null;
      var nextScroll = wrap ? wrap.querySelector('[data-exhibit-scroll="1"]') : null;
      var step = function () { return Math.max(240, Math.round(track.clientWidth * 0.8)); };
      var sync = function () {
        if (!prevScroll || !nextScroll) return;
        var max = track.scrollWidth - track.clientWidth;
        prevScroll.disabled = track.scrollLeft <= 2;
        nextScroll.disabled = max <= 2 || track.scrollLeft >= max - 2;
      };
      if (prevScroll) prevScroll.addEventListener("click", function () { track.scrollBy({ left: -step(), behavior: "smooth" }); });
      if (nextScroll) nextScroll.addEventListener("click", function () { track.scrollBy({ left: step(), behavior: "smooth" }); });
      track.addEventListener("scroll", sync, { passive: true });
      window.addEventListener("resize", sync);
      sync();
    }

    var viewer = document.getElementById("bz-exhibit-viewer");
    if (!viewer) return;
    var triggers = Array.prototype.slice.call(document.querySelectorAll("[data-exhibit-photo]"));
    if (!triggers.length) return;
    var photos = triggers.map(function (el) {
      var img = el.querySelector("img");
      return {
        src: img ? img.getAttribute("src") : "",
        alt: img ? img.getAttribute("alt") : "",
        caption: el.getAttribute("data-exhibit-caption") || ""
      };
    });
    var imgEl = document.getElementById("bz-ev-img");
    var capEl = document.getElementById("bz-ev-cap");
    var closeBtn = document.getElementById("bz-ev-close");
    var prevBtn = document.getElementById("bz-ev-prev");
    var nextBtn = document.getElementById("bz-ev-next");
    var idx = 0;
    var lastTrigger = null;

    function showPhoto(i) {
      idx = (i + photos.length) % photos.length;
      imgEl.src = photos[idx].src;
      imgEl.alt = photos[idx].alt;
      capEl.textContent = photos[idx].caption;
    }
    function open(trigger) {
      lastTrigger = trigger;
      var i = parseInt(trigger.getAttribute("data-exhibit-photo"), 10) || 0;
      showPhoto(i);
      viewer.classList.add("is-open");
      viewer.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      if (closeBtn) closeBtn.focus();
    }
    function close() {
      viewer.classList.remove("is-open");
      viewer.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastTrigger) lastTrigger.focus();
    }
    triggers.forEach(function (el) {
      el.addEventListener("click", function () { open(el); });
    });
    if (closeBtn) closeBtn.addEventListener("click", close);
    if (prevBtn) prevBtn.addEventListener("click", function () { showPhoto(idx - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { showPhoto(idx + 1); });
    viewer.addEventListener("click", function (e) { if (e.target === viewer) close(); });
    document.addEventListener("keydown", function (e) {
      if (!viewer.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") showPhoto(idx - 1);
      else if (e.key === "ArrowRight") showPhoto(idx + 1);
    });
  }

  initExhibitPopups();
  initPolaroids();
  initReveal();
  initMobileNav();
  initGalleryAndLightbox();
})();
