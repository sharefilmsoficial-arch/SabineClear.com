function goBack(e) {
    e.preventDefault();

    if (window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = "index.php";
    }
}

function qs(q) {
    return document.querySelector(q);
}

function qsa(q) {
    return document.querySelectorAll(q);
}

const params = new URLSearchParams(location.search);
const id = params.get('id');
const movie = MOVIES.find(m => m.id === id);

if (!movie) {
    document.body.innerHTML =
        '<p>Pelicula no encontrada. <a href="index.html">Volver</a></p>';

    throw new Error('Movie not found');
}
// ==========================================
// INFORMACIÓN DE LA PELÍCULA
// ==========================================

const titleElement = qs('#title');

if (movie.logo && movie.logo.trim() !== "") {

    titleElement.innerHTML = `
        <a
            href="movie.php?id=${encodeURIComponent(movie.id)}"
            class="movie-logo-link"
            aria-label="Abrir ${movie.title}"
            title="${movie.title}"
        >
            <span
                class="movie-logo"
                style="background-image: url('${movie.logo}')"
                role="img"
                aria-label="${movie.title}"
            ></span>
        </a>
    `;

} else {

    titleElement.textContent = movie.title;

}

qs('#meta').textContent =
    `${movie.year || ''} • ${movie.duration || ''} • Clasificación: ${movie.rating || ''} • Calidad: ${movie.calidad || ''} • Géneros: ${movie.genres || ''}`;

qs('#description').textContent =
    movie.description || "Sin descripción disponible.";
// ==========================================
// TRÁILER DE FONDO
// ==========================================

const bgVideo = document.getElementById("bgVideo");
const toggleMute = qs('#toggleMute');
const playTrailerBtn = document.getElementById("playTrailerBtn");

// Fondo estático: cargar el póster
const hero = qs('#hero');
const posterLayer = document.getElementById("posterLayer");

if (movie.post) {
    posterLayer.style.backgroundImage = `url("${movie.post}")`;
} else {
    hero.classList.add('no-video');
}

// Reproducir tráiler automáticamente después de 4 segundos
setTimeout(() => {
    if (!movie.trailerUrl) return;

    bgVideo.style.display = "block";

    requestAnimationFrame(() => {
        posterLayer.classList.add("poster-hidden");
        bgVideo.classList.add("trailer-visible");
    });

    bgVideo.src = movie.trailerUrl;
    bgVideo.muted = true;
    bgVideo.currentTime = 0;

    bgVideo.play().catch(e =>
        console.warn("Autoplay bloqueado:", e)
    );

    bgVideo.onended = restorePoster;

}, 4000);


// Reproducir solamente el tráiler
playTrailerBtn.addEventListener("click", () => {
    if (!movie.trailerUrl) return;

    bgVideo.style.display = "block";
    bgVideo.src = movie.trailerUrl;
    bgVideo.muted = false;
    bgVideo.currentTime = 0;

    requestAnimationFrame(() => {
        posterLayer.classList.add("poster-hidden");
        bgVideo.classList.add("trailer-visible");
    });

    bgVideo.play();
    bgVideo.onended = restorePoster;
});


// Restaurar póster
function restorePoster() {
    bgVideo.classList.remove("trailer-visible");

    bgVideo.pause();
    bgVideo.currentTime = 0;
    bgVideo.src = "";
    bgVideo.style.display = "none";

    posterLayer.classList.remove("poster-hidden");
}


// ==========================================
// MUTE / UNMUTE
// ==========================================

const muteIcon = document.getElementById("muteIcon");

toggleMute.addEventListener('click', () => {
    bgVideo.muted = !bgVideo.muted;

    muteIcon.src = bgVideo.muted
        ? "iconos/vol.png"
        : "iconos/mudo.png";
});

 // ==========================================
 // COMPARTIR PELÍCULA
 // ==========================================

const shareBtn = document.getElementById("shareBtn");
const shareModal = document.getElementById("shareModal");


