const DEFAULT_SELECTION = {
  finish_id: "silver",
  chip_id: "s4-pro",
  storage_id: "512gb",
};

const state = {
  catalog: null,
  selection: { ...DEFAULT_SELECTION },
  quote: null,
  bag: { items: [], total_quantity: 0, subtotal: 0 },
  activeCategory: "all",
  searchQuery: "",
  galleryIndex: 0, // 0 = front view (changes per finish), 1 = rear I/O detail
};

const formatCurrency = (amount) => `¥${Number(amount).toLocaleString("zh-CN")}`;

/**
 * Unified backend call layer:
 * - In Tauri v2 desktop runtime: invokes native Rust `#[tauri::command]` directly via IPC
 * - Falls back to REST `/api/*` if opened inside a standalone web server
 */
async function invokeCommand(command, args = {}) {
  const tauriInvoke = window.__TAURI__?.core?.invoke;
  if (typeof tauriInvoke === "function") {
    try {
      return await tauriInvoke(command, args);
    } catch (err) {
      throw new Error(typeof err === "string" ? err : err?.message || `Command ${command} failed`);
    }
  }
  throw new Error("Tauri IPC runtime unavailable. Please launch via the desktop app.");
}

let toastTimer = null;
function showToast(message) {
  const el = document.getElementById("status-toast");
  el.textContent = message;
  el.dataset.visible = "true";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.dataset.visible = "false";
  }, 2600);
}

function renderOptionGroup(containerId, options, selectedId, onSelect) {
  const container = document.getElementById(containerId);
  container.replaceChildren();

  options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.role = "radio";
    btn.dataset.optionId = opt.id;
    const isSelected = opt.id === selectedId;
    btn.setAttribute("aria-checked", String(isSelected));
    btn.className = isSelected
      ? "configurator-option-chip configurator-option-chip--selected"
      : "configurator-option-chip";

    if (opt.swatch) {
      const swatch = document.createElement("span");
      swatch.className = `chip-swatch chip-swatch--${opt.id}`;
      btn.appendChild(swatch);
    }

    const label = document.createElement("span");
    label.textContent = opt.label;
    btn.appendChild(label);

    if (opt.price_delta > 0) {
      const delta = document.createElement("span");
      delta.className = "chip-delta numeric";
      delta.textContent = `+${formatCurrency(opt.price_delta)}`;
      btn.appendChild(delta);
    }

    btn.addEventListener("click", () => onSelect(opt.id));
    container.appendChild(btn);
  });
}

function syncOptionGroup(containerId, selectedId) {
  const container = document.getElementById(containerId);
  container.querySelectorAll("button[data-option-id]").forEach((btn) => {
    const isSelected = btn.dataset.optionId === selectedId;
    btn.setAttribute("aria-checked", String(isSelected));
    btn.classList.toggle("configurator-option-chip--selected", isSelected);
  });
}

function syncConfiguratorSelection() {
  syncOptionGroup("finish-options", state.selection.finish_id);
  syncOptionGroup("chip-options", state.selection.chip_id);
  syncOptionGroup("storage-options", state.selection.storage_id);
}

let previewSwapTimer = null;
let currentPreviewSrc = "/images/aura-one-silver.svg";

function updateGalleryPreview() {
  if (!state.catalog || !state.quote) return;
  const finish = state.catalog.flagship.finishes.find(
    (f) => f.id === state.selection.finish_id
  );
  const finishLabel = finish ? finish.label : "Silver Aluminum";
  const img = document.getElementById("config-preview-image");
  const caption = document.getElementById("gallery-caption");

  const nextSrc =
    state.galleryIndex === 0 ? state.quote.image : "/images/aura-one-rear.svg";
  caption.textContent =
    state.galleryIndex === 0
      ? `Studio Front View · ${finishLabel}`
      : "Rear Thermal & 4× Thunderbolt 5 Architecture";

  if (nextSrc === currentPreviewSrc) return;
  currentPreviewSrc = nextSrc;

  clearTimeout(previewSwapTimer);
  img.dataset.swapping = "true";
  previewSwapTimer = setTimeout(() => {
    img.src = nextSrc;
    requestAnimationFrame(() => {
      img.dataset.swapping = "false";
    });
  }, 90);
}

function renderConfigurator() {
  if (!state.catalog) return;
  const { flagship } = state.catalog;

  renderOptionGroup("finish-options", flagship.finishes, state.selection.finish_id, (id) => {
    state.selection.finish_id = id;
    state.galleryIndex = 0;
    refreshQuote();
  });

  renderOptionGroup("chip-options", flagship.chips, state.selection.chip_id, (id) => {
    state.selection.chip_id = id;
    refreshQuote();
  });

  renderOptionGroup("storage-options", flagship.storages, state.selection.storage_id, (id) => {
    state.selection.storage_id = id;
    refreshQuote();
  });
}

