import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const FIREBASE_CONFIG = {
  apiKey:            "AIzaSyBkw6ox4lZx5G3Suo2HIWj6oq-mUaVii-E",
  authDomain:        "map-concept-761a5.firebaseapp.com",
  databaseURL:       "https://map-concept-761a5-default-rtdb.europe-west1.firebasedatabase.app",
  projectId:         "map-concept-761a5",
  storageBucket:     "map-concept-761a5.firebasestorage.app",
  messagingSenderId: "1099257545089",
  appId:             "1:1099257545089:web:02577e8c279d2f6393a880"
};

const PASSWORD = "map";

const firebaseApp = initializeApp(FIREBASE_CONFIG);
const db = getDatabase(firebaseApp);

let allData = {};
let selectedId = null;
let selectedName = null;
let currentStatus = "todo";
let currentLinks = [];
let currentArtistPhoto = "";
let currentFiches = [];
let currentFicheIdx = 0;

// Références carte (initialisées dans loadMap)
let d3lib = null;
let geoFeatures = [];
let svgSel = null, zoomBeh = null, projFn = null;
let mapW = 0, mapH = 0;
const countryCentroids = {};
let ringsCopies   = [];   // groupes SVG des pulse rings par copie
let labelsCopies  = [];   // groupes SVG des labels par copie
let currentZoomK  = 1;    // niveau de zoom actuel
let filterStagger = false; // stagger lors du toggle filtre

// Filtres actifs par statut
const activeFilters = new Set(["todo", "wip", "script", "launched", "done", "filmed"]);

const statusLabel = {
  todo:     "À explorer",
  wip:      "Piste en cours",
  script:   "Artiste choisi",
  launched: "Script lancé",
  done:     "Prêt à tourner",
  filmed:   "Vidéo tournée"
};

const statusColor = {
  todo:     "#1C2840",
  wip:      "#FF6B6B",
  script:   "#FFD166",
  launched: "#4CC9F0",
  done:     "#3DDC5A",
  filmed:   "#B07CFF"
};

// Couleur du trait au survol (version sombre du fill selon statut)
const mapStroke = {
  todo:     "#3a2010",
  wip:      "#c04050",
  script:   "#b89830",
  launched: "#2880a8",
  done:     "#209048",
  filmed:   "#8050d0"
};

const mapFill = {
  todo:     "#c8b8a0",
  wip:      "#ffa0a0",
  script:   "#ffe4a8",
  launched: "#98ddf8",
  done:     "#80e898",
  filmed:   "#c8a8f8"
};
const mapHover = {
  todo:     "#d8c8a8",
  wip:      "#ff8888",
  script:   "#ffd880",
  launched: "#78d0f0",
  done:     "#60d880",
  filmed:   "#d8b8ff"
};
const mapFillDark = {
  todo:     "#3a2218",
  wip:      "#a03840",
  script:   "#988028",
  launched: "#206898",
  done:     "#208840",
  filmed:   "#503880"
};
const mapHoverDark = {
  todo:     "#4a3020",
  wip:      "#b84850",
  script:   "#a89030",
  launched: "#2878a8",
  done:     "#28a050",
  filmed:   "#684898"
};
const mapStrokeDark = {
  todo:     "#5a3820",
  wip:      "#e06070",
  script:   "#d0b050",
  launched: "#3898c0",
  done:     "#30b058",
  filmed:   "#9868e0"
};

// Continents pour le drawer
const CONTINENT = {
  // Afrique
  "012":"Afrique","024":"Afrique","204":"Afrique","072":"Afrique","854":"Afrique",
  "108":"Afrique","132":"Afrique","120":"Afrique","140":"Afrique","148":"Afrique",
  "174":"Afrique","178":"Afrique","180":"Afrique","384":"Afrique","262":"Afrique",
  "818":"Afrique","226":"Afrique","232":"Afrique","231":"Afrique","266":"Afrique",
  "270":"Afrique","288":"Afrique","324":"Afrique","624":"Afrique","404":"Afrique",
  "426":"Afrique","430":"Afrique","434":"Afrique","450":"Afrique","454":"Afrique",
  "466":"Afrique","478":"Afrique","480":"Afrique","504":"Afrique","508":"Afrique",
  "516":"Afrique","562":"Afrique","566":"Afrique","646":"Afrique","678":"Afrique",
  "686":"Afrique","694":"Afrique","706":"Afrique","710":"Afrique","728":"Afrique",
  "729":"Afrique","748":"Afrique","768":"Afrique","788":"Afrique","800":"Afrique",
  "834":"Afrique","894":"Afrique","716":"Afrique","732":"Afrique","654":"Afrique",
  "690":"Afrique",
  // Amér. Nord
  "028":"Amér. Nord","044":"Amér. Nord","084":"Amér. Nord","124":"Amér. Nord",
  "188":"Amér. Nord","192":"Amér. Nord","212":"Amér. Nord","214":"Amér. Nord",
  "222":"Amér. Nord","308":"Amér. Nord","320":"Amér. Nord","332":"Amér. Nord",
  "340":"Amér. Nord","388":"Amér. Nord","484":"Amér. Nord","558":"Amér. Nord",
  "591":"Amér. Nord","630":"Amér. Nord","659":"Amér. Nord","662":"Amér. Nord",
  "670":"Amér. Nord","780":"Amér. Nord","840":"Amér. Nord","052":"Amér. Nord",
  "060":"Amér. Nord","136":"Amér. Nord","500":"Amér. Nord","660":"Amér. Nord",
  "652":"Amér. Nord","663":"Amér. Nord","666":"Amér. Nord","796":"Amér. Nord",
  "850":"Amér. Nord","092":"Amér. Nord","316":"Amér. Nord","580":"Amér. Nord",
  "531":"Amér. Nord","533":"Amér. Nord","534":"Amér. Nord",
  // Amér. Sud
  "032":"Amér. Sud","068":"Amér. Sud","076":"Amér. Sud","152":"Amér. Sud",
  "170":"Amér. Sud","218":"Amér. Sud","328":"Amér. Sud","600":"Amér. Sud",
  "604":"Amér. Sud","740":"Amér. Sud","858":"Amér. Sud","862":"Amér. Sud",
  "238":"Amér. Sud","239":"Amér. Sud",
  // Asie
  "004":"Asie","050":"Asie","064":"Asie","096":"Asie","116":"Asie",
  "156":"Asie","408":"Asie","410":"Asie","368":"Asie","364":"Asie",
  "376":"Asie","392":"Asie","400":"Asie","398":"Asie","417":"Asie",
  "414":"Asie","418":"Asie","422":"Asie","458":"Asie","462":"Asie",
  "496":"Asie","104":"Asie","524":"Asie","512":"Asie","586":"Asie",
  "275":"Asie","608":"Asie","634":"Asie","682":"Asie","702":"Asie",
  "144":"Asie","760":"Asie","158":"Asie","762":"Asie","764":"Asie",
  "626":"Asie","795":"Asie","792":"Asie","784":"Asie","860":"Asie",
  "704":"Asie","887":"Asie","048":"Asie","356":"Asie","360":"Asie",
  "344":"Asie","446":"Asie","086":"Asie",
  // Europe
  "008":"Europe","276":"Europe","020":"Europe","040":"Europe","112":"Europe",
  "056":"Europe","070":"Europe","100":"Europe","196":"Europe","191":"Europe",
  "208":"Europe","233":"Europe","246":"Europe","250":"Europe","268":"Europe",
  "300":"Europe","348":"Europe","352":"Europe","372":"Europe","380":"Europe",
  "428":"Europe","440":"Europe","442":"Europe","807":"Europe","470":"Europe",
  "498":"Europe","499":"Europe","528":"Europe","578":"Europe","616":"Europe",
  "620":"Europe","642":"Europe","826":"Europe","643":"Europe","688":"Europe",
  "703":"Europe","705":"Europe","724":"Europe","752":"Europe","756":"Europe",
  "203":"Europe","804":"Europe","051":"Europe","031":"Europe","304":"Europe",
  "234":"Europe","248":"Europe","438":"Europe","492":"Europe","674":"Europe",
  "336":"Europe","831":"Europe","832":"Europe","833":"Europe",
  // Océanie
  "036":"Océanie","242":"Océanie","296":"Océanie","584":"Océanie",
  "090":"Océanie","583":"Océanie","520":"Océanie","554":"Océanie",
  "585":"Océanie","598":"Océanie","882":"Océanie","016":"Océanie",
  "776":"Océanie","548":"Océanie","258":"Océanie","540":"Océanie",
  "184":"Océanie","570":"Océanie","574":"Océanie","612":"Océanie","876":"Océanie",
  // Autres
  "010":"Autres","260":"Autres","334":"Autres"
};

