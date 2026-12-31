
const canvas = document.getElementById("fireworks");
const ctx = canvas.getContext("2d");

const countdown = document.getElementById("countdown");
const autoBtn = document.getElementById("autoBtn");
const soundBtn = document.getElementById("soundBtn");
const clearBtn = document.getElementById("clearBtn");
const specialBtn = document.getElementById("specialBtn");
const colorMode = document.getElementById("colorMode");
const customColor = document.getElementById("customColor");
const pickerArea = document.getElementById("pickerArea");
const collapseBtn = document.getElementById("collapseBtn");
const controls = document.getElementById("controls");
const arrow = document.getElementById("arrow");

let width = 0;
let height = 0;
let dpr = 1;

let rockets = [];
let particles = [];
let textParticles = [];

let autoLaunch = false;
let soundEnabled = false;
let autoTimer = 0;
let lastTime = 0;
let specialPlayed = false;

const GRAVITY = 0.045;
const FRICTION = 0.985;

const random = (min, max) =>
    Math.random() * (max - min) + min;

const randomItem = arr =>
    arr[Math.floor(Math.random() * arr.length)];

function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    canvas.style.width = width + "px";
    canvas.style.height = height + "px";

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// ----------------------------------
// COLORS
// ----------------------------------

function getColor() {
    const mode = colorMode.value;

    if (mode === "gold") {
        return randomItem([
            "#FFD700",
            "#FFF4C2",
            "#FFAA00",
            "#FFFFFF"
        ]);
    }

    if (mode === "neon") {
        return randomItem([
            "#00FFFF",
            "#FF00FF",
            "#39FF14",
            "#FF3366",
            "#8A2BE2"
        ]);
    }

    if (mode === "single") {
        return customColor.value;
    }

    return randomItem([
        "#FF3333",
        "#00FFFF",
        "#FFD700",
        "#FF00FF",
        "#FFFFFF",
        "#39FF14",
        "#FF8800",
        "#7B61FF"
    ]);
}

colorMode.addEventListener("change", () => {
    pickerArea.classList.toggle(
        "visible",
        colorMode.value === "single"
    );
});

// ----------------------------------
// SOUND USING WEB AUDIO API
// ----------------------------------

let audioContext = null;

function playSound(frequency, duration, volume) {
    if (!soundEnabled) return;

    try {
        if (!audioContext) {
            audioContext = new (
                window.AudioContext ||
                window.webkitAudioContext
            )();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(
            frequency,
            audioContext.currentTime
        );

        oscillator.frequency.exponentialRampToValueAtTime(
            70,
            audioContext.currentTime + duration
        );

        gain.gain.setValueAtTime(
            volume,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);

    } catch (error) {
        console.log("Audio unavailable:", error);
    }
}

soundBtn.addEventListener("click", async () => {
    soundEnabled = !soundEnabled;

    if (soundEnabled) {
        if (!audioContext) {
            audioContext = new (
                window.AudioContext ||
                window.webkitAudioContext
            )();
        }

        await audioContext.resume();
    }

    soundBtn.textContent = soundEnabled
        ? "🔊 Sound: ON"
        : "🔇 Sound: OFF";
});

// ----------------------------------
// FIREWORK LAUNCH
// ----------------------------------

function launchFirework(targetX, targetY) {
    const startX = random(
        width * 0.15,
        width * 0.85
    );

    const startY = height + 10;

    rockets.push({
        x: startX,
        y: startY,
        targetX,
        targetY,
        vx: (targetX - startX) * 0.018,
        vy: -random(7, 10),
        color: getColor(),
        trail: []
    });

    playSound(350, 0.4, 0.06);
}

// ----------------------------------
// FIREWORK EXPLOSION
// ----------------------------------

function explode(x, y, color) {
    const shape = randomItem([
        "burst",
        "ring",
        "glitter"
    ]);

    const count = shape === "glitter" ? 65 : 95;

    const baseColor = color || getColor();

    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;

        let speed = random(1.5, 5);

        if (shape === "ring") {
            speed = 3.8;
        }

        if (shape === "glitter") {
            speed = random(0.8, 5.5);
        }

        particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: shape === "glitter"
                ? randomItem([
                    baseColor,
                    "#FFFFFF",
                    "#FFD700"
                ])
                : baseColor,
            life: random(55, 105),
            maxLife: 105,
            size: random(1, 3),
            gravity: GRAVITY,
            friction: FRICTION,
            sparkle: shape === "glitter"
        });
    }

    playSound(100 + random(30, 100), 0.65, 0.12);
}

// ----------------------------------
// SKYLINE
// ----------------------------------

