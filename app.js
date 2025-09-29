const urlApi = "https://pokeapi.co/api/v2/pokemon";
const imagen =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/";

const inputBuscar = document.getElementById("inputBuscar");
const btnBuscar = document.getElementById("btnBuscar");
const fichaPokemon = document.getElementById("fichaPokemon");
const listadoPokemon = document.getElementById("listadoPokemon");
const paginacionArriba = document.getElementById("paginacionArriba");
const paginacionAbajo = document.getElementById("paginacionAbajo");
const listaBusquedas = document.getElementById("listaBusquedas");
const listaFavoritos = document.getElementById("listaFavoritos");
let paginaActual = 1;
const porPagina = 24;

let cache = JSON.parse(localStorage.getItem("cachePokemon")) || {};
let ultimasBusquedas =
  JSON.parse(localStorage.getItem("ultimasBusquedas")) || [];
let favoritos = JSON.parse(localStorage.getItem("favoritos")) || [];

btnBuscar.addEventListener("click", () => {
  const nombre = inputBuscar.value.trim().toLowerCase();
  if (nombre) {
    buscarPokemon(nombre);
  }
});

inputBuscar.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    btnBuscar.click();
  }
});

//Obtener pokémon por nombre
async function getPokemon(name) {
  const url = `${urlApi}/${name}`;
  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 404) throw new Error("Pokémon no encontrado");
    throw new Error(`Error HTTP ${res.status}`);
  }
  return res.json();
}

async function buscarPokemon(nombre) {
  fichaPokemon.innerHTML = `          <div class="card">
              <div class="contenido">
                <h2>Buscando...</h2>
              </div>
          </div>`;

  try {
    if (cache[nombre]) {
      mostrarFicha(cache[nombre].data, true);
      guardarBusqueda(nombre);
      return;
    }

    const data = await getPokemon(nombre);
    guardarEnCache(nombre, data);
    mostrarFicha(data);
    guardarBusqueda(nombre);
  } catch (err) {
    fichaPokemon.innerHTML = `          <div class="card">
              <div class="contenido">
                <h2>Error</h2>
                <p style="color:red;">Error al buscar el pokemon</p>
              </div>
          </div>`;
  }
}

//Guardar en caché
function guardarEnCache(nombre, data) {
  const cacheData = {
    id: data.id,
    name: data.name,
    types: data.types,
    height: data.height,
    weight: data.weight,
    abilities: data.abilities,
  };

  cache[nombre] = {
    data: cacheData,
    savedAt: Date.now(),
  };
  localStorage.setItem("cachePokemon", JSON.stringify(cache));
}

//Mostrar el pokémon seleccionado o buscado
function mostrarFicha(poke, desdeCache = false) {
  const card = document.createElement("div");
  card.classList.add("card");
  card.innerHTML = `
    <img src="${imagen}${poke.id}.png" alt="${poke.name}" width="150">
  `;

  const contenido = document.createElement("div");
  contenido.classList.add("contenido");

  const tiposHTML = poke.types
    .map((t) => `<span class="chip">${t.type.name}</span>`)
    .join(" ");

  const habilidadesHTML = poke.abilities
    .map((h) => `<li>${h.ability.name}</li>`)
    .join("");

  contenido.innerHTML = `
    <h2>${poke.name} (#${poke.id})</h2>
    <p><strong>Tipos:</strong> ${tiposHTML}</p>
    <p><strong>Altura:</strong> ${poke.height / 10} m</p>
    <p><strong>Peso:</strong> ${poke.weight / 10} kg</p>
    <p><strong>Habilidades:</strong></p>
    <ul>${habilidadesHTML}</ul>
  `;
  if (desdeCache) contenido.innerHTML += `<p>Desde cache ✅</p> `;

  const estaEnFavoritos = favoritos.includes(poke.name);

  const botonFavorito = document.createElement("button");
  botonFavorito.innerHTML = estaEnFavoritos
    ? "Quitar de Favoritos"
    : "Agregar a Favoritos";
  botonFavorito.onclick = () => toggleFavorito(poke.name);

  contenido.appendChild(botonFavorito);
  card.appendChild(contenido);
  fichaPokemon.innerHTML = "";
  fichaPokemon.appendChild(card);
}