const NAME_MAP = {
  // Afrique
  "012":"Algérie","024":"Angola","204":"Bénin","072":"Botswana","854":"Burkina Faso",
  "108":"Burundi","132":"Cap-Vert","120":"Cameroun","140":"Rép. centrafricaine",
  "148":"Tchad","174":"Comores","178":"Congo","180":"Congo (RDC)","384":"Côte d'Ivoire",
  "262":"Djibouti","818":"Égypte","226":"Guinée équatoriale","232":"Érythrée",
  "231":"Éthiopie","266":"Gabon","270":"Gambie","288":"Ghana","324":"Guinée",
  "624":"Guinée-Bissau","404":"Kenya","426":"Lesotho","430":"Liberia","434":"Libye",
  "450":"Madagascar","454":"Malawi","466":"Mali","478":"Mauritanie","480":"Maurice",
  "504":"Maroc","508":"Mozambique","516":"Namibie","562":"Niger","566":"Nigéria",
  "646":"Rwanda","678":"Sao Tomé-et-Principe","686":"Sénégal","694":"Sierra Leone",
  "706":"Somalie","710":"Afrique du Sud","728":"Soudan du Sud","729":"Soudan",
  "748":"Eswatini","768":"Togo","788":"Tunisie","800":"Ouganda","834":"Tanzanie",
  "894":"Zambie","716":"Zimbabwe","732":"Sahara occidental","654":"Sainte-Hélène",
  // Amérique du Nord et Centrale
  "028":"Antigua-et-Barbuda","044":"Bahamas","084":"Belize","124":"Canada",
  "188":"Costa Rica","192":"Cuba","212":"Dominique","214":"Rép. dominicaine",
  "222":"Salvador","308":"Grenade","320":"Guatemala","332":"Haïti","340":"Honduras",
  "388":"Jamaïque","484":"Mexique","558":"Nicaragua","591":"Panama","630":"Porto Rico",
  "659":"Saint-Kitts-et-Nevis","662":"Sainte-Lucie","670":"Saint-Vincent-et-les-Grenadines",
  "780":"Trinité-et-Tobago","840":"États-Unis","052":"Barbade","060":"Bermudes",
  "136":"Îles Caïmans","500":"Montserrat","660":"Anguilla",
  "652":"Saint-Barthélemy","663":"Saint-Martin","666":"Saint-Pierre-et-Miquelon",
  "796":"Îles Turques-et-Caïques","850":"Îles Vierges américaines",
  "092":"Îles Vierges britanniques","316":"Guam","580":"Îles Mariannes du Nord",
  // Amérique du Sud
  "032":"Argentine","068":"Bolivie","076":"Brésil","152":"Chili","170":"Colombie",
  "218":"Équateur","328":"Guyana","600":"Paraguay","604":"Pérou","740":"Suriname",
  "858":"Uruguay","862":"Venezuela","238":"Îles Malouines","239":"Géorgie du Sud",
  // Europe
  "008":"Albanie","276":"Allemagne","020":"Andorre","040":"Autriche","112":"Biélorussie",
  "056":"Belgique","070":"Bosnie-Herzégovine","100":"Bulgarie","196":"Chypre",
  "191":"Croatie","208":"Danemark","233":"Estonie","246":"Finlande","250":"France",
  "268":"Géorgie","300":"Grèce","348":"Hongrie","352":"Islande","372":"Irlande",
  "380":"Italie","428":"Lettonie","440":"Lituanie","442":"Luxembourg","807":"Macédoine du Nord",
  "470":"Malte","498":"Moldavie","499":"Monténégro","528":"Pays-Bas","578":"Norvège",
  "616":"Pologne","620":"Portugal","642":"Roumanie","826":"Royaume-Uni","643":"Russie",
  "688":"Serbie","703":"Slovaquie","705":"Slovénie","724":"Espagne","752":"Suède",
  "756":"Suisse","203":"Tchéquie","804":"Ukraine","051":"Arménie","031":"Azerbaïdjan",
  "304":"Groenland","234":"Îles Féroé","248":"Îles Åland",
  "438":"Liechtenstein","492":"Monaco","674":"Saint-Marin","336":"Vatican",
  "831":"Guernesey","832":"Jersey","833":"Île de Man",
  "531":"Curaçao","533":"Aruba","534":"Sint Maarten",
  // Asie
  "004":"Afghanistan","050":"Bangladesh","064":"Bhoutan","096":"Brunei","116":"Cambodge",
  "156":"Chine","408":"Corée du Nord","410":"Corée du Sud","368":"Irak","364":"Iran",
  "376":"Israël","392":"Japon","400":"Jordanie","398":"Kazakhstan","417":"Kirghizistan",
  "414":"Koweït","418":"Laos","422":"Liban","458":"Malaisie","462":"Maldives",
  "496":"Mongolie","104":"Myanmar","524":"Népal","512":"Oman","586":"Pakistan",
  "275":"Palestine","608":"Philippines","634":"Qatar","682":"Arabie saoudite",
  "702":"Singapour","144":"Sri Lanka","760":"Syrie","158":"Taïwan","762":"Tadjikistan",
  "764":"Thaïlande","626":"Timor oriental","795":"Turkménistan","792":"Turquie",
  "784":"Émirats arabes unis","860":"Ouzbékistan","704":"Viêt Nam","887":"Yémen",
  "048":"Bahreïn","356":"Inde","360":"Indonésie","344":"Hong Kong","446":"Macao",
  "086":"Territoire brit. océan Indien",
  // Océanie
  "036":"Australie","242":"Fidji","296":"Kiribati","584":"Îles Marshall",
  "090":"Îles Salomon","583":"Micronésie","520":"Nauru","554":"Nouvelle-Zélande",
  "585":"Palaos","598":"Papouasie-Nvl-Guinée","882":"Samoa","016":"Samoa américaines",
  "776":"Tonga","548":"Vanuatu","258":"Polynésie française","540":"Nouvelle-Calédonie",
  "184":"Îles Cook","570":"Niué","574":"Île Norfolk","612":"Îles Pitcairn",
  "876":"Wallis-et-Futuna","690":"Seychelles",
  // Autres
  "010":"Antarctique","260":"Terres australes françaises",
  "334":"Îles Heard-et-MacDonald"
};

// ── Thème ──────────────────────────────────────────────────────────────────────
const themeBtn = document.getElementById("theme-btn");
const sunIcon  = document.getElementById("icon-sun");
const moonIcon = document.getElementById("icon-moon");
function applyTheme(dark) {
  document.body.classList.toggle("dark", dark);
  sunIcon.style.display  = dark ? "none" : "";
  moonIcon.style.display = dark ? "" : "none";
  localStorage.setItem("tdc_theme", dark ? "dark" : "light");
  if (document.getElementById("countries-group").children.length > 0) {
    applyColors();
    if (d3lib) {
      d3lib.selectAll(".pulse-ring").attr("stroke", dark ? "#3DDC5A" : "#28a848");
      d3lib.selectAll(".country-label")
        .attr("fill",   dark ? "rgba(255,255,255,0.8)"  : "rgba(20,20,20,0.75)")
        .attr("stroke", dark ? "rgba(6,8,17,0.85)"      : "rgba(255,255,255,0.92)");
    }
  }
}
// Dark par défaut sauf si l'utilisateur a explicitement choisi le mode clair
const savedTheme = localStorage.getItem("tdc_theme");
applyTheme(savedTheme !== "light");
themeBtn.addEventListener("click", () => applyTheme(!document.body.classList.contains("dark")));

// ── Login ─────────────────────────────────────────────────────────────────────
const loginScreen = document.getElementById("login-screen");
const appEl = document.getElementById("app");
const pwdInput = document.getElementById("pwd-input");

function tryLogin() {
  if (pwdInput.value === PASSWORD) {
    sessionStorage.setItem("tdc_auth", "1");
    loginScreen.style.display = "none";
    appEl.classList.remove("hidden");
    initApp();
  } else {
    document.getElementById("login-error").classList.add("show");
    pwdInput.value = "";
    pwdInput.focus();
  }
}
document.getElementById("login-btn").addEventListener("click", tryLogin);
pwdInput.addEventListener("keydown", e => { if (e.key === "Enter") tryLogin(); });
if (sessionStorage.getItem("tdc_auth") === "1") {
  loginScreen.style.display = "none";
  appEl.classList.remove("hidden");
  initApp();
}
document.getElementById("logout-btn").addEventListener("click", () => {
  sessionStorage.removeItem("tdc_auth"); location.reload();
});

// ── Firebase ──────────────────────────────────────────────────────────────────
function saveCountry(id, entry) { set(ref(db, "countries/" + id), entry); }
function listenToData() {
  onValue(ref(db, "countries"), snapshot => {
    allData = snapshot.val() || {};
    applyColors(); updateStats(); renderDrawer(); renderPulseRings(); updateGlobeColors();
  });
}

// ── Map ───────────────────────────────────────────────────────────────────────
const MICROSTATES = [
  { id:"492", lon:7.4167,   lat:43.7333  },
  { id:"336", lon:12.4534,  lat:41.9029  },
  { id:"674", lon:12.4500,  lat:43.9333  },
  { id:"438", lon:9.5333,   lat:47.1667  },
  { id:"470", lon:14.3754,  lat:35.9375  },
  { id:"048", lon:50.5500,  lat:26.0275  },
  { id:"702", lon:103.8198, lat:1.3521   },
  { id:"462", lon:73.2207,  lat:3.2028   },
  { id:"690", lon:55.4920,  lat:-4.6796  },
  { id:"678", lon:6.6131,   lat:0.1864   },
  { id:"132", lon:-23.6052, lat:15.1111  },
];