let buildings = [];

function createSkyline() {
    buildings = [];

    let x = 0;

    while (x < width) {
        const w = random(35, 75);
        const h = random(height * 0.07, height * 0.19);

        buildings.push({
            x,
            w,
            h,
            windows: Array.from(
                { length: Math.floor(w / 9) * 4 },
                () => Math.random() > 0.35
            )
        });

        x += w + 2;
    }
}

function drawSkyline() {
    const ground = height;

    buildings.forEach(building => {
        const y = ground - building.h;

        ctx.fillStyle = "#050917";
        ctx.fillRect(
            building.x,
            y,
            building.w,
            building.h
        );

        ctx.fillStyle = "#101c32";

        for (let wx = 7; wx < building.w - 5; wx += 11) {
            for (let wy = 10; wy < building.h - 5; wy += 13) {
                if (Math.random() > 0.998) continue;

                const index =
                    Math.floor(wx / 11) *
                    Math.ceil(building.h / 13) +
                    Math.floor(wy / 13);

                if (building.windows[index]) {
                    ctx.fillStyle = "rgba(255, 210, 100, 0.45)";
                } else {
                    ctx.fillStyle = "#101c32";
                }

                ctx.fillRect(
                    building.x + wx,
                    y + wy,
                    3,
                    4
                );
            }
        }
    });

    ctx.fillStyle = "#030615";
    ctx.fillRect(0, ground - 2, width, 5);
}

createSkyline();

window.addEventListener("resize", createSkyline);

// ----------------------------------
// PARTICLE-BASED NEW YEAR MESSAGE
// ----------------------------------

function launchNewYearMessage() {
    const offscreen = document.createElement("canvas");
    const octx = offscreen.getContext("2d");

    const text = "HAPPY NEW YEAR 2027!";

    const fontSize = Math.min(
        65,
        Math.max(24, width / 11)
    );

    offscreen.width = 1000;
    offscreen.height = 180;

    octx.font = `bold ${fontSize}px Arial`;
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    octx.fillStyle = "white";

    octx.fillText(
        text,
        offscreen.width / 2,
        offscreen.height / 2
    );

    const imageData = octx.getImageData(
        0, 0,
        offscreen.width,
        offscreen.height
    );

    const scale = Math.min(
        (width * 0.92) / offscreen.width,
        1
    );

    const startX = (width - offscreen.width * scale) / 2;
    const startY = height * 0.48 - offscreen.height * scale / 2;

    for (let y = 0; y < offscreen.height; y += 5) {
        for (let x = 0; x < offscreen.width; x += 5) {
            const index = (y * offscreen.width + x) * 4;

            if (imageData.data[index + 3] > 128) {
                const tx = startX + x * scale;
                const ty = startY + y * scale;

                textParticles.push({
                    x: tx + random(-width * 0.2, width * 0.2),
                    y: height + random(0, 100),
                    tx,
                    ty,
                    color: randomItem([
                        "#FFD700",
                        "#FFFFFF",
                        "#00FFFF"
                    ]),
                    age: 0,
                    duration: random(130, 190),
                    size: random(1.5, 2.5)
                });
            }
        }
    }

    // Add extra fireworks around the message.
    for (let i = 0; i < 6; i++) {
        setTimeout(() => {
            explode(
                random(width * 0.12, width * 0.88),
                random(height * 0.15, height * 0.65),
                getColor()
            );
        }, i * 350);
    }

    specialPlayed = true;
}

// ----------------------------------
// CANVAS INTERACTION
// ----------------------------------

canvas.addEventListener("pointerdown", event => {
    launchFirework(
        event.clientX,
        event.clientY
    );
});

// ----------------------------------
// AUTO LAUNCH
// ----------------------------------

autoBtn.addEventListener("click", () => {
    autoLaunch = !autoLaunch;

    autoBtn.textContent = autoLaunch
        ? "⏸ Auto Launch: ON"
        : "▶ Auto Launch: OFF";
});

specialBtn.addEventListener("click", () => {
    launchNewYearMessage();
});

clearBtn.addEventListener("click", () => {
    rockets = [];
    particles = [];
    textParticles = [];
});

// ----------------------------------
// COLLAPSIBLE TOOLBAR
// ----------------------------------

collapseBtn.addEventListener("click", () => {
    controls.classList.toggle("closed");

    arrow.textContent = controls.classList.contains("closed")
        ? "▲"
        : "▼";
});

// ----------------------------------
// COUNTDOWN TO JANUARY 1, 2027
// ----------------------------------

const newYear = new Date(2027, 0, 1, 0, 0, 0);