// Botón principal de compartir
shareBtn.addEventListener("click", async () => {

    const currentUrl = window.location.href;
    const currentTitle = movie.title;

    // Compartir nativo (móviles y navegadores compatibles)
    if (navigator.share) {

        try {

            await navigator.share({

                title: currentTitle,

                text: `¡Mira esta película en ShareFilms: ${currentTitle}!`,

                url: currentUrl

            });

            console.log("Película compartida correctamente.");

        } catch (err) {

            if (err.name === "AbortError") {
                console.log("Compartir cancelado.");
            } else {
                console.error("Error al compartir:", err);
            }

        }

    }

    // Navegadores sin compartir nativo
    else {

        openShareMenu();

    }

});


// ==========================================
// MODAL SHARE
// ==========================================

function openShareMenu() {

    shareModal.style.display = "flex";

    const currentUrl = window.location.href;
    const currentTitle = movie.title;


    // WhatsApp
    document.getElementById("shareWhatsapp").href =
        `https://wa.me/?text=${encodeURIComponent(
            `*Mira esta película en ShareFilms*\n*${currentTitle}*\n${currentUrl}`
        )}`;


    // Facebook
    document.getElementById("shareFacebook").href =
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
            currentUrl
        )}`;

}


// ==========================================
// CERRAR MODAL
// ==========================================

function closeShareMenu() {

    shareModal.style.display = "none";

}


// ==========================================
// COPIAR ENLACE
// ==========================================

document.getElementById("copyLink").addEventListener("click", async () => {

    const currentUrl = window.location.href;

    try {

        await navigator.clipboard.writeText(currentUrl);

        alert("✔ Link copiado");

        closeShareMenu();

    } catch (err) {

        // Método alternativo
        const input = document.createElement("textarea");

        input.value = currentUrl;

        document.body.appendChild(input);

        input.select();

        const copied = document.execCommand("copy");

        input.remove();

        if (copied) {

            alert("✔ Link copiado");

            closeShareMenu();

        } else {

            alert("No se pudo copiar el enlace.");

        }

    }

});


// ==========================================
// CERRAR AL HACER CLICK FUERA
// ==========================================

window.addEventListener("click", e => {

    if (e.target === shareModal) {

        closeShareMenu();

    }

});


// ==========================================
// COMPARTIR EN FACEBOOK
// ==========================================

document.getElementById("shareFacebook").addEventListener("click", e => {

    e.preventDefault();

    const currentUrl = encodeURIComponent(window.location.href);

    const facebookUrl =
        `https://www.facebook.com/sharer/sharer.php?u=${currentUrl}`;

    window.open(
        facebookUrl,
        "_blank",
        "width=600,height=500"
    );

});

// ==========================================
// REPRODUCIR PELÍCULA
// ==========================================

const moviePlayer = document.getElementById("moviePlayer");

qs('#playMovie').addEventListener('click', () => {

    if (!movie.movie || !movie.movie.startsWith("http")) {
        alert("Película no disponible.");
        return;
    }

    // Detener el tráiler
    bgVideo.pause();
    bgVideo.src = "";
    bgVideo.style.display = "none";

    // Cargar película en iframe
    moviePlayer.src = movie.movie;

    // Ocultar información y botones
    hero.classList.add("movie-playing");

});


// ==========================================
// SISTEMA DE LIKES Y DISLIKES
// ==========================================

const likeBtn = document.getElementById("likeBtn");
const dislikeBtn = document.getElementById("dislikeBtn");

const likeIcon = document.getElementById("likeIcon");
const dislikeIcon = document.getElementById("dislikeIcon");

const likeCountEl = document.getElementById("likeCount");
const dislikeCountEl = document.getElementById("dislikeCount");

let state = {
    userVote: 0
};


// Actualizar iconos
function applyVoteVisual() {

    likeIcon.src = state.userVote === 1
        ? "iconos/like.png"
        : "iconos/un-like.png";

    dislikeIcon.src = state.userVote === -1
        ? "iconos/dislike.png"
        : "iconos/un-dislike.png";

    likeBtn.style.opacity =
        state.userVote === 1 ? "1" : "0.6";

    dislikeBtn.style.opacity =
        state.userVote === -1 ? "1" : "0.6";
}