async function loadMap() {
  const [d3mod, topomod, world] = await Promise.all([
    import("https://cdn.jsdelivr.net/npm/d3@7/+esm"),
    import("https://cdn.jsdelivr.net/npm/topojson-client@3/+esm"),
    fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json").then(r => r.json())
  ]);

  d3lib = d3mod;

  const wrapper = document.getElementById("map-wrapper");
  mapW = wrapper.clientWidth || 1200;
  mapH = wrapper.clientHeight || 620;

  const svg = d3mod.select("#map-svg").attr("viewBox", `0 0 ${mapW} ${mapH}`);
  svgSel = svg;
  const g = svg.select("#countries-group");

  const projection = d3mod.geoNaturalEarth1()
    .scale(mapW / 5.5)
    .translate([mapW / 2, mapH / 2]);
  projFn = projection;
  const path = d3mod.geoPath().projection(projection);

  const MAP_W   = projection([180, 0])[0] - projection([-180, 0])[0];
  const NORTH_Y = projection([0,  90])[1];
  const SOUTH_Y = projection([0, -90])[1];
  const MAP_CENTER_Y = (NORTH_Y + SOUTH_Y) / 2;

  const copies = [-1, 0, 1].map(col => ({
    g: g.append("g").attr("class", "map-copy"),
    col
  }));

  // Océan + graticule + groupe rings dans chaque copie
  const graticule = d3mod.geoGraticule().step([30, 30]);
  const isDark = document.body.classList.contains("dark");
  copies.forEach(({ g: copyG }) => {
    // Graticule
    copyG.append("path")
      .datum(graticule())
      .attr("d", path)
      .attr("fill", "none")
      .attr("class", "graticule-line")
      .attr("stroke-width", 0.35);
    // 3 — Groupe pulse rings (derrière les pays)
    ringsCopies.push(copyG.append("g").attr("class", "rings-group"));
  });

  const features = topomod.feature(world, world.objects.countries).features;
  geoFeatures = features;

  // Centroids géographiques pour la recherche
  features.forEach(f => {
    const id = String(f.id).padStart(3, "0");
    if (NAME_MAP[id]) countryCentroids[id] = d3mod.geoCentroid(f);
  });
  MICROSTATES.forEach(({ id, lon, lat }) => { countryCentroids[id] = [lon, lat]; });

  // Rendu des pays (3 copies)
  copies.forEach(({ g: copyG }) => {
    features.forEach(f => {
      const id = String(f.id).padStart(3, "0");
      const name = NAME_MAP[id];
      if (!name) return;
      const d = path(f.geometry);
      if (!d) return;
      copyG.append("path")
        .attr("d", d)
        .attr("data-id", id)
        .attr("data-name", name)
        .attr("class", "country")
        .attr("fill", mapFill.todo)
        .attr("stroke", isDark ? "#1a0c04" : "#2a1808")
        .attr("stroke-width", 0.3)
        .on("mouseenter", function(event) {
          showTooltip(event, id, name);
          const s = allData[id]?.status || null;
          const dark = document.body.classList.contains("dark");
          const hovers  = dark ? mapHoverDark  : mapHover;
          const strokes = dark ? mapStrokeDark : mapStroke;
          d3mod.selectAll(`[data-id="${id}"]`)
            .attr("fill", hovers[s] || hovers.todo)
            .attr("stroke", strokes[s] || strokes.todo)
            .attr("stroke-width", 1.2)
            .classed("hovered", true);
        })
        .on("mousemove", moveTooltip)
        .on("mouseleave", () => {
          hideTooltip();
          applyColorById(id);
          d3mod.selectAll(`[data-id="${id}"]`).classed("hovered", false);
        })
        .on("click", () => openPanel(id, name))
        .on("contextmenu", function(event) { showCtxMenu(event, id, name); });
    });

    // Micro-États : points
    MICROSTATES.forEach(({ id, lon, lat }) => {
      const name = NAME_MAP[id];
      if (!name) return;
      const [cx, cy] = projection([lon, lat]);
      copyG.append("circle")
        .attr("cx", cx).attr("cy", cy).attr("r", 3.5)
        .attr("data-id", id).attr("data-name", name)
        .attr("class", "country microstate")
        .attr("fill", mapFill.todo)
        .attr("stroke", isDark ? "#1a0c04" : "#2a1808")
        .attr("stroke-width", 0.3)
        .on("mouseenter", function(event) {
          showTooltip(event, id, name);
          const s = allData[id]?.status || null;
          const dark = document.body.classList.contains("dark");
          const hovers  = dark ? mapHoverDark  : mapHover;
          const strokes = dark ? mapStrokeDark : mapStroke;
          d3mod.selectAll(`[data-id="${id}"]`)
            .attr("fill", hovers[s] || hovers.todo)
            .attr("stroke", strokes[s] || strokes.todo)
            .attr("stroke-width", 1.2)
            .classed("hovered", true);
        })
        .on("mousemove", moveTooltip)
        .on("mouseleave", () => {
          hideTooltip();
          applyColorById(id);
          d3mod.selectAll(`[data-id="${id}"]`).classed("hovered", false);
        })
        .on("click", () => openPanel(id, name))
        .on("contextmenu", function(event) { showCtxMenu(event, id, name); });
    });

    // Labels pays (visibles au zoom ≥ 4)
    const labelsG = copyG.append("g").attr("class", "labels-group")
      .style("opacity", 0).style("pointer-events", "none");
    labelsCopies.push(labelsG);
    features.forEach(f => {
      const id  = String(f.id).padStart(3, "0");
      const lbl = NAME_MAP[id];
      if (!lbl) return;
      const [lx, ly] = projection(d3mod.geoCentroid(f));
      if (!isFinite(lx) || !isFinite(ly)) return;
      labelsG.append("text")
        .attr("class", "country-label")
        .attr("x", lx).attr("y", ly)
        .attr("text-anchor", "middle")
        .attr("dominant-baseline", "central")
        .attr("font-size", 9)
        .attr("fill",   isDark ? "rgba(255,255,255,0.8)"  : "rgba(20,20,20,0.75)")
        .attr("paint-order", "stroke")
        .attr("stroke", isDark ? "rgba(6,8,17,0.85)"      : "rgba(255,255,255,0.92)")
        .attr("stroke-width", 2.5)
        .attr("stroke-linejoin", "round")
        .text(lbl);
    });
  });

  const zoom = d3mod.zoom()
    .scaleExtent([0.8, 14])
    .on("zoom", event => {
      const { x, y, k } = event.transform;
      const sW = MAP_W * k;
      const nx = ((x % sW) + sW) % sW;

      const minY = mapH - k * SOUTH_Y;
      const maxY = -k * NORTH_Y;
      let ty;
      if (minY > maxY) {
        ty = mapH / 2 - k * MAP_CENTER_Y;
      } else {
        ty = Math.max(minY, Math.min(maxY, y));
      }

      copies.forEach(({ g: copyG, col }) => {
        copyG.attr("transform", `translate(${nx + col * sW}, ${ty}) scale(${k})`);
      });
      svg.selectAll(".microstate").attr("r", 3.5 / k).attr("stroke-width", 0.8 / k);
      // Pulse rings : maintenir la taille visuelle quelle que soit le zoom
      svg.selectAll(".pulse-ring").attr("r", 6 / k);
      // Labels : apparaissent à partir de zoom 4
      currentZoomK = k;
      const showLabels = k >= 4;
      labelsCopies.forEach(g => g.style("opacity", showLabels ? 1 : 0));
      if (showLabels) svg.selectAll(".country-label").attr("font-size", 9 / k);
    });

  zoomBeh = zoom;
  svg.call(zoom).on("dblclick.zoom", null);
  svg.call(zoom.transform, d3mod.zoomIdentity);

  document.getElementById("zoom-in").addEventListener("click", () =>
    svg.transition().duration(250).call(zoom.scaleBy, 1.6));
  document.getElementById("zoom-out").addEventListener("click", () =>
    svg.transition().duration(250).call(zoom.scaleBy, 0.625));
  document.getElementById("zoom-reset").addEventListener("click", () =>
    svg.transition().duration(400).call(zoom.transform, d3mod.zoomIdentity));

  document.getElementById("map-loading").remove();
  applyColors();
  renderPulseRings();
  initSearch();
  // Fade-in cinématique des pays
  requestAnimationFrame(() => setTimeout(() => {
    document.getElementById("countries-group").classList.add("loaded");
  }, 60));
}

// Zoom vers un pays depuis la recherche
function zoomToCountry(id) {
  const ll = countryCentroids[id];
  if (!ll || !svgSel || !zoomBeh || !projFn || !d3lib) return;
  const [px, py] = projFn(ll);
  const k = 5;
  svgSel.transition().duration(700).call(
    zoomBeh.transform,
    d3lib.zoomIdentity.translate(mapW / 2 - k * px, mapH / 2 - k * py).scale(k)
  );
}

// ── Couleurs ──────────────────────────────────────────────────────────────────
function applyColorToEl(el, id) {
  const s = allData[id]?.status || null;
  const effectiveStatus = s || "todo";
  const filtered = !activeFilters.has(effectiveStatus);
  const dark = document.body.classList.contains("dark");
  const fills = dark ? mapFillDark : mapFill;
  el.setAttribute("fill", fills[s] || fills.todo);
  el.setAttribute("stroke", dark ? "#1a0c04" : "#2a1808");
  el.setAttribute("stroke-width", 0.3);
  if (filterStagger) {
    const delay = Math.random() * 180;
    el.style.transitionDelay = `${delay}ms`;
    setTimeout(() => { el.style.transitionDelay = ""; }, delay + 400);
  }
  el.style.opacity = filtered ? "0" : "1";
  el.style.pointerEvents = filtered ? "none" : "";
}
function applyColorById(id) {
  document.querySelectorAll(`[data-id="${id}"]`).forEach(el => applyColorToEl(el, id));
}
function applyColors() {
  document.querySelectorAll("[data-id]").forEach(el =>
    applyColorToEl(el, el.getAttribute("data-id")));
}

function updateStats() {
  const TOTAL = 241;
  const v = Object.values(allData);
  const counts = {
    wip:      v.filter(x => x.status === "wip").length,
    script:   v.filter(x => x.status === "script").length,
    launched: v.filter(x => x.status === "launched").length,
    done:     v.filter(x => x.status === "done").length,
    filmed:   v.filter(x => x.status === "filmed").length,
  };
  const annotated = counts.wip + counts.script + counts.launched + counts.done + counts.filmed;

  animateCounter(document.getElementById("cnt-wip"),      counts.wip);
  animateCounter(document.getElementById("cnt-script"),   counts.script);
  animateCounter(document.getElementById("cnt-launched"), counts.launched);
  animateCounter(document.getElementById("cnt-done"),     counts.done);
  animateCounter(document.getElementById("cnt-filmed"),   counts.filmed);

  const lbl = document.getElementById("progress-label");
  if (lbl) lbl.textContent = `${annotated} / ${TOTAL}`;

  const bar = document.getElementById("progress-bar");
  if (bar) {
    bar.innerHTML = [
      ["wip", counts.wip], ["script", counts.script], ["launched", counts.launched], ["done", counts.done], ["filmed", counts.filmed]
    ].map(([s, n]) => n > 0
      ? `<span class="pb-${s}" style="width:${n / TOTAL * 100}%"></span>` : ""
    ).join("");
  }

  // Progress ring
  const pct = TOTAL > 0 ? annotated / TOTAL : 0;
  const circumference = 2 * Math.PI * 11; // r=11
  const offset = circumference * (1 - pct);
  document.querySelectorAll(".progress-ring-fg").forEach(c => {
    c.setAttribute("stroke-dashoffset", offset);
  });
  document.querySelectorAll(".progress-pct").forEach(el => {
    animateCounter(el, Math.round(pct * 100), "%");
  });
}

