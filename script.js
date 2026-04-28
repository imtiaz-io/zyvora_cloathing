
(() => {
  'use strict';

  const doc = document.documentElement;
  const body = document.body;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const products = window.ZYVORA_PRODUCTS || [];
  const CART_KEY = 'zyvora-cart-v1';
  const THEME_KEY = 'zyvora-theme-v1';

  const savedTheme = localStorage.getItem(THEME_KEY);
  const systemPrefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  const initialTheme = savedTheme || (systemPrefersLight ? 'light' : 'dark');

  function setTheme(isLight) {
    if (isLight) {
      doc.setAttribute('data-theme', 'light');
      localStorage.setItem(THEME_KEY, 'light');
    } else {
      doc.removeAttribute('data-theme');
      localStorage.setItem(THEME_KEY, 'dark');
    }
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.innerHTML = isLight
        ? '<i class="fa-solid fa-sun"></i><span class="sr-only">Switch to dark mode</span>'
        : '<i class="fa-solid fa-moon"></i><span class="sr-only">Switch to light mode</span>';
      btn.setAttribute('aria-pressed', String(isLight));
    });
  }
  setTheme(initialTheme === 'light');

  function getCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch { return []; }
  }
  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }
  function cartCount(cart) {
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }
  function subtotal(cart) {
    return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  function syncCartBadges() {
    const cart = getCart();
    document.querySelectorAll('[data-cart-count]').forEach(el => el.textContent = cartCount(cart));
  }

  function addToCart(id) {
    const product = products.find(p => p.id === Number(id));
    if (!product) return;
    const cart = getCart();
    const existing = cart.find(item => item.id === product.id);
    if (existing) existing.qty += 1;
    else cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, qty: 1 });
    saveCart(cart);
    syncCartBadges();
    renderCartDrawer();
  }

  function updateQty(id, delta) {
    const cart = getCart();
    const item = cart.find(x => x.id === Number(id));
    if (!item) return;
    item.qty += delta;
    const next = cart.filter(x => x.qty > 0);
    saveCart(next);
    syncCartBadges();
    renderCartDrawer();
  }

  function removeItem(id) {
    const next = getCart().filter(x => x.id !== Number(id));
    saveCart(next);
    syncCartBadges();
    renderCartDrawer();
  }

  function clearCart() {
    saveCart([]);
    syncCartBadges();
    renderCartDrawer();
  }

  function openPanel(panel, overlay) {
    panel?.classList.add('is-open');
    overlay?.classList.add('is-open');
    body.style.overflow = 'hidden';
  }

  function closePanel(panel, overlay) {
    panel?.classList.remove('is-open');
    overlay?.classList.remove('is-open');
    body.style.overflow = '';
  }

  // Mobile nav
  const mobileToggle = document.querySelector('[data-nav-toggle]');
  const mobilePanel = document.querySelector('[data-mobile-panel]');
  mobileToggle?.addEventListener('click', () => {
    const isOpen = mobilePanel.classList.contains('is-open');
    mobileToggle.setAttribute('aria-expanded', String(!isOpen));
    isOpen ? closePanel(mobilePanel) : openPanel(mobilePanel);
  });
  document.querySelectorAll('[data-mobile-panel] a').forEach(a => a.addEventListener('click', () => closePanel(mobilePanel)));
  document.querySelectorAll('[data-theme-toggle]').forEach(btn => btn.addEventListener('click', () => setTheme(doc.getAttribute('data-theme') !== 'light')));

  // Hero slider
  const slides = [...document.querySelectorAll('[data-hero-slide]')];
  if (slides.length > 1) {
    let index = 0;
    slides[0].classList.add('is-active');
    const timer = setInterval(() => {
      slides[index].classList.remove('is-active');
      index = (index + 1) % slides.length;
      slides[index].classList.add('is-active');
    }, 5500);
    window.addEventListener('beforeunload', () => clearInterval(timer));
  }

  // Reveal
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-visible'));
  }

  // FAQ
  document.querySelectorAll('[data-faq-item]').forEach(item => {
    const btn = item.querySelector('[data-faq-question]');
    btn?.addEventListener('click', () => {
      const open = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  // Back to top
  const backTop = document.querySelector('[data-back-top]');
  if (backTop) {
    const onScroll = () => backTop.classList.toggle('is-visible', window.scrollY > 700);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' }));
  }

  // Active nav
  const sections = [...document.querySelectorAll('main section[id]')];
  const navLinks = [...document.querySelectorAll('[data-nav-link]')];
  if ('IntersectionObserver' in window && sections.length) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`));
        }
      });
    }, { threshold: 0.35 });
    sections.forEach(section => sectionObserver.observe(section));
  }

  // Cart drawer
  const cartToggle = document.querySelector('[data-cart-toggle]');
  const cartDrawer = document.querySelector('[data-cart-drawer]');
  const cartOverlay = document.querySelector('[data-cart-overlay]');
  const cartClose = document.querySelector('[data-cart-close]');
  const cartItemsEl = document.querySelector('[data-cart-items]');
  const cartCountEls = document.querySelectorAll('[data-cart-count]');
  const cartItemsCountEl = document.querySelector('[data-cart-items-count]');
  const cartSubtotalEl = document.querySelector('[data-cart-subtotal]');
  const checkoutBtn = document.querySelector('[data-checkout-btn]');
  const clearCartBtn = document.querySelector('[data-clear-cart]');

  function renderCartDrawer() {
    const cart = getCart();
    cartCountEls.forEach(el => el.textContent = cartCount(cart));
    if (cartItemsCountEl) cartItemsCountEl.textContent = `${cartCount(cart)} item${cartCount(cart) === 1 ? '' : 's'}`;
    if (cartSubtotalEl) cartSubtotalEl.textContent = `$${subtotal(cart).toFixed(2)}`;

    if (!cartItemsEl) return;
    if (!cart.length) {
      cartItemsEl.innerHTML = `
        <div class="mini-cart-summary">
          <div class="summary-row"><strong>Your cart is empty</strong></div>
          <p>Add a product to preview the commercial checkout flow.</p>
        </div>
      `;
      return;
    }

    cartItemsEl.innerHTML = cart.map(item => `
      <article class="cart-item">
        <img src="${item.image}" alt="${item.name}">
        <div>
          <div class="cart-item-title">${item.name}</div>
          <div class="cart-item-meta">
            <span>$${item.price.toFixed(2)} each</span>
            <button class="remove-btn" type="button" data-remove-item="${item.id}">Remove</button>
          </div>
          <div class="cart-item-meta" style="margin-top:10px;">
            <div class="quantity-controls">
              <button class="qty-btn" type="button" data-dec-item="${item.id}" aria-label="Decrease quantity">−</button>
              <strong>${item.qty}</strong>
              <button class="qty-btn" type="button" data-inc-item="${item.id}" aria-label="Increase quantity">+</button>
            </div>
            <strong>$${(item.price * item.qty).toFixed(2)}</strong>
          </div>
        </div>
      </article>
    `).join('');
  }

  cartToggle?.addEventListener('click', () => openPanel(cartDrawer, cartOverlay));
  cartClose?.addEventListener('click', () => closePanel(cartDrawer, cartOverlay));
  cartOverlay?.addEventListener('click', () => {
    closePanel(cartDrawer, cartOverlay);
    closePanel(document.querySelector('[data-preview-modal]'), document.querySelector('[data-modal-overlay]'));
  });

  // Preview modal
  const previewModal = document.querySelector('[data-preview-modal]');
  const previewOverlay = document.querySelector('[data-modal-overlay]');
  const previewImg = document.querySelector('[data-preview-img]');
  const previewClose = document.querySelector('[data-preview-close]');

  function openPreview(src, alt) {
    if (!previewModal || !previewImg) return;
    previewImg.src = src;
    previewImg.alt = alt || 'Product preview image';
    openPanel(previewModal, previewOverlay);
  }
  function closePreview() {
    closePanel(previewModal, previewOverlay);
  }
  previewClose?.addEventListener('click', closePreview);

  // Event delegation
  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add-to-cart]');
    const inc = e.target.closest('[data-inc-item]');
    const dec = e.target.closest('[data-dec-item]');
    const rem = e.target.closest('[data-remove-item]');
    const preview = e.target.closest('[data-preview-product]');
    if (add) addToCart(add.dataset.id);
    if (inc) updateQty(inc.dataset.incItem, 1);
    if (dec) updateQty(dec.dataset.decItem, -1);
    if (rem) removeItem(rem.dataset.removeItem);
    if (preview) openPreview(preview.dataset.previewSrc, preview.dataset.previewAlt);
  });

  clearCartBtn?.addEventListener('click', clearCart);
  checkoutBtn?.addEventListener('click', () => {
    const cart = getCart();
    if (!cart.length) {
      alert('Your cart is empty. Add products before checkout.');
      return;
    }
    // Replace demo link with your live Stripe Checkout / payment session URL.
    window.location.href = 'https://checkout.stripe.com/pay/demo';
  });

  // Search/filter/sort on shop pages
  function renderShop() {
    const grid = document.querySelector('[data-product-grid]');
    if (!grid) return;

    const search = document.querySelector('[data-search]');
    const category = document.querySelector('[data-category]');
    const sort = document.querySelector('[data-sort]');
    const featuredOnly = document.querySelector('[data-featured-only]');

    let list = [...products];
    const q = (search?.value || '').trim().toLowerCase();
    const cat = category?.value || 'all';
    const sortValue = sort?.value || 'featured';

    if (q) {
      list = list.filter(p => [p.name, p.short, p.category, p.badge].join(' ').toLowerCase().includes(q));
    }
    if (cat !== 'all') {
      list = list.filter(p => p.category === cat);
    }
    if (featuredOnly?.checked) {
      list = list.filter(p => p.featured);
    }

    list.sort((a, b) => {
      if (sortValue === 'price-asc') return a.price - b.price;
      if (sortValue === 'price-desc') return b.price - a.price;
      if (sortValue === 'rating-desc') return b.rating - a.rating;
      return (b.featured - a.featured) || (b.rating - a.rating);
    });

    grid.innerHTML = list.map(p => `
      <article class="product-card reveal" tabindex="0">
        <a href="product.html?id=${p.id}">
          <div class="product-media">
            <img src="${p.image}" alt="${p.name}">
            <span class="badge">${p.badge}</span>
          </div>
        </a>
        <div class="product-body">
          <div class="product-top">
            <div>
              <div class="product-title">${p.name}</div>
              <div class="product-meta">${p.category}</div>
            </div>
            <div class="price">$${p.price}</div>
          </div>
          <p>${p.short}</p>
          <div class="product-meta">
            <span class="rating"><i class="fa-solid fa-star"></i> ${p.rating}</span>
            <span>Was $${p.oldPrice}</span>
          </div>
          <div class="product-actions">
            <button class="btn btn-primary btn-sm" data-add-to-cart data-id="${p.id}">Add to Cart</button>
            <a class="btn btn-outline btn-sm" href="product.html?id=${p.id}">View</a>
          </div>
        </div>
      </article>
    `).join('');

    // Activate reveal animations for dynamic content
    if ('IntersectionObserver' in window && !prefersReducedMotion) {
      const io = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      grid.querySelectorAll('.reveal').forEach(el => io.observe(el));
    } else {
      grid.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
    }
  }

  ['input','change'].forEach(ev => {
    document.querySelectorAll('[data-search],[data-category],[data-sort],[data-featured-only]').forEach(el => {
      el.addEventListener(ev, renderShop);
    });
  });
  renderShop();

  // Product detail pages
  const detail = document.querySelector('[data-product-detail]');
  if (detail) {
    const params = new URLSearchParams(location.search);
    const id = Number(params.get('id') || 1);
    const p = products.find(x => x.id === id) || products[0];
    detail.innerHTML = `
      <div class="media-frame reveal is-visible">
        <img src="${p.image}" alt="${p.name}">
      </div>
      <div class="reveal is-visible">
        <div class="kicker">Product detail</div>
        <h1 style="font-size:clamp(2.2rem,4vw,3.8rem);margin-top:10px;">${p.name}</h1>
        <p style="margin-top:14px;">${p.description}</p>
        <div class="section-head-row" style="margin-top:18px;margin-bottom:18px;">
          <div>
            <div class="meta">Price</div>
            <h2 style="font-size:2rem;">$${p.price} <span style="color:var(--muted);font-size:1rem;text-decoration:line-through;margin-left:8px;">$${p.oldPrice}</span></h2>
          </div>
          <div><span class="rating"><i class="fa-solid fa-star"></i> ${p.rating}</span></div>
        </div>
        <div class="grid" style="gap:12px;">
          <div class="pill">Category: ${p.category}</div>
          <div class="pill">Available sizes: ${p.sizes.join(', ')}</div>
          <div class="pill">Colors: ${p.colors.join(', ')}</div>
        </div>
        <div class="hero-actions" style="margin-top:18px;">
          <button class="btn btn-primary" data-add-to-cart data-id="${p.id}">Add to Cart <i class="fa-solid fa-bag-shopping"></i></button>
          <a class="btn btn-ghost" href="cart.html">Go to Cart</a>
        </div>
      </div>
    `;

    const thumbRow = document.querySelector('[data-thumb-row]');
    if (thumbRow) {
      thumbRow.innerHTML = [p.image, ...products.filter(x => x.id !== p.id).slice(0,3).map(x => x.image)]
        .map(src => `<img src="${src}" alt="Thumbnail preview">`).join('');
    }
  }

  // Checkout form stub
  const checkoutForm = document.querySelector('[data-checkout-form]');
  if (checkoutForm) {
    checkoutForm.addEventListener('submit', e => {
      e.preventDefault();
      const formData = new FormData(checkoutForm);
      const name = String(formData.get('name') || '').trim();
      const email = String(formData.get('email') || '').trim();
      const address = String(formData.get('address') || '').trim();
      const cart = getCart();
      if (!cart.length) {
        alert('Cart is empty.');
        return;
      }
      if (name.length < 2 || !email.includes('@') || address.length < 8) {
        const status = document.querySelector('[data-checkout-status]');
        if (status) {
          status.textContent = 'Please complete shipping details before continuing.';
          status.className = 'form-status error';
        }
        return;
      }
      // Demo: replace with actual backend payment session URL.
      window.location.href = 'https://checkout.stripe.com/pay/demo';
    });
  }

  // Newsletter / contact validation
  document.querySelectorAll('[data-contact-form]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(form);
      const name = String(fd.get('name') || '').trim();
      const email = String(fd.get('email') || '').trim();
      const message = String(fd.get('message') || '').trim();
      const status = form.querySelector('[data-form-status]');
      if (name.length < 2) return status && (status.textContent = 'Please enter your name.', status.className = 'form-status error');
      if (!email.includes('@') || !email.includes('.')) return status && (status.textContent = 'Please enter a valid email address.', status.className = 'form-status error');
      if (message.length < 20) return status && (status.textContent = 'Please write a slightly longer message.', status.className = 'form-status error');
      form.reset();
      if (status) { status.textContent = 'Thanks — your message is ready to connect to a backend or form service.'; status.className = 'form-status ok'; }
    });
  });

  // Custom cursor
  const dot = document.querySelector('[data-cursor-dot]');
  const ring = document.querySelector('[data-cursor-ring]');
  if (dot && ring && !window.matchMedia('(pointer: coarse)').matches) {
    let x = 0, y = 0, rx = 0, ry = 0;
    window.addEventListener('mousemove', e => {
      x = e.clientX; y = e.clientY;
      dot.style.left = `${x}px`; dot.style.top = `${y}px`;
    }, { passive: true });
    const animate = () => {
      rx += (x - rx) * 0.15;
      ry += (y - ry) * 0.15;
      ring.style.left = `${rx}px`;
      ring.style.top = `${ry}px`;
      requestAnimationFrame(animate);
    };
    animate();
    document.querySelectorAll('a, button, input, textarea, select, .product-card').forEach(el => {
      el.addEventListener('mouseenter', () => ring.style.transform = 'translate(-50%, -50%) scale(1.35)');
      el.addEventListener('mouseleave', () => ring.style.transform = 'translate(-50%, -50%) scale(1)');
    });
  }

  const yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  syncCartBadges();
  renderCartDrawer();
})();
