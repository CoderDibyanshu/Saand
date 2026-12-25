(function () {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const chargeEl = document.getElementById("charge");

  const GROUND_Y = 224;
  const GRAVITY = 0.72;
  const BEST_KEY = "saand_best_score";

  let best = Number(localStorage.getItem(BEST_KEY) || "0");
  bestEl.textContent = String(best);

  let player, obstacles, particles, speed, score, spawnTimer, gameOver, chargeCooldown;

  function reset() {
    player = { x: 88, y: GROUND_Y - 40, w: 48, h: 40, vy: 0, charging: 0, onGround: true };
    obstacles = [];
    particles = [];
    speed = 5.6;
    score = 0;
    spawnTimer = 65;
    gameOver = false;
    chargeCooldown = 0;
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = String(Math.floor(score));
    bestEl.textContent = String(best);
    if (player.charging > 0) chargeEl.textContent = "CHARGING";
    else if (chargeCooldown > 0) chargeEl.textContent = `${Math.ceil(chargeCooldown / 60)}s`;
    else chargeEl.textContent = "READY";
  }

  function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 7,
        vy: (Math.random() - 0.8) * 6,
        life: 24 + Math.random() * 16,
        color,
      });
    }
  }

  function jump() {
    if (gameOver) { reset(); return; }
    if (player.onGround) {
      player.vy = -13.5;
      player.onGround = false;
      spawnParticles(player.x + 12, GROUND_Y, "#c7a17a", 6);
    }
  }

  function charge() {
    if (gameOver || chargeCooldown > 0) return;
    player.charging = 26;
    chargeCooldown = 180;
    spawnParticles(player.x, player.y + 20, "#f59e0b", 12);
  }

  function spawnObstacle() {
    const isHay = Math.random() < 0.5;
    const h = isHay ? 34 : 46;
    const w = isHay ? 34 : 26;
    obstacles.push({
      x: canvas.width + 20,
      y: GROUND_Y - h,
      w,
      h,
      kind: isHay ? "hay" : "barrier",
    });
  }

  function collides(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function step() {
    if (!gameOver) {
      score += 0.2;
      speed = Math.min(12.5, 5.6 + score / 160);
      if (chargeCooldown > 0) chargeCooldown -= 1;
      if (player.charging > 0) player.charging -= 1;

      player.vy += GRAVITY;
      player.y += player.vy;
      if (player.y >= GROUND_Y - player.h) {
        player.y = GROUND_Y - player.h;
        player.vy = 0;
        player.onGround = true;
      }

      spawnTimer -= 1;
      if (spawnTimer <= 0) {
        spawnObstacle();
        spawnTimer = Math.max(38, 88 - speed * 3.2) + Math.random() * 28;
      }

      const activeSpeed = player.charging > 0 ? speed * 1.45 : speed;
      obstacles.forEach((o) => { o.x -= activeSpeed; });

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        if (collides(player, o)) {
          if (o.kind === "hay" && player.charging > 0) {
            score += 25;
            spawnParticles(o.x + o.w / 2, o.y + o.h / 2, "#fbbf24", 16);
            obstacles.splice(i, 1);
            continue;
          }
          gameOver = true;
          const finalScore = Math.floor(score);
          if (finalScore > best) {
            best = finalScore;
            localStorage.setItem(BEST_KEY, String(best));
          }
          spawnParticles(player.x + 24, player.y + 20, "#ef4444", 18);
        }
      }

      obstacles = obstacles.filter((o) => o.x + o.w > -20);
      particles.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life -= 1; });
      particles = particles.filter((p) => p.life > 0);
      updateHud();
    }
    draw();
    requestAnimationFrame(step);
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Ground
    ctx.fillStyle = "#3f2a1a";
    ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(0, GROUND_Y, canvas.width, 3);

    // Player (Saand silhouette)
    ctx.fillStyle = player.charging > 0 ? "#f59e0b" : "#1c1917";
    ctx.fillRect(player.x, player.y + 8, player.w, player.h - 8);
    // Horns
    ctx.fillStyle = "#fde68a";
    ctx.fillRect(player.x + player.w - 6, player.y, 12, 6);
    ctx.fillRect(player.x + player.w - 10, player.y + 4, 6, 8);
    // Eye
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(player.x + player.w - 10, player.y + 16, 4, 4);

    // Obstacles
    obstacles.forEach((o) => {
      if (o.kind === "hay") {
        ctx.fillStyle = "#d97706";
        ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.strokeStyle = "#fde68a";
        ctx.strokeRect(o.x + 2, o.y + 2, o.w - 4, o.h - 4);
      } else {
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.fillStyle = "#fef2f2";
        ctx.fillRect(o.x + 3, o.y + 8, o.w - 6, 6);
        ctx.fillRect(o.x + 3, o.y + 22, o.w - 6, 6);
      }
    });

    // Particles
    particles.forEach((p) => {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 4, 4);
    });

    if (gameOver) {
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#f5ede2";
      ctx.font = "bold 28px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Game Over!", canvas.width / 2, 124);
      ctx.font = "16px system-ui, sans-serif";
      ctx.fillText(`Score: ${Math.floor(score)}  •  Press Space or R to restart`, canvas.width / 2, 156);
      ctx.textAlign = "left";
    }
  }

  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); jump(); }
    if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "ArrowRight") charge();
    if (e.code === "KeyR") reset();
  });

  document.getElementById("btn-jump").addEventListener("click", jump);
  document.getElementById("btn-dash").addEventListener("click", charge);
  document.getElementById("btn-restart").addEventListener("click", reset);

  reset();
  step();
})();
