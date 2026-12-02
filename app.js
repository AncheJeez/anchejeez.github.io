"use strict";
const totalSparks = 10;
function requireElement(selector) {
    const element = document.querySelector(selector);
    if (!element)
        throw new Error(`No se encontró el elemento ${selector}.`);
    return element;
}
const button = requireElement("#surprise-button");
const buttonLabel = requireElement("#button-label");
const clickCount = requireElement("#click-count");
const fireworks = requireElement("#fireworks");
const birthdayTitle = requireElement("#birthday-title");
const fallingStars = requireElement("#falling-stars");
const hint = requireElement("#hint");
const starColors = ["#ff3b4e", "#4287ff", "#ffd43b"];
const launchSound = createAudio("./sounds/minecraft-firework.mp3");
const explosionSound = createAudio("./sounds/mc-fireworks-twinkles.mp3");
let count = 0;
let imagePaths = [];
let unusedImages = [];
function createAudio(source) {
    const audio = new Audio();
    audio.preload = "auto";
    audio.src = source;
    return audio;
}
function playSound(sound) {
    const playback = new Audio(sound.src);
    playback.volume = 0.75;
    void playback.play().catch((error) => {
        console.error(error);
        hint.textContent = "No se pudo reproducir un sonido. Comprueba los archivos de sounds/.";
    });
}
function randomStarColor() {
    return starColors[Math.floor(Math.random() * starColors.length)];
}
async function loadImagePaths() {
    const response = await fetch("./images/manifest.json");
    if (!response.ok) {
        throw new Error(`No se pudo cargar images/manifest.json (${response.status}).`);
    }
    const paths = await response.json();
    if (!Array.isArray(paths) || paths.length === 0 || !paths.every((path) => typeof path === "string" && path.trim().length > 0)) {
        throw new Error("images/manifest.json debe contener una lista de rutas de imagen.");
    }
    return paths.map((path) => `./images/${path}`);
}
function takeRandomImage() {
    if (unusedImages.length === 0) {
        unusedImages = [...imagePaths];
        for (let index = unusedImages.length - 1; index > 0; index -= 1) {
            const swapIndex = Math.floor(Math.random() * (index + 1));
            [unusedImages[index], unusedImages[swapIndex]] = [unusedImages[swapIndex], unusedImages[index]];
        }
    }
    const nextImage = unusedImages.pop();
    if (!nextImage)
        throw new Error("No quedan fotos disponibles para mostrar.");
    return nextImage;
}
function createBurst(x, y) {
    const burst = document.createElement("div");
    burst.className = "burst";
    burst.style.left = `${x}%`;
    burst.style.top = `${y}px`;
    const rays = document.createElement("span");
    rays.className = "burst-rays";
    rays.setAttribute("aria-hidden", "true");
    const photo = document.createElement("img");
    photo.className = "burst-photo";
    photo.src = takeRandomImage();
    photo.alt = "Una foto sorpresa";
    burst.append(rays, photo);
    burst.addEventListener("animationend", (event) => {
        if (event.target === rays)
            burst.remove();
    });
    return burst;
}
function launchFirework() {
    const targetX = 12 + Math.random() * 76;
    const buttonBounds = button.getBoundingClientRect();
    const topLimit = Math.min(buttonBounds.top - 150, window.innerHeight * 0.65);
    const targetY = topLimit > 48
        ? 48 + Math.random() * (topLimit - 48)
        : Math.max(24, Math.min(48, buttonBounds.top - 150));
    const rocket = document.createElement("span");
    rocket.className = "rocket";
    rocket.style.left = `${targetX}%`;
    const travelDistance = window.innerHeight - targetY;
    const launch = rocket.animate([
        { transform: "translateY(0)", opacity: 1 },
        { transform: `translateY(-${travelDistance}px)`, opacity: 0 },
    ], {
        duration: 1150,
        easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
        fill: "forwards",
    });
    launch.onfinish = () => {
        rocket.remove();
        fireworks.append(createBurst(targetX, targetY));
        window.setTimeout(() => playSound(explosionSound), 300);
    };
    fireworks.append(rocket);
}
function startFallingStars() {
    for (let index = 0; index < 24; index += 1) {
        const star = document.createElement("span");
        star.className = "falling-star";
        star.textContent = "✦";
        const startsAtTop = Math.random() < 0.5;
        const startX = startsAtTop ? Math.random() * window.innerWidth * 0.75 : 0;
        const startY = startsAtTop ? 0 : Math.random() * window.innerHeight * 0.75;
        const horizontalDrift = startsAtTop
            ? (window.innerWidth - startX) * (0.55 + Math.random() * 0.35)
            : window.innerWidth * (0.65 + Math.random() * 0.3);
        const verticalDrift = startsAtTop
            ? window.innerHeight * (0.65 + Math.random() * 0.3)
            : (window.innerHeight - startY) * (0.55 + Math.random() * 0.35);
        const startColor = randomStarColor();
        const middleColor = randomStarColor();
        const endColor = randomStarColor();
        star.style.setProperty("--star-left", `${startX}px`);
        star.style.setProperty("--star-top", `${startY}px`);
        star.style.setProperty("--star-size", `${8 + Math.random() * 28}px`);
        star.style.setProperty("--star-color-start", startColor);
        fallingStars.append(star);
        star.animate([
            {
                transform: "translate3d(0, 0, 0) scale(0.65)",
                color: startColor,
                opacity: 0,
                offset: 0,
            },
            {
                transform: `translate3d(${horizontalDrift * 0.42}px, ${verticalDrift * 0.42}px, 0) scale(1.35)`,
                color: middleColor,
                opacity: 0.9,
                offset: 0.42,
            },
            {
                transform: `translate3d(${horizontalDrift * 0.76}px, ${verticalDrift * 0.76}px, 0) scale(0.8)`,
                color: endColor,
                opacity: 0.75,
                offset: 0.76,
            },
            {
                transform: `translate3d(${horizontalDrift}px, ${verticalDrift}px, 0) scale(1.1)`,
                color: startColor,
                opacity: 0,
                offset: 1,
            },
        ], {
            duration: 9000 + Math.random() * 7000,
            delay: Math.random() * 3000,
            iterations: Infinity,
            easing: "linear",
        });
    }
}
function startSurprise(imageList) {
    imagePaths = imageList;
    button.disabled = false;
    buttonLabel.textContent = "Haz aparecer una cohete";
    button.addEventListener("click", () => {
        if (count >= totalSparks)
            return;
        playSound(launchSound);
        launchFirework();
        count += 1;
        clickCount.textContent = String(count);
        if (count === totalSparks) {
            button.disabled = true;
            buttonLabel.textContent = "Mira el cielo...";
            birthdayTitle.textContent = "¡Feliz Cumpleaños!";
            birthdayTitle.classList.add("birthday-title");
            document.body.classList.add("birthday-revealed");
            startFallingStars();
        }
        else {
            buttonLabel.textContent = count === totalSparks - 1
                ? "Un cohete más..."
                : "¡Otro cohete!";
        }
    });
}
button.disabled = true;
loadImagePaths()
    .then(startSurprise)
    .catch((error) => {
    const message = error instanceof Error ? error.message : "Error desconocido.";
    hint.textContent = `No se pudieron cargar las fotos: ${message}`;
    buttonLabel.textContent = "No se pudieron cargar las fotos";
    console.error(error);
});