// ── Recherche ─────────────────────────────────────────────────────────────────
function initSearch() {
  const input   = document.getElementById("search-input");
  const results = document.getElementById("search-results");

  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { results.classList.remove("open"); return; }

    const matches = Object.entries(NAME_MAP)
      .filter(([, name]) => name.toLowerCase().includes(q))
      .sort((a, b) => {
        const al = a[1].toLowerCase().startsWith(q) ? 0 : 1;
        const bl = b[1].toLowerCase().startsWith(q) ? 0 : 1;
        return al - bl || a[1].localeCompare(b[1], "fr");
      })
      .slice(0, 8);

    if (!matches.length) { results.classList.remove("open"); return; }

    results.innerHTML = matches.map(([id, name]) => {
      const s = allData[id]?.status || "todo";
      return `<div class="sr-item" data-id="${id}">
        <span class="sr-dot" style="background:${mapFill[s]}"></span>${name}
      </div>`;
    }).join("");
    results.classList.add("open");

    results.querySelectorAll(".sr-item").forEach(item => {
      item.addEventListener("click", () => {
        zoomToCountry(item.dataset.id);
        input.value = "";
        results.classList.remove("open");
      });
    });
  });

  document.addEventListener("click", e => {
    if (!e.target.closest(".search-wrap")) results.classList.remove("open");
  });

  input.addEventListener("keydown", e => {
    if (e.key === "Escape") { input.value = ""; results.classList.remove("open"); input.blur(); }
  });
}

// ── Filtres statut ────────────────────────────────────────────────────────────
document.querySelectorAll(".fbtn").forEach(btn => {
  btn.addEventListener("click", () => {
    const f = btn.dataset.f;
    if (activeFilters.has(f)) {
      activeFilters.delete(f);
      btn.classList.remove("active");
    } else {
      activeFilters.add(f);
      btn.classList.add("active");
    }
    filterStagger = true;
    applyColors();
    filterStagger = false;
    updateGlobeColors();
  });
});

// ── Tooltip ───────────────────────────────────────────────────────────────────
const tt = document.getElementById("tooltip");
const mapWrap = document.getElementById("map-wrapper");

function showTooltip(event, id, name) {
  const entry = allData[id];
  document.getElementById("tt-name").textContent = name;
  document.getElementById("tt-status").textContent = entry
    ? statusLabel[entry.status || "todo"]
    : "Cliquer pour annoter";
  const noteEl = document.getElementById("tt-note");
  const preview = entry?.artist || entry?.note;
  if (preview) {
    noteEl.textContent = preview.substring(0, 80) + (preview.length > 80 ? "…" : "");
    noteEl.style.display = "block";
  } else {
    noteEl.style.display = "none";
  }
  tt.style.opacity = "1";
  moveTooltip(event);
}
function moveTooltip(event) {
  const r = mapWrap.getBoundingClientRect();
  let x = event.clientX - r.left + 16, y = event.clientY - r.top + 16;
  if (x + 240 > r.width)  x = event.clientX - r.left - 250;
  if (y + 120 > r.height) y = event.clientY - r.top - 105;
  tt.style.left = x + "px"; tt.style.top = y + "px";
}
function hideTooltip() { tt.style.opacity = "0"; }

// ── Panel ─────────────────────────────────────────────────────────────────────
const panel   = document.getElementById("panel");
const overlay = document.getElementById("overlay");

function updatePanelStatusDot(status) {
  document.getElementById("panel-status-label").textContent = statusLabel[status] || "À explorer";
}

function getFiches(entry) {
  let arr = entry.fiches;
  if (arr && !Array.isArray(arr) && typeof arr === "object") {
    arr = Object.keys(arr).sort((a, b) => +a - +b).map(k => arr[k]);
  }
  if (arr && Array.isArray(arr) && arr.length > 0) {
    return arr.filter(f => f != null).map(f => ({
      artist: f.artist || "", category: f.category || "",
      note: f.note || "", links: Array.isArray(f.links) ? f.links : (f.links ? Object.values(f.links) : []),
      artistPhoto: f.artistPhoto || ""
    }));
  }
  return [{
    artist: entry.artist || "", category: entry.category || "",
    note: entry.note || "", links: Array.isArray(entry.links) ? entry.links : (entry.links ? Object.values(entry.links) : []),
    artistPhoto: entry.artistPhoto || ""
  }];
}

function loadFiche(idx) {
  const f = currentFiches[idx] || currentFiches[0];
  document.getElementById("panel-artist").value   = f.artist   || "";
  document.getElementById("panel-category").value = f.category || "";
  document.getElementById("panel-note").value     = f.note     || "";
  currentLinks       = f.links ? [...f.links] : [];
  currentArtistPhoto = f.artistPhoto || "";
  closePhotoPopover();
  renderArtistPhoto();
  renderLinks();
}

function saveFicheToArray() {
  if (!currentFiches[currentFicheIdx]) return;
  currentFiches[currentFicheIdx] = {
    artist:      document.getElementById("panel-artist").value.trim(),
    category:    document.getElementById("panel-category").value.trim(),
    note:        document.getElementById("panel-note").value.trim(),
    links:       [...currentLinks],
    artistPhoto: currentArtistPhoto || ""
  };
}

function renderFicheTabs() {
  const container = document.getElementById("fiche-tabs");
  if (!container) return;
  const count = currentFiches.length;
  if (count <= 1) {
    container.classList.add("single");
  } else {
    container.classList.remove("single");
  }
  let html = "";
  for (let i = 0; i < count; i++) {
    const active = i === currentFicheIdx ? " active" : "";
    html += `<button class="fiche-tab${active}" data-fiche="${i}">Fiche ${i + 1}`;
    if (i > 0) html += `<span class="fiche-del" data-del="${i}">×</span>`;
    html += `</button>`;
  }
  if (count < 3) {
    if (count === 1) {
      html += `<button id="fiche-add" class="fiche-add-btn fiche-add-label" title="Ajouter une proposition alternative">+ Ajouter une fiche</button>`;
    } else {
      html += `<button id="fiche-add" class="fiche-add-btn" title="Ajouter une fiche">+</button>`;
    }
  }
  container.innerHTML = html;

  container.querySelectorAll(".fiche-tab").forEach(btn => {
    btn.addEventListener("click", e => {
      if (e.target.classList.contains("fiche-del")) return;
      const idx = parseInt(btn.dataset.fiche);
      switchFiche(idx);
    });
  });
  container.querySelectorAll(".fiche-del").forEach(btn => {
    btn.addEventListener("click", e => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.del);
      deleteFiche(idx);
    });
  });
  const addBtn = document.getElementById("fiche-add");
  if (addBtn) addBtn.addEventListener("click", addFiche);
}

function switchFiche(idx) {
  saveFicheToArray();
  currentFicheIdx = idx;
  loadFiche(idx);
  renderFicheTabs();
}

function addFiche() {
  if (currentFiches.length >= 3) return;
  saveFicheToArray();
  currentFiches.push({ artist: "", category: "", note: "", links: [], artistPhoto: "" });
  currentFicheIdx = currentFiches.length - 1;
  loadFiche(currentFicheIdx);
  renderFicheTabs();
  autoSave();
}

function deleteFiche(idx) {
  if (idx === 0 || currentFiches.length <= 1) return;
  saveFicheToArray();
  currentFiches.splice(idx, 1);
  if (currentFicheIdx >= currentFiches.length) currentFicheIdx = currentFiches.length - 1;
  if (currentFicheIdx === idx) loadFiche(currentFicheIdx);
  else if (currentFicheIdx > idx) currentFicheIdx--;
  renderFicheTabs();
  autoSave();
}