// Obtener contadores
async function fetchVotes() {

    try {

        const res = await fetch(
            `api/get_votes.php?id=${encodeURIComponent(movie.id)}`
        );

        const data = await res.json();

        if (!res.ok || !data.success) {
            throw new Error(
                data.mensaje || "Error al obtener votos."
            );
        }

        likeCountEl.textContent = data.likes;
        dislikeCountEl.textContent = data.dislikes;

    } catch (error) {

        console.error("Error cargando votos:", error);

    }
}


// Obtener voto del usuario actual
async function fetchUserVote() {

    try {

        const res = await fetch(
            `api/get_user_vote.php?id=${encodeURIComponent(movie.id)}`
        );

        const data = await res.json();

        if (!res.ok || !data.success) {
            throw new Error(
                data.mensaje || "Error al consultar tu voto."
            );
        }

        state.userVote = data.vote || 0;

        applyVoteVisual();

    } catch (error) {

        console.error("Error consultando voto:", error);

    }
}


// Enviar voto
async function sendVote(vote) {

    if (likeBtn.disabled || dislikeBtn.disabled) return;

    likeBtn.disabled = true;
    dislikeBtn.disabled = true;

    try {

        const res = await fetch("api/vote.php", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                movie_id: movie.id,
                vote: vote
            })

        });

        const data = await res.json();

        if (!res.ok || !data.success) {
            throw new Error(
                data.mensaje || "No se pudo registrar el voto."
            );
        }

        state.userVote = data.vote;

        likeCountEl.textContent = data.likes;
        dislikeCountEl.textContent = data.dislikes;

        applyVoteVisual();

    } catch (error) {

        console.error("Error enviando voto:", error);
        alert(error.message);

    } finally {

        likeBtn.disabled = false;
        dislikeBtn.disabled = false;

    }

}


// Botón Me gusta
likeBtn.addEventListener("click", () => {
    sendVote(state.userVote === 1 ? 0 : 1);
});


// Botón No me gusta
dislikeBtn.addEventListener("click", () => {
    sendVote(state.userVote === -1 ? 0 : -1);
});


// Cargar estado inicial
async function loadVotes() {

    await Promise.all([
        fetchVotes(),
        fetchUserVote()
    ]);

}

loadVotes();


// ==========================================
// SISTEMA DE COMENTARIOS
// ==========================================

const commentsList = document.getElementById('commentsList');
const commentText = document.getElementById('commentText');
const submitComment = document.getElementById('submitComment');


// Evitar que comentarios inserten HTML
function escapeHtml(value) {

    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

}


// Cargar comentarios desde MySQL
async function loadComments() {

    commentsList.innerHTML =
        '<p style="opacity:0.7">Cargando comentarios...</p>';

    try {

        const res = await fetch(
            `api/obtener_comentarios_pelicula.php?id=${encodeURIComponent(movie.id)}`
        );

        const data = await res.json();

        if (!res.ok || !data.success) {
            throw new Error(
                data.mensaje || 'Error al cargar comentarios.'
            );
        }

        commentsList.innerHTML = '';

        if (!data.comentarios || data.comentarios.length === 0) {

            commentsList.innerHTML =
                '<p style="opacity:0.7">Sin comentarios. Sé el primero.</p>';

            return;
        }

        data.comentarios.forEach(comment => {

            const el = document.createElement('div');

            el.className = 'comment';
            el.style.padding = '8px 12px';
            el.style.borderRadius = '8px';
            el.style.marginBottom = '8px';
            el.style.background = 'rgba(255,255,255,0.02)';

            el.innerHTML = `
                <strong>${escapeHtml(comment.nombre_usuario || 'Usuario')}</strong>

                <span style="opacity:0.6;font-size:12px;margin-left:8px">
                    ${escapeHtml(comment.fecha || '')}
                </span>

                <div style="margin-top:6px;white-space:pre-wrap;overflow-wrap:anywhere">
                    ${escapeHtml(comment.comentario || '')}
                </div>
            `;

            commentsList.appendChild(el);

        });

    } catch (error) {

        console.error('Error cargando comentarios:', error);

        commentsList.innerHTML =
            '<p style="opacity:0.7">No se pudieron cargar los comentarios.</p>';

    }

}