async function refreshQuote() {
  syncConfiguratorSelection();
  try {
    const quote = await invokeCommand("post_quote", { selection: state.selection });
    state.quote = quote;

    document.getElementById("quote-title").textContent = quote.title;
    document.getElementById("quote-summary").textContent = quote.summary;
    document.getElementById("quote-total").textContent = formatCurrency(quote.total_price);
    document.getElementById("quote-monthly").textContent =
      `or ${formatCurrency(quote.monthly_estimate)}/mo. for 24 mo.`;

    document.getElementById("sticky-total").textContent = formatCurrency(quote.total_price);
    document.getElementById("sticky-detail").textContent = `${quote.title} · ${quote.summary}`;

    updateGalleryPreview();
  } catch (err) {
    showToast(err.message);
  }
}

async function refreshAccessories() {
  const query = state.searchQuery.trim() || null;
  const category = state.activeCategory !== "all" ? state.activeCategory : null;

  const items = await invokeCommand("get_accessories", { query, category });
  const grid = document.getElementById("accessories-grid");
  grid.replaceChildren();

  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state type-body";
    empty.textContent = "No accessories match your filter. Try a different keyword.";
    grid.appendChild(empty);
    return;
  }

  items.forEach((acc) => {
    const card = document.createElement("article");
    card.className = "store-utility-card";

    const media = document.createElement("div");
    media.className = "store-utility-card__media";
    const img = document.createElement("img");
    img.src = acc.image;
    img.alt = acc.name;
    img.loading = "lazy";
    media.appendChild(img);

    const cat = document.createElement("span");
    cat.className = "type-caption muted-ink";
    cat.textContent = acc.category;

    const title = document.createElement("h3");
    title.className = "type-body-strong";
    title.textContent = acc.name;

    const desc = document.createElement("p");
    desc.className = "type-caption store-utility-card__desc";
    desc.textContent = acc.tagline;

    const foot = document.createElement("div");
    foot.className = "store-utility-card__foot";

    const price = document.createElement("span");
    price.className = "type-body numeric";
    price.textContent = formatCurrency(acc.price);

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "text-link";
    addBtn.textContent = "Add to Bag";
    addBtn.addEventListener("click", () => addProductToBag(acc.id, acc.name));

    foot.append(price, addBtn);
    card.append(media, cat, title, desc, foot);
    grid.appendChild(card);
  });
}

function renderBag(receipt = null) {
  document.querySelectorAll("[data-bag-count]").forEach((el) => {
    el.textContent = String(state.bag.total_quantity);
  });

  const body = document.getElementById("bag-items");
  const footer = document.getElementById("bag-footer");
  const subtotal = document.getElementById("bag-subtotal");
  body.replaceChildren();

  if (receipt) {
    const box = document.createElement("div");
    box.className = "receipt-box";

    const heading = document.createElement("p");
    heading.className = "type-caption-strong";
    heading.textContent = `Order Confirmed · ${receipt.order_id}`;

    const message = document.createElement("p");
    message.className = "type-body";
    message.textContent = receipt.message;

    const summary = document.createElement("p");
    summary.className = "type-caption muted-ink numeric";
    summary.textContent = `Items: ${receipt.items_count} · Total Paid: ${formatCurrency(receipt.total_paid)}`;

    box.append(heading, message, summary);
    body.appendChild(box);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        box.dataset.entered = "true";
      });
    });
    footer.hidden = true;
    return;
  }

  if (!state.bag.items.length) {
    const empty = document.createElement("p");
    empty.className = "type-body muted-ink";
    empty.textContent = "Your bag is currently empty.";
    body.appendChild(empty);
    footer.hidden = true;
    return;
  }

  footer.hidden = false;
  subtotal.textContent = formatCurrency(state.bag.subtotal);

  state.bag.items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "bag-row";

    const thumb = document.createElement("img");
    thumb.className = "bag-row__thumb";
    thumb.src = item.image;
    thumb.alt = item.name;

    const info = document.createElement("div");
    const name = document.createElement("p");
    name.className = "type-body-strong";
    name.textContent = item.name;
    const sub = document.createElement("p");
    sub.className = "type-caption muted-ink";
    sub.textContent = item.subtitle;
    const price = document.createElement("p");
    price.className = "type-caption numeric";
    price.textContent = `${formatCurrency(item.unit_price)} × ${item.quantity}`;
    info.append(name, sub, price);

    const controls = document.createElement("div");
    controls.className = "bag-row__controls";

    const stepper = document.createElement("div");
    stepper.className = "qty-stepper";

    const decBtn = document.createElement("button");
    decBtn.type = "button";
    decBtn.className = "qty-btn";
    decBtn.textContent = "−";
    decBtn.setAttribute("aria-label", `Decrease quantity of ${item.name}`);
    decBtn.addEventListener("click", () => updateBagQuantity(item.id, item.quantity - 1));

    const qty = document.createElement("span");
    qty.className = "type-caption numeric";
    qty.textContent = String(item.quantity);

    const incBtn = document.createElement("button");
    incBtn.type = "button";
    incBtn.className = "qty-btn";
    incBtn.textContent = "+";
    incBtn.setAttribute("aria-label", `Increase quantity of ${item.name}`);
    incBtn.addEventListener("click", () => updateBagQuantity(item.id, item.quantity + 1));

    stepper.append(decBtn, qty, incBtn);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "bag-remove-btn";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => removeBagItem(item.id));

    controls.append(stepper, removeBtn);
    row.append(thumb, info, controls);
    body.appendChild(row);
  });
}

