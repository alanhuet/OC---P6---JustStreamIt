// ==========================================================================
// CONFIGURATION GLOBALE ET CONSTANTES
// ==========================================================================
const API_BASE_URL = "http://localhost:8000/api/v1/titles/";
const API_GENRES_URL = "http://localhost:8000/api/v1/genres/";
const QUANTITE_FILMS_PAR_CATEGORIE = 6;

const PLACEHOLDER_IMAGE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='182' height='268' viewBox='0 0 182 268'><rect width='100%' height='100%' fill='%231f1f1f'/><text x='50%' y='70%' font-family='Oswald, sans-serif' font-size='13' fill='%23888888' text-anchor='middle' dominant-baseline='auto'>AFFICHE INDISPONIBLE</text></svg>";

document.addEventListener("DOMContentLoaded", () => {
    initialiserApplication();
});

function initialiserApplication() {
    chargerMeilleurFilm();

    // "Films les mieux notés" exclut le film #1 (exclureIndexZero = true)
    chargerGrilleCategorie(`${API_BASE_URL}?sort_by=-imdb_score`, "grid-top-rated", true);
    chargerGrilleCategorie(`${API_BASE_URL}?genre=Mystery&sort_by=-imdb_score`, "grid-mystery");
    chargerGrilleCategorie(`${API_BASE_URL}?genre=Sci-Fi&sort_by=-imdb_score`, "grid-scifi");
    
    // Chargement dynamique des genres depuis l'API
    chargerGenresEtInitialiserSelects();

    configurerFermetureModal();
}

// ==========================================================================
// FONCTIONS UTILITAIRES
// ==========================================================================
function securiserBaliseImage(elementImg, urlOriginale) {
    elementImg.onerror = () => {
        elementImg.onerror = null;
        elementImg.src = PLACEHOLDER_IMAGE;
    };
    elementImg.src = urlOriginale || PLACEHOLDER_IMAGE;
}

// ==========================================================================
// SECTION HERO (MEILLEUR FILM)
// ==========================================================================
function chargerMeilleurFilm() {
    const urlMeilleur = `${API_BASE_URL}?sort_by=-imdb_score`;

    fetch(urlMeilleur)
        .then(response => response.json())
        .then(data => {
            const meilleurFilmSimple = data.results[0];
            
            document.getElementById("best-movie-title").innerText = meilleurFilmSimple.title;
            
            const imgMeilleur = document.getElementById("best-movie-img");
            securiserBaliseImage(imgMeilleur, meilleurFilmSimple.image_url);
            imgMeilleur.alt = `Affiche de ${meilleurFilmSimple.title}`;
            
            document.getElementById("best-movie-btn").onclick = (e) => {
                e.preventDefault();
                ouvrirModal(meilleurFilmSimple.id);
            };

            return fetch(`${API_BASE_URL}${meilleurFilmSimple.id}`);
        })
        .then(responseDetails => responseDetails.json())
        .then(filmDetails => {
            document.getElementById("best-movie-summary").innerText = filmDetails.description;
        })
        .catch(error => console.error("Erreur lors du chargement du meilleur film :", error));
}

// ==========================================================================
// GESTION DES GRILLES DE CATEGORIES
// ==========================================================================
/**
 * Effectue des requêtes récursives pour collecter les films nécessaires.
 * @param {string} urlInitiale 
 * @param {string} idConteneurHTML 
 * @param {boolean} exclureIndexZero - Si true, saute le premier film (pour les "autres" mieux notés)
 */
function chargerGrilleCategorie(urlInitiale, idConteneurHTML, exclureIndexZero = false) {
    const conteneur = document.getElementById(idConteneurHTML);
    if (!conteneur) return;

    let listeFilms = [];
    const cibleTotal = exclureIndexZero ? QUANTITE_FILMS_PAR_CATEGORIE + 1 : QUANTITE_FILMS_PAR_CATEGORIE;

    function collecterFilms(url) {
        return fetch(url)
            .then(res => res.json())
            .then(data => {
                listeFilms = listeFilms.concat(data.results);
                
                if (listeFilms.length < cibleTotal && data.next) {
                    return collecterFilms(data.next);
                }
            });
    }

    collecterFilms(urlInitiale)
        .then(() => {
            const selectionFilms = exclureIndexZero 
                ? listeFilms.slice(1, QUANTITE_FILMS_PAR_CATEGORIE + 1)
                : listeFilms.slice(0, QUANTITE_FILMS_PAR_CATEGORIE);
            
            conteneur.innerHTML = "";
            conteneur.classList.remove("depliee");

            selectionFilms.forEach(film => {
                const elementVignette = genererCodeVignette(film);
                conteneur.appendChild(elementVignette);
            });

            configurerBoutonVoirPlus(conteneur);
        })
        .catch(error => console.error(`Erreur sur la grille ${idConteneurHTML} :`, error));
}

function configurerBoutonVoirPlus(conteneurGrille) {
    let bouton = conteneurGrille.nextElementSibling;
    if (!bouton || !bouton.classList.contains("btn-voir-plus")) {
        bouton = document.createElement("button");
        bouton.className = "btn-voir-plus";
        conteneurGrille.parentNode.insertBefore(bouton, conteneurGrille.nextSibling);
    }

    bouton.innerText = "Voir plus";

    bouton.onclick = () => {
        const estDepliee = conteneurGrille.classList.toggle("depliee");
        bouton.innerText = estDepliee ? "Voir moins" : "Voir plus";
    };
}