// Publicar un comentario
if (submitComment && commentText) {

    submitComment.addEventListener('click', async () => {

        const text = commentText.value.trim();

        if (!text) {
            alert('Escribe un comentario.');
            return;
        }

        submitComment.disabled = true;

        try {

            const res = await fetch(
                'api/agregar_comentario_pelicula.php',
                {
                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json'
                    },

                    body: JSON.stringify({
                        pelicula_id: movie.id,
                        comentario: text
                    })
                }
            );

            const data = await res.json();

            if (!res.ok || !data.success) {
                alert(
                    data.mensaje || 'No se pudo publicar el comentario.'
                );

                return;
            }

            commentText.value = '';

            alert(
                data.mensaje || 'Comentario publicado correctamente.'
            );

            await loadComments();

        } catch (error) {

            console.error('Error al publicar:', error);

            alert('Error de conexión al publicar el comentario.');

        } finally {

            submitComment.disabled = false;

        }

    });

}


// Mostrar comentarios al abrir la película
loadComments();
// ==========================================
// CARRUSEL DE PELÍCULAS RELACIONADAS
// ==========================================

// Encontrar índice de la película actual
const currentIndex = MOVIES.findIndex(m => m.id === movie.id);

// Crear lista de películas relacionadas
let related = [];

if (currentIndex !== -1) {

    for (let i = currentIndex + 1; i < MOVIES.length; i++) {
        related.push(MOVIES[i]);
    }

    // Continuar desde el inicio cuando se acaben
    for (let i = 0; i < currentIndex; i++) {
        related.push(MOVIES[i]);
    }

}

// Limitar cuántas mostrar
related = related.slice(0, 15);

// Crear tarjetas
const track = document.getElementById("relatedCarousel");

related.forEach(m => {

    const link = document.createElement("a");

    link.className = "carousel-item";
    link.href = `movie.html?id=${encodeURIComponent(m.id)}`;
    link.title = `Ver ${m.title}`;

    const image = document.createElement("div");

    image.className = "carousel-image";
    image.style.backgroundImage =
        `url("${m.post || m.image}")`;

    const title = document.createElement("span");

    title.textContent = m.title;

    link.appendChild(image);
    link.appendChild(title);

    track.appendChild(link);

});

// ==========================================
// LÓGICA DEL CARRUSEL
// ==========================================

let position = 0;
const cardWidth = 165;

const btnPrev = document.querySelector(".carousel-btn.prev");
const btnNext = document.querySelector(".carousel-btn.next");

btnNext.addEventListener("click", () => {
    moveCarousel(-cardWidth);
});

btnPrev.addEventListener("click", () => {
    moveCarousel(cardWidth);
});


function moveCarousel(amount) {

    position += amount;

    const maxScroll =
        -(cardWidth * (related.length - 5));

    if (position < maxScroll) position = 0;
    if (position > 0) position = maxScroll;

    track.style.transform = `translateX(${position}px)`;

}


// ==========================================
// AUTO-DESPLAZAMIENTO
// ==========================================

let autoScroll = setInterval(
    () => moveCarousel(-cardWidth),
    3000
);


// Pausar al pasar el mouse
document.querySelector(".carousel-container")
    .addEventListener("mouseenter", () => {
        clearInterval(autoScroll);
    });

document.querySelector(".carousel-container")
    .addEventListener("mouseleave", () => {

        autoScroll = setInterval(
            () => moveCarousel(-cardWidth),
            3000
        );

    });


// ==========================================
// DESLIZAR CON DEDO O MOUSE
// ==========================================

let startX = 0;

track.addEventListener("touchstart", e => {
    startX = e.touches[0].clientX;
});

track.addEventListener("touchend", e => {

    let endX = e.changedTouches[0].clientX;

    if (endX < startX - 40) {
        moveCarousel(-cardWidth);
    }

    if (endX > startX + 40) {
        moveCarousel(cardWidth);
    }

});