function updateCountdown() {
    const now = new Date();
    const difference = newYear.getTime() - now.getTime();

    if (difference <= 0) {
        countdown.innerHTML = `
            <span>HAPPY</span>
            <span>NEW</span>
            <span>YEAR</span>
        `;

        if (!specialPlayed) {
            launchNewYearMessage();
        }

        return;
    }

    const days = Math.floor(
        difference / (1000 * 60 * 60 * 24)
    );

    const hours = Math.floor(
        (difference / (1000 * 60 * 60)) % 24
    );

    const minutes = Math.floor(
        (difference / (1000 * 60)) % 60
    );

    const seconds = Math.floor(
        (difference / 1000) % 60
    );

    countdown.innerHTML = `
        <span>${String(days).padStart(2, "0")}
            <small>Days</small>
        </span>
        <span>${String(hours).padStart(2, "0")}
            <small>Hours</small>
        </span>
        <span>${String(minutes).padStart(2, "0")}
            <small>Minutes</small>
        </span>
        <span>${String(seconds).padStart(2, "0")}
            <small>Seconds</small>
        </span>
    `;
}

setInterval(updateCountdown, 1000);
updateCountdown();

// ----------------------------------
// MAIN ANIMATION LOOP
// ----------------------------------

function animate(time) {
    const delta = lastTime
        ? Math.min((time - lastTime) / 16.67, 2)
        : 1;

    lastTime = time;

    ctx.clearRect(0, 0, width, height);

    // Auto launch timer
    if (autoLaunch) {
        autoTimer += delta;

        if (autoTimer > 24) {
            launchFirework(
                random(width * 0.1, width * 0.9),
                random(height * 0.15, height * 0.65)
            );

            autoTimer = 0;
        }
    }

    // Update rockets
    rockets.forEach((rocket, index) => {
        rocket.trail.push({
            x: rocket.x,
            y: rocket.y
        });

        if (rocket.trail.length > 8) {
            rocket.trail.shift();
        }

        rocket.x += rocket.vx * delta;
        rocket.y += rocket.vy * delta;

        rocket.vy += 0.035 * delta;

        ctx.beginPath();
        ctx.strokeStyle = rocket.color;
        ctx.lineWidth = 2;
        ctx.moveTo(rocket.x, rocket.y);

        rocket.trail.forEach(point => {
            ctx.lineTo(point.x, point.y);
        });

        ctx.stroke();

        ctx.beginPath();
        ctx.fillStyle = "#FFFFFF";
        ctx.arc(rocket.x, rocket.y, 2, 0, Math.PI * 2);
        ctx.fill();

        if (
            rocket.y <= rocket.targetY ||
            rocket.vy >= 0
        ) {
            explode(
                rocket.x,
                rocket.y,
                rocket.color
            );

            rockets.splice(index, 1);
        }
    });

    // Update explosion particles
    particles.forEach((particle, index) => {
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;

        particle.vx *= Math.pow(particle.friction, delta);
        particle.vy *= Math.pow(particle.friction, delta);

        particle.vy += particle.gravity * delta;
        particle.life -= delta;

        const alpha = Math.max(
            0,
            particle.life / particle.maxLife
        );

        ctx.globalAlpha = alpha;

        ctx.fillStyle = particle.color;

        if (
            particle.sparkle &&
            Math.random() > 0.5
        ) {
            ctx.fillStyle = "#FFFFFF";
        }

        ctx.beginPath();

        ctx.arc(
            particle.x,
            particle.y,
            particle.size,
            0,
            Math.PI * 2
        );

        ctx.fill();

        if (particle.life <= 0) {
            particles.splice(index, 1);
        }
    });

    ctx.globalAlpha = 1;

    // Update New Year text particles
    textParticles.forEach((particle, index) => {
        particle.age += delta;

        const progress = Math.min(
            particle.age / 45,
            1
        );

        particle.x +=
            (particle.tx - particle.x) * 0.12 * delta;

        particle.y +=
            (particle.ty - particle.y) * 0.12 * delta;

        const fade = particle.age > 100
            ? Math.max(
                0,
                1 - (particle.age - 100) /
                (particle.duration - 100)
            )
            : 1;

        ctx.globalAlpha = fade;

        ctx.shadowBlur = 10;
        ctx.shadowColor = particle.color;
        ctx.fillStyle = particle.color;

        ctx.beginPath();
        ctx.arc(
            particle.x,
            particle.y,
            particle.size,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.shadowBlur = 0;

        if (particle.age >= particle.duration) {
            textParticles.splice(index, 1);
        }
    });

    ctx.globalAlpha = 1;

    // Draw city skyline last
    drawSkyline();

    requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