function openPanel(id, name) {
  selectedId = id; selectedName = name;
  const entry = allData[id] || {};
  document.getElementById("panel-name").textContent = name;
  currentStatus = entry.status && entry.status !== "todo" ? entry.status : null;
  currentFiches = getFiches(entry);
  currentFicheIdx = 0;
  loadFiche(0);
  renderFicheTabs();

  document.querySelectorAll(".sbtn").forEach(b =>
    b.classList.toggle("active", b.dataset.s === currentStatus));
  updatePanelStatusDot(currentStatus);
  renderLinks();

  document.getElementById("last-edit").textContent = entry.editedAt
    ? "Modifié le " + new Date(entry.editedAt).toLocaleDateString("fr-FR",
        { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
    : "";

  const sDark = document.body.classList.contains("dark");
  document.querySelectorAll(".country.selected").forEach(el => {
    el.classList.remove("selected");
    el.setAttribute("stroke", sDark ? "#1a0c04" : "#2a1808");
    el.setAttribute("stroke-width", 0.3);
  });
  const selStatus = allData[id]?.status || null;
  document.querySelectorAll(`[data-id="${id}"]`).forEach(el => {
    el.classList.add("selected");
    el.setAttribute("stroke", mapStroke[selStatus] || mapStroke.todo);
  });

  panel.classList.remove("hidden");
  overlay.classList.remove("hidden");
  applyColors();
  renderFloatingCountry(id);
  refreshSuggestIfOpen();
}

function autoSave() {
  if (!selectedId) return;
  saveFicheToArray();
  const hasContent = currentStatus || currentFiches.some(f =>
    f.artist || f.category || f.note || (f.links && f.links.length) || f.artistPhoto);
  if (!hasContent) {
    if (allData[selectedId]) {
      delete allData[selectedId];
      set(ref(db, "countries/" + selectedId), null);
      applyColorById(selectedId); updateStats(); renderDrawer();
    }
    return;
  }
  const f0 = currentFiches[0] || {};
  const entry = {
    status:      currentStatus || null,
    artist:      f0.artist || "",
    category:    f0.category || "",
    note:        f0.note || "",
    links:       f0.links || [],
    artistPhoto: f0.artistPhoto || null,
    fiches:      currentFiches.length > 1 ? currentFiches.map(f => ({...f, links: f.links && f.links.length ? [...f.links] : null})) : null,
    editedAt:    Date.now(),
    name:        selectedName
  };
  allData[selectedId] = { ...(allData[selectedId] || {}), ...entry };
  saveCountry(selectedId, allData[selectedId]);
  applyColors(); updateStats(); renderDrawer(); updateGlobeColors();
}

// ── Pays flottant 3D ──────────────────────────────────────────────────────────
const glowRGB = {
  todo:     { dark: "58,34,20",    light: "58,34,20"    },
  wip:      { dark: "224,96,112",  light: "192,64,80"   },
  script:   { dark: "208,176,80",  light: "152,128,40"  },
  launched: { dark: "56,152,192",  light: "32,104,152"  },
  done:     { dark: "48,176,88",   light: "32,136,64"   },
};

// Couleurs de fill dédiées au float — toujours visibles quel que soit le thème
const floatFill = {
  todo:     { dark: "#5a3828", light: "#3a2010" },
  wip:      { dark: "#b84850", light: "#a03840" },
  script:   { dark: "#a89030", light: "#988028" },
  launched: { dark: "#2878a8", light: "#206898" },
  done:     { dark: "#28a050", light: "#208840" },
};

// Polygone dominant par surface géographique réelle (d3.geoArea, pas besoin de projection)
// → France sans DOM-TOM, USA sans Alaska/Hawaii, Russie sans îles, etc.
function getDominantPolygon(feature) {
  if (!feature.geometry || feature.geometry.type !== "MultiPolygon") return feature;
  let best = null, bestArea = 0;
  for (const poly of feature.geometry.coordinates) {
    const f = { type: "Feature", geometry: { type: "Polygon", coordinates: poly }, properties: {} };
    const area = d3lib.geoArea(f);
    if (area > bestArea) { bestArea = area; best = poly; }
  }
  return best
    ? { ...feature, geometry: { type: "Polygon", coordinates: best } }
    : feature;
}

function renderFloatingCountry(id) {
  const floatEl = document.getElementById("country-shape-area");
  const feature = geoFeatures.find(f => String(f.id).padStart(3, "0") === id);
  if (!feature || !d3lib) { floatEl.classList.remove("loaded"); return; }

  const RENDER = 1200, PAD = 56;
  let dStr, viewBox;
  try {
    // 1. Polygone dominant (surface géo réelle → pas besoin de projection)
    const main = getDominantPolygon(feature);

    // 2. Centroïde géographique du polygone principal
    const [cLon, cLat] = d3lib.geoCentroid(main);

    // 3. Projection adaptée :
    //    - Pôles (|lat| > 75°) → azimutale centrée sur le pôle (Antarctique, Groenland…)
    //    - Autres → NaturalEarth1 pivotée sur la longitude → élimine le problème antiméridien (Russie…)
    let proj;
    if (Math.abs(cLat) > 75) {
      proj = d3lib.geoAzimuthalEqualArea()
        .rotate([0, cLat > 0 ? -90 : 90])
        .fitSize([RENDER, RENDER], main);
    } else {
      proj = d3lib.geoNaturalEarth1()
        .rotate([-cLon, 0])
        .fitSize([RENDER, RENDER], main);
    }

    const pathFn = d3lib.geoPath(proj);
    dStr = pathFn(main);
    const [[x0, y0], [x1, y1]] = pathFn.bounds(main);
    if (!isFinite(x0) || x1 <= x0 || y1 <= y0) throw new Error("invalid bounds");
    viewBox = `${x0 - PAD} ${y0 - PAD} ${x1 - x0 + PAD * 2} ${y1 - y0 + PAD * 2}`;
  } catch(e) { floatEl.classList.remove("loaded"); return; }
  if (!dStr || dStr.length < 6) { floatEl.classList.remove("loaded"); return; }

  const SVG = 150;
  const s    = allData[id]?.status || null;
  const dark = document.body.classList.contains("dark");
  const fill = (floatFill[s || "todo"] || floatFill.todo)[dark ? "dark" : "light"];

  floatEl.innerHTML = `
    <svg viewBox="${viewBox}" width="${SVG}" height="${SVG}" xmlns="http://www.w3.org/2000/svg">
      <path d="${dStr}" fill="${fill}"/>
    </svg>`;

  floatEl.classList.remove("loaded");
  void floatEl.offsetWidth;
  floatEl.classList.add("loaded");
}

function closePanel() {
  closeSuggestPanel();
  autoSave();
  document.getElementById("country-shape-area").classList.remove("loaded");
  const cpDark = document.body.classList.contains("dark");
  document.querySelectorAll(".country.selected").forEach(el => {
    el.classList.remove("selected");
    el.setAttribute("stroke", cpDark ? "#1a0c04" : "#2a1808");
    el.setAttribute("stroke-width", 0.3);
  });
  panel.classList.add("hidden"); overlay.classList.add("hidden");
  selectedId = null; applyColors();
}

document.getElementById("panel-close").addEventListener("click", closePanel);
overlay.addEventListener("click", closePanel);

document.querySelectorAll(".sbtn[data-s]").forEach(btn => {
  btn.addEventListener("click", () => {
    currentStatus = btn.dataset.s;
    document.querySelectorAll(".sbtn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    updatePanelStatusDot(currentStatus);
    autoSave();
  });
});

document.getElementById("status-clear").addEventListener("click", () => {
  currentStatus = null;
  document.querySelectorAll(".sbtn").forEach(b => b.classList.remove("active"));
  updatePanelStatusDot(null);
  autoSave();
});

document.getElementById("panel-save").addEventListener("click", () => {
  if (!selectedId) return;
  autoSave();
  const btn = document.getElementById("panel-save");
  btn.textContent = "Enregistré ✓"; btn.classList.add("saved");
  setTimeout(() => { btn.textContent = "Enregistrer"; btn.classList.remove("saved"); }, 2000);
});

// ── Raccourcis clavier ────────────────────────────────────────────────────────
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    if (!panel.classList.contains("hidden")) { closePanel(); return; }
    if (!drawer.classList.contains("hidden")) { closeDrawer(); return; }
    if (!sortModal.classList.contains("hidden")) { closeSortModal(); return; }
  }
  if (e.key === "Enter" && !panel.classList.contains("hidden") && e.target.tagName !== "TEXTAREA") {
    e.preventDefault();
    document.getElementById("panel-save").click();
  }
});

// ── Menu contextuel clic droit ────────────────────────────────────────────────
const ctxMenu = document.getElementById("ctx-menu");

function showCtxMenu(event, id, name) {
  event.preventDefault();
  ctxMenu.dataset.id   = id;
  ctxMenu.dataset.name = name;
  // Positionner en évitant les bords
  const x = Math.min(event.clientX, window.innerWidth  - 180);
  const y = Math.min(event.clientY, window.innerHeight - 160);
  ctxMenu.style.left = x + "px";
  ctxMenu.style.top  = y + "px";
  ctxMenu.classList.remove("hidden");
}

document.addEventListener("click",       () => ctxMenu.classList.add("hidden"));
document.addEventListener("contextmenu", e => {
  if (!e.target.closest(".country")) ctxMenu.classList.add("hidden");
});

ctxMenu.querySelectorAll(".ctx-item[data-s]").forEach(item => {
  item.addEventListener("click", e => {
    e.stopPropagation();
    const id   = ctxMenu.dataset.id;
    const name = ctxMenu.dataset.name;
    const s    = item.dataset.s;
    const entry = allData[id] || {};
    allData[id] = { ...entry, status: s, editedAt: Date.now(), name };
    saveCountry(id, allData[id]);
    applyColorById(id); updateStats(); renderDrawer();
    ctxMenu.classList.add("hidden");
  });
});

document.getElementById("ctx-clear").addEventListener("click", e => {
  e.stopPropagation();
  const id   = ctxMenu.dataset.id;
  if (allData[id]) {
    delete allData[id];
    set(ref(db, "countries/" + id), null);
    applyColorById(id); updateStats(); renderDrawer();
  }
  ctxMenu.classList.add("hidden");
});

document.getElementById("ctx-open").addEventListener("click", e => {
  e.stopPropagation();
  const id   = ctxMenu.dataset.id;
  const name = ctxMenu.dataset.name;
  ctxMenu.classList.add("hidden");
  openPanel(id, name);
});

// ── Artist photo (placeholder + popover URL) ──────────────────────────────────
const heroPhotoZone     = document.getElementById("hero-photo-zone");
const heroPlaceholder   = document.getElementById("hero-photo-placeholder");
const heroArtistImg     = document.getElementById("hero-artist-img");
const heroPhotoPopover  = document.getElementById("hero-photo-popover");
const heroPhotoInput    = document.getElementById("hero-photo-input");
const heroPhotoConfirm  = document.getElementById("hero-photo-confirm");
const heroPhotoRemove   = document.getElementById("hero-photo-remove");

function renderArtistPhoto() {
  const heroEl = document.getElementById("country-hero");
  if (currentArtistPhoto) {
    heroArtistImg.src = currentArtistPhoto;
    heroArtistImg.classList.remove("hidden");
    heroPlaceholder.classList.add("hidden");
    heroPhotoRemove.classList.remove("hidden");
    heroEl.classList.add("has-photo");
  } else {
    heroArtistImg.classList.add("hidden");
    heroPlaceholder.classList.remove("hidden");
    heroPhotoRemove.classList.add("hidden");
    heroEl.classList.remove("has-photo");
  }
}

function openPhotoPopover() {
  heroPhotoInput.value = currentArtistPhoto || "";
  heroPhotoPopover.classList.remove("hidden");
  heroPhotoInput.focus();
  heroPhotoInput.select();
}
function closePhotoPopover() {
  heroPhotoPopover.classList.add("hidden");
  heroPhotoInput.value = "";
}
function confirmPhotoUrl() {
  const url = heroPhotoInput.value.trim();
  if (url.startsWith("http")) {
    currentArtistPhoto = url;
    renderArtistPhoto();
  }
  closePhotoPopover();
}