// Mouse
track.addEventListener("mousedown", e => {
    startX = e.clientX;
});

track.addEventListener("mouseup", e => {

    let endX = e.clientX;

    if (endX < startX - 40) {
        moveCarousel(-cardWidth);
    }

    if (endX > startX + 40) {
        moveCarousel(cardWidth);
    }

});
// ==========================================
// CARRUSEL AMAZON PRIME
// ==========================================

const galleryTrack = document.getElementById("galleryCarousel");

// Crear tarjetas
PRIME_MOVIES.forEach(m => {

    const item = document.createElement("div");

    item.className = "carousel-item prime-card";

    // Imagen como fondo CSS
    const link = document.createElement("a");

    link.className = "prime-image-link";
    link.href = m.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.title = `Ver ${m.title}`;

    const image = document.createElement("div");

    image.className = "prime-image";
    image.style.backgroundImage = `url("${m.image}")`;

    link.appendChild(image);

    const info = document.createElement("div");

    info.className = "prime-info";

    const title = document.createElement("strong");

    title.className = "prime-title";
    title.textContent = m.title;

    const subtitle = document.createElement("p");

    subtitle.className = "prime-sub";
    subtitle.textContent = "Disponible en Amazon Prime";

    const button = document.createElement("a");

    button.className = "prime-btn";
    button.href = m.link;
    button.target = "_blank";
    button.rel = "noopener noreferrer";
    button.textContent = "Ver más";

    info.appendChild(title);
    info.appendChild(subtitle);
    info.appendChild(button);

    item.appendChild(link);
    item.appendChild(info);

    galleryTrack.appendChild(item);

});
// ==========================================
// LÓGICA CARRUSEL AMAZON PRIME
// ==========================================

let galleryPosition = 0;

const galleryCardWidth = 165;
const galleryVisibleCards = 5;

const galleryPrev = document.getElementById("galleryPrev");
const galleryNext = document.getElementById("galleryNext");

galleryNext.addEventListener("click", () => {
    moveGallery(-galleryCardWidth);
});

galleryPrev.addEventListener("click", () => {
    moveGallery(galleryCardWidth);
});


function moveGallery(amount) {

    galleryPosition += amount;

    const maxScroll =
        -(galleryCardWidth * (PRIME_MOVIES.length - galleryVisibleCards));

    if (galleryPosition < maxScroll) {
        galleryPosition = 0;
    }

    if (galleryPosition > 0) {
        galleryPosition = maxScroll;
    }

    galleryTrack.style.transform =
        `translateX(${galleryPosition}px)`;

}


// ==========================================
// AUTO DESPLAZAMIENTO AMAZON PRIME
// ==========================================

let galleryAuto = setInterval(
    () => moveGallery(-galleryCardWidth),
    3000
);


document.querySelector("#gallerySection .carousel-container")
    .addEventListener("mouseenter", () => {
        clearInterval(galleryAuto);
    });


document.querySelector("#gallerySection .carousel-container")
    .addEventListener("mouseleave", () => {

        galleryAuto = setInterval(
            () => moveGallery(-galleryCardWidth),
            3000
        );

    });


// ==========================================
// TOUCH / MOUSE SWIPE AMAZON PRIME
// ==========================================

let galleryStartX = 0;

galleryTrack.addEventListener("touchstart", e => {
    galleryStartX = e.touches[0].clientX;
});

galleryTrack.addEventListener("touchend", e => {

    const endX = e.changedTouches[0].clientX;

    if (endX < galleryStartX - 40) {
        moveGallery(-galleryCardWidth);
    }

    if (endX > galleryStartX + 40) {
        moveGallery(galleryCardWidth);
    }

});


galleryTrack.addEventListener("mousedown", e => {
    galleryStartX = e.clientX;
});

galleryTrack.addEventListener("mouseup", e => {

    const endX = e.clientX;

    if (endX < galleryStartX - 40) {
        moveGallery(-galleryCardWidth);
    }

    if (endX > galleryStartX + 40) {
        moveGallery(galleryCardWidth);
    }

});
