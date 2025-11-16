// URL base de la API de Pokémon
const API = "https://pokeapi.co/api/v2";

// Capitaliza la primera letra de un string
const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

// Obtiene la imagen oficial del Pokémon o un fallback
const getImg = (sprites) => sprites?.other?.["official-artwork"]?.front_default || sprites?.front_default || "";

// Renderiza badges de tipos del Pokémon (con o sin clases CSS específicas)
const renderTypes = (types, styled = false) => types.map((t) => `<span class="type-badge${styled ? ` type-${t.type.name}` : ""}">${cap(t.type.name)}</span>`).join("");

// Obtiene datos de un Pokémon por nombre o ID desde la API
async function getPokemon(id) {
  const res = await fetch(`${API}/pokemon/${String(id).trim().toLowerCase()}`);
  if (!res.ok) throw new Error("Pokémon no encontrado");
  return res.json();
}

// Crea una tarjeta HTML para mostrar un Pokémon en la grilla
function createCard(p) {
  const card = document.createElement("article");
  card.className = "card fade-in";
  card.innerHTML = `
    <div class="poke-img-wrap">
      <img class="poke-img" src="${getImg(p.sprites)}" alt="${cap(p.name)}" loading="lazy">
    </div>
    <div class="poke-name">${cap(p.name)}</div>
    <div class="poke-types">${renderTypes(p.types)}</div>
  `;
  card.onclick = () => window.location.href = `detalles.html?pokemon=${p.name}`;
  return card;
}

// Muestra el resultado de búsqueda individual con más detalles
function renderSingleResult(p) {
  const result = document.getElementById("resultSection");
  result.innerHTML = `
    <article class="result-card fade-in">
      <div class="poke-img-wrap">
        <img class="poke-img" src="${getImg(p.sprites)}" alt="${cap(p.name)}" loading="lazy">
      </div>
      <div>
        <h2 class="poke-name">${cap(p.name)} <small>#${p.id}</small></h2>
        <div class="poke-types">${renderTypes(p.types)}</div>
        <div class="result-actions"><a href="detalles.html?pokemon=${p.name}">Ver detalles →</a></div>
      </div>
    </article>
  `;
}

// Carga los primeros 12 Pokémon y los muestra en la grilla inicial
async function loadInitialGrid() {
  const grid = document.getElementById("grid");
  if (!grid) return;
  grid.innerHTML = '<div class="loader"></div>';
  try {
    const results = await Promise.all(Array.from({ length: 12 }, (_, i) => getPokemon(i + 1).catch(() => null)));
    grid.innerHTML = "";
    results.filter(Boolean).forEach((p) => grid.appendChild(createCard(p)));
  } catch (e) {
    grid.innerHTML = "<p>No se pudo cargar la grilla inicial.</p>";
  }
}

// Configura el formulario de búsqueda para buscar Pokémon por nombre o ID
function setupSearch() {
  const form = document.getElementById("searchForm");
  const input = document.getElementById("searchInput");
  if (!form || !input) return;
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const val = input.value.trim();
    if (!val) return;
    const result = document.getElementById("resultSection");
    result.innerHTML = '<div class="loader" title="Buscando..."></div>';
    try {
      renderSingleResult(await getPokemon(val));
    } catch (e) {
      result.innerHTML = "<p>Pokémon no encontrado. Prueba con otro nombre o ID.</p>";
    }
  };
}

// Formatea una fila de estadística con su barra de progreso y color según el valor
const formatStat = (s) => {
  const val = s.base_stat;
  const w = Math.min(100, Math.round((val / 180) * 100));
  const c = val >= 100 ? "stat-high" : val <= 50 ? "stat-low" : "stat-normal";
  return `<div class="stat"><div class="stat-name">${cap(s.stat.name.replace("-", " "))}</div><div class="stat-bar"><span class="${c}" style="width:${w}%"></span></div><div class="stat-value">${val}</div></div>`;
};