heroPlaceholder.addEventListener("click", openPhotoPopover);
heroArtistImg.addEventListener("click", openPhotoPopover);
heroPhotoConfirm.addEventListener("click", confirmPhotoUrl);
heroPhotoInput.addEventListener("keydown", e => {
  if (e.key === "Enter") { e.preventDefault(); confirmPhotoUrl(); }
  if (e.key === "Escape") closePhotoPopover();
});
heroPhotoRemove.addEventListener("click", () => {
  currentArtistPhoto = "";
  renderArtistPhoto();
  closePhotoPopover();
});
// Fermer le popover en cliquant ailleurs
document.addEventListener("click", e => {
  if (!heroPhotoZone.contains(e.target)) closePhotoPopover();
});

// ── Links ─────────────────────────────────────────────────────────────────────
function renderLinks() {
  const list = document.getElementById("links-list");
  list.innerHTML = currentLinks.map((url, i) => `
    <div class="link-item">
      <a href="${url}" target="_blank" rel="noopener">${url.replace(/^https?:\/\//, "").substring(0, 45)}</a>
      <button class="link-del" data-i="${i}">×</button>
    </div>`).join("");
  list.querySelectorAll(".link-del").forEach(btn =>
    btn.addEventListener("click", () => { currentLinks.splice(Number(btn.dataset.i), 1); renderLinks(); }));
}
document.getElementById("add-link-btn").addEventListener("click", () => {
  const input = document.getElementById("link-input");
  const url = input.value.trim();
  if (url && (url.startsWith("http://") || url.startsWith("https://"))) {
    currentLinks.push(url); renderLinks(); input.value = "";
  }
});

// ── Drawer groupé par continent ───────────────────────────────────────────────
const drawer        = document.getElementById("list-drawer");
const drawerOverlay = document.getElementById("drawer-overlay");

function openDrawer()  { renderDrawer(); drawer.classList.remove("hidden"); drawerOverlay.classList.remove("hidden"); }
function closeDrawer() { drawer.classList.add("hidden"); drawerOverlay.classList.add("hidden"); }

document.getElementById("list-toggle-btn").addEventListener("click", () => {
  drawer.classList.contains("hidden") ? openDrawer() : closeDrawer();
});
document.getElementById("drawer-close").addEventListener("click", closeDrawer);
drawerOverlay.addEventListener("click", closeDrawer);

const CONTINENT_ORDER = ["Afrique", "Amér. Nord", "Amér. Sud", "Asie", "Europe", "Océanie", "Autres"];
const STATUS_ORDER = { filmed: 0, done: 1, launched: 2, script: 3, wip: 4, todo: 5 };

function renderDrawer() {
  const body = document.getElementById("drawer-body");
  const entries = Object.entries(allData).filter(([, v]) => v?.name);
  if (!entries.length) {
    body.innerHTML = '<p style="padding:1rem 1.5rem;font-size:13px;color:#aaa">Aucun pays annoté.</p>';
    return;
  }

  entries.sort((a, b) =>
    (STATUS_ORDER[a[1].status || "todo"] ?? 3) - (STATUS_ORDER[b[1].status || "todo"] ?? 3));

  const byContinent = {};
  entries.forEach(([id, v]) => {
    const c = CONTINENT[id] || "Autres";
    if (!byContinent[c]) byContinent[c] = [];
    byContinent[c].push([id, v]);
  });

  let html = "";
  CONTINENT_ORDER.forEach(c => {
    if (!byContinent[c]) return;
    html += `<div class="drawer-continent">${c} <span style="font-weight:400;opacity:0.7">(${byContinent[c].length})</span></div>`;
    html += byContinent[c].map(([id, v]) => `
      <div class="ditem" data-id="${id}" data-name="${(v.name || id).replace(/"/g, "&quot;")}">
        <div class="d-dot" style="background:${statusColor[v.status || "todo"]}"></div>
        <div>
          <div class="d-name">${v.name || id}</div>
          ${v.artist   ? `<div class="d-artist">${v.artist}</div>`   : ""}
          ${v.category ? `<div class="d-cat">${v.category}</div>` : ""}
        </div>
      </div>`).join("");
  });

  body.innerHTML = html;
  body.querySelectorAll(".ditem").forEach(el =>
    el.addEventListener("click", () => {
      closeDrawer();
      openPanel(el.dataset.id, el.dataset.name);
    }));
}

function initApp() { listenToData(); listenToOrder(); loadMap(); }

// ── Compteur animé ────────────────────────────────────────────────────────────
function animateCounter(el, to, suffix) {
  suffix = suffix || "";
  const from = parseInt(el.textContent) || 0;
  if (from === to) { el.textContent = to + suffix; return; }
  const duration = 550;
  const start = performance.now();
  const step = t => {
    const p = Math.min((t - start) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (to - from) * ease) + suffix;
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = to + suffix;
  };
  requestAnimationFrame(step);
}

// ── Pulse rings (pays terminés) ───────────────────────────────────────────────
function renderPulseRings() {
  if (!ringsCopies.length || !geoFeatures.length || !projFn || !d3lib) return;
  const dark  = document.body.classList.contains("dark");
  const color = dark ? "#3DDC5A" : "#28a848";
  const doneIds = Object.keys(allData).filter(id => allData[id]?.status === "done");

  ringsCopies.forEach(ringsG => {
    ringsG.selectAll("*").remove();
    doneIds.forEach((id, i) => {
      let cx, cy;
      const feature = geoFeatures.find(f => String(f.id).padStart(3, "0") === id);
      if (feature) {
        [cx, cy] = projFn(d3lib.geoCentroid(feature));
      } else {
        const ms = MICROSTATES.find(m => m.id === id);
        if (!ms) return;
        [cx, cy] = projFn([ms.lon, ms.lat]);
      }
      if (!isFinite(cx) || !isFinite(cy)) return;
      ringsG.append("circle")
        .attr("class", "pulse-ring")
        .attr("cx", cx).attr("cy", cy)
        .attr("r",  6 / (currentZoomK || 1))
        .attr("fill", "none")
        .attr("stroke", color)
        .attr("stroke-width", 0.6)
        .style("animation-delay", `${(i % 7) * 0.45}s`);
    });
  });
}

// ── Sort modal (ordre des épisodes) ───────────────────────────────────────────
let episodeOrder = [];
let workingOrder = [];
let dragSrcIdx   = -1;

function listenToOrder() {
  onValue(ref(db, "order"), snapshot => {
    const saved = snapshot.val();
    episodeOrder = Array.isArray(saved) ? saved : [];
  });
}

function getEffectiveOrder() {
  const annotated = Object.keys(allData).filter(id => allData[id]?.name);
  const inOrder   = episodeOrder.filter(id => annotated.includes(id));
  const extra     = annotated.filter(id => !inOrder.includes(id));
  return [...inOrder, ...extra];
}

const sortOverlay = document.getElementById("sort-overlay");
const sortModal   = document.getElementById("sort-modal");

function openSortModal() {
  workingOrder = getEffectiveOrder();
  renderSortList();
  sortModal.classList.remove("hidden");
  sortOverlay.classList.remove("hidden");
}
function closeSortModal() {
  sortModal.classList.add("hidden");
  sortOverlay.classList.add("hidden");
}

function renderSortList() {
  const container = document.getElementById("sort-list");
  if (!workingOrder.length) {
    container.innerHTML = '<p style="padding:1rem 1.4rem;font-size:13px;color:#aaa">Aucun pays annoté.</p>';
    return;
  }
  container.innerHTML = workingOrder.map((id, i) => {
    const v = allData[id] || {};
    const s = v.status || "todo";
    return `<div class="sort-item" draggable="true" data-id="${id}" data-idx="${i}">
      <span class="sort-handle">⠿</span>
      <span class="sort-num">${i + 1}</span>
      <span class="sort-dot" style="background:${statusColor[s]}"></span>
      <div class="sort-info">
        <div class="sort-name">${v.name || id}</div>
        ${v.artist ? `<div class="sort-artist">${v.artist}</div>` : ""}
      </div>
    </div>`;
  }).join("");

  container.querySelectorAll(".sort-item").forEach(item => {
    item.addEventListener("dragstart", e => {
      dragSrcIdx = parseInt(item.dataset.idx);
      setTimeout(() => item.classList.add("dragging"), 0);
      e.dataTransfer.effectAllowed = "move";
    });
    item.addEventListener("dragend", () => {
      item.classList.remove("dragging");
      container.querySelectorAll(".sort-item").forEach(el =>
        el.classList.remove("drop-above", "drop-below"));
    });
    item.addEventListener("dragover", e => {
      e.preventDefault();
      container.querySelectorAll(".sort-item").forEach(el =>
        el.classList.remove("drop-above", "drop-below"));
      const { top, height } = item.getBoundingClientRect();
      item.classList.add(e.clientY < top + height / 2 ? "drop-above" : "drop-below");
    });
    item.addEventListener("dragleave", () =>
      item.classList.remove("drop-above", "drop-below"));
    item.addEventListener("drop", e => {
      e.preventDefault();
      const tgtIdx = parseInt(item.dataset.idx);
      if (dragSrcIdx === tgtIdx) return;
      const { top, height } = item.getBoundingClientRect();
      const after    = e.clientY >= top + height / 2;
      const newOrder = [...workingOrder];
      const [moved]  = newOrder.splice(dragSrcIdx, 1);
      const effTgt   = dragSrcIdx < tgtIdx ? tgtIdx - 1 : tgtIdx;
      newOrder.splice(after ? effTgt + 1 : effTgt, 0, moved);
      workingOrder = newOrder;
      renderSortList();
    });
  });
}

document.getElementById("sort-toggle-btn").addEventListener("click", openSortModal);
document.getElementById("sort-close-btn").addEventListener("click", closeSortModal);
sortOverlay.addEventListener("click", closeSortModal);
document.getElementById("sort-save").addEventListener("click", () => {
  episodeOrder = [...workingOrder];
  set(ref(db, "order"), episodeOrder);
  const btn = document.getElementById("sort-save");
  btn.textContent = "Enregistré ✓"; btn.classList.add("saved");
  setTimeout(() => { btn.textContent = "Enregistrer l'ordre"; btn.classList.remove("saved"); }, 2000);
});