function genererCodeVignette(film) {
    const divVignette = document.createElement("div");
    divVignette.className = "vignette-film";

    const urlImage = film.image_url || PLACEHOLDER_IMAGE;
    divVignette.style.backgroundImage = `url("${urlImage}")`;

    if (film.image_url) {
        const testImage = new Image();
        testImage.onerror= () => {
            divVignette.style.backgroundImage = `url("${PLACEHOLDER_IMAGE}")`;
        };
        testImage.src = film.image_url;
    }

    const divInfo = document.createElement("div");
    divInfo.className = "info-vignette-film";

    const pTitre = document.createElement("p");
    pTitre.className = "titre-vignette-film";
    pTitre.innerText = film.title;

    const divZoneBouton = document.createElement("div");
    divZoneBouton.className = "zone-bouton-vignette";

    const aBouton = document.createElement("a");
    aBouton.className = "bouton-vignette-film";
    aBouton.href = "#";
    aBouton.innerText = "Détails";
    
    aBouton.onclick = (e) => {
        e.preventDefault();
        ouvrirModal(film.id);
    };

    divZoneBouton.appendChild(aBouton);
    divInfo.appendChild(pTitre);
    divInfo.appendChild(divZoneBouton);
    divVignette.appendChild(divInfo);

    return divVignette;
}

// ==========================================================================
// CHARGEMENT DYNAMIQUE DES GENRES ET SELECTEURS
// ==========================================================================
function chargerGenresEtInitialiserSelects() {
    const urlGenres = `${API_GENRES_URL}?page_size=50`;

    fetch(urlGenres)
        .then(response => response.json())
        .then(data => {
            const genres = data.results;
            const select1 = document.getElementById("category-select-1");
            const select2 = document.getElementById("category-select-2");

            if (select1) alimenterSelecteur(select1, genres, "dynamic-category-grid-1", 0);
            if (select2) alimenterSelecteur(select2, genres, "dynamic-category-grid-2", 1);
        })
        .catch(error => console.error("Erreur lors du chargement des genres :", error));
}

function alimenterSelecteur(elementSelect, listeGenres, idGrille, indexParDefaut) {
    elementSelect.innerHTML = "";

    listeGenres.forEach(genre => {
        const option = document.createElement("option");
        option.value = genre.name;
        option.innerText = genre.name;
        elementSelect.appendChild(option);
    });

    if (listeGenres.length > indexParDefaut) {
        elementSelect.selectedIndex = indexParDefaut;
    }

    elementSelect.addEventListener("change", (e) => {
        const genreSelectionne = e.target.value;
        const urlDynamique = `${API_BASE_URL}?genre=${genreSelectionne}&sort_by=-imdb_score`;
        chargerGrilleCategorie(urlDynamique, idGrille);
    });

    elementSelect.dispatchEvent(new Event("change"));
}

// ==========================================================================
// FENÊTRE MODALE
// ==========================================================================
function ouvrirModal(idFilm) {
    const modal = document.getElementById("movie-modal");
    if (!modal) return;

    fetch(`${API_BASE_URL}${idFilm}`)
        .then(response => response.json())
        .then(film => {
            document.getElementById("modal-title").innerText = film.title;
            
            const imgModale = document.getElementById("modal-poster");
            securiserBaliseImage(imgModale, film.image_url);
            imgModale.alt = `Affiche de ${film.title}`;

            const genresText = film.genres ? film.genres.join(", ") : "";
            document.getElementById("modal-year-genres").innerText = `${film.year} - ${genresText}`;

            const durationText = film.duration ? `${film.duration} minutes` : "";
            const countriesText = film.countries ? `(${film.countries.join(" / ")})` : "";
            document.getElementById("modal-rated-duration-countries").innerText = `${film.rated || "NR"} - ${durationText} ${countriesText}`;

            document.getElementById("modal-imdb").innerText = `${film.imdb_score}/10`;

            const boxOfficeValue = film.worldwide_gross_income;
            document.getElementById("modal-boxoffice").innerText = boxOfficeValue ? `$${(boxOfficeValue / 1000000).toFixed(1)}m` : "Non spécifié";

            document.getElementById("modal-directors").innerText = film.directors ? film.directors.join(", ") : "-";
            document.getElementById("modal-description").innerText = film.long_description || film.description || "Aucun résumé disponible.";
            document.getElementById("modal-actors").innerText = film.actors ? film.actors.join(", ") : "-";

            modal.style.display = "flex";
            
            setTimeout(() => {
                const boutonCroix = document.getElementById("btn-modal-close-x");
                const boutonRouge = document.getElementById("btn-modal-close");

                if (window.innerWidth < 1024 && boutonCroix) {
                    boutonCroix.focus();
                } else if (boutonRouge) {
                    boutonRouge.focus();
                }
            }, 50); // délai de 50ms pour décaler le focus du temps de chargement de la fenetre modale

        })
        .catch(error => console.error("Erreur lors du chargement des détails du film :", error));
}

function configurerFermetureModal() {
    const modal = document.getElementById("movie-modal");
    const boutonFermer = document.getElementById("btn-modal-close");
    const boutonCroix = document.getElementById("btn-modal-close-x");

    if (!modal) return;

    if (boutonFermer) {
        boutonFermer.onclick = () => {
            modal.style.display = "none";
        };
    }

    if (boutonCroix) {
        boutonCroix.onclick = () => {
            modal.style.display = "none";
        };
    }

    window.onclick = (e) => {
        if (e.target === modal) {
            modal.style.display = "none";
        }
    };
}