async function refreshBag() {
  state.bag = await invokeCommand("get_bag");
  renderBag();
}

async function addConfiguredToBag() {
  try {
    state.bag = await invokeCommand("add_configured_to_bag", { selection: state.selection });
    renderBag();
    showToast("Added configured Aura One Pro to your bag");
  } catch (err) {
    showToast(err.message);
  }
}

async function addProductToBag(productId, displayName) {
  try {
    state.bag = await invokeCommand("add_item_to_bag", { productId });
    renderBag();
    showToast(`Added ${displayName} to your bag`);
  } catch (err) {
    showToast(err.message);
  }
}

async function updateBagQuantity(id, quantity) {
  try {
    state.bag = await invokeCommand("update_bag_item", { id, quantity });
    renderBag();
  } catch (err) {
    showToast(err.message);
  }
}

async function removeBagItem(id) {
  try {
    state.bag = await invokeCommand("remove_bag_item", { id });
    renderBag();
  } catch (err) {
    showToast(err.message);
  }
}

async function checkoutBag() {
  try {
    const receipt = await invokeCommand("checkout_bag");
    state.bag = { items: [], total_quantity: 0, subtotal: 0 };
    renderBag(receipt);
    showToast(`Order ${receipt.order_id} confirmed`);
  } catch (err) {
    showToast(err.message);
  }
}

function setBagOpen(isOpen) {
  const modal = document.getElementById("bag-modal");
  if (!isOpen && modal.contains(document.activeElement)) {
    document.activeElement.blur();
  }
  if (isOpen) {
    renderBag();
  }
  modal.dataset.open = String(isOpen);
  modal.setAttribute("aria-hidden", String(!isOpen));
  if (isOpen) {
    document.getElementById("close-bag").focus();
  }
}

function bindEvents() {
  document.getElementById("add-configured-hero").addEventListener("click", addConfiguredToBag);
  document.getElementById("add-configured-sticky").addEventListener("click", addConfiguredToBag);

  document.getElementById("reset-config").addEventListener("click", () => {
    state.selection = { ...DEFAULT_SELECTION };
    state.galleryIndex = 0;
    refreshQuote();
    showToast("Configuration reset to defaults");
  });

  document.getElementById("add-featured-dark").addEventListener("click", () => {
    if (!state.catalog) return;
    addProductToBag(state.catalog.featured_dark.id, state.catalog.featured_dark.name);
  });

  const cycleGallery = () => {
    state.galleryIndex = (state.galleryIndex + 1) % 2;
    updateGalleryPreview();
  };
  document.getElementById("gallery-prev").addEventListener("click", cycleGallery);
  document.getElementById("gallery-next").addEventListener("click", cycleGallery);

  let searchTimer = null;
  document.getElementById("accessories-search").addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(refreshAccessories, 140);
  });

  document.getElementById("category-filters").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-category]");
    if (!btn) return;
    state.activeCategory = btn.dataset.category;
    document.querySelectorAll("#category-filters button").forEach((b) => {
      b.classList.toggle("configurator-option-chip--selected", b === btn);
    });
    refreshAccessories();
  });

  document.getElementById("open-bag-nav").addEventListener("click", () => setBagOpen(true));
  document.getElementById("open-bag-sticky").addEventListener("click", () => setBagOpen(true));
  document.getElementById("close-bag").addEventListener("click", () => setBagOpen(false));
  document.getElementById("bag-modal").addEventListener("click", (e) => {
    if (e.target.id === "bag-modal") setBagOpen(false);
  });
  document.getElementById("checkout-btn").addEventListener("click", checkoutBag);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setBagOpen(false);
  });

  const menuToggle = document.getElementById("mobile-menu-toggle");
  const navLinks = document.getElementById("global-nav-links");
  menuToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  navLinks.addEventListener("click", () => {
    navLinks.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
}

async function init() {
  bindEvents();
  try {
    state.catalog = await invokeCommand("get_catalog");
    renderConfigurator();
    document.getElementById("hero-title").textContent = state.catalog.flagship.name;
    document.getElementById("hero-tagline").textContent = state.catalog.flagship.tagline;
    document.getElementById("dark-title").textContent = state.catalog.featured_dark.name;
    document.getElementById("dark-tagline").textContent = state.catalog.featured_dark.tagline;
    document.getElementById("dark-price").textContent = formatCurrency(
      state.catalog.featured_dark.price
    );

    await Promise.all([refreshQuote(), refreshAccessories(), refreshBag()]);
  } catch (err) {
    showToast(`Failed to connect to Rust core: ${err.message}`);
  }
}

init();