//Listado de la página
async function cargarListado(pagina = 1) {
  listadoPokemon.innerHTML = "Cargando lista...";

  try {
    const data = await getPokemonPage(pagina, porPagina);
    listadoPokemon.innerHTML = "";

    data.results.forEach((pokemon, index) => {
      let id = (pagina - 1) * porPagina + index + 1;
      if (id > 1025) id += 8975;

      const div = document.createElement("div");
      div.className = "pokemon-card";
      div.innerHTML = `
        <img src="${imagen}${id}.png" alt="${pokemon.name}" width="100" />
        <p><strong>${pokemon.name}</strong></p>
      `;
      div.onclick = () => buscarPokemon(pokemon.name);
      listadoPokemon.appendChild(div);
    });

    crearPaginacion(data.count, pagina);
  } catch (err) {
    listadoPokemon.innerHTML = `<p style="color:red;">Error al cargar la lista.</p>`;
  }
}

function buildListUrl(page = 1, limit = 24) {
  const url = new URL(urlApi);
  const offset = (page - 1) * limit;
  url.search = new URLSearchParams({ offset, limit }).toString();
  return url.toString();
}

async function getPokemonPage(page = 1, limit = 24) {
  const res = await fetch(buildListUrl(page, limit));
  if (!res.ok) throw new Error(`Error HTTP ${res.status}`);
  return res.json();
}

//Realizar paginación
function crearPaginacion(total, paginaActual) {
  const totalPaginas = Math.ceil(total / porPagina);

  [paginacionArriba, paginacionAbajo].forEach((paginacion) => {
    paginacion.innerHTML = "";
    paginacion.appendChild(
      crearBotonHaciaPagina("<<< Primero", 1, paginaActual === 1)
    );
    paginacion.appendChild(
      crearBotonHaciaPagina("< Anterior", paginaActual - 1, paginaActual === 1)
    );

    for (let i = paginaActual - 2; i <= paginaActual + 2; i++) {
      if (i >= 1 && i <= totalPaginas) {
        const btn = crearBotonHaciaPagina(i, i, i === paginaActual);
        paginacion.appendChild(btn);
      }
    }

    paginacion.appendChild(
      crearBotonHaciaPagina(
        "Siguiente >",
        paginaActual + 1,
        paginaActual === totalPaginas
      )
    );
    paginacion.appendChild(
      crearBotonHaciaPagina(
        "Último >>>",
        totalPaginas,
        paginaActual === totalPaginas
      )
    );
  });
}

function crearBotonHaciaPagina(texto, pagina, deshabilitado = false) {
  const btn = document.createElement("button");
  btn.textContent = texto;
  btn.disabled = deshabilitado;
  btn.onclick = () => {
    cargarListado(pagina);
  };
  return btn;
}

//Guardar las ultimas 10 búsquedas
function guardarBusqueda(nombre) {
  if (ultimasBusquedas[0] === nombre) return;

  ultimasBusquedas.unshift(nombre);

  if (ultimasBusquedas.length > 10) {
    ultimasBusquedas.pop();
  }

  localStorage.setItem("ultimasBusquedas", JSON.stringify(ultimasBusquedas));
  cargarListadoBusquedas();
}

//Mostrar las últimas 10 búsquedas
function cargarListadoBusquedas() {
  listaBusquedas.innerHTML = "";
  ultimasBusquedas.forEach((nombre) => {
    const li = document.createElement("li");
    li.textContent = nombre;
    li.onclick = () => buscarPokemon(nombre);
    listaBusquedas.appendChild(li);
  });
}

//Cambiar estado en favorito
function toggleFavorito(nombre) {
  if (favoritos.includes(nombre)) {
    favoritos = favoritos.filter((fav) => fav !== nombre);
  } else {
    favoritos.unshift(nombre);
  }
  localStorage.setItem("favoritos", JSON.stringify(favoritos));
  cargarListadoFavoritos();

  const btn = fichaPokemon.querySelector("button");
  if (btn) {
    btn.textContent = favoritos.includes(nombre)
      ? "Quitar de Favoritos"
      : "Agregar a Favoritos";
  }
}

//Mostrar los primeros 50 elementos en favoritos
function cargarListadoFavoritos() {
  listaFavoritos.innerHTML = "";
  favoritos.slice(0, 50).forEach((nombre) => {
    const li = document.createElement("li");
    li.textContent = nombre;
    li.onclick = () => buscarPokemon(nombre);
    listaFavoritos.appendChild(li);
  });
}

cargarListado();
cargarListadoBusquedas();
cargarListadoFavoritos();
