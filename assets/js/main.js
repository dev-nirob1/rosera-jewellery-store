/* Store scripts. Menus, tabs, accordions, drawers, quantity steppers, password toggle and
   item removal are handled by Preline. Sliders use Swiper.
   This file never builds or loads HTML: it only shows, hides and updates what is on the page. */
(function () {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const money = (n) => '$' + n.toFixed(2);
  const params = new URLSearchParams(location.search);
  const clamp = (n) => Math.min(10, Math.max(1, parseInt(n, 10) || 1));

  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked */ }
  };

  let cart = read('rosera-cart', {});      /* { productId: quantity } */
  let wish = read('rosera-wishlist', []);  /* [productId] */

  const badge = (selector, n) => $$(selector).forEach((el) => {
    el.textContent = n;
    el.classList.toggle('hidden', !n);
  });
  const saveCart = () => {
    write('rosera-cart', cart);
    badge('[data-cart-count]', Object.values(cart).reduce((a, b) => a + b, 0));
  };

  /* ---------- Add to cart through the link (cart.html?add=id&qty=2) ---------- */
  const added = params.get('add');
  if (added && /^[a-z0-9-]+$/.test(added)) {
    cart[added] = clamp((cart[added] || 0) + clamp(params.get('qty')));
    params.delete('add');
    params.delete('qty');
    try { history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '')); } catch (e) { /* file:// */ }
  }
  saveCart();

  /* ---------- Wishlist ---------- */
  const paintWish = () => {
    badge('[data-wish-count]', wish.length);
    $$('[data-wish]').forEach((b) => b.setAttribute('aria-pressed', String(wish.includes(b.dataset.wish))));
    const page = $('#wishlist');
    if (page) {
      $$('[data-product]', page).forEach((c) => c.classList.toggle('hidden', !wish.includes(c.dataset.product)));
      $('#wish-empty').classList.toggle('hidden', wish.length > 0);
    }
  };
  /* Delegated so that slides cloned by Swiper also work */
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-wish]');
    if (!btn) return;
    const id = btn.dataset.wish;
    wish = wish.includes(id) ? wish.filter((x) => x !== id) : wish.concat(id);
    write('rosera-wishlist', wish);
    paintWish();
  });

  /* ---------- Quantity on product page ---------- */
  const buy = $$('[data-buy]');
  const qty = $('#product-qty');
  if (qty) buy.forEach((a) => a.addEventListener('click', () => {
    const url = new URL(a.getAttribute('href'), location.href);
    url.searchParams.set('qty', clamp(qty.value));
    a.href = url.href;
  }));

  /* ---------- Cart and checkout ---------- */
  const order = $('#order');
  if (order) {
    let discount = read('rosera-coupon', 0) === 'PINK10' ? 0.1 : 0;
    const rows = () => $$('[data-line]', order);
    rows().forEach((row) => {
      const n = cart[row.dataset.line];
      row.classList.toggle('hidden', !n);
      const input = $('input', row);
      if (input && n) input.value = n;
      const label = $('[data-qty]', row);
      if (label && n) label.textContent = n;
    });
    const total = () => {
      let sub = 0, count = 0;
      rows().forEach((row) => {
        const n = cart[row.dataset.line];
        if (!n) return;
        count++;
        const line = n * Number(row.dataset.price);
        sub += line;
        $('[data-line-total]', row).textContent = money(line);
      });
      const off = sub * discount;
      const ship = !count || sub - off >= 150 ? 0 : 10;
      $('#order-subtotal').textContent = money(sub);
      $('#order-discount').textContent = '-' + money(off);
      $('#order-shipping').textContent = ship ? money(ship) : 'Free';
      $('#order-total').textContent = money(sub - off + ship);
      $('#order-empty').classList.toggle('hidden', count > 0);
      $$('[data-needs-items]').forEach((el) => el.classList.toggle('hidden', !count));
    };
    /* Read quantities after Preline has updated the input */
    const sync = () => setTimeout(() => {
      rows().forEach((row) => {
        const input = $('input', row);
        const id = row.dataset.line;
        if (input && cart[id]) cart[id] = clamp(input.value);
      });
      saveCart();
      total();
    });
    ['click', 'input', 'change'].forEach((type) => order.addEventListener(type, sync));
    /* Preline removes the row; drop it from the stored cart */
    new MutationObserver(() => {
      const present = rows().map((r) => r.dataset.line);
      Object.keys(cart).forEach((id) => { if (!present.includes(id)) delete cart[id]; });
      saveCart();
      total();
    }).observe(order, { childList: true });

    const coupon = $('#coupon-form');
    if (coupon) coupon.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = $('#coupon').value.trim().toUpperCase() === 'PINK10';
      discount = ok ? 0.1 : 0;
      write('rosera-coupon', ok ? 'PINK10' : 0);
      $('#coupon-note').textContent = ok ? 'Coupon applied: 10% off.' : 'That code is not valid.';
      total();
    });
    const checkout = $('#checkout-form');
    if (checkout) checkout.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!Object.keys(cart).length) return;
      cart = {};
      write('rosera-coupon', 0);
      saveCart();
      location.href = 'order-success.html';
    });
    total();
  }

  /* ---------- Shop filter and sort ---------- */
  const grid = $('#shop-grid');
  if (grid) {
    const cards = $$('[data-product]', grid);
    const checks = $$('[data-filter]');
    let sort = 'default';
    checks.forEach((c) => { if (c.value === params.get(c.dataset.filter)) c.checked = true; });
    const apply = () => {
      const picked = (name) => checks.filter((c) => c.checked && c.dataset.filter === name).map((c) => c.value);
      const cats = picked('category'), metals = picked('metal'), ranges = picked('price');
      let shown = 0;
      cards.forEach((card) => {
        const d = card.dataset;
        const p = Number(d.cost);
        const range = p < 60 ? 'low' : p <= 120 ? 'mid' : 'high';
        const ok = (!cats.length || cats.includes(d.category)) &&
          (!metals.length || metals.includes(d.metal)) &&
          (!ranges.length || ranges.includes(range));
        card.classList.toggle('hidden', !ok);
        if (ok) shown++;
      });
      cards.slice().sort((a, b) => {
        if (sort === 'low') return a.dataset.cost - b.dataset.cost;
        if (sort === 'high') return b.dataset.cost - a.dataset.cost;
        return a.dataset.order - b.dataset.order;
      }).forEach((c) => grid.appendChild(c));
      $('#shop-count').textContent = shown;
      $('#no-results').classList.toggle('hidden', shown > 0);
    };
    checks.forEach((c) => c.addEventListener('change', apply));
    $$('[data-sort]').forEach((btn) => btn.addEventListener('click', () => {
      sort = btn.dataset.sort;
      $$('[data-sort]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      apply();
    }));
    $('#clear-filters').addEventListener('click', () => { checks.forEach((c) => (c.checked = false)); apply(); });
    apply();
  }

  /* ---------- Forms ---------- */
  $$('form[data-go]').forEach((form) => form.addEventListener('submit', (e) => {
    e.preventDefault();
    location.href = form.dataset.go;
  }));
  $$('form[data-demo]').forEach((form) => form.addEventListener('submit', (e) => {
    e.preventDefault();
    const note = $('[data-form-note]', form);
    if (note) note.classList.remove('hidden');
    form.reset();
  }));

  /* ---------- Sliders (Swiper): loop and autoplay ---------- */
  if (window.Swiper) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const layouts = {
      hero: { slidesPerView: 1 },
      products: { slidesPerView: 2, spaceBetween: 16, breakpoints: { 768: { slidesPerView: 3, spaceBetween: 24 }, 1024: { slidesPerView: 4, spaceBetween: 24 } } },
      reviews: { slidesPerView: 1, spaceBetween: 24, breakpoints: { 768: { slidesPerView: 2 } } },
      gallery: { slidesPerView: 2, spaceBetween: 8, breakpoints: { 640: { slidesPerView: 4 }, 1024: { slidesPerView: 6 } } }
    };
    $$('[data-slider]').forEach((box) => {
      new window.Swiper($('.swiper', box), Object.assign({
        loop: true,
        observer: true,
        observeParents: true,
        autoplay: reduce ? false : { delay: box.dataset.slider === 'hero' ? 5500 : 3500, pauseOnMouseEnter: true, disableOnInteraction: false },
        navigation: { prevEl: $('[data-prev]', box), nextEl: $('[data-next]', box) }
      }, layouts[box.dataset.slider]));
    });
  }
  paintWish();

  $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
  const top = $('#back-to-top');
  if (top) {
    const toggle = () => top.classList.toggle('hidden', window.scrollY < 600);
    window.addEventListener('scroll', toggle, { passive: true });
    toggle();
    top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }
})();