// ── Mode présentation ────────────────────────────────────────────────────────
(function initPresentation() {
  const overlay     = document.getElementById("present-overlay");
  const closeBtn    = document.getElementById("present-close");
  const prevBtn     = document.getElementById("present-prev");
  const nextBtn     = document.getElementById("present-next");
  const counterEl   = document.getElementById("present-counter");
  const dotsEl      = document.getElementById("present-dots");
  const progressEl  = document.getElementById("present-progress-fill");
  const shapeEl     = document.getElementById("present-shape");
  const nameEl      = document.getElementById("present-name");
  const statusDotEl = document.getElementById("present-status-dot");
  const statusTxtEl = document.getElementById("present-status-text");
  const artistEl    = document.getElementById("present-artist");
  const categoryEl  = document.getElementById("present-category");
  const noteEl      = document.getElementById("present-note");
  if (!overlay) return;

  let slides = [];
  let idx = 0;
  let autoTimer = null;

  function getSlides() {
    return Object.entries(allData)
      .filter(([, v]) => v?.name && v?.status && v.status !== "todo")
      .sort((a, b) => {
        const order = { done: 0, launched: 1, script: 2, wip: 3 };
        return (order[a[1].status] ?? 4) - (order[b[1].status] ?? 4);
      });
  }

  function renderSlide(animate) {
    if (!slides.length) return;
    const [id, entry] = slides[idx];
    const s = entry.status || "todo";
    const dark = document.body.classList.contains("dark");

    // Counter
    counterEl.textContent = `${idx + 1} / ${slides.length}`;

    // Progress bar
    progressEl.style.width = `${((idx + 1) / slides.length) * 100}%`;

    // Dots
    dotsEl.querySelectorAll(".present-dot").forEach((d, i) =>
      d.classList.toggle("active", i === idx));

    // Status dot
    statusDotEl.style.background = statusColor[s];
    statusTxtEl.textContent = statusLabel[s] || "";

    // Info
    nameEl.textContent = entry.name || id;
    artistEl.textContent = entry.artist || "";
    categoryEl.textContent = entry.category || "";
    noteEl.textContent = entry.note || "";

    // Country shape
    renderPresentShape(id, s);

    // Animate card
    if (animate) {
      const card = document.getElementById("present-card");
      card.style.animation = "none";
      void card.offsetWidth;
      card.style.animation = "presentSlideIn 0.5s cubic-bezier(0.16, 1, 0.3, 1)";
    }
  }

  function renderPresentShape(id, status) {
    const feature = geoFeatures.find(f => String(f.id).padStart(3, "0") === id);
    if (!feature || !d3lib) { shapeEl.innerHTML = ""; return; }
    const RENDER = 1200, PAD = 56;
    try {
      const main = getDominantPolygon(feature);
      const [cLon, cLat] = d3lib.geoCentroid(main);
      let proj;
      if (Math.abs(cLat) > 75) {
        proj = d3lib.geoAzimuthalEqualArea().rotate([0, cLat > 0 ? -90 : 90]).fitSize([RENDER, RENDER], main);
      } else {
        proj = d3lib.geoNaturalEarth1().rotate([-cLon, 0]).fitSize([RENDER, RENDER], main);
      }
      const pathFn = d3lib.geoPath(proj);
      const dStr = pathFn(main);
      const [[x0, y0], [x1, y1]] = pathFn.bounds(main);
      if (!isFinite(x0) || x1 <= x0 || y1 <= y0) throw new Error("bad");
      const vb = `${x0 - PAD} ${y0 - PAD} ${x1 - x0 + PAD * 2} ${y1 - y0 + PAD * 2}`;
      const dark = document.body.classList.contains("dark");
      const fill = (floatFill[status || "todo"] || floatFill.todo)[dark ? "dark" : "light"];
      shapeEl.innerHTML = `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg"><path d="${dStr}" fill="${fill}"/></svg>`;
    } catch(e) { shapeEl.innerHTML = ""; }
  }

  function buildDots() {
    dotsEl.innerHTML = slides.map((_, i) =>
      `<span class="present-dot${i === idx ? " active" : ""}" data-i="${i}"></span>`
    ).join("");
    dotsEl.querySelectorAll(".present-dot").forEach(d =>
      d.addEventListener("click", () => { goTo(parseInt(d.dataset.i)); }));
  }

  function goTo(i) {
    idx = ((i % slides.length) + slides.length) % slides.length;
    renderSlide(true);
    resetAutoPlay();
  }

  function startAutoPlay() {
    stopAutoPlay();
    autoTimer = setInterval(() => {
      if (idx < slides.length - 1) goTo(idx + 1);
      else stopAutoPlay();
    }, 6000);
  }
  function stopAutoPlay() { if (autoTimer) { clearInterval(autoTimer); autoTimer = null; } }
  function resetAutoPlay() { startAutoPlay(); }

  function openPresentation() {
    slides = getSlides();
    if (!slides.length) { alert("Aucun pays annoté à présenter."); return; }
    idx = 0;
    overlay.classList.remove("hidden");
    buildDots();
    renderSlide(false);
    startAutoPlay();
    document.body.style.overflow = "hidden";
  }

  function closePresentation() {
    overlay.classList.add("hidden");
    stopAutoPlay();
    document.body.style.overflow = "";
  }

  closeBtn.addEventListener("click", closePresentation);
  prevBtn.addEventListener("click", () => goTo(idx - 1));
  nextBtn.addEventListener("click", () => goTo(idx + 1));

  // Keyboard nav
  document.addEventListener("keydown", e => {
    if (overlay.classList.contains("hidden")) return;
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); goTo(idx + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(idx - 1); }
    if (e.key === "Escape") closePresentation();
  });

  // Desktop button
  document.getElementById("present-btn").addEventListener("click", openPresentation);
  // Mobile button
  const mBtn = document.getElementById("mobile-present-btn");
  if (mBtn) mBtn.addEventListener("click", () => {
    document.getElementById("mobile-drawer").classList.add("hidden");
    document.getElementById("mobile-drawer-overlay").classList.add("hidden");
    openPresentation();
  });

  // Expose for external use
  window.openPresentation = openPresentation;
})();

// ── Mobile drawer ────────────────────────────────────────────────────────────
(function initMobileDrawer() {
  const menuBtn       = document.getElementById("mobile-menu-btn");
  const mDrawer       = document.getElementById("mobile-drawer");
  const mOverlay      = document.getElementById("mobile-drawer-overlay");
  const mCloseBtn     = document.getElementById("mobile-drawer-close");
  if (!menuBtn) return;

  function openMobileDrawer() {
    mDrawer.classList.remove("hidden");
    mOverlay.classList.remove("hidden");
  }
  function closeMobileDrawer() {
    mDrawer.classList.add("hidden");
    mOverlay.classList.add("hidden");
  }

  menuBtn.addEventListener("click", openMobileDrawer);
  mCloseBtn.addEventListener("click", closeMobileDrawer);
  mOverlay.addEventListener("click", closeMobileDrawer);

  // Sync mobile stats when desktop stats change
  const origUpdateCounts = window._updateCounts;
  function syncMobileStats() {
    const mlbl = document.getElementById("mobile-progress-label");
    const dlbl = document.getElementById("progress-label");
    if (mlbl && dlbl) mlbl.textContent = dlbl.textContent;
    ["wip", "script", "launched", "done", "filmed"].forEach(s => {
      const src = document.getElementById("cnt-" + s);
      const dst = document.getElementById("mobile-cnt-" + s);
      if (src && dst) dst.textContent = src.textContent;
    });
  }
  // Observe desktop counters for text changes
  ["cnt-wip", "cnt-script", "cnt-launched", "cnt-done", "cnt-filmed", "progress-label"].forEach(id => {
    const el = document.getElementById(id);
    if (el) new MutationObserver(syncMobileStats).observe(el, { childList: true, characterData: true, subtree: true });
  });

  // Mobile search
  const mInput   = document.getElementById("mobile-search-input");
  const mResults = document.getElementById("mobile-search-results");
  if (mInput && mResults) {
    mInput.addEventListener("input", () => {
      const q = mInput.value.trim().toLowerCase();
      if (!q) { mResults.classList.remove("open"); return; }
      const matches = Object.entries(NAME_MAP)
        .filter(([, name]) => name.toLowerCase().includes(q))
        .sort((a, b) => {
          const al = a[1].toLowerCase().startsWith(q) ? 0 : 1;
          const bl = b[1].toLowerCase().startsWith(q) ? 0 : 1;
          return al - bl || a[1].localeCompare(b[1], "fr");
        })
        .slice(0, 8);
      if (!matches.length) { mResults.classList.remove("open"); return; }
      mResults.innerHTML = matches.map(([id, name]) => {
        const s = allData[id]?.status || "todo";
        return `<div class="sr-item" data-id="${id}">
          <span class="sr-dot" style="background:${mapFill[s]}"></span>${name}
        </div>`;
      }).join("");
      mResults.classList.add("open");
      mResults.querySelectorAll(".sr-item").forEach(item => {
        item.addEventListener("click", () => {
          zoomToCountry(item.dataset.id);
          mInput.value = "";
          mResults.classList.remove("open");
          closeMobileDrawer();
        });
      });
    });
    mInput.addEventListener("keydown", e => {
      if (e.key === "Escape") { mInput.value = ""; mResults.classList.remove("open"); mInput.blur(); }
    });
  }

  // Mobile filter buttons
  document.querySelectorAll("[data-mf]").forEach(btn => {
    btn.addEventListener("click", () => {
      const f = btn.dataset.mf;
      if (activeFilters.has(f)) { activeFilters.delete(f); btn.classList.remove("active"); }
      else { activeFilters.add(f); btn.classList.add("active"); }
      // Sync desktop filter buttons
      document.querySelectorAll(`.fbtn[data-f="${f}"]`).forEach(db => db.classList.toggle("active", activeFilters.has(f)));
      filterStagger = true; applyColors(); filterStagger = false; updateGlobeColors();
    });
  });

  // Mobile theme toggle
  const mThemeBtn = document.getElementById("mobile-theme-btn");
  if (mThemeBtn) {
    mThemeBtn.addEventListener("click", () => {
      applyTheme(!document.body.classList.contains("dark"));
      // Sync mobile theme icons
      const dark = document.body.classList.contains("dark");
      mThemeBtn.querySelector(".m-icon-sun").style.display  = dark ? "none" : "";
      mThemeBtn.querySelector(".m-icon-moon").style.display = dark ? "" : "none";
    });
  }

  // Mobile list/sort buttons
  const mListBtn = document.getElementById("mobile-list-btn");
  const mSortBtn = document.getElementById("mobile-sort-btn");
  if (mListBtn) mListBtn.addEventListener("click", () => { closeMobileDrawer(); openDrawer(); });
  if (mSortBtn) mSortBtn.addEventListener("click", () => { closeMobileDrawer(); openSortModal(); });

  // Mobile logout
  const mLogout = document.getElementById("mobile-logout-btn");
  if (mLogout) mLogout.addEventListener("click", () => { sessionStorage.removeItem("tdc_auth"); location.reload(); });

  // Swipe down to close bottom sheets on mobile
  function addSwipeToDismiss(el, closeFn) {
    let startY = 0, currentY = 0, dragging = false;
    el.addEventListener("touchstart", e => {
      if (el.scrollTop > 5) return;
      startY = e.touches[0].clientY; currentY = startY; dragging = true;
    }, { passive: true });
    el.addEventListener("touchmove", e => {
      if (!dragging) return;
      currentY = e.touches[0].clientY;
      const dy = currentY - startY;
      if (dy > 0) el.style.transform = `translateY(${dy}px)`;
    }, { passive: true });
    el.addEventListener("touchend", () => {
      if (!dragging) return;
      dragging = false;
      const dy = currentY - startY;
      if (dy > 100) { closeFn(); }
      el.style.transform = "";
    });
  }

  addSwipeToDismiss(document.getElementById("panel"), closePanel);
  addSwipeToDismiss(document.getElementById("list-drawer"), closeDrawer);
  addSwipeToDismiss(document.getElementById("sort-modal"), closeSortModal);

  // Sync initial theme icons on mobile
  const dark = document.body.classList.contains("dark");
  if (mThemeBtn) {
    mThemeBtn.querySelector(".m-icon-sun").style.display  = dark ? "none" : "";
    mThemeBtn.querySelector(".m-icon-moon").style.display = dark ? "" : "none";
  }
})();

