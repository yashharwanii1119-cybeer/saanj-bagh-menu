import {
  BRAND_INFO,
  PRIMARY_CATEGORIES,
  MENU_DATA,
  getCategoryItemCount,
} from './menuData.js?v=20261211c';

const SEARCH_PLACEHOLDERS = {
  Food: 'Search dishes, paneer, pasta...',
  Beverages: 'Search mocktails, coffee, shakes...',
  Bar: 'Search single malts, scotch, wine...',
  Cocktail: 'Search cocktails, gin, rum...',
};

const state = {
  view: 'landing', // 'landing' | 'menu'
  activeCategory: 'Food',
  activeSubcategory: 'all',
  searchQuery: '',
};

// DOM References
const appShell = document.getElementById('app');
const landingView = document.getElementById('landing-view');
const menuView = document.getElementById('menu-view');
const landingCategoryGrid = document.getElementById('landing-category-grid');

const backOverviewBtn = document.getElementById('back-overview-btn');
const activeCategoryTitle = document.getElementById('active-category-title');
const visibleCountPill = document.getElementById('visible-count-pill');
const categoryTabsEl = document.getElementById('category-tabs');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');
const subcategoryBar = document.getElementById('subcategory-bar');
const subcategoryChipsEl = document.getElementById('subcategory-chips');
const menuContentEl = document.getElementById('menu-content');
const scrollTopBtn = document.getElementById('scroll-top-btn');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatSectionTitle(title) {
  return title
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .replace(/\bAnd\b/g, '&');
}