// Construye el HTML con las relaciones de daño del tipo (fortalezas y debilidades)
const buildRelations = (rel) => {
  const list = (arr) => (arr || []).map((t) => cap(t.name)).join(", ") || "—";
  const cards = [
    ['⚔️', 'Súper efectivo contra', rel.double_damage_to, 'offensive'],
    ['🛡️', 'Débil contra', rel.double_damage_from, 'defensive weak'],
    ['⚡', 'Poco efectivo contra', rel.half_damage_to, 'offensive'],
    ['💪', 'Resistente a', rel.half_damage_from, 'defensive strong'],
    ['🚫', 'Sin efecto sobre', rel.no_damage_to, 'offensive'],
    ['✨', 'Inmune a', rel.no_damage_from, 'defensive immune']
  ];
  return `<div class="type-relations-grid">${cards.map(([icon, title, data, cls]) => 
    `<div class="relation-card ${cls}"><div class="relation-icon">${icon}</div><h4>${title}</h4><p>${list(data)}</p></div>`
  ).join('')}</div>`;
};

// Obtiene las relaciones de tipo desde la API
async function getTypeRelations(url) {
  try {
    const data = await (await fetch(url)).json();
    return buildRelations(data.damage_relations || {});
  } catch (e) {
    return "<p class='error-message'>⚠️ No se pudieron cargar las relaciones de tipo.</p>";
  }
}

// Carga y muestra toda la información detallada de un Pokémon específico
async function loadDetailsPage() {
  const el = document.getElementById("details");
  if (!el) return;
  const id = new URLSearchParams(window.location.search).get("pokemon");
  if (!id) {
    el.innerHTML = '<div class="error-message"><p>⚠️ Falta el parámetro ?pokemon= en la URL</p><p><a href="index.html">Volver al inicio</a></p></div>';
    return;
  }
  el.innerHTML = '<div class="loader" title="Cargando información del Pokémon..."></div>';
  try {
    const p = await getPokemon(id);
    const img = getImg(p.sprites);
    const alt = (p.height ?? 0) / 10;
    const peso = (p.weight ?? 0) / 10;
    const hab = p.abilities.map((a) => cap(a.ability.name)).join(", ") || "—";
    const stats = p.stats.map(formatStat).join("");
    const rel = p.types?.[0]?.type?.url ? await getTypeRelations(p.types[0].type.url) : "<p class='info-message'>No disponible.</p>";
    el.innerHTML = `
      <div class="details-card fade-in">
        <div class="details-header">
          <div class="poke-img-wrap"><img class="poke-img" src="${img}" alt="${cap(p.name)}" loading="lazy"></div>
          <div class="details-info">
            <h2 class="details-title">${cap(p.name)} <span class="poke-id">#${String(p.id).padStart(3, '0')}</span></h2>
            <div class="poke-types">${renderTypes(p.types, true)}</div>
            <p class="base-exp"><span class="label">Experiencia base:</span> <span class="value">${p.base_experience ?? "—"}</span></p>
          </div>
        </div>
        <div class="details-block">
          <h3 class="block-title">📊 Datos Físicos</h3>
          <div class="data-grid">
            <div class="data-item"><span class="data-label">Altura</span><span class="data-value">${alt} m</span></div>
            <div class="data-item"><span class="data-label">Peso</span><span class="data-value">${peso} kg</span></div>
            <div class="data-item full-width"><span class="data-label">Habilidades</span><span class="data-value">${hab}</span></div>
          </div>
        </div>
        <div class="details-block">
          <h3 class="block-title">⚔️ Estadísticas de Combate</h3>
          <div class="stats-container">${stats}</div>
        </div>
        <div class="details-block">
          <h3 class="block-title">🎯 Fortalezas y Debilidades</h3>
          <p class="block-subtitle">Basado en el tipo principal: <strong>${cap(p.types[0].type.name)}</strong></p>
          ${rel}
        </div>
      </div>
    `;
  } catch (e) {
    el.innerHTML = `<div class="error-message"><h2>❌ Error al cargar</h2><p>No se pudo cargar la información del Pokémon "${id}".</p><p>Verifica que el nombre o ID sea correcto.</p><p><a href="index.html" class="back-link">← Volver al inicio</a></p></div>`;
  }
}

// Inicializa la aplicación cuando el DOM está listo
document.addEventListener("DOMContentLoaded", () => {
  setupSearch();
  loadInitialGrid();
  loadDetailsPage();
});


