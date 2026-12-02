(() => {
  'use strict';

  const ICON_BY_PREFIX = {
    hoodie: 'icon-hoodie',
    jacket: 'icon-jacket',
    tee: 'icon-tee',
    cap: 'icon-cap',
    keychain: 'icon-keychain',
    vest: 'icon-vest',
    mug: 'icon-mug',
    poster: 'icon-poster',
  };

  const iconFor = (id) => {
    const prefix = id.split('-')[0];
    return ICON_BY_PREFIX[prefix] || 'icon-bag';
  };

  const formatMoney = (n) => `$${n.toFixed(2)}`;

  /* ---------------- Cart state ---------------- */
  const CART_KEY = 'dka_cart_v1';

  const loadCart = () => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (err) {
      return [];
    }
  };

  const saveCart = (cart) => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (err) {
      /* storage unavailable, cart stays in-memory for this session */
    }
  };

  let cart = loadCart();

  const cartCountEl = document.getElementById('cartCount');
  const cartItemsEl = document.getElementById('cartItems');
  const cartEmptyEl = document.getElementById('cartEmpty');
  const cartSubtotalEl = document.getElementById('cartSubtotal');
  const drawerFootEl = document.getElementById('drawerFoot');

  function renderCart() {
    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    cartCountEl.textContent = totalQty;
    cartCountEl.style.display = totalQty > 0 ? 'flex' : 'none';

    cartItemsEl.querySelectorAll('.cart-item').forEach((el) => el.remove());

    if (cart.length === 0) {
      cartEmptyEl.style.display = 'flex';
      drawerFootEl.style.display = 'none';
      return;
    }

    cartEmptyEl.style.display = 'none';
    drawerFootEl.style.display = 'block';

    let subtotal = 0;
    cart.forEach((item) => {
      subtotal += item.price * item.qty;

      const row = document.createElement('div');
      row.className = 'cart-item';
      row.dataset.id = item.id;
      row.innerHTML = `
        <div class="cart-item-thumb">
          <svg viewBox="0 0 120 120"><use href="#${iconFor(item.id)}"/></svg>
        </div>
        <div class="cart-item-info">
          <h4>${item.name}</h4>
          <p class="cart-item-price">${formatMoney(item.price)} each</p>
          <div class="qty-row">
            <button class="qty-btn" data-action="dec" aria-label="Decrease quantity">
              <svg viewBox="0 0 24 24"><use href="#icon-minus"/></svg>
            </button>
            <span class="qty-val">${item.qty}</span>
            <button class="qty-btn" data-action="inc" aria-label="Increase quantity">
              <svg viewBox="0 0 24 24"><use href="#icon-plus"/></svg>
            </button>
          </div>
        </div>
        <button class="cart-item-remove" data-action="remove">Remove</button>
      `;
      cartItemsEl.appendChild(row);
    });

    cartSubtotalEl.textContent = formatMoney(subtotal);
  }

  function addToCart(id, name, price) {
    const existing = cart.find((item) => item.id === id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ id, name, price, qty: 1 });
    }
    saveCart(cart);
    renderCart();
  }

  function updateQty(id, delta) {
    const item = cart.find((i) => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter((i) => i.id !== id);
    }
    saveCart(cart);
    renderCart();
  }

  function removeItem(id) {
    cart = cart.filter((i) => i.id !== id);
    saveCart(cart);
    renderCart();
  }

  cartItemsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const row = btn.closest('.cart-item');
    const id = row.dataset.id;
    if (btn.dataset.action === 'inc') updateQty(id, 1);
    if (btn.dataset.action === 'dec') updateQty(id, -1);
    if (btn.dataset.action === 'remove') removeItem(id);
  });

  /* ---------------- Add-to-cart buttons ---------------- */
  document.querySelectorAll('.product-card').forEach((card) => {
    const btn = card.querySelector('.btn-add');
    btn.addEventListener('click', () => {
      const { id, name, price } = card.dataset;
      addToCart(id, name, parseFloat(price));
      const original = btn.textContent;
      btn.textContent = 'Added ✓';
      btn.classList.add('is-added');
      setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove('is-added');
      }, 1200);
    });
  });

  /* ---------------- Cart drawer open/close ---------------- */
  const cartDrawer = document.getElementById('cartDrawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const cartToggle = document.getElementById('cartToggle');
  const cartClose = document.getElementById('cartClose');

  function openDrawer() {
    cartDrawer.classList.add('is-open');
    drawerBackdrop.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    cartToggle.setAttribute('aria-expanded', 'true');
  }
  function closeDrawer() {
    cartDrawer.classList.remove('is-open');
    drawerBackdrop.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    cartToggle.setAttribute('aria-expanded', 'false');
  }
  cartToggle.addEventListener('click', openDrawer);
  cartClose.addEventListener('click', closeDrawer);
  drawerBackdrop.addEventListener('click', () => {
    closeDrawer();
    closeModal();
  });

  /* ---------------- Checkout modal ---------------- */
  const modal = document.getElementById('checkoutModal');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const checkoutBtn = document.getElementById('checkoutBtn');
  const modalClose = document.getElementById('modalClose');
  const successClose = document.getElementById('successClose');
  const checkoutFormWrap = document.getElementById('checkoutFormWrap');
  const checkoutSuccess = document.getElementById('checkoutSuccess');
  const orderForm = document.getElementById('orderForm');
  const orderReview = document.getElementById('orderReview');
  const orderSummaryField = document.getElementById('orderSummary');

  function openModal() {
    if (cart.length === 0) return;
    renderOrderReview();
    modal.classList.add('is-open');
    modalBackdrop.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    modal.classList.remove('is-open');
    modalBackdrop.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }
  checkoutBtn.addEventListener('click', () => {
    closeDrawer();
    openModal();
  });
  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', closeModal);
  successClose.addEventListener('click', () => {
    closeModal();
    checkoutFormWrap.hidden = false;
    checkoutSuccess.hidden = true;
    orderForm.reset();
  });

  function renderOrderReview() {
    let subtotal = 0;
    const lines = cart.map((item) => {
      const lineTotal = item.price * item.qty;
      subtotal += lineTotal;
      return `<div class="review-line"><span>${item.name} × ${item.qty}</span><span>${formatMoney(lineTotal)}</span></div>`;
    }).join('');
    orderReview.innerHTML = `${lines}<div class="review-line review-total"><span>Subtotal</span><span>${formatMoney(subtotal)}</span></div>`;

    const summaryText = cart.map((item) => `${item.name} x${item.qty} (${formatMoney(item.price)})`).join('; ') + ` | Subtotal: ${formatMoney(subtotal)}`;
    orderSummaryField.value = summaryText;
  }

  /* ---------------- Netlify Forms AJAX submit ---------------- */
  function submitNetlifyForm(form) {
    const data = new URLSearchParams(new FormData(form)).toString();
    return fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: data,
    });
  }

  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const submitBtn = orderForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Transmitting…';

    submitNetlifyForm(orderForm)
      .then((res) => {
        if (!res.ok) throw new Error('Submission failed');
        cart = [];
        saveCart(cart);
        renderCart();
        checkoutFormWrap.hidden = true;
        checkoutSuccess.hidden = false;
      })
      .catch(() => {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Confirm Dispatch';
        alert('The signal did not go through. Please check your connection and try again.');
      });
  });

  const newsletterForm = document.getElementById('newsletterForm');
  const newsletterNote = document.getElementById('newsletterNote');
  newsletterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const submitBtn = newsletterForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    submitNetlifyForm(newsletterForm)
      .then((res) => {
        if (!res.ok) throw new Error('Submission failed');
        newsletterNote.textContent = 'Signal confirmed — welcome to the Night Patrol.';
        newsletterNote.className = 'form-note is-success';
        newsletterForm.reset();
      })
      .catch(() => {
        newsletterNote.textContent = 'That transmission failed. Try again in a moment.';
        newsletterNote.className = 'form-note is-error';
      })
      .finally(() => {
        submitBtn.disabled = false;
      });
  });

  /* ---------------- Header scroll state ---------------- */
  const header = document.getElementById('siteHeader');
  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 30);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- Mobile nav ---------------- */
  const navToggle = document.getElementById('navToggle');
  const mainNav = document.getElementById('mainNav');
  navToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('is-open');
    navToggle.classList.toggle('is-open', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });
  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('is-open');
      navToggle.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------------- Scroll reveal for product cards ---------------- */
  const cards = document.querySelectorAll('.product-card');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    cards.forEach((card, i) => {
      card.style.transitionDelay = `${(i % 6) * 60}ms`;
      observer.observe(card);
    });
  } else {
    cards.forEach((card) => card.classList.add('is-visible'));
  }

  /* ---------------- Escape key closes overlays ---------------- */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      closeDrawer();
    }
  });

  renderCart();
})();