// ── 3D GLOBE ──────────────────────────────────────────────────────────────
let globeInstance = null;
let globeReady = false;

function getGlobePolygonColor(feat) {
  const id = String(feat.id).padStart(3, "0");
  if (!NAME_MAP[id]) return "rgba(0,0,0,0)";
  const s = allData[id]?.status || null;
  const effectiveStatus = s || "todo";
  if (!activeFilters.has(effectiveStatus)) return "#0a0604";
  const fills = mapFillDark;
  return fills[s] || fills.todo;
}

function getGlobePolygonSideColor(feat) {
  const id = String(feat.id).padStart(3, "0");
  if (!NAME_MAP[id]) return "rgba(0,0,0,0)";
  const s = allData[id]?.status || null;
  const effectiveStatus = s || "todo";
  if (!activeFilters.has(effectiveStatus)) return "rgba(10,6,4,0.3)";
  if (s && s !== "todo") return "rgba(60,30,10,0.5)";
  return "rgba(40,20,8,0.3)";
}

function getGlobeLabel(feat) {
  const id = String(feat.id).padStart(3, "0");
  const name = NAME_MAP[id];
  if (!name) return "";
  const s = allData[id]?.status || "todo";
  const color = statusColor[s] || statusColor.todo;
  const label = statusLabel[s] || statusLabel.todo;
  return `<div style="text-align:center;font-family:Inter,sans-serif;">
    <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:3px">${name}</div>
    <div style="font-size:11px;color:${color}">${label}</div>
  </div>`;
}

function initGlobe() {
  if (globeInstance) return;
  const container = document.getElementById("globe-container");
  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;

  globeInstance = Globe()
    .width(w)
    .height(h)
    .backgroundColor("rgba(0,0,0,0)")
    .showAtmosphere(true)
    .atmosphereColor("#ff6020")
    .atmosphereAltitude(0.18)
    .showGraticules(true)
    .polygonsData(geoFeatures.filter(f => NAME_MAP[String(f.id).padStart(3, "0")]))
    .polygonCapColor(getGlobePolygonColor)
    .polygonSideColor(getGlobePolygonSideColor)
    .polygonStrokeColor(() => "#1a0c04")
    .polygonAltitude(feat => {
      const id = String(feat.id).padStart(3, "0");
      const s = allData[id]?.status || null;
      return (s && s !== "todo") ? 0.012 : 0.005;
    })
    .polygonLabel(getGlobeLabel)
    .onPolygonClick(feat => {
      const id = String(feat.id).padStart(3, "0");
      const name = NAME_MAP[id];
      if (name) openPanel(id, name);
    })
    .globeMaterial((() => {
      if (typeof THREE !== "undefined") {
        return new THREE.MeshPhongMaterial({ color: "#0d0806" });
      }
      return undefined;
    })())
    (container);

  // Style the globe scene
  const scene = globeInstance.scene();
  if (scene) {
    const light = scene.children.find(c => c.isDirectionalLight);
    if (light) { light.intensity = 0.7; }
  }

  globeReady = true;

  window.addEventListener("resize", () => {
    if (!globeInstance) return;
    const c = document.getElementById("globe-container");
    globeInstance.width(c.clientWidth).height(c.clientHeight);
  });
}

function updateGlobeColors() {
  if (!globeInstance || !globeReady) return;
  globeInstance
    .polygonCapColor(getGlobePolygonColor)
    .polygonSideColor(getGlobePolygonSideColor)
    .polygonAltitude(feat => {
      const id = String(feat.id).padStart(3, "0");
      const s = allData[id]?.status || null;
      return (s && s !== "todo") ? 0.012 : 0.005;
    });
}

function toggleViewMode() {
  const isGlobe = document.body.classList.toggle("globe-mode");
  const globeIcon = document.getElementById("icon-globe");
  const flatIcon = document.getElementById("icon-flat");
  const label = document.querySelector(".view-label");

  if (isGlobe) {
    if (!globeInstance) initGlobe();
    else updateGlobeColors();
    globeIcon.style.display = "none";
    flatIcon.style.display = "";
    label.textContent = "2D";
  } else {
    globeIcon.style.display = "";
    flatIcon.style.display = "none";
    label.textContent = "3D";
  }
}

document.getElementById("view-toggle-btn").addEventListener("click", toggleViewMode);

// ── SUGGESTIONS CLAUDE ─────────────────────────────────────────────────────
const suggestPanel = document.getElementById("suggest-panel");
const suggestList  = document.getElementById("suggest-list");
const suggestLoad  = document.getElementById("suggest-loading");
const suggestErr   = document.getElementById("suggest-error");
let suggestCountry = null;
let suggestRequestId = 0;

function getTreatedCountries() {
  const names = [];
  for (const [id, entry] of Object.entries(allData)) {
    if (entry.status && entry.status !== "todo" && entry.name) names.push(entry.name);
  }
  return names;
}

async function fetchSuggestions(countryName) {
  suggestCountry = countryName;
  const reqId = ++suggestRequestId;
  suggestList.innerHTML = "";
  suggestErr.classList.add("hidden");
  suggestLoad.classList.remove("hidden");
  document.getElementById("suggest-reload").disabled = true;

  try {
    const resp = await fetch("/api/suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ country: countryName, treated: getTreatedCountries() }),
    });
    if (reqId !== suggestRequestId) return;
    const data = await resp.json();
    suggestLoad.classList.add("hidden");
    document.getElementById("suggest-reload").disabled = false;

    if (!resp.ok || !data.artists || !data.artists.length) {
      suggestErr.textContent = data.error || "Aucun résultat trouvé.";
      suggestErr.classList.remove("hidden");
      return;
    }

    data.artists.forEach((a, i) => {
      const card = document.createElement("div");
      card.className = "suggest-card";
      const note = a.note ? `<div class="suggest-note">${esc(a.note)}</div>` : "";
      card.innerHTML =
        `<div class="suggest-head-row">` +
          `<div class="suggest-artist">${esc(a.artist)}</div>` +
          `<div class="suggest-tag">${esc(a.tag)}</div>` +
        `</div>` +
        `<div class="suggest-pitch">${esc(a.pitch)}</div>` +
        `<div class="suggest-section"><span class="suggest-label">La scène</span>${esc(a.scene)}</div>` +
        `<div class="suggest-section"><span class="suggest-label">L'écart</span>${esc(a.ecart)}</div>` +
        `<div class="suggest-section suggest-meta"><span class="suggest-label">À vérifier</span>${esc(a.verify)}</div>` +
        `<div class="suggest-section suggest-meta"><span class="suggest-label">Matière</span>${esc(a.material)}</div>` +
        note;
      suggestList.appendChild(card);
    });
  } catch (e) {
    suggestLoad.classList.add("hidden");
    document.getElementById("suggest-reload").disabled = false;
    suggestErr.textContent = "Erreur de connexion.";
    suggestErr.classList.remove("hidden");
  }
}

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s || "";
  return d.innerHTML;
}

function openSuggestPanel() {
  if (!selectedName) return;
  suggestPanel.classList.remove("hidden");
  document.body.classList.add("suggest-open");
  fetchSuggestions(selectedName);
}

function refreshSuggestIfOpen() {
  if (!suggestPanel.classList.contains("hidden") && selectedName && selectedName !== suggestCountry) {
    fetchSuggestions(selectedName);
  }
}

function closeSuggestPanel() {
  suggestPanel.classList.add("hidden");
  document.body.classList.remove("suggest-open");
}

document.getElementById("suggest-btn").addEventListener("click", openSuggestPanel);
document.getElementById("suggest-close").addEventListener("click", closeSuggestPanel);
document.getElementById("suggest-reload").addEventListener("click", () => {
  if (suggestCountry) fetchSuggestions(suggestCountry);
});