function renderLandingCards() {
  landingCategoryGrid.innerHTML = PRIMARY_CATEGORIES.map((cat) => {
    const count = getCategoryItemCount(cat.id);
    const statusTag = count > 0 ? `${count} Items` : 'Menu Pending';
    const tags = [...cat.highlights, statusTag];

    return `
      <button
        type="button"
        class="cat-card"
        data-category="${escapeHtml(cat.id)}"
      >
        <img
          class="cat-card-media"
          src="${escapeHtml(cat.image)}"
          alt="${escapeHtml(cat.label)} at ${escapeHtml(BRAND_INFO.name)}"
          loading="eager"
        />
        <div class="cat-card-scrim" aria-hidden="true"></div>
        <div class="cat-card-content">
          <span class="cat-card-eyebrow">${escapeHtml(cat.eyebrow)}</span>
          <h2 class="cat-card-title">${escapeHtml(cat.label)}</h2>
          <p class="cat-card-desc">${escapeHtml(cat.tagline)}</p>
          <div class="cat-card-tags">
            ${tags
              .map(
                (tag, idx) =>
                  `<span class="cat-tag ${
                    idx === tags.length - 1 ? 'cat-tag--accent' : ''
                  }">${escapeHtml(tag)}</span>`
              )
              .join('')}
          </div>
          <span class="cat-card-cta">
            <span>${escapeHtml(cat.ctaLabel)}</span>
            <span aria-hidden="true">&rarr;</span>
          </span>
        </div>
      </button>
    `;
  }).join('');
}

function renderCategoryTabs() {
  categoryTabsEl.innerHTML = PRIMARY_CATEGORIES.map((cat) => {
    const isActive = cat.id === state.activeCategory;
    return `
      <button
        type="button"
        role="tab"
        class="cat-tab ${isActive ? 'is-active' : ''}"
        aria-selected="${isActive ? 'true' : 'false'}"
        data-category="${escapeHtml(cat.id)}"
      >
        ${escapeHtml(cat.label)}
      </button>
    `;
  }).join('');
}

function getSearchFilteredSections() {
  const sections = MENU_DATA[state.activeCategory] || [];
  const query = state.searchQuery.trim().toLowerCase();

  return sections
    .map((section) => {
      const sectionMatchesQuery =
        query && section.title.toLowerCase().includes(query);

      const filteredItems = section.items.filter((item) => {
        if (!query) return true;
        if (sectionMatchesQuery) return true;

        const haystack = [
          item.name,
          item.variant || '',
          item.description || '',
          ...(item.tags || []),
        ]
          .join(' ')
          .toLowerCase();

        return haystack.includes(query);
      });

      return {
        ...section,
        items: filteredItems,
      };
    })
    .filter((section) => section.items.length > 0);
}

function renderSubcategoryChips(searchFilteredSections) {
  if (searchFilteredSections.length === 0) {
    subcategoryChipsEl.innerHTML = '';
    subcategoryBar.hidden = true;
    return;
  }

  subcategoryBar.hidden = false;
  const activeExists =
    state.activeSubcategory === 'all' ||
    searchFilteredSections.some((sec) => sec.id === state.activeSubcategory);

  if (!activeExists) {
    state.activeSubcategory = 'all';
  }

  const totalMatching = searchFilteredSections.reduce(
    (sum, sec) => sum + sec.items.length,
    0
  );

  const allChip = `
    <button
      type="button"
      class="sub-chip ${state.activeSubcategory === 'all' ? 'is-active' : ''}"
      data-subcategory="all"
    >
      All (${totalMatching})
    </button>
  `;

  const sectionChips = searchFilteredSections
    .map((sec) => {
      const isActive = state.activeSubcategory === sec.id;
      return `
        <button
          type="button"
          class="sub-chip ${isActive ? 'is-active' : ''}"
          data-subcategory="${escapeHtml(sec.id)}"
        >
          ${escapeHtml(formatSectionTitle(sec.title))} (${sec.items.length})
        </button>
      `;
    })
    .join('');

  subcategoryChipsEl.innerHTML = allChip + sectionChips;
}

function renderItemCard(item) {
  const badges = [];
  if (item.variant) {
    badges.push(`<span class="badge badge--variant">${escapeHtml(item.variant)}</span>`);
  }
  if (Array.isArray(item.tags)) {
    item.tags.forEach((tag) => {
      const cls = tag.toLowerCase().includes('spicy')
        ? 'badge--spicy'
        : 'badge--special';
      badges.push(`<span class="badge ${cls}">${escapeHtml(tag)}</span>`);
    });
  }

  const priceHtml =
    typeof item.price === 'number'
      ? `<span class="item-price">${BRAND_INFO.currency} ${item.price}</span>`
      : '';

  const multiPourHtml =
    Array.isArray(item.prices) && item.prices.length > 0
      ? `
        <div class="pour-prices">
          ${item.prices
            .map(
              (tier) => `
                <span class="pour-pill">
                  <span class="pour-label">${escapeHtml(tier.label)}</span>
                  <span class="pour-amount">${BRAND_INFO.currency} ${tier.amount}</span>
                </span>
              `
            )
            .join('')}
        </div>
      `
      : '';

  return `
    <article class="menu-card" data-item-id="${escapeHtml(item.id)}">
      <div class="menu-card-main">
        <div class="menu-card-info">
          <h3 class="item-name">${escapeHtml(item.name)}</h3>
          ${
            badges.length > 0
              ? `<div class="item-badges">${badges.join('')}</div>`
              : ''
          }
        </div>
        ${priceHtml}
      </div>
      ${
        item.description
          ? `<p class="item-desc">${escapeHtml(item.description)}</p>`
          : ''
      }
      ${multiPourHtml}
    </article>
  `;
}

function renderEmptyState(totalCategoryItems) {
  if (totalCategoryItems === 0) {
    return `
      <div class="empty-state" role="status">
        <div class="empty-state-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 22h8" />
            <path d="M12 15v7" />
            <path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z" />
          </svg>
        </div>
        <h3 class="empty-state-title">${escapeHtml(state.activeCategory)} Menu Coming Soon</h3>
        <p class="empty-state-body">
          Items for <strong>${escapeHtml(state.activeCategory)}</strong> are currently being updated.
        </p>
        <div class="empty-state-actions">
          <button type="button" class="cta-btn" data-action="go-food">
            Explore Food Menu (${getCategoryItemCount('Food')} items)
          </button>
          <button type="button" class="cta-btn cta-btn--secondary" data-action="go-home">
            Back to Overview
          </button>
        </div>
      </div>
    `;
  }

  return `
    <div class="empty-state" role="status">
      <div class="empty-state-icon" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      </div>
      <h3 class="empty-state-title">No Matching Items Found</h3>
      <p class="empty-state-body">
        No items in <strong>${escapeHtml(state.activeCategory)}</strong> match your current search.
      </p>
      <div class="empty-state-actions">
        <button type="button" class="cta-btn" data-action="clear-search">
          Clear Search
        </button>
      </div>
    </div>
  `;
}

function renderMenuView() {
  activeCategoryTitle.textContent = state.activeCategory;
  searchInput.placeholder =
    SEARCH_PLACEHOLDERS[state.activeCategory] || 'Search menu items...';
  const totalCategoryItems = getCategoryItemCount(state.activeCategory);
  const searchSections = getSearchFilteredSections();

  renderSubcategoryChips(searchSections);

  const visibleSections =
    state.activeSubcategory === 'all'
      ? searchSections
      : searchSections.filter((sec) => sec.id === state.activeSubcategory);

  const visibleCount = visibleSections.reduce((sum, s) => sum + s.items.length, 0);
  visibleCountPill.textContent = `${visibleCount} ${visibleCount === 1 ? 'item' : 'items'}`;

  if (visibleSections.length === 0) {
    menuContentEl.innerHTML = renderEmptyState(totalCategoryItems);
    return;
  }

  menuContentEl.innerHTML = visibleSections
    .map(
      (section) => `
        <section
          id="section-${escapeHtml(section.id)}"
          class="menu-section"
          aria-labelledby="heading-${escapeHtml(section.id)}"
        >
          <div class="section-header">
            <h3 id="heading-${escapeHtml(section.id)}" class="section-title">
              ${escapeHtml(section.title)}
            </h3>
            <span class="section-meta">${section.items.length} ${
        section.items.length === 1 ? 'item' : 'items'
      }</span>
          </div>
          <div class="items-grid">
            ${section.items.map(renderItemCard).join('')}
          </div>
        </section>
      `
    )
    .join('');
}

function openLanding() {
  state.view = 'landing';
  state.searchQuery = '';
  searchInput.value = '';
  clearSearchBtn.hidden = true;
  appShell.dataset.view = 'landing';
  menuView.hidden = true;
  landingView.hidden = false;
  landingView.classList.remove('is-entering');
  void landingView.offsetWidth;
  landingView.classList.add('is-entering');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openCategory(categoryId) {
  if (state.activeCategory !== categoryId) {
    state.searchQuery = '';
    searchInput.value = '';
    clearSearchBtn.hidden = true;
  }
  state.view = 'menu';
  state.activeCategory = categoryId;
  state.activeSubcategory = 'all';
  appShell.dataset.view = 'menu';

  landingView.hidden = true;
  menuView.hidden = false;
  menuView.classList.remove('is-entering');
  void menuView.offsetWidth;
  menuView.classList.add('is-entering');

  renderCategoryTabs();
  renderMenuView();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// Event Listeners
landingCategoryGrid.addEventListener('click', (event) => {
  const cardBtn = event.target.closest('.cat-card');
  if (!cardBtn) return;
  openCategory(cardBtn.dataset.category);
});

backOverviewBtn.addEventListener('click', openLanding);

categoryTabsEl.addEventListener('click', (event) => {
  const tab = event.target.closest('.cat-tab');
  if (!tab) return;
  openCategory(tab.dataset.category);
});

subcategoryChipsEl.addEventListener('click', (event) => {
  const chip = event.target.closest('.sub-chip');
  if (!chip) return;
  state.activeSubcategory = chip.dataset.subcategory;
  renderMenuView();
  const activeChip = subcategoryChipsEl.querySelector('.sub-chip.is-active');
  if (activeChip) {
    activeChip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
});

searchInput.addEventListener('input', (event) => {
  state.searchQuery = event.target.value;
  clearSearchBtn.hidden = state.searchQuery.length === 0;
  renderMenuView();
});

clearSearchBtn.addEventListener('click', () => {
  state.searchQuery = '';
  searchInput.value = '';
  clearSearchBtn.hidden = true;
  searchInput.focus();
  renderMenuView();
});

menuContentEl.addEventListener('click', (event) => {
  const actionBtn = event.target.closest('[data-action]');
  if (!actionBtn) return;
  const action = actionBtn.dataset.action;
  if (action === 'go-food') {
    openCategory('Food');
  } else if (action === 'go-home') {
    openLanding();
  } else if (action === 'clear-search') {
    state.searchQuery = '';
    searchInput.value = '';
    clearSearchBtn.hidden = true;
    renderMenuView();
  }
});

window.addEventListener(
  'scroll',
  () => {
    scrollTopBtn.hidden = window.scrollY < 320;
  },
  { passive: true }
);

scrollTopBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Initial render & deep-link support (?view=food|beverages|bar|cocktail)
renderLandingCards();

const urlParams = new URLSearchParams(window.location.search);
const viewParam = (
  urlParams.get('view') ||
  (window.location.hash ? window.location.hash.replace(/^#/, '') : '')
).toLowerCase();

const VIEW_MAP = {
  food: 'Food',
  beverages: 'Beverages',
  bar: 'Bar',
  cocktail: 'Cocktail',
  'bar-cocktail': 'Bar',
};

if (VIEW_MAP[viewParam]) {
  openCategory(VIEW_MAP[viewParam]);
}
