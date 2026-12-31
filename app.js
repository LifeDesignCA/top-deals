const I18N = {
  CA: {
    title: "Top Deals Canada",
    subtitle: "Les meilleures trouvailles maison, cuisine, rangement & bureau — liens directs vérifiés.",
    searchPlaceholder: "Rechercher un produit (ex. lampe, café, rangement)...",
    allCategory: "Tous",
    countLabel: (n) => `${n} bon${n > 1 ? "s" : ""} plan${n > 1 ? "s" : ""} disponible${n > 1 ? "s" : ""}`,
    disclosureMini: "#lienaffilié · #pub",
    ctaAmazon: "Voir sur Amazon.ca →",
    ctaAliExpress: "Voir sur AliExpress →",
    emptyText: "Aucun produit ne correspond à votre recherche.",
    footerDisclosure:
      "<strong>Transparence affiliée :</strong> En tant que Partenaire Amazon et affilié AliExpress, nous réalisons un bénéfice sur les achats remplissant les conditions requises, sans aucun coût supplémentaire pour vous. Les prix et disponibilités peuvent évoluer à tout moment sur les sites marchands.",
  },
  US: {
    title: "Best Home & Kitchen Finds USA",
    subtitle: "Curated daily home, kitchen, organization & lighting deals — verified direct links.",
    searchPlaceholder: "Search products (e.g. sink, LED, kitchen, fridge)...",
    allCategory: "All",
    countLabel: (n) => `${n} curated find${n > 1 ? "s" : ""} available`,
    disclosureMini: "#affiliate · #ad",
    ctaAmazon: "View on Amazon →",
    ctaAliExpress: "View Deal on AliExpress →",
    emptyText: "No products match your search.",
    footerDisclosure:
      "<strong>Affiliate Disclosure:</strong> As an AliExpress and Amazon affiliate partner, we may earn a commission from qualifying purchases at no extra cost to you. Prices and availability are subject to change on merchant sites.",
  },
};

let allDeals = [];
let currentMarket = "CA";
let currentCategory = "ALL";
let searchQuery = "";

const elTitle = document.getElementById("site-title");
const elSubtitle = document.getElementById("site-subtitle");
const elSearch = document.getElementById("search-input");
const elChips = document.getElementById("category-chips");
const elCount = document.getElementById("results-count");
const elDiscMini = document.getElementById("disclosure-mini");
const elGrid = document.getElementById("deals-grid");
const elFooterDisc = document.getElementById("footer-disclosure");
document.getElementById("year").textContent = new Date().getFullYear();

function initMarketFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const m = (params.get("market") || "").toUpperCase();
  if (m === "US" || m === "CA") {
    currentMarket = m;
  }
}

function updateHeaderTexts() {
  const t = I18N[currentMarket];
  document.documentElement.lang = currentMarket === "US" ? "en" : "fr";
  elTitle.textContent = t.title;
  elSubtitle.textContent = t.subtitle;
  elSearch.placeholder = t.searchPlaceholder;
  elDiscMini.textContent = t.disclosureMini;
  elFooterDisc.innerHTML = t.footerDisclosure;

  document.querySelectorAll(".market-btn").forEach((btn) => {
    const active = btn.dataset.market === currentMarket;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
}

function renderCategories() {
  const marketDeals = allDeals.filter((d) => d.market === currentMarket);
  const cats = Array.from(new Set(marketDeals.map((d) => d.category)));
  const t = I18N[currentMarket];

  elChips.innerHTML = "";
  const items = [{ key: "ALL", label: t.allCategory }, ...cats.map((c) => ({ key: c, label: c }))];

  items.forEach(({ key, label }) => {
    const btn = document.createElement("button");
    btn.className = `chip ${currentCategory === key ? "active" : ""}`;
    btn.textContent = label;
    btn.addEventListener("click", () => {
      currentCategory = key;
      renderCategories();
      renderDeals();
    });
    elChips.appendChild(btn);
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderDeals() {
  const t = I18N[currentMarket];
  const q = searchQuery.trim().toLowerCase();

  const filtered = allDeals.filter((d) => {
    if (d.market !== currentMarket) return false;
    if (currentCategory !== "ALL" && d.category !== currentCategory) return false;
    if (!q) return true;
    const hay = `${d.title} ${d.description} ${d.category} ${d.store} ${d.badge || ""}`.toLowerCase();
    return hay.includes(q);
  });

  elCount.textContent = t.countLabel(filtered.length);

  if (!filtered.length) {
    elGrid.innerHTML = `<div class="empty-state">${escapeHtml(t.emptyText)}</div>`;
    return;
  }

  elGrid.innerHTML = filtered
    .map((d) => {
      const isAmazon = d.store.toLowerCase().includes("amazon");
      const storeClass = isAmazon ? "amazon" : "aliexpress";
      const ctaText = isAmazon ? t.ctaAmazon : t.ctaAliExpress;
      return `
        <article class="deal-card">
          <a href="${escapeHtml(d.url)}" target="_blank" rel="sponsored noopener noreferrer" class="deal-media" aria-label="${escapeHtml(d.title)}">
            <img src="${escapeHtml(d.image)}" alt="${escapeHtml(d.title)}" loading="lazy" />
            <span class="store-tag ${storeClass}">${escapeHtml(d.store)}</span>
          </a>
          <div class="deal-body">
            <div class="deal-meta">
              ${d.badge ? `<span class="deal-badge">${escapeHtml(d.badge)}</span>` : ""}
              ${d.rating ? `<span>${escapeHtml(d.rating)}</span>` : ""}
            </div>
            <h2 class="deal-title">${escapeHtml(d.title)}</h2>
            <p class="deal-desc">${escapeHtml(d.description)}</p>
            <a href="${escapeHtml(d.url)}" target="_blank" rel="sponsored noopener noreferrer" class="deal-cta ${isAmazon ? "amazon-btn" : ""}">
              ${escapeHtml(ctaText)}
            </a>
          </div>
        </article>
      `;
    })
    .join("");
}

document.querySelectorAll(".market-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentMarket = btn.dataset.market;
    currentCategory = "ALL";
    updateHeaderTexts();
    renderCategories();
    renderDeals();
  });
});

elSearch.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  renderDeals();
});

async function bootstrap() {
  initMarketFromUrl();
  updateHeaderTexts();
  try {
    const res = await fetch("./data/deals.json", { cache: "no-store" });
    allDeals = await res.json();
    renderCategories();
    renderDeals();
  } catch (err) {
    elGrid.innerHTML = `<div class="empty-state">Impossible de charger les produits pour le moment.</div>`;
  }
}

bootstrap();
