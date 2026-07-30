(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('startBtn');
  const scoreVal = document.getElementById('scoreVal');
  const bestVal = document.getElementById('bestVal');
  const finalLine = document.getElementById('finalScoreLine');

  const LANES = 3;
  const roadMargin = 40;
  const roadW = W - roadMargin * 2;
  const laneW = roadW / LANES;

  let best = 0;

  function laneX(lane) {
    return roadMargin + laneW * lane + laneW / 2;
  }

  let state = 'menu'; // menu | playing | over
  let player, traffic, roadOffset, score, speed, spawnTimer;

  function resetGame() {
    player = { lane: 1, x: laneX(1), targetX: laneX(1), y: H - 120, w: 46, h: 78, tilt: 0 };
    traffic = [];
    roadOffset = 0;
    score = 0;
    speed = 4.2;
    spawnTimer = 0;
  }

  function spawnCar() {
    const lane = Math.floor(Math.random() * LANES);
    const palette = ['#00f0ff', '#ff2e9a', '#ffd23f', '#7CFF6B'];
    traffic.push({
      lane,
      x: laneX(lane),
      y: -140,
      w: 44,
      h: 74,
      color: palette[Math.floor(Math.random() * palette.length)]
    });
  }

  function rectsOverlap(a, b) {
    return (
      Math.abs(a.x - b.x) < ((a.w + b.w) / 2) * 0.78 &&
      Math.abs(a.y - b.y) < ((a.h + b.h) / 2) * 0.78
    );
  }

  function update() {
    player.x += (player.targetX - player.x) * 0.22;
    player.tilt = (player.targetX - player.x) * 0.02;

    speed += 0.0018;
    roadOffset = (roadOffset + speed * 2) % 80;
    score += speed * 0.045;

    spawnTimer -= 1;
    const spawnInterval = Math.max(35, 70 - speed * 4);
    if (spawnTimer <= 0) {
      spawnCar();
      spawnTimer = spawnInterval + Math.random() * 20;
    }

    for (const c of traffic) c.y += speed * 2.1;
    traffic = traffic.filter((c) => c.y < H + 150);

    for (const c of traffic) {
      if (rectsOverlap(player, c)) {
        endGame();
        return;
      }
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCar(x, y, w, h, body, windowColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = body;
    ctx.shadowColor = body;
    ctx.shadowBlur = 14;
    roundRect(-w / 2, -h / 2, w, h, 10);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = windowColor;
    roundRect(-w / 2 + 7, -h / 2 + 10, w - 14, h * 0.32, 5);
    ctx.fill();
    ctx.restore();
  }

  function drawRoad() {
    ctx.fillStyle = '#150a28';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0d0620';
    ctx.fillRect(0, 0, roadMargin, H);
    ctx.fillRect(W - roadMargin, 0, roadMargin, H);

    ctx.strokeStyle = '#ff2e9a';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ff2e9a';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(roadMargin, 0);
    ctx.lineTo(roadMargin, H);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W - roadMargin, 0);
    ctx.lineTo(W - roadMargin, H);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = 'rgba(0,240,255,0.55)';
    ctx.lineWidth = 4;
    ctx.setLineDash([28, 26]);
    for (let i = 1; i < LANES; i++) {
      const x = roadMargin + laneW * i;
      ctx.beginPath();
      ctx.lineDashOffset = -roadOffset;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  function draw() {
    drawRoad();
    for (const c of traffic) drawCar(c.x, c.y, c.w, c.h, c.color, 'rgba(10,1,24,0.85)');

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.tilt);
    ctx.translate(-player.x, -player.y);
    drawCar(player.x, player.y, player.w, player.h, '#00f0ff', 'rgba(10,1,24,0.9)');
    ctx.restore();
  }

  let rafId;
  function loop() {
    if (state !== 'playing') return;
    update();
    draw();
    scoreVal.textContent = Math.floor(score);
    rafId = requestAnimationFrame(loop);
  }

  function startGame() {
    resetGame();
    state = 'playing';
    overlay.style.display = 'none';
    finalLine.style.display = 'none';
    loop();
  }

  function endGame() {
    state = 'over';
    cancelAnimationFrame(rafId);
    const finalScore = Math.floor(score);
    if (finalScore > best) {
      best = finalScore;
      bestVal.textContent = best;
    }
    finalLine.style.display = 'block';
    finalLine.textContent = 'JARAK TEMPUH: ' + finalScore + ' m';
    document.querySelector('#overlay h1').textContent = 'TABRAKAN!';
    document.querySelector('#overlay p').textContent = 'Coba lagi dan pecahkan rekormu.';
    startBtn.textContent = 'ULANGI ▸';
    overlay.style.display = 'flex';
  }

  function moveLane(dir) {
    if (state !== 'playing') return;
    player.lane = Math.max(0, Math.min(LANES - 1, player.lane + dir));
    player.targetX = laneX(player.lane);
  }

  startBtn.addEventListener('click', startGame);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') moveLane(-1);
    if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') moveLane(1);
    if (e.key === 'Enter' && state !== 'playing') startGame();
  });

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    if (relX < rect.width / 2) moveLane(-1);
    else moveLane(1);
  });

  resetGame();
  draw();
})();