/**
 * ============================================================================
 * [파일 4/5] renderer.js (주석 문법 오류 수정본)
 * 역할: 캔버스 초기화, 힙망이·동료·몬스터·무기 2D 그래픽 모델링, 프롤로그 4컷만화, 아지트/모달/상하단 UI 렌더링
 * ============================================================================
 */
/**
 * ============================================================================
 * 7. RESPONSIVE CANVAS SETUP, JINAN STAGE & AGITE SCENE RENDERERS & MAIN LOOP
 * ============================================================================
 */
const battleCanvas = document.getElementById('battleCanvas');
const bCtx = battleCanvas.getContext('2d');
const lobbyCanvas = document.getElementById('lobbyCanvas');
const lCtx = lobbyCanvas.getContext('2d');
const introCanvas = document.getElementById('introCanvas');
const iCtx = introCanvas.getContext('2d');

// ==================== 🎬 INTRO COMIC & TITLE POSTER CONTROLS + ARTWORK ====================
function syncIntroUI() {
  const screen = document.getElementById('introScreen');
  const badge = document.getElementById('introStepBadge');
  const skipBtn = document.getElementById('introSkipBtn');
  const capBox = document.getElementById('introCaptionBox');
  const capTag = document.getElementById('introCaptionTag');
  const capText = document.getElementById('introCaptionText');
  const dotsEl = document.getElementById('introDotsText');
  const titleOv = document.getElementById('introTitleOverlay');
  if (!screen) return;

  if (!introActive) {
    screen.classList.add('hidden');
    screen.classList.remove('flex');
    return;
  }

  screen.classList.remove('hidden');
  screen.classList.add('flex');

  if (introStep < 4) {
    const cut = INTRO_CUTS[introStep];
    if (badge) badge.textContent = `🎬 프롤로그 ${introStep + 1} / 4`;
    if (skipBtn) skipBtn.classList.remove('hidden');
    if (capBox) capBox.classList.remove('hidden');
    if (titleOv) {
      titleOv.classList.add('hidden');
      titleOv.classList.remove('flex');
    }
    if (capTag) capTag.textContent = cut.tag;
    if (capText) capText.textContent = cut.text;
    if (dotsEl) {
      dotsEl.textContent = [0, 1, 2, 3].map(idx => (idx === introStep ? '●' : '○')).join(' ');
    }
  } else {
    if (badge) badge.textContent = '🐴 진안군 감성 방치형 RPG';
    if (skipBtn) skipBtn.classList.add('hidden');
    if (capBox) capBox.classList.add('hidden');
    if (titleOv) {
      titleOv.classList.remove('hidden');
      titleOv.classList.add('flex');
    }
  }
}

function triggerIntroSkillShowcase() {
  // #2: 프롤로그 -> 타이틀/아지트 진입 시 샤베트슬랑이 & 당근 메테오 이펙트 쇼케이스!
  if (typeof sherbetPuddles !== 'undefined' && typeof shockwaves !== 'undefined' && typeof particles !== 'undefined') {
    sherbetPuddles.push({
      x: 230,
      y: 162,
      rx: 88,
      ry: 16,
      life: 5.0,
      maxLife: 5.0,
      anim: 0
    });
    shockwaves.push({
      x: 230,
      y: 162,
      r: 18,
      maxR: 155,
      life: 0.45,
      maxLife: 0.45
    });
    const colors = ['#22d3ee', '#f472b6', '#ff7b00', '#fde047', '#6ee7b7'];
    for (let k = 0; k < 28; k++) {
      const ang = (k / 28) * Math.PI * 2;
      const spd = 65 + Math.random() * 165;
      particles.push({
        x: 230,
        y: 155,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        color: colors[k % colors.length],
        size: 4.5 + Math.random() * 4,
        life: 0.65
      });
    }
  }
  for (let i = 0; i < 16; i++) {
    agiteParticles.push({
      x: 225 + (Math.random() - 0.5) * 36,
      y: 148,
      vx: (Math.random() - 0.5) * 140,
      vy: -60 - Math.random() * 95,
      color: i % 2 === 0 ? '#22d3ee' : '#fde047',
      life: 0.85
    });
  }
}

function applyFirstWelcomeBonusIfNeeded() {
  // #3: 첫 접속 옥탑방 웰컴 보너스
  if (welcomeBonusClaimed) return;
  welcomeBonusClaimed = true;
  gold += 150;
  if (WEAPONS && WEAPONS.carrotBasic) {
    WEAPONS.carrotBasic.unlocked = true;
    WEAPONS.carrotBasic.count = Math.max(1, WEAPONS.carrotBasic.count) + 1;
  }
  agiteJump = 1.0;
  setRandomSpeech('"월세 독촉 대신 웰컴 당근 +150G 도착!! 오늘부터 인생역전 시작이다~ 🥕✨"');
  showToast('🎁 옥탑방 웰컴 보너스! 💰+150G & 생당근 +1개 지급!');
  updateUI();
  renderAgiteTab(true);
}

function handleIntroTap() {
  ensureAudio();
  if (introStep < 4) {
    introStep++;
    if (bgmEnabled && !openingBgmTimer) {
      startOpeningTune(false);
    }
    playTone(480 + introStep * 70, 0.09, 'triangle', 0.055);
    if (introStep === 4) {
      introComicSeen = true;
      saveGameData(false);
      playTone(659.3, 0.16, 'triangle', 0.065);
    }
    syncIntroUI();
  } else {
    // Enter the Game from Main Title Poster -> fade out 20s opening tune, start main BGM & trigger #2 + #3!
    stopOpeningTune();
    introActive = false;
    introComicSeen = true;
    playTone(523.2, 0.1, 'triangle', 0.07);
    setTimeout(() => playTone(659.3, 0.1, 'triangle', 0.07), 90);
    setTimeout(() => playTone(784.0, 0.22, 'triangle', 0.08), 180);
    if (bgmEnabled) startBgmLoop();
    syncIntroUI();
    resizeCanvases();
    triggerIntroSkillShowcase();
    applyFirstWelcomeBonusIfNeeded();
    saveGameData(false);
  }
}

function skipToIntroTitle() {
  ensureAudio();
  introComicSeen = true;
  introStep = 4;
  if (bgmEnabled && !openingBgmTimer) {
    startOpeningTune(false);
  }
  playTone(587.3, 0.12, 'triangle', 0.06);
  syncIntroUI();
  saveGameData(false);
}

function replayIntroComic() {
  ensureAudio();
  introActive = true;
  introStep = 0;
  if (bgmEnabled) {
    startOpeningTune(true);
  }
  playTone(440, 0.1, 'triangle', 0.06);
  syncIntroUI();
  resizeCanvases();
}

function drawIntroScene(ctx, step, t) {
  // Logical 460 x 720 Portrait Poster / Comic Frame
  const W = 460;
  const H = 720;
  ctx.clearRect(0, 0, W, H);

  if (step === 0) {
    // ==================== CUT 1: 서울 오디션 낙방 & 밀린 월세 독촉장 (애환의 시작) ====================
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.6, '#1e293b');
    sky.addColorStop(1, '#334155');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Cold City Apartment Blocks & Neon Signs
    const bldgs = [
      [20, 170, 85, 390], [115, 130, 95, 430], [225, 195, 80, 365], [318, 145, 120, 415]
    ];
    bldgs.forEach(([bx, by, bw, bh], idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#111827' : '#1f2937';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
      for (let wy = by + 20; wy < by + bh - 60; wy += 32) {
        ctx.fillRect(bx + 14, wy, 16, 14);
        ctx.fillRect(bx + bw - 32, wy, 16, 14);
      }
    });

    // Falling Rain Lines (김봉식풍 짠내 나는 빗줄기)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    for (let r = 0; r < 28; r++) {
      const rx = ((r * 37 - t * 90) % W + W) % W;
      const ry = ((r * 59 + t * 280) % 520);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 22);
      ctx.stroke();
    }

    // Wet Asphalt Street
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 470, W, H - 470);

    // Sad Slumped Hipmangi under Streetlamp with Bundle
    ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
    ctx.beginPath();
    ctx.moveTo(230, 90);
    ctx.lineTo(105, 510);
    ctx.lineTo(355, 510);
    ctx.closePath();
    ctx.fill();

    drawHipmangi(ctx, 230, 405, t * 0.4, 2.85, true, 'default');

    // Comedic Tear Drops
    ctx.fillStyle = '#38bdf8';
    const tearY = (t * 45) % 26;
    ctx.beginPath();
    ctx.arc(212, 326 + tearY, 4.5, 0, Math.PI * 2);
    ctx.arc(252, 326 + tearY, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Floating "불합격" & "월세 독촉장" Papers!
    const papers = [
      { x: 108, y: 235 + Math.sin(t * 2.5) * 8, rot: -0.22, title: '오디션 불합격', sub: '"당나귀가 무슨 힙합?"', bg: '#fee2e2', tc: '#b91c1c' },
      { x: 348, y: 265 + Math.cos(t * 2.3) * 8, rot: 0.18, title: '⚠️ 월세 독촉장', sub: '보증금 차감 직전!!', bg: '#fef3c7', tc: '#92400e' }
    ];
    papers.forEach(p => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.bg;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-64, -34, 128, 68, 8);
      ctx.fill();
      ctx.stroke();
      ctx.font = '900 13px "Noto Sans KR", sans-serif';
      ctx.fillStyle = p.tc;
      ctx.textAlign = 'center';
      ctx.fillText(p.title, 0, -6);
      ctx.font = '700 10px "Noto Sans KR", sans-serif';
      ctx.fillStyle = '#334155';
      ctx.fillText(p.sub, 0, 15);
      ctx.restore();
    });
  } else if (step === 1) {
    // ==================== CUT 2: 진안 마이산 달빛 아래 작은 옥탑방 정착 ====================
    const sky = ctx.createLinearGradient(0, 0, 0, 440);
    sky.addColorStop(0, '#091128');
    sky.addColorStop(0.65, '#1b2848');
    sky.addColorStop(1, '#3b4d6b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Big Warm Harvest Moon & Iconic Maisan Twin Peaks
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(345, 145, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#142038';
    ctx.beginPath();
    ctx.moveTo(40, 390);
    ctx.quadraticCurveTo(110, 175, 165, 170);
    ctx.quadraticCurveTo(212, 175, 240, 390);
    ctx.moveTo(215, 390);
    ctx.quadraticCurveTo(265, 185, 315, 180);
    ctx.quadraticCurveTo(368, 190, 415, 390);
    ctx.closePath();
    ctx.fill();

    // Humble Rooftop Parapet & Wooden Floor
    ctx.fillStyle = '#293548';
    ctx.fillRect(0, 385, W, 32);
    ctx.fillStyle = '#4a3525';
    ctx.fillRect(0, 415, W, H - 415);

    // Road Sign: "전북 진안군 옥탑방 월세 5만원"
    ctx.save();
    ctx.translate(96, 352);
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-68, -24, 136, 44, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('📍 전북 진안군 도착', 0, -4);
    ctx.font = '700 10px "Noto Sans KR", sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('마이산 뷰 옥탑방 캠프', 0, 12);
    ctx.restore();

    // Small Campfire & Hipmangi Munching an Organic Carrot with Fire in His Eyes!
    ctx.fillStyle = 'rgba(251, 146, 60, 0.25)';
    ctx.beginPath();
    ctx.arc(315, 450, 58 + Math.sin(t * 10) * 5, 0, Math.PI * 2);
    ctx.fill();

    drawHipmangi(ctx, 215, 425, t, 2.75, true, 'default');
    drawWeaponModel(ctx, 'carrotBasic', 282, 410, 2.4, -0.5);
  } else if (step === 2) {
    // ==================== CUT 3: 마이산 탑사 황금빛 기둥 & 수호 정령 각성 ====================
    const sky = ctx.createRadialGradient(230, 250, 20, 230, 280, 460);
    sky.addColorStop(0, '#fef08a');
    sky.addColorStop(0.35, '#f59e0b');
    sky.addColorStop(0.7, '#312e81');
    sky.addColorStop(1, '#090d16');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Dramatic Anime Speed/Light Rays from Center
    ctx.save();
    ctx.translate(230, 265);
    ctx.rotate(t * 0.25);
    for (let i = 0; i < 16; i++) {
      ctx.rotate((Math.PI * 2) / 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-22, -460);
      ctx.lineTo(22, -460);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Tapsa Mystical Stone Pagoda Silhouettes Left & Right
    [68, 392].forEach(px => {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(px - 34, 520);
      ctx.lineTo(px, 250);
      ctx.lineTo(px + 34, 520);
      ctx.closePath();
      ctx.fill();
    });

    // Legendary Carrot Mic & Sword Floating in Sacred Beam
    drawWeaponModel(ctx, 'carrotMic', 230, 205 + Math.sin(t * 5) * 8, 3.1, Math.sin(t * 3) * 0.15);

    // Jinan Guardian Spirits Surrounding Hipmangi!
    drawCompanion(ctx, 'hyobi', 112, 315, t, 2.3);
    drawCompanion(ctx, 'bangul', 348, 295, t, 2.3);
    drawCompanion(ctx, 'tabi', 120, 440, t, 2.2);
    drawCompanion(ctx, 'buru', 344, 430, t, 2.2);
    drawHipmangi(ctx, 230, 415, t * 1.4, 2.65, true, 'goldHipHop');
  } else if (step === 3) {
    // ==================== CUT 4: 옥탑방에서 용담호 펜트하우스까지 출정 선언! ====================
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#4c1d95');
    sky.addColorStop(0.45, '#db2777');
    sky.addColorStop(0.8, '#fb923c');
    sky.addColorStop(1, '#fde047');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Dream Penthouse Silhouette Shining in Top Sky Vision Bubble
    ctx.save();
    ctx.translate(230, 165);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-155, -68, 310, 118, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 14px "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏙️ 최종 목표: 용담호 골든 펜트하우스!', 0, -34);
    ctx.font = '800 12px "Noto Sans KR", sans-serif';
    ctx.fillStyle = '#67e8f9';
    ctx.fillText('⛺옥탑방 ➔ 🏕️글램핑 ➔ 🏯한옥별장 ➔ ♨️풀빌라 ➔ 🏙️펜트하우스', 0, 2);
    ctx.fillStyle = '#fde68a';
    ctx.fillText('💰 당근 알바 + 🧧 천년 홍삼골렘 토벌 + 🔨 신화 무기 합성!', 0, 28);
    ctx.restore();

    // Ground & Charging Hero Hipmangi in Battle Pose!
    ctx.fillStyle = '#1b4332';
    ctx.fillRect(0, 455, W, H - 455);
    ctx.fillStyle = '#40916c';
    ctx.fillRect(0, 455, W, 10);

    drawHipmangi(ctx, 165, 420, t * 1.5, 3.0, false, equippedCostume);
    drawSherbetSlangiBall(ctx, 335, 325 + Math.sin(t * 6) * 10, 36, t);
  } else {
    // ==================== STEP 4: MAIN TITLE SPLASH POSTER (김봉식풍 대문 일러스트) ====================
    const sky = ctx.createLinearGradient(0, 0, 0, 500);
    sky.addColorStop(0, '#090d1a');
    sky.addColorStop(0.45, '#1e1b4b');
    sky.addColorStop(0.82, '#be185d');
    sky.addColorStop(1, '#f59e0b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Twinkling Stars in Upper Night Sky
    for (let s = 0; s < 24; s++) {
      const sx = (s * 67 + 23) % W;
      const sy = (s * 39 + 18) % 250;
      const a = 0.35 + 0.6 * Math.abs(Math.sin(t * 2.4 + s));
      ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (s % 3) * 0.8 + 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Giant Glowing Sunset Sun & Maisan Twin Peaks Behind Heroes
    ctx.fillStyle = 'rgba(254, 240, 138, 0.88)';
    ctx.beginPath();
    ctx.arc(230, 335, 86, 0, Math.PI * 2);
    ctx.fill();

    // Boss Silhouettes Looming Behind Maisan (천년 홍삼 골렘 & 거대사자왕)
    ctx.save();
    ctx.globalAlpha = 0.34;
    drawMonster(ctx, { type: 'ginsengGolem', isBoss: true, x: 118, y: 345, scale: 2.3, anim: t, hp: 100, maxHp: 100 });
    drawMonster(ctx, { type: 'lion', isBoss: true, x: 358, y: 350, scale: 2.3, anim: t, hp: 100, maxHp: 100 });
    ctx.restore();

    // Maisan Twin Peaks Silhouette + Tapsa Stone Pagodas
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(0, 465);
    ctx.lineTo(65, 390);
    ctx.quadraticCurveTo(135, 260, 188, 256);
    ctx.quadraticCurveTo(222, 262, 240, 395);
    ctx.quadraticCurveTo(268, 266, 308, 262);
    ctx.quadraticCurveTo(356, 272, 405, 395);
    ctx.lineTo(460, 465);
    ctx.closePath();
    ctx.fill();

    // Rooftop Wooden Deck Stage + Warm String Lights Across Top!
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.quadraticCurveTo(230, 92, 460, 52);
    ctx.stroke();
    for (let b = 1; b <= 8; b++) {
      const bx = b * 51;
      const p = bx / 460;
      const by = (1 - p) * (1 - p) * 56 + 2 * (1 - p) * p * 92 + p * p * 52;
      ctx.fillStyle = b % 2 === 0 ? '#fde047' : '#fb923c';
      ctx.beginPath();
      ctx.arc(bx, by + 4, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Foreground Rooftop Camp Stage
    ctx.fillStyle = '#283347';
    ctx.fillRect(0, 455, W, 24);
    ctx.fillStyle = '#4a3525';
    ctx.fillRect(0, 476, W, H - 476);
    ctx.fillStyle = '#6c4d36';
    ctx.fillRect(0, 476, W, 7);

    // Heroic Cast Lineup: Hipmangi Center + Jinan Spirits!
    drawCompanion(ctx, 'hyobi', 92, 515, t, 1.85);
    drawCompanion(ctx, 'bangul', 132, 430, t, 1.75);
    drawCompanion(ctx, 'buru', 332, 425, t, 1.8);
    drawCompanion(ctx, 'tabi', 372, 518, t, 1.85);

    const heroBounce = Math.sin(t * 4.5) * 4;
    drawHipmangi(ctx, 230, 505 + heroBounce, t, 3.05, true, equippedCostume);

    // ==================== EMBLEMATIC GAME TITLE LOGO BOARD ====================
    ctx.save();
    ctx.translate(230, 158);

    // Wooden / Gold-Trimmed Signboard Backing
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-188, -64, 376, 126, 24);
    ctx.fill();
    ctx.stroke();

    // Top Ribbon Subtitle
    ctx.fillStyle = '#e11d48';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-128, -80, 256, 30, 999);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '900 12px "Noto Sans KR", sans-serif';
    ctx.fillStyle = '#fffbeb';
    ctx.fillText('⛰️ 진안 옥탑방 인생역전 방치형 RPG', 0, -60);

    // Big 3D Extruded Title Text: "힙망이의 대모험"
    ctx.font = '900 40px "Noto Sans KR", sans-serif';
    ctx.fillStyle = '#451a03';
    ctx.fillText('힙망이의 대모험', 0, 8);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#78290f';
    ctx.strokeText('힙망이의 대모험', 0, 3);

    const titleGrad = ctx.createLinearGradient(0, -34, 0, 12);
    titleGrad.addColorStop(0, '#fef08a');
    titleGrad.addColorStop(0.55, '#fbbf24');
    titleGrad.addColorStop(1, '#f97316');
    ctx.fillStyle = titleGrad;
    ctx.fillText('힙망이의 대모험', 0, 3);

    // Bottom Witty Catchphrase
    ctx.font = '800 12.5px "Noto Sans KR", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('"오늘도 당근값 벌러 출근합니다... 히이잉~♪"', 0, 38);

    ctx.restore();
  }
}

function drawJinanBattleBackground(ctx, stg, scrollX, isRaid, t) {
  if (isRaid) {
    // 🧧 진안 특산물 비경: 천년 홍삼 성소
    const sky = ctx.createLinearGradient(0, 0, 0, 180);
    sky.addColorStop(0, '#2b0712');
    sky.addColorStop(0.6, '#691426');
    sky.addColorStop(1, '#d97706');
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, LOGICAL_WIDTH + 40, 200);

    // Glowing Golden Ginseng Energy Pillars
    for (let i = 0; i < 5; i++) {
      const px = ((i * 115 - scrollX * 0.4) % (LOGICAL_WIDTH + 100) + (LOGICAL_WIDTH + 100)) % (LOGICAL_WIDTH + 100) - 50;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.fillRect(px, 20, 22, 155);
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.moveTo(px - 18, 175);
      ctx.lineTo(px + 11, 95);
      ctx.lineTo(px + 40, 175);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#3f131b';
    ctx.fillRect(-20, 172, LOGICAL_WIDTH + 40, 170);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-20, 172, LOGICAL_WIDTH + 40, 8);
    return;
  }

  const lm = getJinanLandmark(stg);
  if (lm.id === 'maisan') {
    // ⛰️ 1. 진안 마이산 쌍봉·탑사 돌탑길
    const sky = ctx.createLinearGradient(0, 0, 0, 180);
    sky.addColorStop(0, '#1e3a5f');
    sky.addColorStop(0.65, '#3b7ea1');
    sky.addColorStop(1, '#93c5fd');
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, LOGICAL_WIDTH + 40, 200);

    // Iconic Maisan Twin Horse-Ear Peaks (암마이봉 · 숫마이봉)
    ctx.fillStyle = '#28415c';
    ctx.beginPath();
    ctx.moveTo(135, 175);
    ctx.quadraticCurveTo(168, 52, 206, 48);
    ctx.quadraticCurveTo(234, 54, 250, 175);
    ctx.moveTo(236, 175);
    ctx.quadraticCurveTo(266, 58, 302, 54);
    ctx.quadraticCurveTo(334, 62, 355, 175);
    ctx.closePath();
    ctx.fill();

    // Parallax Tapsa Stone Pagodas (마이산 탑사 돌탑)
    for (let i = -1; i < 5; i++) {
      const px = i * 125 - (scrollX * 0.55 % 125);
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(px - 14, 174);
      ctx.lineTo(px, 122);
      ctx.lineTo(px + 14, 174);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(px - 2, 114, 4, 10);
    }

    ctx.fillStyle = '#2d6a4f';
    ctx.fillRect(-20, 172, LOGICAL_WIDTH + 40, 170);
    ctx.fillStyle = '#52b788';
    ctx.fillRect(-20, 172, LOGICAL_WIDTH + 40, 9);
  } else if (lm.id === 'unilam') {
    // 🏞️ 2. 운일암반일암 기암절벽·구름다리 계곡
    const sky = ctx.createLinearGradient(0, 0, 0, 180);
    sky.addColorStop(0, '#0f2942');
    sky.addColorStop(0.6, '#155e75');
    sky.addColorStop(1, '#67e8f9');
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, LOGICAL_WIDTH + 40, 200);

    // Towering Granite Cliffs & Cloud Suspension Bridge (운일암반일암 구름다리)
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(0, 175);
    ctx.lineTo(35, 68);
    ctx.lineTo(105, 82);
    ctx.lineTo(145, 175);
    ctx.moveTo(315, 175);
    ctx.lineTo(345, 74);
    ctx.lineTo(425, 66);
    ctx.lineTo(465, 175);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(95, 86);
    ctx.quadraticCurveTo(225, 112, 355, 80);
    ctx.stroke();

    // Flowing Emerald Valley Stream
    ctx.fillStyle = '#0891b2';
    ctx.fillRect(-20, 152, LOGICAL_WIDTH + 40, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let w = 0; w < 6; w++) {
      const wx = ((w * 85 - scrollX * 0.9) % LOGICAL_WIDTH + LOGICAL_WIDTH) % LOGICAL_WIDTH;
      ctx.fillRect(wx, 159 + (w % 2) * 5, 28, 2.5);
    }

    ctx.fillStyle = '#375545';
    ctx.fillRect(-20, 172, LOGICAL_WIDTH + 40, 170);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-20, 172, LOGICAL_WIDTH + 40, 8);
  } else {
    // 🌅 3. 용담호 노을 물길
    const sky = ctx.createLinearGradient(0, 0, 0, 180);
    sky.addColorStop(0, '#311042');
    sky.addColorStop(0.55, '#9d174d');
    sky.addColorStop(1, '#fb923c');
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, LOGICAL_WIDTH + 40, 200);

    // Glowing Golden Sunset Sun Reflecting over Yongdam Lake
    ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.beginPath();
    ctx.arc(240, 118, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4c1d3d';
    for (let i = -1; i < 5; i++) {
      const hx = i * 130 - (scrollX * 0.4 % 130);
      ctx.beginPath();
      ctx.moveTo(hx, 155);
      ctx.quadraticCurveTo(hx + 65, 108, hx + 130, 155);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(-20, 150, LOGICAL_WIDTH + 40, 24);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.4)';
    ctx.fillRect(210, 152, 60, 18);

    ctx.fillStyle = '#5c4033';
    ctx.fillRect(-20, 172, LOGICAL_WIDTH + 40, 170);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-20, 172, LOGICAL_WIDTH + 40, 8);
  }
}

function drawAgiteHomeBackdrop(ctx, tier, t) {
  if (tier === 0) {
    // ==================== TIER 0: ⛺ 정겨운 옥탑방 캠프 ====================
    const sky = ctx.createLinearGradient(0, 0, 0, 155);
    sky.addColorStop(0, '#0b132b');
    sky.addColorStop(1, '#1c2541');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 460, 160);

    // Crescent Moon & Twinkling Stars
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(395, 42, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f1833';
    ctx.beginPath();
    ctx.arc(389, 38, 14, 0, Math.PI * 2);
    ctx.fill();

    [45, 108, 175, 265, 330, 430].forEach((sx, idx) => {
      const alpha = 0.4 + 0.5 * Math.abs(Math.sin(t * 2 + idx));
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.fillRect(sx, 20 + (idx % 3) * 18, 2.5, 2.5);
    });

    // Distant Mountain Silhouette
    ctx.fillStyle = '#141e33';
    ctx.beginPath();
    ctx.moveTo(0, 150);
    ctx.lineTo(75, 108);
    ctx.lineTo(145, 138);
    ctx.lineTo(220, 96);
    ctx.lineTo(300, 136);
    ctx.lineTo(385, 105);
    ctx.lineTo(460, 142);
    ctx.lineTo(460, 160);
    ctx.lineTo(0, 160);
    ctx.closePath();
    ctx.fill();

    // Rooftop Parapet Wall & Wooden Deck Floor
    ctx.fillStyle = '#283347';
    ctx.fillRect(0, 138, 460, 18);
    ctx.fillStyle = '#4a3525';
    ctx.fillRect(0, 154, 460, 66);
    ctx.fillStyle = '#5c422e';
    ctx.fillRect(0, 154, 460, 5);

    // Warm Rooftop String Bulbs
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(230, 42, 460, 16);
    ctx.stroke();
    for (let i = 1; i <= 7; i++) {
      const bx = i * 58;
      const prog = bx / 460;
      const by = (1 - prog) * (1 - prog) * 18 + 2 * (1 - prog) * prog * 42 + prog * prog * 16;
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#fb923c';
      ctx.beginPath();
      ctx.arc(bx, by + 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tier === 1) {
    // ==================== TIER 1: 🏕️ 운일암반일암 계곡 글램핑장 ====================
    const sky = ctx.createLinearGradient(0, 0, 0, 150);
    sky.addColorStop(0, '#072227');
    sky.addColorStop(0.6, '#134e4a');
    sky.addColorStop(1, '#2dd4bf');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 460, 155);

    // Unilam-Banilam Granite Cliffs & Pine Forest
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(0, 142);
    ctx.lineTo(50, 72);
    ctx.lineTo(115, 84);
    ctx.lineTo(160, 142);
    ctx.lineTo(310, 68);
    ctx.lineTo(395, 78);
    ctx.lineTo(460, 142);
    ctx.closePath();
    ctx.fill();

    // Sparkling Emerald Valley Stream
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(0, 138, 460, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let w = 0; w < 6; w++) {
      ctx.fillRect(((w * 82 + t * 28) % 460), 143 + (w % 2) * 4, 24, 2);
    }

    // Lush Glamping Lawn & Wood Deck
    ctx.fillStyle = '#1b4332';
    ctx.fillRect(0, 154, 460, 66);
    ctx.fillStyle = '#40916c';
    ctx.fillRect(0, 154, 460, 6);

    // Cozy Cream Glamping Tipi Tent on Left-Back
    ctx.save();
    ctx.translate(128, 154);
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.lineTo(0, -68);
    ctx.lineTo(42, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Warm Lit Tent Entrance
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(0, -34);
    ctx.lineTo(14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Fireflies floating in valley air
    for (let f = 0; f < 7; f++) {
      const fx = (f * 68 + Math.sin(t * 2 + f) * 18 + 460) % 460;
      const fy = 45 + (f % 3) * 26 + Math.cos(t * 3 + f) * 8;
      ctx.fillStyle = 'rgba(190, 242, 100, 0.8)';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tier === 2) {
    // ==================== TIER 2: 🏯 마이산 명당 한옥별장 ====================
    const sky = ctx.createLinearGradient(0, 0, 0, 150);
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(0.65, '#312e81');
    sky.addColorStop(1, '#fb923c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 460, 155);

    // Full Harvest Moon & Iconic Maisan Twin Peaks Silhouette!
    ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
    ctx.beginPath();
    ctx.arc(232, 66, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(155, 148);
    ctx.quadraticCurveTo(175, 72, 202, 68);
    ctx.quadraticCurveTo(224, 72, 235, 148);
    ctx.moveTo(226, 148);
    ctx.quadraticCurveTo(248, 76, 274, 72);
    ctx.quadraticCurveTo(298, 78, 312, 148);
    ctx.closePath();
    ctx.fill();

    // Traditional Giwa Tiled Eaves (한옥 기와 처마) & Wooden Pillars
    ctx.fillStyle = '#78350f';
    ctx.fillRect(18, 28, 12, 130);
    ctx.fillRect(430, 28, 12, 130);

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 8);
    ctx.quadraticCurveTo(230, 34, 470, 8);
    ctx.lineTo(470, 30);
    ctx.quadraticCurveTo(230, 52, -10, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cheongsachorong Traditional Red-Blue Silk Lanterns (청사초롱)
    [62, 398].forEach(lx => {
      const sway = Math.sin(t * 3 + lx) * 2.5;
      ctx.save();
      ctx.translate(lx + sway, 48);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(-9, -12, 18, 13, 4);
      ctx.fill();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.roundRect(-9, 0, 18, 13, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Polished Hanok Daecheongmaru Wooden Floor
    ctx.fillStyle = '#7c4a27';
    ctx.fillRect(0, 150, 460, 70);
    ctx.fillStyle = '#9a6037';
    ctx.fillRect(0, 150, 460, 7);
  } else if (tier === 3) {
    // ==================== TIER 3: ♨️ 진안 고원 홍삼 스파 풀빌라 ====================
    const sky = ctx.createLinearGradient(0, 0, 0, 150);
    sky.addColorStop(0, '#2a0a18');
    sky.addColorStop(0.6, '#701a3c');
    sky.addColorStop(1, '#f43f5e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 460, 155);

    // Bamboo Grove Silhouette Along Villa Glass Wall
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 4;
    [30, 48, 412, 432].forEach(bx => {
      ctx.beginPath();
      ctx.moveTo(bx, 152);
      ctx.lineTo(bx, 24);
      ctx.stroke();
    });

    // Steaming Outdoor Red-Ginseng Hot Spring Pool (노천 홍삼 온천탕!)
    ctx.fillStyle = '#334155';
    ctx.fillRect(95, 126, 270, 28);
    const spaGrad = ctx.createLinearGradient(95, 130, 365, 154);
    spaGrad.addColorStop(0, '#be123c');
    spaGrad.addColorStop(0.5, '#fb7185');
    spaGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = spaGrad;
    ctx.fillRect(102, 132, 256, 20);

    // Rising Healing Red-Ginseng Steam Clouds
    for (let s = 0; s < 6; s++) {
      const sx = 125 + s * 42 + Math.sin(t * 2.5 + s) * 8;
      const sy = 124 - ((t * 16 + s * 9) % 34);
      ctx.fillStyle = 'rgba(255, 241, 242, 0.35)';
      ctx.beginPath();
      ctx.arc(sx, sy, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Luxury Slate & Warm Cypress Spa Terrace Deck
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 152, 460, 68);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 152, 460, 5);
  } else {
    // ==================== TIER 4: 🏙️ 용담호 레이크뷰 골든 펜트하우스 ====================
    const sky = ctx.createLinearGradient(0, 0, 0, 150);
    sky.addColorStop(0, '#090d16');
    sky.addColorStop(0.55, '#1e1b4b');
    sky.addColorStop(1, '#0284c7');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 460, 155);

    // Shimmering Yongdam Lake Panorama & Golden Bridge Lights through Floor-to-Ceiling Glass!
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 118, 460, 34);
    for (let l = 0; l < 12; l++) {
      const lx = 20 + l * 38;
      ctx.fillStyle = l % 2 === 0 ? '#fde047' : '#38bdf8';
      ctx.fillRect(lx, 114, 4, 4);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.fillRect(lx - 1, 122, 6, 18);
    }

    // Floor-to-Ceiling Penthouse Gold Mullions
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)';
    ctx.lineWidth = 2.5;
    [115, 230, 345].forEach(wx => {
      ctx.beginPath();
      ctx.moveTo(wx, 0);
      ctx.lineTo(wx, 152);
      ctx.stroke();
    });

    // Crystal & 24K Gold Chandelier at Top Center
    ctx.save();
    ctx.translate(230, 22);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-36, -4, 72, 5);
    for (let c = -3; c <= 3; c++) {
      const glow = 0.65 + 0.35 * Math.sin(t * 5 + c);
      ctx.fillStyle = `rgba(254, 249, 195, ${glow})`;
      ctx.beginPath();
      ctx.arc(c * 10, 6 + Math.abs(c) * 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // White Italian Marble Floor with Gold Vein Trim & Red VIP Carpet
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 152, 460, 68);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 152, 460, 5);
    ctx.fillStyle = '#be123c';
    ctx.beginPath();
    ctx.roundRect(145, 162, 170, 46, 8);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
}

function drawAgiteBasecamp(ctx, t) {
  // 460 x 220 Logical Agite Hideout Canvas (Adapts to Residence Tier 0~4!)
  ctx.clearRect(0, 0, 460, 220);
  drawAgiteHomeBackdrop(ctx, displayedHomeTier, t);

  // Left Props: Hip-Hop Boombox Speaker & Jinan Specialty Carrot Boxes
  ctx.save();
  ctx.translate(78, 164);
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-26, -18, 52, 26, 4);
  ctx.fill();
  ctx.stroke();
  const beatPulse = 1 + Math.sin(t * 10) * 0.12;
  [-13, 13].forEach(spX => {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(spX, -5, 8 * beatPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();
  });
  ctx.restore();

  ctx.save();
  ctx.translate(388, 166);
  ctx.fillStyle = '#b45309';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.4;
  ctx.fillRect(-20, -18, 36, 24);
  ctx.strokeRect(-20, -18, 36, 24);
  ctx.fillStyle = '#ff7b00';
  ctx.beginPath();
  ctx.ellipse(-4, -20, 7, 3.5, -0.3, 0, Math.PI * 2);
  ctx.ellipse(6, -20, 7, 3.5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cozy Campfire Brazier OR Sizzling Jinan Black Pork BBQ Party Grill in Front-Right!
  ctx.save();
  ctx.translate(298, 182);
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.ellipse(0, 4, bbqBuffTimeLeft > 0 ? 25 : 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  const flicker = Math.sin(t * 16) * 3;
  ctx.fillStyle = 'rgba(251, 146, 60, 0.88)';
  ctx.beginPath();
  ctx.moveTo(-13, 2);
  ctx.quadraticCurveTo(-3, -20 - flicker, 0, -25 - flicker);
  ctx.quadraticCurveTo(5, -18 - flicker, 13, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(-7, 2);
  ctx.quadraticCurveTo(0, -13 - flicker * 0.6, 7, 2);
  ctx.closePath();
  ctx.fill();

  if (bbqBuffTimeLeft > 0) {
    // 🍖 Wide Cast-Iron Grill Grate & Sizzling Jinan Black Pork Belly Slices!
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-24, -8);
    ctx.lineTo(-20, 8);
    ctx.moveTo(24, -8);
    ctx.lineTo(20, 8);
    ctx.stroke();

    ctx.fillStyle = '#1f2937';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -9, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Juicy Black Pork Belly Strips (삼겹살) Sizzling on the Grill!
    const sizzle = Math.sin(t * 22) * 0.8;
    [[-10, -10], [2, -8], [12, -10]].forEach(([mx, my], idx) => {
      ctx.save();
      ctx.translate(mx, my + (idx % 2 === 0 ? sizzle : -sizzle));
      ctx.fillStyle = '#e11d48';
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-6, -3, 12, 6, 2.5);
      ctx.fill();
      ctx.stroke();
      // Marbled fat & grill sear lines
      ctx.fillStyle = '#fecdd3';
      ctx.fillRect(-4.5, -1, 9, 1.8);
      ctx.strokeStyle = '#450a0a';
      ctx.beginPath();
      ctx.moveTo(-2, -2.5);
      ctx.lineTo(-1, 2.5);
      ctx.moveTo(2, -2.5);
      ctx.lineTo(3, 2.5);
      ctx.stroke();
      ctx.restore();
    });

    // Savory Rising BBQ Smoke & Golden Sparkles
    for (let s = 0; s < 3; s++) {
      const sy = -18 - ((t * 24 + s * 11) % 28);
      const sx = -8 + s * 8 + Math.sin(t * 5 + s) * 4;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = '900 8.5px "Noto Sans KR", sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('🍖흑돼지 파티중!', -28, -36);
  }
  ctx.restore();

  // Center: Hipmangi Grooving (with Jump Bounce on Tap!) + Active Summoned Companions Hanging Out!
  const jumpOffset = Math.sin(agiteJump * Math.PI) * 18;
  companions.forEach(comp => {
    if (comp.summonTimeLeft > 0 && comp.agiteY < 160 && comp.id !== 'buru') {
      drawCompanion(ctx, comp.id, comp.agiteX, comp.agiteY, t, 1.15);
    }
  });
  drawHipmangi(ctx, 225, 160 - jumpOffset, t, 1.55, true);
  companions.forEach(comp => {
    if (comp.summonTimeLeft > 0 && (comp.agiteY >= 160 || comp.id === 'buru')) {
      drawCompanion(ctx, comp.id, comp.agiteX, comp.agiteY, t, 1.15);
    }
  });

  // Active Agite Visitor Character (Appears periodically in Agite Hideout)
  if (activeAgiteVisitor) {
    const vx = 128;
    const vy = 164 + Math.sin(t * 4.5) * 3;
    ctx.save();
    ctx.translate(vx, vy);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(activeAgiteVisitor.icon, 0, 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-34, -36, 68, 15, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 9px "Noto Sans KR", sans-serif';
    ctx.fillText('🎁방문선물!', 0, -25.5);
    ctx.restore();
  }

  // Tap Particles & Floating Pocket-Money Texts
  agiteParticles.forEach(pt => {
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, 4, 4);
  });
  agiteFloatingTexts.forEach(ft => {
    ctx.font = '900 13px "Noto Sans KR", sans-serif';
    ctx.fillStyle = '#000';
    ctx.fillText(ft.text, ft.x - 20 + 1, ft.y + 1);
    ctx.fillStyle = '#fde047';
    ctx.fillText(ft.text, ft.x - 20, ft.y);
  });
}

function resizeCanvases() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (introCanvas && introCanvas.parentElement) {
    const iRect = introCanvas.parentElement.getBoundingClientRect();
    if (iRect.width > 0 && iRect.height > 0) {
      introCanvas.width = Math.round(iRect.width * dpr);
      introCanvas.height = Math.round(iRect.height * dpr);
    }
  }

  if (lobbyCanvas && lobbyCanvas.parentElement) {
    const lRect = lobbyCanvas.parentElement.getBoundingClientRect();
    if (lRect.width > 0 && lRect.height > 0) {
      lobbyCanvas.width = Math.round(lRect.width * dpr);
      lobbyCanvas.height = Math.round(lRect.height * dpr);
    }
  }

  if (battleCanvas && battleCanvas.parentElement) {
    const bRect = battleCanvas.parentElement.getBoundingClientRect();
    if (bRect.width > 0 && bRect.height > 0) {
      battleCanvas.width = Math.round(bRect.width * dpr);
      battleCanvas.height = Math.round(bRect.height * dpr);
    }
  }
}

window.addEventListener('resize', resizeCanvases);

/**
 * ============================================================================
 * 6. PROCEDURAL CHARACTER, MAGIC DOLLS & MONSTER SPRITE DRAWING
 * ============================================================================
 */
function drawCompanion(ctx, id, x, y, t, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const floatY = Math.sin(t * 5.2 + x * 0.1) * 3.5;

  if (id === 'hyobi') {
    // 🐯 효심깊은 호랑이정령 효비 (Golden Baby Tiger Spirit with Warm Spirit Flame & Headband)
    ctx.fillStyle = 'rgba(251, 146, 60, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 14, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Tiger Spirit Tail
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 2 + floatY);
    ctx.quadraticCurveTo(-20, -6 + floatY, -15, -14 + floatY);
    ctx.stroke();

    // Cute Chubby Tiger Body
    ctx.fillStyle = '#fb923c';
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 1 + floatY, 11, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiger Head & Rounded Ears
    ctx.beginPath();
    ctx.arc(-6, -12 + floatY, 4.2, 0, Math.PI * 2);
    ctx.arc(6, -12 + floatY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(1, -6 + floatY, 11.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Forehead King Mark (王) & Filial Red Ribbon Headband
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(1, -6 + floatY, 10.8, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // White Cheeks & Happy Spirit Eyes
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.ellipse(3, -3 + floatY, 6.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.arc(-1.5, -6.5 + floatY, 1.7, 0, Math.PI * 2);
    ctx.arc(6.5, -6.5 + floatY, 1.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'bangul') {
    // 💧 운일암반일암 물의정령 방울이 (Crystal Azure Water-Drop Spirit with Twin Stream Orbs)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.arc(0, -4 + floatY, 16 + Math.sin(t * 6) * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting Water Droplets
    for (let b = 0; b < 2; b++) {
      const ang = t * 4 + b * Math.PI;
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 15, -4 + floatY + Math.sin(ang) * 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Teardrop Spirit Body
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -21 + floatY);
    ctx.quadraticCurveTo(14, -7 + floatY, 11, 3 + floatY);
    ctx.quadraticCurveTo(0, 11 + floatY, -11, 3 + floatY);
    ctx.quadraticCurveTo(-14, -7 + floatY, 0, -21 + floatY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy Highlight & Rosy Cheeks
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-4, -10 + floatY, 3, 5, 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-2.5, -3 + floatY, 1.8, 0, Math.PI * 2);
    ctx.arc(4.5, -3 + floatY, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(-5.5, 0 + floatY, 2, 0, Math.PI * 2);
    ctx.arc(7, 0 + floatY, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'tabi') {
    // 🗿 마이산 탑사의 정령 타비 (Mystical Stacked Stone-Pagoda Spirit with Golden Aura)
    const bob = floatY * 0.7;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 14, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 1.6;

    // Bottom Pagoda Tier (Cute Face Tier)
    ctx.fillStyle = '#a8a29e';
    ctx.beginPath();
    ctx.roundRect(-12, -2 + bob, 24, 11, 5);
    ctx.fill();
    ctx.stroke();

    // Middle Pagoda Tier
    ctx.fillStyle = '#d6d3d1';
    ctx.beginPath();
    ctx.roundRect(-9.5, -11 + bob, 19, 9, 4.5);
    ctx.fill();
    ctx.stroke();

    // Top Pagoda Tier + Golden Finial Spire
    ctx.fillStyle = '#e7e5e4';
    ctx.beginPath();
    ctx.roundRect(-6.5, -18 + bob, 13, 7, 3.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, -26 + bob);
    ctx.lineTo(3.5, -18 + bob);
    ctx.lineTo(-3.5, -18 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Golden Rune Eyes on Middle Stone
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-3, -6.5 + bob, 1.9, 0, Math.PI * 2);
    ctx.arc(4, -6.5 + bob, 1.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'buru') {
    // ☕ 진안군의 수호자 브루 (Stage 50+ Legendary Takeout Coffee Cup Guardian Spirit!)
    const pulse = Math.sin(t * 7) * 2;
    const cupTilt = Math.sin(t * 4.5) * 0.06;

    // Golden Crema Guardian Halo behind the Takeout Cup
    const halo = ctx.createRadialGradient(0, -6 + floatY, 4, 0, -6 + floatY, 24 + pulse);
    halo.addColorStop(0, 'rgba(253, 224, 71, 0.65)');
    halo.addColorStop(0.55, 'rgba(217, 119, 6, 0.3)');
    halo.addColorStop(1, 'rgba(120, 53, 15, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -6 + floatY, 24 + pulse, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting Roasted Coffee Beans around Buru
    for (let b = 0; b < 3; b++) {
      const ang = t * 3.5 + (b * Math.PI * 2) / 3;
      const bx = Math.cos(ang) * 18;
      const by = -5 + floatY + Math.sin(ang) * 6;
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(bx, by, 3.2, 2.2, ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Takeout Coffee Cup Spirit Body
    ctx.save();
    ctx.translate(0, -4 + floatY);
    ctx.rotate(cupTilt);

    // Rising Warm Espresso Steam Wisps
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.4;
    [-4, 3].forEach((sx, sIdx) => {
      const drift = Math.sin(t * 5 + sIdx * 2) * 2;
      ctx.beginPath();
      ctx.moveTo(sx, -18);
      ctx.quadraticCurveTo(sx + drift, -23, sx - drift * 0.5, -27);
      ctx.stroke();
    });

    // Green Takeout Straw
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(2, -13);
    ctx.lineTo(6, -24);
    ctx.lineTo(10, -25);
    ctx.stroke();

    // Tapered Paper Cup Body
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10.5, -11);
    ctx.lineTo(10.5, -11);
    ctx.lineTo(7.8, 12);
    ctx.lineTo(-7.8, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Kraft Cardboard Sleeve (컵홀더)
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(-9.6, -5);
    ctx.lineTo(9.6, -5);
    ctx.lineTo(8.5, 5.5);
    ctx.lineTo(-8.5, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Espresso Dome Lid
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.roundRect(-12, -15, 24, 4.5, 2);
    ctx.fill();
    ctx.stroke();

    // Cute Guardian Eyes & Maisan Twin-Peak Badge on Sleeve
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(-3.5, -0.5, 1.7, 0, Math.PI * 2);
    ctx.arc(3.5, -0.5, 1.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(-2.5, 4);
    ctx.lineTo(-1, 1.2);
    ctx.lineTo(0.3, 4);
    ctx.lineTo(1.6, 1.4);
    ctx.lineTo(3, 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  } else {
    const petObj = companions.find(c => c.id === id);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 13, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(petObj ? petObj.icon : '🐾', 0, 3 + floatY);
  }

  ctx.restore();
}

function drawHipmangi(ctx, x, y, t, scale = 1, isLobby = false, overrideCostumeId = null) {
  const costumeId = overrideCostumeId || equippedCostume || 'default';
  const style = COSTUMES[costumeId] || COSTUMES.default;

  // Local 3D PBR-style color shading helper for smooth volumetric gradients
  const shadeHex = (hex, amt) => {
    if (!hex || typeof hex !== 'string' || !hex.startsWith('#') || hex.length !== 7) return hex || '#444444';
    const num = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + amt));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
    const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
    return `rgb(${r}, ${g}, ${b})`;
  };

  // Natural periodic eye blink (~every 3.6s, unless previewing static t=0.3)
  const blinkWave = Math.sin(t * 1.75 + 0.9);
  const isBlinking = t > 0.5 && blinkWave > 0.965;

  // Signature Flame/Feather Tee Emblem from Hipmangi 3D Turnaround Sheet
  const drawFlameEmblem = (cx, cy, s = 1) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.fillStyle = costumeId === 'goldHipHop' ? '#b45309' : '#2d3330';
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(2.4, -5.2);
    ctx.lineTo(1.1, -4.8);
    ctx.lineTo(4.2, -1.6);
    ctx.lineTo(2.0, -1.4);
    ctx.lineTo(4.6, 2.5);
    ctx.lineTo(1.6, 2.1);
    ctx.lineTo(2.6, 6.4);
    ctx.lineTo(-0.2, 3.8);
    ctx.lineTo(-1.8, 7.2);
    ctx.lineTo(-1.7, 2.6);
    ctx.lineTo(-4.0, 0.8);
    ctx.lineTo(-2.1, -0.6);
    ctx.lineTo(-3.6, -4.2);
    ctx.lineTo(-1.2, -4.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Metallic 3D Silver/Gold Snap Button Helper
  const drawSnapButton = (bx, by, r = 1.15, isGold = false) => {
    ctx.fillStyle = isGold ? '#fef08a' : '#f8fafc';
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isGold ? '#a16207' : '#475569';
    ctx.lineWidth = 0.55;
    ctx.stroke();
  };

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const softOutline = 'rgba(18, 23, 21, 0.82)';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (isLobby) {
    // ==================== 3D MODELED LOBBY / FRONT-3/4 TURNAROUND POSE ====================
    const groove = Math.sin(t * 5.5) * 2.0;
    const earBounce = Math.sin(t * 5.5 - 0.6) * 0.065;
    const headTilt = Math.sin(t * 5.5) * 0.045;

    // 1. Soft 3D Contact & Ambient Occlusion Ground Shadow
    const shdGrad = ctx.createRadialGradient(0, 19.5, 2, 0, 19.5, 24);
    if (costumeId === 'default') {
      shdGrad.addColorStop(0, 'rgba(10, 15, 25, 0.52)');
      shdGrad.addColorStop(0.65, 'rgba(10, 15, 25, 0.22)');
      shdGrad.addColorStop(1, 'rgba(10, 15, 25, 0)');
    } else {
      shdGrad.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
      shdGrad.addColorStop(0.65, 'rgba(15, 23, 42, 0.25)');
      shdGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    }
    ctx.fillStyle = shdGrad;
    ctx.beginPath();
    ctx.ellipse(0, 19.5, 24, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. 3D Sculpted Donkey Tail with Dark Brush Tuft (Left Back)
    const tailWag = Math.sin(t * 6.8) * 3.6;
    ctx.strokeStyle = '#3e4743';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-10, 5 + groove * 0.6);
    ctx.quadraticCurveTo(-20, 10 + groove * 0.5, -24.5, 5.5 + tailWag);
    ctx.stroke();
    ctx.strokeStyle = '#5a6661';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-10.5, 4.3 + groove * 0.6);
    ctx.quadraticCurveTo(-19.5, 9 + groove * 0.5, -24, 5 + tailWag);
    ctx.stroke();

    // Layered 3D Dark Tail Tuft
    const tuftGrad = ctx.createRadialGradient(-26.5, 4 + tailWag, 1, -27, 4.5 + tailWag, 6.5);
    tuftGrad.addColorStop(0, '#333a37');
    tuftGrad.addColorStop(1, '#141817');
    ctx.fillStyle = tuftGrad;
    ctx.beginPath();
    ctx.moveTo(-23.5, 5.5 + tailWag);
    ctx.quadraticCurveTo(-28, 1 + tailWag, -32.5, 3 + tailWag);
    ctx.quadraticCurveTo(-29.5, 6.2 + tailWag, -31, 7.5 + tailWag);
    ctx.quadraticCurveTo(-26, 8 + tailWag, -23.5, 5.5 + tailWag);
    ctx.closePath();
    ctx.fill();

    // 3. Chunky 3D Sneakers (Rounded Toe Box, Cushioned Midsole, Crisp White Laces)
    const draw3DSneaker = (sx, sy, dir) => {
      ctx.save();
      ctx.translate(sx, sy);
      // Outsole shadow base
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(-7.5, 1.2, 15.5, 3.6, 2);
      ctx.fill();

      // 3D Upper Sneaker Shell
      const shoeGrad = ctx.createRadialGradient(dir * 1.5, -2.5, 1, 0, 0, 10);
      shoeGrad.addColorStop(0, shadeHex(style.shoeColor, 18));
      shoeGrad.addColorStop(0.65, style.shoeColor);
      shoeGrad.addColorStop(1, shadeHex(style.shoeColor, -34));
      ctx.fillStyle = shoeGrad;
      ctx.strokeStyle = softOutline;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-7.5, -4.2, 15.5, 8.2, 4.2);
      ctx.fill();
      ctx.stroke();

      // Cushioned White Midsole Rim
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(-7.2, 1.2, 14.9, 2.4, 1.4);
      ctx.fill();

      // Toe Cap Subtle Seam & 3 Crisp 3D Lace Bars
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(dir * 2.5, -0.5, 4.2, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.25;
      [-2.2, -0.6, 1.0].forEach(lx => {
        ctx.beginPath();
        ctx.moveTo(lx - 1.2, -3.1);
        ctx.lineTo(lx + 1.2, -1.6);
        ctx.stroke();
      });
      ctx.restore();
    };
    draw3DSneaker(-9.2, 15.8, -1);
    draw3DSneaker(9.6, 15.8, 1);

    // 4. 3D Tapered Charcoal Pants
    const draw3DPantLeg = (px, py) => {
      const pGrad = ctx.createLinearGradient(px, py, px + 11, py);
      pGrad.addColorStop(0, '#3b423f');
      pGrad.addColorStop(0.45, '#262b29');
      pGrad.addColorStop(1, '#161a18');
      ctx.fillStyle = pGrad;
      ctx.strokeStyle = softOutline;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(px, py, 11.2, 11.5, 3.5);
      ctx.fill();
      ctx.stroke();
    };
    draw3DPantLeg(-14.2, 3.8 + groove * 0.5);
    draw3DPantLeg(3.4, 3.8 + groove * 0.5);

    // Center Pelvis Seam
    ctx.fillStyle = '#1f2422';
    ctx.beginPath();
    ctx.roundRect(-5, 2.5 + groove * 0.5, 10.5, 6.5, 2.5);
    ctx.fill();

    // 5. 3D Shaded Inner Graphic Tee
    const teeGrad = ctx.createLinearGradient(-11, -16 + groove, 12, 6 + groove);
    teeGrad.addColorStop(0, shadeHex(style.shirtColor, 12));
    teeGrad.addColorStop(0.55, style.shirtColor);
    teeGrad.addColorStop(1, shadeHex(style.shirtColor, -28));
    ctx.fillStyle = teeGrad;
    ctx.strokeStyle = softOutline;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-12, -16 + groove, 24.5, 22.5, 4);
    ctx.fill();
    ctx.stroke();

    // Crewneck Collar Ribbing Shadow
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0.5, -15 + groove, 5.8, 0.15, Math.PI - 0.15);
    ctx.stroke();

    if (costumeId === 'baristaKing') {
      const aprGrad = ctx.createLinearGradient(-9, -11 + groove, 9, 6 + groove);
      aprGrad.addColorStop(0, '#92400e');
      aprGrad.addColorStop(1, '#451a03');
      ctx.fillStyle = aprGrad;
      ctx.beginPath();
      ctx.roundRect(-9, -11 + groove, 18.5, 17, 2.5);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(0.5, -2.5 + groove, 4, 2.8, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawFlameEmblem(0.6, -4.2 + groove, 0.92);
    }

    // 6. Left Arm (Viewer's Right) with 3D Cylindrical Denim Sleeve, Cuff & Dark Hoof Hand
    const rArmGrad = ctx.createLinearGradient(10, -14 + groove, 22, 2 + groove);
    rArmGrad.addColorStop(0, shadeHex(style.sleeveColor, 20));
    rArmGrad.addColorStop(0.6, style.sleeveColor);
    rArmGrad.addColorStop(1, shadeHex(style.sleeveColor, -35));
    ctx.fillStyle = rArmGrad;
    ctx.strokeStyle = softOutline;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(12, -14.5 + groove);
    ctx.quadraticCurveTo(24.5, -7.5 + groove, 17.5, 2.5 + groove);
    ctx.lineTo(12, 0.5 + groove);
    ctx.quadraticCurveTo(17.5, -6 + groove, 11, -10 + groove);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3D Dark Hoof Hand
    const hoofGradR = ctx.createRadialGradient(14.5, 1.5 + groove, 0.5, 15, 2.2 + groove, 4.2);
    hoofGradR.addColorStop(0, '#454d4a');
    hoofGradR.addColorStop(1, '#181c1b');
    ctx.fillStyle = hoofGradR;
    ctx.beginPath();
    ctx.arc(15.2, 2.2 + groove, 3.6, 0, Math.PI * 2);
    ctx.fill();

    if (!overrideCostumeId) {
      drawWeaponModel(ctx, equippedWeapon, 21.5, -2 + groove, 0.68, -0.45);
    }

    // 7. 3D Tailored Denim Jacket / Costume Coat Panels (Left & Right)
    const jWidth = costumeId === 'ginsengPadding' ? 12.2 : 10.6;
    const jHeight = costumeId === 'maisanDosa' ? 25.5 : 22;

    const drawJacketPanel = (jx, isLeft) => {
      const jGrad = ctx.createLinearGradient(jx, -16 + groove, jx + jWidth, 6 + groove);
      jGrad.addColorStop(0, shadeHex(style.jacketMain, isLeft ? 26 : 14));
      jGrad.addColorStop(0.55, style.jacketMain);
      jGrad.addColorStop(1, shadeHex(style.jacketMain, -36));
      ctx.fillStyle = jGrad;
      ctx.strokeStyle = softOutline;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(jx, -16 + groove, jWidth, jHeight, 3.2);
      ctx.fill();
      ctx.stroke();

      // 3D Folded Jacket Collar Lapel
      ctx.fillStyle = shadeHex(style.jacketMain, 22);
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(jx + jWidth, -16 + groove);
        ctx.lineTo(jx + jWidth - 5.5, -16.8 + groove);
        ctx.lineTo(jx + jWidth - 4.2, -9.5 + groove);
        ctx.lineTo(jx + jWidth, -11 + groove);
      } else {
        ctx.moveTo(jx, -16 + groove);
        ctx.lineTo(jx + 5.5, -16.8 + groove);
        ctx.lineTo(jx + 4.2, -9.5 + groove);
        ctx.lineTo(jx, -11 + groove);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    drawJacketPanel(-16.2, true);
    drawJacketPanel(6.2, false);

    // Costume-Specific 3D Surface Details
    if (costumeId === 'goldHipHop') {
      // 24K Bling Gold Chain + Medallion + Gold Snap Buttons
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0.4, -12.8 + groove, 7.2, 0.15, Math.PI - 0.15);
      ctx.stroke();
      const medalGrad = ctx.createRadialGradient(0, -4.5 + groove, 0.5, 0.4, -4 + groove, 3.8);
      medalGrad.addColorStop(0, '#fef9c3');
      medalGrad.addColorStop(1, '#ca8a04');
      ctx.fillStyle = medalGrad;
      ctx.beginPath();
      ctx.arc(0.4, -4 + groove, 3.5, 0, Math.PI * 2);
      ctx.fill();
      [-11, -6, -1, 4].forEach(by => drawSnapButton(-7.2, by + groove, 1.0, true));
    } else if (costumeId === 'ginsengPadding') {
      // Quilted 3D Puffer Horizontal Baffles & Fluffy White Fur Hood Trim
      ctx.strokeStyle = 'rgba(69, 10, 10, 0.55)';
      ctx.lineWidth = 1.2;
      [-9, -3, 3].forEach(qy => {
        ctx.beginPath();
        ctx.moveTo(-15.8, qy + groove);
        ctx.lineTo(-4.5, qy + groove);
        ctx.moveTo(6.5, qy + groove);
        ctx.lineTo(17.8, qy + groove);
        ctx.stroke();
      });
      ctx.strokeStyle = '#fff1f2';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(-14.5, -15.5 + groove);
      ctx.lineTo(-6, -13 + groove);
      ctx.moveTo(15.5, -15.5 + groove);
      ctx.lineTo(7, -13 + groove);
      ctx.stroke();
    } else if (costumeId === 'maisanDosa') {
      // Crisp White Silk Dongjeong Collar & Crimson Goreum Ribbon
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-6, -15.2 + groove);
      ctx.lineTo(0.8, -8 + groove);
      ctx.lineTo(7, -15.2 + groove);
      ctx.stroke();
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.roundRect(-1, -8 + groove, 4.2, 10.5, 1.5);
      ctx.fill();
    } else {
      // Authentic 3D Denim Chest Flap Pockets, Amber Stitching & Silver Snap Buttons!
      ctx.save();
      ctx.strokeStyle = costumeId === 'default' ? 'rgba(217, 155, 82, 0.78)' : 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 0.85;
      ctx.setLineDash([1.6, 1.4]);
      // Placket & Waistband Seam Stitching
      ctx.beginPath();
      ctx.moveTo(-7.2, -15 + groove);
      ctx.lineTo(-7.2, 5 + groove);
      ctx.moveTo(8.0, -15 + groove);
      ctx.lineTo(8.0, 5 + groove);
      ctx.moveTo(-15.5, 3.8 + groove);
      ctx.lineTo(-6.2, 3.8 + groove);
      ctx.moveTo(6.8, 3.8 + groove);
      ctx.lineTo(16.2, 3.8 + groove);
      ctx.stroke();
      ctx.restore();

      // Chest Flap Pockets (Left & Right)
      [[-14.6, -9.2], [8.8, -9.2]].forEach(([px, py]) => {
        ctx.fillStyle = shadeHex(style.jacketSub, -6);
        ctx.strokeStyle = softOutline;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.roundRect(px, py + groove, 6.2, 6.2, 1.2);
        ctx.fill();
        ctx.stroke();
        // Pocket Flap
        ctx.fillStyle = shadeHex(style.jacketMain, 16);
        ctx.beginPath();
        ctx.moveTo(px, py + groove);
        ctx.lineTo(px + 6.2, py + groove);
        ctx.lineTo(px + 6.2, py + 2.1 + groove);
        ctx.lineTo(px + 3.1, py + 3.1 + groove);
        ctx.lineTo(px, py + 2.1 + groove);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        drawSnapButton(px + 3.1, py + 1.8 + groove, 0.85, false);
      });

      // Front Placket Silver Snap Buttons (matching 3D model's 4 silver buttons!)
      [-11.5, -6.8, -2.1, 2.6].forEach(by => {
        drawSnapButton(-6.8, by + groove, 0.95, false);
      });
    }

    // 8. Right Arm Raised Grooving to Music (Viewer's Left)
    const lArmGrad = ctx.createLinearGradient(-23, -26 + groove, -11, -10 + groove);
    lArmGrad.addColorStop(0, shadeHex(style.sleeveColor, 26));
    lArmGrad.addColorStop(0.55, style.sleeveColor);
    lArmGrad.addColorStop(1, shadeHex(style.sleeveColor, -32));
    ctx.fillStyle = lArmGrad;
    ctx.strokeStyle = softOutline;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-15.2, -13 + groove);
    ctx.quadraticCurveTo(-25.5, -18 + groove, -16.2, -27.2 + groove);
    ctx.lineTo(-10.2, -24.2 + groove);
    ctx.quadraticCurveTo(-17.2, -17 + groove, -11.2, -10 + groove);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rolled Denim Cuff & Sculpted 3D Hoof
    ctx.fillStyle = shadeHex(style.jacketMain, 22);
    ctx.beginPath();
    ctx.roundRect(-16.8, -26.8 + groove, 6.8, 2.8, 1.2);
    ctx.fill();

    const hoofGradL = ctx.createRadialGradient(-13.8, -28 + groove, 0.5, -13, -27.2 + groove, 4.5);
    hoofGradL.addColorStop(0, '#49524e');
    hoofGradL.addColorStop(1, '#171b1a');
    ctx.fillStyle = hoofGradL;
    ctx.beginPath();
    ctx.ellipse(-13.2, -27.5 + groove, 4.0, 3.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft Chin Ambient Occlusion Shadow on Neck/Tee
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(1, -15.5 + groove, 9.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // ==================== 9. 3D SCULPTED HEAD GROUP (Tilting to Beat) ====================
    ctx.save();
    ctx.translate(0, -29 + groove);
    ctx.rotate(headTilt);

    // Curved 3D Backwards Snapback Visor (sticking out behind left-back)
    if (costumeId !== 'maisanDosa' && costumeId !== 'baristaKing') {
      const visorGrad = ctx.createLinearGradient(-22, -6, -8, 1);
      visorGrad.addColorStop(0, shadeHex(style.capMain, 8));
      visorGrad.addColorStop(1, shadeHex(style.capDark, -22));
      ctx.fillStyle = visorGrad;
      ctx.strokeStyle = softOutline;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(-14.2, -2.8, 9.2, 4.4, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 3D Sculpted Long Donkey Ears with Secondary Spring Physics!
    const draw3DEar = (ex, ey, baseRot, sideSign) => {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(baseRot + sideSign * earBounce);

      // Outer 3D Velvet-Gray Donkey Ear
      const earOuter = ctx.createLinearGradient(-5, -22, 5, 0);
      earOuter.addColorStop(0, '#687570');
      earOuter.addColorStop(0.5, '#454f4b');
      earOuter.addColorStop(1, '#262c2a');
      ctx.fillStyle = earOuter;
      ctx.strokeStyle = softOutline;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-3.8, 0);
      ctx.quadraticCurveTo(-7.2, -12, 0, -24.5);
      ctx.quadraticCurveTo(7.2, -12, 3.8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Concave 3D Inner Pink-Beige Ear Canal
      const earInner = ctx.createLinearGradient(0, -21, 0, -2);
      earInner.addColorStop(0, '#9c8376');
      earInner.addColorStop(0.55, '#c7b0a2');
      earInner.addColorStop(1, '#dfd0c5');
      ctx.fillStyle = earInner;
      ctx.beginPath();
      ctx.moveTo(-2.1, -1.8);
      ctx.quadraticCurveTo(-4.4, -11.5, 0, -20.5);
      ctx.quadraticCurveTo(4.4, -11.5, 2.1, -1.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    draw3DEar(-10.2, -9.5, -0.32, -1);
    draw3DEar(10.2, -10.2, 0.24, 1);

    // Volumetric 3D Donkey Head Sphere/Ovoid
    const headGrad = ctx.createRadialGradient(-4.5, -5.5, 2, 0, 0.5, 17.5);
    headGrad.addColorStop(0, '#697671');
    headGrad.addColorStop(0.48, '#47514d');
    headGrad.addColorStop(0.85, '#2f3734');
    headGrad.addColorStop(1, '#1e2422');
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = softOutline;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 0.2, 15.2, 13.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Signature Tapered White Forehead Blaze (from under cap strap down to muzzle!)
    const blazeGrad = ctx.createLinearGradient(1.2, -6, 1.5, 3.5);
    blazeGrad.addColorStop(0, '#ffffff');
    blazeGrad.addColorStop(1, '#dcd7cb');
    ctx.fillStyle = blazeGrad;
    ctx.beginPath();
    ctx.moveTo(0.2, -5.8);
    ctx.lineTo(3.0, -5.8);
    ctx.lineTo(3.8, 1.8);
    ctx.lineTo(1.6, 3.5);
    ctx.lineTo(-0.4, 1.8);
    ctx.closePath();
    ctx.fill();

    // 3D Costume Headgear Variations
    if (costumeId === 'maisanDosa') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = softOutline;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, -11, 24, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const gatTopGrad = ctx.createLinearGradient(-8, -22, 8, -11);
      gatTopGrad.addColorStop(0, '#334155');
      gatTopGrad.addColorStop(1, '#090d16');
      ctx.fillStyle = gatTopGrad;
      ctx.beginPath();
      ctx.roundRect(-8, -22, 16, 11, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(-11, -3, 2, 0, Math.PI * 2);
      ctx.arc(11, -3, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 3D Spherical Backwards Snapback Crown
      const capGrad = ctx.createRadialGradient(-4, -13, 1.5, 0, -7, 15.5);
      capGrad.addColorStop(0, shadeHex(style.capMain, 38));
      capGrad.addColorStop(0.55, style.capMain);
      capGrad.addColorStop(1, shadeHex(style.capDark, -22));
      ctx.fillStyle = capGrad;
      ctx.strokeStyle = softOutline;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(0, -4.8, 13.8, Math.PI * 1.04, Math.PI * -0.04);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle Cap Panel Seam Lines
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(1.5, -18.5);
      ctx.quadraticCurveTo(-4, -13, -7, -5.5);
      ctx.moveTo(1.5, -18.5);
      ctx.quadraticCurveTo(7, -13, 9, -5.5);
      ctx.stroke();

      if (costumeId === 'ginsengPadding') {
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(-3, -19.2, 4.6, 2.3, -0.4, 0, Math.PI * 2);
        ctx.ellipse(3, -19.2, 4.6, 2.3, 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (costumeId === 'baristaKing') {
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -18.5);
        ctx.lineTo(3, -21.5);
        ctx.stroke();
      } else {
        // Authentic 3D Snapback Front Cutout Window + Dark Forelock Tuft + Pegged Strap!
        ctx.fillStyle = '#1b201e';
        ctx.beginPath();
        ctx.arc(1.6, -5.0, 4.9, Math.PI, 0);
        ctx.closePath();
        ctx.fill();

        // Sculpted Dark Forelock Hair Tuft Poking Through Cutout
        ctx.fillStyle = '#141817';
        ctx.beginPath();
        ctx.moveTo(-2.2, -7.2);
        ctx.lineTo(0.2, -9.4);
        ctx.lineTo(1.8, -7.8);
        ctx.lineTo(3.8, -9.2);
        ctx.lineTo(5.2, -6.8);
        ctx.closePath();
        ctx.fill();

        // 3D Plastic Snapback Strap & Tiny Pegs
        ctx.fillStyle = style.capDark;
        ctx.beginPath();
        ctx.roundRect(-3.6, -6.9, 10.4, 2.4, 1);
        ctx.fill();
        ctx.fillStyle = shadeHex(style.capMain, 45);
        [-1.8, 0.2, 2.2, 4.2].forEach(px => {
          ctx.beginPath();
          ctx.arc(px, -5.7, 0.55, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    // 3D Sculpted Eyebrows
    ctx.strokeStyle = '#1c2220';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(-5.6, -1.8, 3.6, Math.PI * 1.18, Math.PI * 1.78);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7.6, -1.8, 3.6, Math.PI * 1.22, Math.PI * 1.82);
    ctx.stroke();

    // 3D Glossy Button Eyes (with Natural Blink & Gold Shades Option!)
    if (costumeId === 'goldHipHop') {
      const glassGrad = ctx.createLinearGradient(-10, -4.5, 11, 1.5);
      glassGrad.addColorStop(0, '#0f172a');
      glassGrad.addColorStop(0.5, '#334155');
      glassGrad.addColorStop(1, '#090d16');
      ctx.fillStyle = glassGrad;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-10.5, -4.2, 9.4, 5.6, 1.5);
      ctx.roundRect(2.2, -4.2, 9.4, 5.6, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-1.1, -2.0);
      ctx.lineTo(2.2, -2.0);
      ctx.stroke();
    } else if (!overrideCostumeId && typeof agiteJump === 'number' && agiteJump > 0.15) {
      // Happy Crescent Smiling Eyes (^ ^) from Character Sheet when tapped!
      ctx.strokeStyle = '#141816';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(-5.2, -0.6, 3.0, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(7.4, -0.6, 3.0, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (isBlinking) {
      ctx.strokeStyle = '#111615';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(-5.2, -0.5, 2.8, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(7.4, -0.5, 2.8, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      const drawGlossyEye = (ex, ey) => {
        const eyeGrad = ctx.createRadialGradient(ex - 0.6, ey - 0.8, 0.3, ex, ey, 2.7);
        eyeGrad.addColorStop(0, '#38413e');
        eyeGrad.addColorStop(0.55, '#141917');
        eyeGrad.addColorStop(1, '#050706');
        ctx.fillStyle = eyeGrad;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 2.35, 2.65, 0, 0, Math.PI * 2);
        ctx.fill();
        // Dual 3D Specular Catchlights
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 0.75, ey - 0.9, 0.92, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.arc(ex + 0.8, ey + 0.85, 0.45, 0, Math.PI * 2);
        ctx.fill();
      };
      drawGlossyEye(-5.0, -0.8);
      drawGlossyEye(7.4, -0.8);
    }

    // Plump 3D Rounded Cream-Ivory Muzzle / Snout
    const muzGrad = ctx.createRadialGradient(-0.5, 4.5, 1.5, 1.8, 7.8, 13.5);
    muzGrad.addColorStop(0, '#fcfaf5');
    muzGrad.addColorStop(0.58, '#e8e2d4');
    muzGrad.addColorStop(1, '#bdb5a4');
    ctx.fillStyle = muzGrad;
    ctx.strokeStyle = softOutline;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(1.8, 7.6, 12.6, 8.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sculpted 3D Oval Nostrils with Soft Rim
    [[-3.2, 4.3, -0.32], [6.8, 4.3, 0.32]].forEach(([nx, ny, nrot]) => {
      ctx.fillStyle = '#232927';
      ctx.beginPath();
      ctx.ellipse(nx, ny, 1.75, 1.2, nrot, 0, Math.PI * 2);
      ctx.fill();
    });

    // Cheerful 3D Smile (Opens wider into a joyful laugh when tapped in Agite!)
    if (!overrideCostumeId && typeof agiteJump === 'number' && agiteJump > 0.15) {
      ctx.fillStyle = '#681d1b';
      ctx.beginPath();
      ctx.arc(1.8, 7.4, 6.8, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3.4, 7.5, 10.4, 2.0);
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(1.8, 12.0, 3.8, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Charming 3D Sculpted Smile matching the 3D Turnaround Model + Subtle Cheerful Teeth Hint
      ctx.strokeStyle = '#262d2a';
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.arc(1.8, 6.6, 6.6, 0.22, Math.PI - 0.22);
      ctx.stroke();
      // Subtle 3D Smile Corner Dimples
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(-4.6, 7.6, 1.3, -0.6, 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8.2, 7.6, 1.3, Math.PI - 0.9, Math.PI + 0.6);
      ctx.stroke();
    }

    // Acoustic Vibe Arcs
    const pulse = Math.sin(t * 8) * 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(-18 - pulse, -4, 5.8, Math.PI * 0.72, Math.PI * 1.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(18 + pulse, -4, 5.8, -Math.PI * 0.28, Math.PI * 0.28);
    ctx.stroke();

    ctx.restore();

    // Floating 3D Musical Notes (♪ ♫)
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 12px sans-serif';
    ctx.fillText('♪', -28, -44 + Math.sin(t * 4) * 4);
    ctx.fillStyle = '#90e0ef';
    ctx.fillText('♫', 18, -48 + Math.cos(t * 4.5) * 4);
    ctx.restore();
    return;
  }

  // ==================== 3D MODELED BATTLE POSE (Side-3/4 View from 3D Turnaround Sheet) ====================
  const isKicking = hero.kickFlash > 0.12;
  const bob = Math.sin(t * 11) * 2.3;
  const earSpring = Math.sin(t * 11 - 0.65) * 0.09;
  const stride = Math.sin(t * 12) * 5.0;

  // 1. Soft 3D Ground Shadow
  const bShadow = ctx.createRadialGradient(0, 18.2, 2, 0, 18.2, 21);
  if (costumeId === 'default') {
    bShadow.addColorStop(0, 'rgba(10, 15, 25, 0.50)');
    bShadow.addColorStop(0.65, 'rgba(10, 15, 25, 0.20)');
    bShadow.addColorStop(1, 'rgba(10, 15, 25, 0)');
  } else {
    bShadow.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
    bShadow.addColorStop(0.65, 'rgba(15, 23, 42, 0.22)');
    bShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  }
  ctx.fillStyle = bShadow;
  ctx.beginPath();
  ctx.ellipse(0, 18.2, 21, 5.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. 3D Donkey Tail with Fluffy Dark Brush Tip (matching Side/3-4 Turnaround)
  const tailSwing = Math.sin(t * 10) * 3.4;
  ctx.strokeStyle = '#3f4844';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(-10, 3 + bob);
  ctx.quadraticCurveTo(-19.5, 7 + bob, -24, 2 + tailSwing);
  ctx.stroke();

  const bTuftGrad = ctx.createRadialGradient(-26, 1 + tailSwing, 0.8, -26.5, 1.5 + tailSwing, 5.8);
  bTuftGrad.addColorStop(0, '#353d3a');
  bTuftGrad.addColorStop(1, '#141817');
  ctx.fillStyle = bTuftGrad;
  ctx.beginPath();
  ctx.ellipse(-26.5, 1.2 + tailSwing, 5.0, 3.0, -0.28, 0, Math.PI * 2);
  ctx.fill();

  // 3. 3D Side Legs & Chunky White Sneakers with Lace Bars
  const draw3DSideLeg = (lx, ly, rot, isBackLeg) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);

    const legGrad = ctx.createLinearGradient(-5, 0, 5, 0);
    legGrad.addColorStop(0, isBackLeg ? '#262b29' : '#3a413e');
    legGrad.addColorStop(1, '#151918');
    ctx.fillStyle = legGrad;
    ctx.strokeStyle = softOutline;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 10.8, 3.2);
    ctx.fill();
    ctx.stroke();

    // Chunky 3D Side Sneaker
    const sGrad = ctx.createRadialGradient(3, 9.5, 1, 2, 11, 10);
    sGrad.addColorStop(0, shadeHex(style.shoeColor, 18));
    sGrad.addColorStop(0.65, style.shoeColor);
    sGrad.addColorStop(1, shadeHex(style.shoeColor, -34));
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.roundRect(-5.2, 7.8, 14.5, 6.8, 3.4);
    ctx.fill();
    ctx.stroke();

    // Cushioned Sole & 3 Crisp White Lace Bars
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(-4.8, 12.1, 13.7, 2.3, 1.1);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    [1.2, 3.0, 4.8].forEach(sx => {
      ctx.beginPath();
      ctx.moveTo(sx, 8.4);
      ctx.lineTo(sx + 1.0, 10.2);
      ctx.stroke();
    });
    ctx.restore();
  };

  if (isKicking) {
    draw3DSideLeg(-6, 3, 0.15, true);
    draw3DSideLeg(8, 0, -1.15, false);
  } else {
    draw3DSideLeg(-4.2 - stride * 0.42, 3 + bob * 0.3, -stride * 0.055, true);
    draw3DSideLeg(4.2 + stride * 0.42, 3 + bob * 0.3, stride * 0.055, false);
  }

  // 4. 3D Torso: Graphic Tee + Detailed 3D Denim Jacket (Side-3/4 View)
  ctx.save();
  ctx.translate(0, bob);
  if (isKicking) ctx.rotate(-0.18);

  // Inner Shaded Tee Chest Visible at Front-Right
  const bTeeGrad = ctx.createLinearGradient(-4, -16, 11, 4);
  bTeeGrad.addColorStop(0, shadeHex(style.shirtColor, 12));
  bTeeGrad.addColorStop(1, shadeHex(style.shirtColor, -26));
  ctx.fillStyle = bTeeGrad;
  ctx.strokeStyle = softOutline;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(-7.5, -16, 18.2, 21, 4);
  ctx.fill();
  ctx.stroke();

  if (costumeId !== 'baristaKing') {
    drawFlameEmblem(6.8, -5.2, 0.76);
  }

  // Side-3/4 Jacket Body with Volumetric Shading
  const battleCoatHeight = costumeId === 'maisanDosa' ? 25 : 21.2;
  const bJackGrad = ctx.createLinearGradient(-12.5, -16, 5, 5);
  bJackGrad.addColorStop(0, shadeHex(style.jacketMain, 26));
  bJackGrad.addColorStop(0.55, style.jacketMain);
  bJackGrad.addColorStop(1, shadeHex(style.jacketMain, -36));
  ctx.fillStyle = bJackGrad;
  ctx.beginPath();
  ctx.roundRect(-12.5, -16, 16.5, battleCoatHeight, 3.6);
  ctx.fill();
  ctx.stroke();

  if (costumeId === 'goldHipHop') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(5, -11, 5, 0.2, Math.PI * 0.9);
    ctx.stroke();
    [-11, -6, -1, 3].forEach(by => drawSnapButton(2.2, by, 0.9, true));
  } else if (costumeId === 'ginsengPadding') {
    ctx.strokeStyle = 'rgba(69, 10, 10, 0.5)';
    ctx.lineWidth = 1.2;
    [-9, -3, 3].forEach(qy => {
      ctx.beginPath();
      ctx.moveTo(-12, qy);
      ctx.lineTo(3.5, qy);
      ctx.stroke();
    });
    ctx.strokeStyle = '#fff1f2';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-11, -15.2);
    ctx.lineTo(3.5, -13.8);
    ctx.stroke();
  } else if (costumeId === 'maisanDosa') {
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.roundRect(3, -11, 5, 9.5, 1.5);
    ctx.fill();
  } else {
    // 3D Denim Folded Collar, Chest Pocket + Silver Button + Amber Top-Stitching!
    ctx.fillStyle = shadeHex(style.jacketMain, 22);
    ctx.beginPath();
    ctx.moveTo(-10.5, -16.2);
    ctx.lineTo(3.5, -16.2);
    ctx.lineTo(1.5, -11.2);
    ctx.lineTo(-10.5, -12.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = costumeId === 'default' ? 'rgba(217, 155, 82, 0.8)' : 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 0.85;
    ctx.setLineDash([1.6, 1.4]);
    ctx.beginPath();
    ctx.moveTo(2.0, -14.5);
    ctx.lineTo(2.0, 4.2);
    ctx.moveTo(-12, 3.2);
    ctx.lineTo(3.5, 3.2);
    ctx.stroke();
    ctx.restore();

    // Side Chest Flap Pocket & Silver Snap Buttons
    ctx.fillStyle = shadeHex(style.jacketSub, -4);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.roundRect(-4.2, -9.2, 5.2, 5.4, 1.1);
    ctx.fill();
    ctx.stroke();
    drawSnapButton(-1.6, -7.5, 0.8, false);
    drawSnapButton(-9.5, 3.2, 0.85, false);
  }

  // 5. Swinging 3D Arm, Denim Cuff & Dark Hoof Hand Holding Equipped Weapon
  const armSwing = hero.throwTimer > 0 ? -1.25 : Math.sin(t * 12) * 0.26;
  ctx.save();
  ctx.translate(-2.2, -11);
  ctx.rotate(armSwing);
  const bArmGrad = ctx.createLinearGradient(-4.5, 0, 4.5, 13);
  bArmGrad.addColorStop(0, shadeHex(style.sleeveColor, 24));
  bArmGrad.addColorStop(0.6, style.sleeveColor);
  bArmGrad.addColorStop(1, shadeHex(style.sleeveColor, -34));
  ctx.fillStyle = bArmGrad;
  ctx.strokeStyle = softOutline;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-4.2, 0, 8.4, 13.2, 3.6);
  ctx.fill();
  ctx.stroke();

  // Rolled Cuff
  ctx.fillStyle = shadeHex(style.jacketMain, 20);
  ctx.beginPath();
  ctx.roundRect(-4.4, 10.6, 8.8, 2.6, 1.1);
  ctx.fill();

  const bHoofGrad = ctx.createRadialGradient(-0.5, 14, 0.4, 0, 14.8, 3.8);
  bHoofGrad.addColorStop(0, '#47504c');
  bHoofGrad.addColorStop(1, '#151918');
  ctx.fillStyle = bHoofGrad;
  ctx.beginPath();
  ctx.arc(0, 14.8, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawWeaponModel(ctx, equippedWeapon, 7.2, 13.6, 0.72, 0.25);
  ctx.restore();

  // ==================== 6. 3D SCULPTED HEAD (Side-3/4 View Facing Right) ====================
  ctx.translate(1.2, -28);

  // Far 3D Ear with Spring Follow-Through
  ctx.save();
  ctx.translate(4.2, -10);
  ctx.rotate(0.22 + earSpring * 0.8);
  const farEarGrad = ctx.createLinearGradient(-3, -20, 4, 0);
  farEarGrad.addColorStop(0, '#55615c');
  farEarGrad.addColorStop(1, '#232927');
  ctx.fillStyle = farEarGrad;
  ctx.strokeStyle = softOutline;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-3.2, 0);
  ctx.quadraticCurveTo(-6.0, -10.5, 0, -21.5);
  ctx.quadraticCurveTo(6.0, -10.5, 3.2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b8a193';
  ctx.beginPath();
  ctx.ellipse(0.6, -8.5, 2.2, 7.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Sculpted Dark Mane Tuft at Nape (from Side Turnaround Sheet!)
  ctx.fillStyle = '#181d1b';
  ctx.beginPath();
  ctx.moveTo(-11.5, -3);
  ctx.lineTo(-16.2, 0.5);
  ctx.lineTo(-12.2, 2.5);
  ctx.lineTo(-15.5, 5.8);
  ctx.lineTo(-10.0, 7.2);
  ctx.closePath();
  ctx.fill();

  // 3D Volumetric Side-3/4 Donkey Head
  const bHeadGrad = ctx.createRadialGradient(-2, -4, 1.8, 0, 1, 15.5);
  bHeadGrad.addColorStop(0, '#687570');
  bHeadGrad.addColorStop(0.5, '#46504c');
  bHeadGrad.addColorStop(0.88, '#2d3431');
  bHeadGrad.addColorStop(1, '#1c211f');
  ctx.fillStyle = bHeadGrad;
  ctx.strokeStyle = softOutline;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.ellipse(0, 1, 12.8, 11.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // White Forehead Blaze Stripe on Front-Right Bridge
  const bBlazeGrad = ctx.createLinearGradient(6, -5.5, 10, 2.5);
  bBlazeGrad.addColorStop(0, '#ffffff');
  bBlazeGrad.addColorStop(1, '#dcd7cb');
  ctx.fillStyle = bBlazeGrad;
  ctx.beginPath();
  ctx.moveTo(6.5, -5.2);
  ctx.lineTo(9.2, -4.5);
  ctx.lineTo(11.4, 0.8);
  ctx.lineTo(8.6, 2.4);
  ctx.lineTo(5.6, -1.6);
  ctx.closePath();
  ctx.fill();

  // Plump 3D Cream Snout / Muzzle Projecting Right
  const bMuzGrad = ctx.createRadialGradient(9.5, 1.5, 1.2, 11.8, 4.8, 10.5);
  bMuzGrad.addColorStop(0, '#fcfaf5');
  bMuzGrad.addColorStop(0.6, '#e7e1d2');
  bMuzGrad.addColorStop(1, '#bcb4a3');
  ctx.fillStyle = bMuzGrad;
  ctx.beginPath();
  ctx.ellipse(11.8, 4.6, 8.8, 7.0, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sculpted Nostril & Confident 3D Side Smile
  ctx.fillStyle = '#222826';
  ctx.beginPath();
  ctx.ellipse(15.8, 2.2, 1.6, 1.15, 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#252b29';
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.arc(11.4, 4.6, 5.2, 0.18, Math.PI * 0.78);
  ctx.stroke();

  // Arched 3D Eyebrow + Glossy 3D Eye (with Blink & Shades Support)
  ctx.strokeStyle = '#1b201e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(5.4, -2.5, 3.2, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  if (costumeId === 'goldHipHop') {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(1, -4.2, 9.2, 5.0, 1.2);
    ctx.fill();
    ctx.stroke();
  } else if (isBlinking) {
    ctx.strokeStyle = '#111615';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(5.6, -0.8, 2.4, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else {
    const sEyeGrad = ctx.createRadialGradient(5.0, -1.6, 0.2, 5.6, -1.0, 2.8);
    sEyeGrad.addColorStop(0, '#38413e');
    sEyeGrad.addColorStop(0.55, '#141917');
    sEyeGrad.addColorStop(1, '#050706');
    ctx.fillStyle = sEyeGrad;
    ctx.beginPath();
    ctx.ellipse(5.6, -1.0, 2.35, 2.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(6.2, -1.85, 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(4.9, -0.2, 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3D Costume Headgear in Side-3/4 Battle View
  if (costumeId === 'maisanDosa') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = softOutline;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, -9, 21, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-7, -19, 14, 10, 3);
    ctx.fill();
    ctx.stroke();
  } else {
    // 3D Backwards Snapback Rear Brim Sticking Out Left-Back (exact Side Turnaround Silhouette!)
    if (costumeId !== 'baristaKing') {
      const bVisorGrad = ctx.createLinearGradient(-21, -3, -8, 1.5);
      bVisorGrad.addColorStop(0, shadeHex(style.capMain, 10));
      bVisorGrad.addColorStop(1, shadeHex(style.capDark, -24));
      ctx.fillStyle = bVisorGrad;
      ctx.strokeStyle = softOutline;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-8.5, -4.2);
      ctx.quadraticCurveTo(-22.5, -2.5, -20.5, 1.4);
      ctx.quadraticCurveTo(-14.2, 1.8, -7.8, -1.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 3D Spherical Cap Crown
    const bCapGrad = ctx.createRadialGradient(-3, -11, 1.5, -1, -4, 13.5);
    bCapGrad.addColorStop(0, shadeHex(style.capMain, 38));
    bCapGrad.addColorStop(0.55, style.capMain);
    bCapGrad.addColorStop(1, shadeHex(style.capDark, -22));
    ctx.fillStyle = bCapGrad;
    ctx.strokeStyle = softOutline;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-1, -3.5, 11.8, Math.PI * 0.98, Math.PI * -0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front Forelock Tuft Poking Out Ahead of Cap Rim (exact Side Turnaround Detail!)
    if (costumeId !== 'ginsengPadding' && costumeId !== 'baristaKing') {
      ctx.fillStyle = '#181d1b';
      ctx.beginPath();
      ctx.moveTo(8.5, -6.8);
      ctx.lineTo(13.2, -7.6);
      ctx.lineTo(10.8, -5.2);
      ctx.lineTo(12.6, -4.0);
      ctx.lineTo(8.2, -4.2);
      ctx.closePath();
      ctx.fill();
    }

    if (costumeId === 'ginsengPadding') {
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(-1, -17.2, 4.5, 2.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Near 3D Sculpted Ear Poking Up Through Cap with Spring Bounce!
  ctx.save();
  ctx.translate(-3.0, -9.8);
  ctx.rotate(-0.18 - earSpring);
  const nearEarGrad = ctx.createLinearGradient(-4, -22, 4, 0);
  nearEarGrad.addColorStop(0, '#6a7872');
  nearEarGrad.addColorStop(0.55, '#46504c');
  nearEarGrad.addColorStop(1, '#262d2a');
  ctx.fillStyle = nearEarGrad;
  ctx.strokeStyle = softOutline;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-3.5, 0);
  ctx.quadraticCurveTo(-6.5, -11, 0, -23);
  ctx.quadraticCurveTo(6.5, -11, 3.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const nearInner = ctx.createLinearGradient(0, -19, 0, -2);
  nearInner.addColorStop(0, '#9c8376');
  nearInner.addColorStop(1, '#d8c7bb');
  ctx.fillStyle = nearInner;
  ctx.beginPath();
  ctx.moveTo(-1.8, -2);
  ctx.quadraticCurveTo(-3.6, -10.5, 0.4, -18.5);
  ctx.quadraticCurveTo(3.8, -10.5, 2.0, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle Floating Music Note while grooving in battle
  ctx.fillStyle = 'rgba(255, 209, 102, 0.85)';
  ctx.font = '900 10px sans-serif';
  ctx.fillText('♪', -18, -18 + Math.sin(t * 6) * 3);

  ctx.restore();
  ctx.restore();
}

function drawMonster(ctx, m) {
  ctx.save();
  ctx.translate(m.x, m.y);
  const s = m.scale;
  ctx.scale(s, s);
  const bob = Math.sin(m.anim * 9) * 2.5;

  // Ground Aura / Shadow
  if (m.type === 'goldenThief') {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 15, 22, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (m.isBoss) {
    ctx.fillStyle = 'rgba(255, 50, 50, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 16, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 15, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (m.type === 'goldenThief') {
    // 🦝 돌발 몬스터: 황금 당근 도둑 (Sneaky Masked Bandit Raccoon with Giant 24K Golden Carrot Sack!)
    const hop = Math.abs(Math.sin(m.anim * 13)) * -5;

    // Striped Raccoon Tail
    ctx.fillStyle = '#78716c';
    ctx.beginPath();
    ctx.ellipse(16, 2 + hop, 10, 5, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(14, -1 + hop, 3, 7);
    ctx.fillRect(20, 0 + hop, 3, 6);

    // Bulging Green Treasure Sack on Back + Glowing 24K Golden Carrot Sticking Out!
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(8, -10 + hop, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 24K Shining Golden Carrot Poking Out of the Sack
    ctx.save();
    ctx.translate(13, -22 + hop);
    ctx.rotate(0.45);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(-3, -9, 6, 5);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.lineTo(-5.5, -5);
    ctx.lineTo(5.5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Sneaky Bandit Body & Navy Hooded Cloak
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-2, 0 + hop, 12, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Raccoon Head & Pointed Ears
    ctx.fillStyle = '#a8a29e';
    ctx.beginPath();
    ctx.arc(-11, -11 + hop, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16, -18 + hop);
    ctx.lineTo(-13, -25 + hop);
    ctx.lineTo(-9, -19 + hop);
    ctx.fill();

    // Black Bandit Eye-Mask & Gleaming Mischievous Eyes
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-20, -14 + hop, 15, 5.5);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-18, -12.5 + hop, 3.2, 2.5);
    ctx.fillRect(-11, -12.5 + hop, 3.2, 2.5);

    // Overhead Escape Countdown Bar & "터치!" Tag
    const escRatio = Math.max(0, (m.escapeTimer || 0) / (m.maxEscapeTimer || 10));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(-22, -38, 44, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-22, -38, 44 * escRatio, 5);
    ctx.font = '900 8.5px "Noto Sans KR", sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(`💰터치! ${(m.escapeTimer || 0).toFixed(1)}s`, -24, -41);
  } else if (m.type === 'wolf') {
    // 🐺 늑대 (Agile Gray Wolf)
    ctx.fillStyle = '#57606f';
    ctx.beginPath();
    ctx.ellipse(0, 0 + bob, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-15, -8 + bob, 10, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-18, -14 + bob);
    ctx.lineTo(-14, -23 + bob);
    ctx.lineTo(-10, -14 + bob);
    ctx.fill();
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(-19, -10 + bob, 3, 2);
  } else if (m.type === 'tiger') {
    // 🐯 호랑이 (Striped Fierce Tiger)
    ctx.fillStyle = '#f77f00';
    ctx.beginPath();
    ctx.ellipse(0, 0 + bob, 19, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-16, -8 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.fillRect(-6, -10 + bob, 3, 14);
    ctx.fillRect(2, -10 + bob, 3, 14);
    ctx.fillRect(9, -8 + bob, 3, 12);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-20, -5 + bob, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffec99';
    ctx.fillRect(-20, -11 + bob, 3, 3);
  } else if (m.type === 'firebear') {
    // 🔥 불곰 (Blazing Fire Bear)
    ctx.fillStyle = `rgba(255, ${100 + Math.sin(m.anim * 20) * 60}, 0, 0.55)`;
    ctx.beginPath();
    ctx.arc(2, -6 + bob, 24 + Math.sin(m.anim * 18) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a2511';
    ctx.beginPath();
    ctx.ellipse(0, -2 + bob, 21, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-16, -11 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-13, -21 + bob, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5400';
    ctx.fillRect(-21, -13 + bob, 4, 3);
  } else if (m.type === 'puma') {
    // 🐆 보스 1: 거대 퓨마 (Giant Predator Puma)
    ctx.fillStyle = '#c9935b';
    ctx.beginPath();
    ctx.ellipse(0, -2 + bob, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9c6b3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(18, -4 + bob);
    ctx.quadraticCurveTo(32, -18 + bob, 26, -26 + bob);
    ctx.stroke();
    ctx.fillStyle = '#c9935b';
    ctx.beginPath();
    ctx.arc(-18, -10 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d2612';
    ctx.beginPath();
    ctx.arc(-15, -19 + bob, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffea00';
    ctx.fillRect(-23, -12 + bob, 4, 3);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(-24, -4 + bob);
    ctx.lineTo(-22, 2 + bob);
    ctx.lineTo(-20, -4 + bob);
    ctx.fill();
  } else if (m.type === 'lion') {
    // 🦁 보스 2: 거대사자왕 (Giant Lion King with Golden Crown)
    ctx.fillStyle = '#e09f3e';
    ctx.beginPath();
    ctx.ellipse(2, -2 + bob, 23, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#780000';
    ctx.beginPath();
    ctx.arc(-15, -10 + bob, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4a261';
    ctx.beginPath();
    ctx.arc(-18, -10 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    // Golden Crown
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(-23, -23 + bob);
    ctx.lineTo(-25, -31 + bob);
    ctx.lineTo(-19, -27 + bob);
    ctx.lineTo(-15, -33 + bob);
    ctx.lineTo(-11, -27 + bob);
    ctx.lineTo(-7, -31 + bob);
    ctx.lineTo(-9, -23 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff2a2a';
    ctx.fillRect(-23, -12 + bob, 4, 3);
  } else if (m.type === 'ginsengling') {
    // 🧧 진안 홍삼 동자 (Cute Red Ginseng Sprout Spirit)
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -2 + bob, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Green Ginseng Leaves on Head
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(-5, -18 + bob, 6, 3, -0.4, 0, Math.PI * 2);
    ctx.ellipse(5, -18 + bob, 6, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    // Glowing Eyes
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-6, -6 + bob, 3, 3);
    ctx.fillRect(1, -6 + bob, 3, 3);
  } else if (m.type === 'ginsengGolem') {
    // 🧧 특산물 보스: 천년 홍삼 골렘 (1,000-Year Crimson-Gold Ginseng Golem)
    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.beginPath();
    ctx.arc(0, -6 + bob, 28 + Math.sin(m.anim * 8) * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Rugged Crimson Ginseng Root Body & Muscular Arms
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-18, -22 + bob, 36, 32, 10);
    ctx.fill();
    ctx.stroke();

    // Golden Saponin Veins
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-8, -16 + bob);
    ctx.lineTo(-2, -4 + bob);
    ctx.lineTo(-9, 6 + bob);
    ctx.moveTo(8, -14 + bob);
    ctx.lineTo(3, -2 + bob);
    ctx.lineTo(10, 6 + bob);
    ctx.stroke();

    // Lush Crown of Ginseng Leaves & Red Berries
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.ellipse(-10, -26 + bob, 9, 4.5, -0.35, 0, Math.PI * 2);
    ctx.ellipse(10, -26 + bob, 9, 4.5, 0.35, 0, Math.PI * 2);
    ctx.ellipse(0, -29 + bob, 8, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-3, -31 + bob, 2.5, 0, Math.PI * 2);
    ctx.arc(3, -31 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Fierce Golden Golem Eyes
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-12, -12 + bob, 6, 4);
    ctx.fillRect(2, -12 + bob, 6, 4);
  }

  // Monster Legs
  ctx.fillStyle = '#222';
  const step = Math.sin(m.anim * 10) * 4;
  ctx.fillRect(-12 + step, 8, 5, 9);
  ctx.fillRect(8 - step, 8, 5, 9);

  // Stun Stars Overhead when hit by Hee-Haw Sonic Boom
  if (m.stunTimer && m.stunTimer > 0) {
    ctx.fillStyle = '#fde047';
    ctx.font = '900 10px sans-serif';
    ctx.fillText('⭐💫', -12, -32 + Math.sin(m.anim * 12) * 2);
  } else if (m.slowedBySherbet) {
    // Sherbet Slime Frost Drip & -80% Slow Tag
    ctx.fillStyle = 'rgba(103, 232, 249, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 17, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#67e8f9';
    ctx.font = '900 8.5px "Noto Sans KR", sans-serif';
    ctx.fillText('🍧-80%', -15, -31 + Math.sin(m.anim * 8) * 1.5);
  }

  // Normal Monster Overhead HP Bar
  if (!m.isBoss && m.hp < m.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(-16, -28, 32, 4);
    ctx.fillStyle = '#ef233c';
    ctx.fillRect(-16, -28, 32 * Math.max(0, m.hp / m.maxHp), 4);
  }
  ctx.restore();
}

// ==================== WEAPON, HORSESHOE & HAY CART 2D MODELS ====================
function drawWeaponModel(ctx, weaponId, x, y, scale = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  if (weaponId === 'carrotMic') {
    // 🎤 힙합 당근 마이크
    ctx.fillStyle = '#ff7b00';
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(-4.5, -3);
    ctx.lineTo(4.5, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, -6.5, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5.5, -6.5);
    ctx.lineTo(5.5, -6.5);
    ctx.stroke();
  } else if (weaponId === 'horseshoeBoomerang') {
    // 🪃 강철 편자 부메랑
    drawHorseshoeModel(ctx, 0, 0, 9.5, 0.2, '#e2e8f0', '#38bdf8');
  } else if (weaponId === 'ginsengNunchaku') {
    // 🧧 진안 홍삼 쌍절곤
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-5, -7);
    ctx.quadraticCurveTo(0, -12, 5, -7);
    ctx.stroke();
    [-5.5, 5.5].forEach(rx => {
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(rx - 3, -7, 6, 16, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(rx - 2.5, -6, 5, 2.5);
    });
  } else if (weaponId === 'yongdamSpeaker') {
    // 🔊 용담호 골든 붐캐논
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-8, -7, 16, 14, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  } else if (weaponId === 'maisanSword') {
    // 🗡️ 마이산 천지 청광검
    ctx.fillStyle = '#7dd3fc';
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(4.2, 3);
    ctx.lineTo(-4.2, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-6.5, 3, 13, 3);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-2, 6, 4, 6);
  } else {
    // 🥕 유기농 생당근 (Default)
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(0, -9, 4.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7b00';
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(-5, -6);
    ctx.lineTo(5, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawWeaponProjectile(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const wId = p.weaponId || 'carrotBasic';

  if (wId === 'carrotMic') {
    ctx.fillStyle = '#f472b6';
    ctx.font = '900 14px sans-serif';
    ctx.fillText('♪', -5, 5);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.stroke();
  } else if (wId === 'horseshoeBoomerang') {
    drawHorseshoeModel(ctx, 0, 0, 7.5, t * 18, '#e2e8f0', '#38bdf8');
  } else if (wId === 'ginsengNunchaku') {
    ctx.rotate(t * 20);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-8, -2.5, 16, 5);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-2, -2.5, 4, 5);
  } else if (wId === 'yongdamSpeaker') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 8, -0.9, 0.9);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-3, 0, 5, -0.9, 0.9);
    ctx.stroke();
  } else if (wId === 'maisanSword') {
    // Crescent Azure Sword Aura (마이산 청광 검기)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-2, 0, 12, -0.95, 0.95);
    ctx.quadraticCurveTo(3, 0, -2, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Crisp Carrot Bullet
    ctx.fillStyle = '#38b000';
    ctx.fillRect(-9, -2, 4, 4);
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHorseshoeModel(ctx, x, y, r, rot, mainColor, rimColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = r * 0.52;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, Math.PI * 0.22, Math.PI * 1.78);
  ctx.stroke();

  ctx.strokeStyle = mainColor;
  ctx.lineWidth = r * 0.3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, Math.PI * 0.22, Math.PI * 1.78);
  ctx.stroke();
  ctx.restore();
}

function drawHayCartModel(ctx, x, y, wheelRot = 0, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Hay Bale & Carrot Bombs Piled High
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#713f12';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -14, 15, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ff7b00';
  ctx.beginPath();
  ctx.ellipse(-4, -20, 6, 3.2, -0.3, 0, Math.PI * 2);
  ctx.ellipse(6, -19, 6, 3.2, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Wooden Cart Body
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-20, -14, 40, 16, 3);
  ctx.fill();
  ctx.stroke();

  // Spinning Wooden Wheels
  [-11, 11].forEach(wx => {
    ctx.save();
    ctx.translate(wx, 4);
    ctx.rotate(wheelRot);
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.restore();
  });

  ctx.restore();
}

function drawSherbetSlangiBall(ctx, x, y, radius, t) {
  ctx.save();
  ctx.translate(x, y);
  const sx = 1 + Math.sin(t * 20) * 0.13;
  const sy = 1 - Math.sin(t * 20) * 0.13;
  ctx.scale(sx, sy);

  // Fiery-Frost Meteor Wake + Wakppu Neon Slime Glow
  const glow = ctx.createRadialGradient(0, 0, radius * 0.2, -8, -10, radius * 1.8);
  glow.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
  glow.addColorStop(0.5, 'rgba(34, 211, 238, 0.65)');
  glow.addColorStop(0.8, 'rgba(244, 114, 182, 0.45)');
  glow.addColorStop(1, 'rgba(244, 114, 182, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(-4, -4, radius * 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Wobbly Wakppu-Ball Slime Body + Trailing Jelly Droplets
  ctx.fillStyle = '#22d3ee';
  ctx.strokeStyle = '#0e7490';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const wob = radius + Math.sin(ang * 5 + t * 16) * (radius * 0.15);
    const px = Math.cos(ang) * wob;
    const py = Math.sin(ang) * wob;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute Slime Ear Nubs on Top ("슬랑이" 실루엣)
  ctx.fillStyle = '#67e8f9';
  ctx.beginPath();
  ctx.arc(-radius * 0.48, -radius * 0.72, radius * 0.24, 0, Math.PI * 2);
  ctx.arc(radius * 0.48, -radius * 0.72, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Strawberry-Mint Sherbet Scoop Cap
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.ellipse(-radius * 0.12, -radius * 0.28, radius * 0.65, radius * 0.38, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Glossy Jelly Highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.ellipse(-radius * 0.32, -radius * 0.36, radius * 0.28, radius * 0.15, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Cute Wakppu-Ball Slime Expression (> w < / o w o)
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-radius * 0.26, radius * 0.08, radius * 0.12, 0, Math.PI * 2);
  ctx.arc(radius * 0.26, radius * 0.08, radius * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-radius * 0.29, radius * 0.04, radius * 0.045, 0, Math.PI * 2);
  ctx.arc(radius * 0.23, radius * 0.04, radius * 0.045, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-radius * 0.16, radius * 0.22);
  ctx.quadraticCurveTo(-radius * 0.08, radius * 0.32, 0, radius * 0.22);
  ctx.quadraticCurveTo(radius * 0.08, radius * 0.32, radius * 0.16, radius * 0.22);
  ctx.stroke();

  ctx.restore();
}

function drawSherbetPuddle(ctx, pd) {
  const fade = pd.life < 0.8 ? pd.life / 0.8 : 1;
  ctx.save();
  ctx.translate(pd.x, pd.y + 10);
  ctx.globalAlpha = Math.max(0, fade);

  // Splatty Sherbet Slime Outer Puddle Shape ("왁뿌!" 페인트/슬라임 스플랫)
  ctx.fillStyle = 'rgba(34, 211, 238, 0.62)';
  ctx.strokeStyle = 'rgba(165, 243, 252, 0.92)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const pts = 20;
  for (let i = 0; i < pts; i++) {
    const ang = (i / pts) * Math.PI * 2;
    const splatWave = 1 + 0.14 * Math.sin(ang * 5 + 1.2) + 0.05 * Math.sin(pd.anim * 6 + i);
    const px = Math.cos(ang) * pd.rx * splatWave;
    const py = Math.sin(ang) * pd.ry * splatWave;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner Pink-Mint Sherbet Swirl Layer
  ctx.fillStyle = 'rgba(244, 114, 182, 0.38)';
  ctx.beginPath();
  ctx.ellipse(-8, 1, pd.rx * 0.62, pd.ry * 0.55, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Bubbling Sherbet Blobs & Ice Crystals
  for (let b = 0; b < 5; b++) {
    const bx = ((b - 2) * 32) + Math.sin(pd.anim * 3 + b) * 6;
    const by = Math.cos(pd.anim * 2.5 + b * 1.7) * 6;
    const br = 3.5 + Math.abs(Math.sin(pd.anim * 5 + b)) * 2.5;
    ctx.fillStyle = b % 2 === 0 ? '#e0f2fe' : '#fbcfe8';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Remaining 5s Duration Label on Puddle
  ctx.font = '900 9.5px "Noto Sans KR", sans-serif';
  ctx.fillStyle = '#083344';
  ctx.fillText(`🍧 샤베트 웅덩이 -80% (${pd.life.toFixed(1)}s)`, -56, 4);
  ctx.fillStyle = '#ecfeff';
  ctx.fillText(`🍧 샤베트 웅덩이 -80% (${pd.life.toFixed(1)}s)`, -57, 3);

  ctx.restore();
}

function drawModeledSkillPreview(ctx, skillId) {
  ctx.clearRect(0, 0, 56, 56);
  if (skillId === 'sherbet') {
    // Mini Sherbet Puddle Splat + Cute Wakppu Sherbet Ball
    ctx.fillStyle = 'rgba(34, 211, 238, 0.55)';
    ctx.beginPath();
    ctx.ellipse(28, 43, 21, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawSherbetSlangiBall(ctx, 28, 24, 13, 0.4);
  } else if (skillId === 'meteor') {
    ctx.save();
    ctx.translate(28, 28);
    ctx.rotate(0.75);
    ctx.fillStyle = 'rgba(255, 84, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-3, 0, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38b000';
    ctx.beginPath();
    ctx.ellipse(-16, 0, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7b00';
    ctx.beginPath();
    ctx.moveTo(17, 0);
    ctx.lineTo(-12, -9);
    ctx.lineTo(-12, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (skillId === 'heeHaw') {
    ctx.save();
    ctx.translate(22, 30);
    // Hip-Hop Megaphone
    ctx.fillStyle = '#f72585';
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.lineTo(6, -12);
    ctx.lineTo(6, 8);
    ctx.lineTo(-12, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-15, -3, 4, 6);
    // Sonic Rings
    ctx.strokeStyle = '#4cc9f0';
    ctx.lineWidth = 2;
    [11, 17, 23].forEach(r => {
      ctx.beginPath();
      ctx.arc(4, -2, r, -0.6, 0.6);
      ctx.stroke();
    });
    ctx.restore();
  } else if (skillId === 'stampede') {
    drawHorseshoeModel(ctx, 20, 32, 11, -0.4, '#fde047', '#f59e0b');
    drawHorseshoeModel(ctx, 35, 23, 12, 0.3, '#fef08a', '#d97706');
  } else if (skillId === 'hayCart') {
    drawHayCartModel(ctx, 28, 32, 0.4, 0.68);
  }
}


/**
 * ============================================================================
 * 3. UI, AGITE BASECAMP & HELPER CONTROLS
 * ============================================================================
 */
function showToast(message) {
  const toast = document.getElementById('toastMsg');
  toast.textContent = message;
  toast.style.opacity = '1';
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.style.opacity = '0';
  }, 1800);
}

function setRandomSpeech(customText) {
  const bubble = document.getElementById('speechBubble');
  if (!bubble) return;
  bubble.textContent = customText || BONGSIK_QUOTES[Math.floor(Math.random() * BONGSIK_QUOTES.length)];
  speechTimer = 4.5;
}

function tapAgiteHero(e) {
  ensureAudio();
  if (activeAgiteVisitor && e) {
    const r = lobbyCanvas.getBoundingClientRect();
    const lx = ((e.clientX - r.left) / Math.max(1, r.width)) * 460;
    const ly = ((e.clientY - r.top) / Math.max(1, r.height)) * 220;
    if (Math.hypot(lx - 128, ly - 155) < 42) {
      claimAgiteVisitorGift();
      return;
    }
  }
  if (bgmEnabled && !bgmTimer) startBgmLoop();
  const bonus = Math.max(3, Math.round(4 * maxStage * getGoldMultiplier()));
  gold += bonus;
  agiteJump = 1.0;
  playTone(520 + Math.random() * 140, 0.09, 'triangle', 0.05);

  const tapLines = [
    `"앗 간지러워! 비상금 +${bonus}G 떨어졌다!"`,
    `"히이잉~ 터치 보너스 +${bonus}G 챙기세요!"`,
    `"열심히 모아서 당근 빌딩 세우자! (+${bonus}G)"`,
    `"오늘 텐션 최고! 비트 주세요~ ♪ (+${bonus}G)"`
  ];
  setRandomSpeech(tapLines[Math.floor(Math.random() * tapLines.length)]);

  const rect = lobbyCanvas.getBoundingClientRect();
  const clickX = e ? ((e.clientX - rect.left) / Math.max(1, rect.width)) * 460 : 230;
  const clickY = e ? ((e.clientY - rect.top) / Math.max(1, rect.height)) * 220 : 120;

  agiteFloatingTexts.push({
    x: Math.max(60, Math.min(400, clickX)),
    y: Math.max(50, Math.min(180, clickY)),
    text: `+${bonus}G 💰`,
    life: 0.9
  });
  for (let i = 0; i < 6; i++) {
    agiteParticles.push({
      x: 230 + (Math.random() - 0.5) * 30,
      y: 145,
      vx: (Math.random() - 0.5) * 110,
      vy: -40 - Math.random() * 80,
      color: i % 2 === 0 ? '#ffd166' : '#f472b6',
      life: 0.55
    });
  }
  updateUI();
}

function stepStartStage(delta) {
  const limit = Math.max(2, maxStage);
  selectedStartStage = Math.max(1, Math.min(limit, selectedStartStage + delta));
  playTone(440, 0.06, 'sine', 0.04);
  updateStartStageDisplay();
}

function updateStartStageDisplay() {
  const stgLbl = document.getElementById('selectedStageLabel');
  const bossLbl = document.getElementById('selectedStageBossLabel');
  const landmark = getJinanLandmark(selectedStartStage);
  if (stgLbl) stgLbl.textContent = `${selectedStartStage}층 · ${landmark.shortTitle}`;
  if (bossLbl) {
    const isPuma = selectedStartStage % 2 === 1;
    bossLbl.textContent = isPuma ? '보스: 거대 퓨마' : '보스: 거대사자왕';
  }
}



const AGITE_ROOM_META = {
  quest:     { title: '📜 퀘스트방', sub: '자동 알바 수익 & 아지트 방문객·목표 미션' },
  upgrade:   { title: '⚔️ 강화방', sub: '기본 스탯·필살기 쿨감 강화 & 대장간/옷장' },
  companion: { title: '🧚 동료방', sub: '최대 5마리 정예 펫 소환·교대·강화' },
  artifact:  { title: '🏺 유물방', sub: '환생해도 유지되는 영구 보물 강화' },
  rebirth:   { title: '🔄 환생방', sub: '1층 복귀 후 황금 편자 열쇠 정산' }
};

function openAgiteRoom(tab) {
  ensureAudio();
  currentAgiteTab = tab;
  rebirthConfirmPending = false;
  const modal = document.getElementById('agiteRoomModal');
  const titleEl = document.getElementById('agiteRoomTitle');
  const subEl = document.getElementById('agiteRoomSubtitle');
  const goldEl = document.getElementById('agiteRoomGoldBadge');
  const meta = AGITE_ROOM_META[tab] || AGITE_ROOM_META.quest;
  if (titleEl) titleEl.textContent = meta.title;
  if (subEl) subEl.textContent = meta.sub;
  if (goldEl) goldEl.textContent = `💰 ${gold.toLocaleString()} · 🔑 ${keys}`;
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
  playTone(540, 0.08, 'triangle', 0.05);
  renderAgiteTab(true);
}

function closeAgiteRoom() {
  const modal = document.getElementById('agiteRoomModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
  rebirthConfirmPending = false;
  updateUI();
}

function switchAgiteTab(tab) {
  currentAgiteTab = tab;
  rebirthConfirmPending = false;
  const tabs = ['quest', 'upgrade', 'companion', 'artifact', 'rebirth'];
  tabs.forEach(t => {
    const lobbyBtn = document.getElementById(`agiteTabBtn_${t}`);
    if (lobbyBtn) {
      lobbyBtn.className =
        t === tab
          ? 'py-2.5 border-b-2 border-amber-400 text-amber-300 bg-slate-800/60 transition'
          : 'py-2.5 border-b-2 border-transparent text-slate-400 hover:text-slate-200 transition';
    }
    const battleBtn = document.getElementById(`battleTabBtn_${t}`);
    if (battleBtn) {
      battleBtn.className =
        t === tab
          ? 'py-2 border-b-2 border-amber-400 text-amber-300 bg-slate-800/60 transition'
          : 'py-2 border-b-2 border-transparent text-slate-400 hover:text-slate-200 transition';
    }
  });
  renderAgiteTab(true);
}

function dismissCompanion(cId) {
  const comp = companions.find(c => c.id === cId);
  if (!comp || comp.summonTimeLeft <= 0) return;
  comp.summonTimeLeft = 0;
  hero.hp = Math.min(hero.hp, getEffectiveMaxHp());
  playTone(340, 0.09, 'sine', 0.05);
  showToast(`↩️ [${comp.shortName}] 출전 해제 (대기 복귀)`);
  updateUI();
  renderAgiteTab(true);
  saveGameData(true);
}

function summonCompanion(cId) {
  const comp = companions.find(c => c.id === cId);
  if (!comp) return;
  if (!isPetConditionMet(comp)) {
    showToast(`🔒 해금 조건 미달성: [${comp.unlockCondLabel}]을 먼저 달성해 주세요!`);
    playTone(180, 0.16, 'sawtooth', 0.06);
    return;
  }

  // First summon costs summonCost; re-summoning/extending 30m costs a light snacks fee (30% of summonCost)
  const fee = comp.unlocked ? Math.max(20, Math.round(comp.summonCost * 0.3)) : comp.summonCost;
  if (gold < fee) {
    showToast('💰 소환에 필요한 골드가 부족합니다!');
    playTone(180, 0.14, 'sawtooth', 0.05);
    return;
  }

  // Enforce MAX_ACTIVE_COMPANIONS = 5: if already 5 active and this one isn't active yet, retire the one with least time left
  const wasActive = comp.summonTimeLeft > 0;
  let retiredComp = null;
  if (!wasActive) {
    const activeList = getActiveCompanionsList();
    if (activeList.length >= MAX_ACTIVE_COMPANIONS) {
      activeList.sort((a, b) => a.summonTimeLeft - b.summonTimeLeft);
      retiredComp = activeList[0];
      if (retiredComp) {
        retiredComp.summonTimeLeft = 0;
      }
    }
  }

  gold -= fee;
  comp.unlocked = true;
  comp.summonTimeLeft = SUMMON_DURATION_SEC; // Full 30:00 summon duration!
  comp.cd = 0.2;
  hero.hp = Math.min(getEffectiveMaxHp(), hero.hp + Math.round(getEffectiveMaxHp() * 0.25));

  playTone(660, 0.14, 'triangle', 0.07);
  setTimeout(() => playTone(880, 0.22, 'triangle', 0.08), 100);

  if (retiredComp) {
    showToast(`🔄 최대 ${MAX_ACTIVE_COMPANIONS}마리 출전! [${retiredComp.shortName}] 교대 ➔ [${comp.shortName}] 출격!`);
    setRandomSpeech(`"최대 ${MAX_ACTIVE_COMPANIONS}마리 정예 출전! [${retiredComp.shortName}] 대신 [${comp.shortName}] 출격!"`);
  } else if (!wasActive) {
    showToast(`✨ [${comp.shortName}] 30분 소환 완료! (출전 ${getActiveCompanionsList().length}/${MAX_ACTIVE_COMPANIONS})`);
    setRandomSpeech(`"든든한 동료 [${comp.shortName}] 소환!! 30분 동안 기본 버프 받고 같이 공격하자!"`);
  } else {
    showToast(`⏳ [${comp.shortName}] 소환 시간 30:00 충전 완료!`);
  }

  updateUI();
  renderAgiteTab(true);
  saveGameData(true);
}

function upgradeCompanion(cId) {
  const comp = companions.find(c => c.id === cId);
  if (!comp || !comp.unlocked) return;
  if (gold < comp.upgradeCost) {
    showToast('💰 동료 강화 골드가 부족합니다!');
    return;
  }

  gold -= comp.upgradeCost;
  comp.lv += 1;
  comp.upgradeCost = Math.round(comp.upgradeCost * 1.55);
  // Bonus: upgrading also tops up summon duration if currently active!
  if (comp.summonTimeLeft > 0) {
    comp.summonTimeLeft = Math.min(SUMMON_DURATION_SEC, comp.summonTimeLeft + 300);
  }
  hero.hp = Math.min(getEffectiveMaxHp(), hero.hp + Math.round(getEffectiveMaxHp() * 0.15));

  playTone(580, 0.14, 'triangle', 0.07);
  showToast(`⬆️ [${comp.shortName}] Lv.${comp.lv} 강화 완료! 공격력·소환버프 상승!`);
  updateUI();
  renderAgiteTab(true);
  saveGameData(true);
}

function getQuestReward(q) {
  const lv = Math.max(1, q.lv);
  return Math.round(q.baseReward * Math.pow(1.26, lv - 1) * getGoldMultiplier());
}

function buyOrUpgradeQuest(qId) {
  const q = quests.find(item => item.id === qId);
  if (!q || gold < q.cost) return;
  gold -= q.cost;
  if (!q.unlocked) {
    q.unlocked = true;
    q.lv = 1;
  } else {
    q.lv++;
  }
  q.cost = Math.round(q.cost * 1.42);
  playTone(620, 0.1, 'triangle', 0.06);
  setRandomSpeech(`"${q.name} Lv.${q.lv} 달성! 자동 수익 달달하다~"`);
  updateUI();
  renderAgiteTab(true);
}

function buyArtifact(artId) {
  const art = artifacts[artId];
  if (!art || keys < art.keyCost) return;
  keys -= art.keyCost;
  art.lv++;
  art.keyCost = Math.round(art.keyCost * 1.6 + 1);
  hero.hp = getEffectiveMaxHp();
  playTone(740, 0.16, 'triangle', 0.07);
  setRandomSpeech(`"오오! 유물 [${art.name}] 강화 성공! 힘이 솟는다!"`);
  updateUI();
  renderAgiteTab(true);
  saveGameData(true);
}

// ==================== 🎯 SHORT-TERM MILESTONE MISSIONS & REBIRTH STEP-UP ====================
let claimedMissionIds = [];

const JINAN_MISSIONS = [
  {
    id: 'thiefCatch1',
    icon: '🦝',
    title: '황금 당근 도둑 1회 검거',
    desc: '돌발 출현하는 당근 도둑을 터치·공격해 잡기',
    keyReward: 2,
    goldReward: 250,
    check: () => WEAPON_ORDER.slice(1).some(wId => WEAPONS[wId].unlocked) || keys >= 1 || bbqPartyCount >= 1
  },
  {
    id: 'bbqFeast1',
    icon: '🍖',
    title: '옥탑방 흑돼지 바비큐 개시',
    desc: '진안 흑돼지 바비큐 파티를 1회 이상 켜기',
    keyReward: 2,
    goldReward: 300,
    check: () => bbqPartyCount >= 1 || bbqBuffTimeLeft > 0
  },
  {
    id: 'stage5Push',
    icon: '⛰️',
    title: '마이산 고지 5층 돌파',
    desc: '최고 5층 도달 (필살기 AUTO 해금 구간)',
    keyReward: 3,
    goldReward: 600,
    check: () => Math.max(stage, maxStage) >= 5
  },
  {
    id: 'weaponMerge1',
    icon: '🔨',
    title: '대장간 상위 무기 1종 이상 해금',
    desc: '무기 뽑기 또는 3합성으로 상위 무기 획득',
    keyReward: 3,
    goldReward: 800,
    check: () => ['carrotMic', 'horseshoeBoomerang', 'ginsengNunchaku', 'yongdamSpeaker', 'maisanSword'].some(id => WEAPONS[id].unlocked)
  },
  {
    id: 'homeMove1',
    icon: '🏕️',
    title: '글램핑장 이상 아지트 이사',
    desc: '아지트 부동산에서 Lv.2 이상으로 승급',
    keyReward: 4,
    goldReward: 1500,
    check: () => unlockedHomeTier >= 1
  },
  {
    id: 'stage12Push',
    icon: '🏯',
    title: '한옥별장 구간 12층 돌파',
    desc: '최고 12층 도달 및 보스 연쇄 격파',
    keyReward: 6,
    goldReward: 3500,
    check: () => Math.max(stage, maxStage) >= 12
  }
];

function getClaimableMissions() {
  return JINAN_MISSIONS.filter(m => !claimedMissionIds.includes(m.id) && m.check());
}

function getNextRebirthMilestone() {
  const curRef = Math.max(stage, maxStage);
  const curKeys = getRebirthKeyReward();
  if (curRef < 2) {
    return { nextStage: 2, nextKeys: Math.floor(1 * 2 + Math.pow(1, 1.35)), deltaKeys: Math.floor(1 * 2 + Math.pow(1, 1.35)) };
  }
  const nextStg = curRef + 1;
  const nextKeys = Math.floor((nextStg - 1) * 2 + Math.pow(nextStg - 1, 1.35));
  return {
    nextStage: nextStg,
    nextKeys,
    deltaKeys: Math.max(1, nextKeys - curKeys)
  };
}

function claimMissionReward(missionId) {
  const m = JINAN_MISSIONS.find(item => item.id === missionId);
  if (!m || claimedMissionIds.includes(missionId) || !m.check()) return;
  claimedMissionIds.push(missionId);
  keys += m.keyReward;
  const bonusGold = Math.round(m.goldReward * getGoldMultiplier());
  gold += bonusGold;
  ensureAudio();
  playTone(587.3, 0.1, 'triangle', 0.07);
  setTimeout(() => playTone(880, 0.2, 'triangle', 0.08), 90);
  showToast(`🎯 [${m.title}] 달성! 🔑+${m.keyReward} · 💰+${bonusGold.toLocaleString()}G 수령!`);
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function claimAllAvailableMissions() {
  const readyList = getClaimableMissions();
  if (readyList.length === 0) return;
  let sumKeys = 0;
  let sumGold = 0;
  const mult = getGoldMultiplier();
  readyList.forEach(m => {
    claimedMissionIds.push(m.id);
    sumKeys += m.keyReward;
    sumGold += Math.round(m.goldReward * mult);
  });
  keys += sumKeys;
  gold += sumGold;
  ensureAudio();
  playTone(523.2, 0.1, 'triangle', 0.07);
  setTimeout(() => playTone(784.0, 0.12, 'triangle', 0.08), 90);
  setTimeout(() => playTone(1046.5, 0.24, 'triangle', 0.09), 180);
  showToast(`🎯 목표 미션 ${readyList.length}건 일괄 수령! 🔑+${sumKeys} · 💰+${sumGold.toLocaleString()}G!`);
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function getRebirthKeyReward() {
  const refStage = Math.max(stage, maxStage);
  if (refStage < 2) return 0;
  return Math.floor((refStage - 1) * 2 + Math.pow(refStage - 1, 1.35));
}

function triggerRebirth() {
  const reward = getRebirthKeyReward();
  if (reward <= 0) return;
  if (!rebirthConfirmPending) {
    rebirthConfirmPending = true;
    renderAgiteTab(true);
    return;
  }
  rebirthConfirmPending = false;
  const prevStageBeforeRebirth = stage;
  trackEvent('rebirth', { stage: prevStageBeforeRebirth, keys: reward });
  keys += reward;

  // Reset run stats like Kim Bong-sik Rebirth, keeping Keys, Artifacts, MaxStage & Skills
  gold = 50;
  stage = 1;
  wave = 1;
  selectedStartStage = 1;
  hero.atk = 22;
  hero.atkRate = 1.5;
  hero.targets = 2;
  hero.maxHp = 200;
  hero.hp = getEffectiveMaxHp();

  upgrades.atk = { lv: 1, cost: 30 };
  upgrades.spd = { lv: 1, cost: 40 };
  upgrades.multi = { lv: 1, cost: 80 };
  upgrades.hp = { lv: 1, cost: 35 };

  quests[0].lv = 1; quests[0].unlocked = true; quests[0].cost = 25; quests[0].progress = 0;
  quests[1].lv = 0; quests[1].unlocked = false; quests[1].cost = 120; quests[1].progress = 0;
  quests[2].lv = 0; quests[2].unlocked = false; quests[2].cost = 450; quests[2].progress = 0;

  playTone(523, 0.14, 'triangle', 0.08);
  setTimeout(() => playTone(784, 0.25, 'triangle', 0.08), 130);
  setRandomSpeech(`"환생 완료!! 황금 열쇠 +${reward}개 획득! 소환 중인 동료와 유물은 그대로 유지된다!"`);
  showToast(`🔄 환생 완료! 황금 열쇠 +${reward}개 획득!`);
  if (gameState === 'PLAYING') {
    spawnWave();
  }
  updateStartStageDisplay();
  updateUI();
  renderAgiteTab(true);
  saveGameData(true);
}

function getActiveTabContainer() {
  if (gameState === 'LOBBY') {
    const roomModal = document.getElementById('agiteRoomModal');
    if (roomModal && !roomModal.classList.contains('hidden')) {
      return document.getElementById('agiteRoomBody');
    }
    return document.getElementById('agiteTabContent');
  }
  return document.getElementById('battleTabContent');
}

function renderAgiteTab(rebuild = false) {
  const box = getActiveTabContainer();
  if (!box) return;

  // Fast-path progress bar update for Quest tab so buttons remain smoothly clickable
  if (!rebuild && currentAgiteTab === 'quest' && box.querySelector('[data-quest-prog="flyer"]')) {
    quests.forEach(q => {
      const bar = box.querySelector(`[data-quest-prog="${q.id}"]`);
      const btn = box.querySelector(`[data-quest-btn="${q.id}"]`);
      if (bar) {
        const pct = q.unlocked ? Math.min(100, (q.progress / q.duration) * 100) : 0;
        bar.style.width = `${pct}%`;
      }
      if (btn) btn.disabled = gold < q.cost;
    });
    return;
  }

  // Fast-path countdown update for Companion tab so buttons remain smoothly clickable
  if (!rebuild && currentAgiteTab === 'companion' && box.querySelector('[data-comp-timer]')) {
    companions.forEach(comp => {
      const timerEl = box.querySelector(`[data-comp-timer="${comp.id}"]`);
      const sumBtn = box.querySelector(`[data-comp-summon-btn="${comp.id}"]`);
      const upgBtn = box.querySelector(`[data-comp-upg-btn="${comp.id}"]`);
      const highestReached = Math.max(stage, maxStage);
      const stageLocked = highestReached < comp.reqStage;
      const fee = comp.unlocked ? Math.max(20, Math.round(comp.summonCost * 0.3)) : comp.summonCost;

      if (timerEl) {
        if (comp.summonTimeLeft > 0) {
          timerEl.textContent = `⏱️ ${formatSummonTime(comp.summonTimeLeft)} 공격·버프중`;
          timerEl.className = 'text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 whitespace-nowrap';
        } else {
          timerEl.textContent = stageLocked ? '🔒 50층 돌파' : (comp.unlocked ? `대기중 (Lv.${comp.lv})` : '미소환');
          timerEl.className = 'text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 whitespace-nowrap';
        }
      }
      if (sumBtn && !stageLocked) {
        sumBtn.disabled = gold < fee;
      }
      if (upgBtn) {
        upgBtn.disabled = gold < comp.upgradeCost;
      }
    });
    return;
  }

  if (!rebuild) return;

  if (currentAgiteTab === 'quest') {
    const curHome = getActiveHomeStats();
    const qSpdPct = Math.round(curHome.questSpdBonus * 100);
    const readyMissions = getClaimableMissions();
    const nextClaimable = readyMissions[0];
    const visitorBannerHtml = activeAgiteVisitor
      ? `
      <div class="flex items-center justify-between gap-2 bg-gradient-to-r from-cyan-950/85 via-sky-900/75 to-indigo-950/85 border border-cyan-400/60 px-2.5 py-2 rounded-xl mb-0.5 shadow">
        <div class="min-w-0">
          <div class="text-[11px] font-black text-cyan-200 truncate">${activeAgiteVisitor.icon} 아지트 방문객: ${activeAgiteVisitor.name}</div>
          <div class="text-[10px] text-cyan-100/85 truncate">${activeAgiteVisitor.line}</div>
        </div>
        <button onclick="claimAgiteVisitorGift()" class="game-btn-blue px-2.5 py-1.5 rounded-lg text-[11px] font-black text-white whitespace-nowrap cursor-pointer">
          🎁 선물받기
        </button>
      </div>`
      : '';
    const missionBannerHtml = nextClaimable
      ? `
      <div class="flex items-center justify-between gap-2 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-rose-500/20 border border-amber-400/60 px-2.5 py-2 rounded-xl mb-0.5 shadow">
        <div class="min-w-0">
          <div class="text-[11px] font-black text-amber-200 truncate">🎯 목표 달성! ${nextClaimable.icon} ${nextClaimable.title} (${readyMissions.length}건)</div>
          <div class="text-[10px] text-amber-100/85 truncate">보상: 🔑+${nextClaimable.keyReward} · 💰+${Math.round(nextClaimable.goldReward * getGoldMultiplier()).toLocaleString()}G</div>
        </div>
        <button onclick="${readyMissions.length > 1 ? 'claimAllAvailableMissions()' : `claimMissionReward('${nextClaimable.id}')`}" class="game-btn-gold px-2.5 py-1.5 rounded-lg text-[11px] font-black whitespace-nowrap cursor-pointer">
          ${readyMissions.length > 1 ? `🎁 일괄수령(${readyMissions.length})` : '🎁 보상받기'}
        </button>
      </div>`
      : '';
    box.innerHTML = `
      ${buildDailyAndWeeklyQuestTopHtml()}
      ${visitorBannerHtml}
      ${missionBannerHtml}
      <div class="flex items-center justify-between bg-emerald-950/50 border border-emerald-500/35 px-2.5 py-1.5 rounded-xl mb-0.5">
        <div class="min-w-0">
          <div class="text-[11px] font-black text-emerald-200 truncate">${curHome.icon} 현재 아지트: ${curHome.name}</div>
          <div class="text-[10px] text-emerald-300/85 truncate">알바 진행속도 +${qSpdPct}% · 골드 +${Math.round(curHome.goldBonus * 100)}% 영구 적용중</div>
        </div>
        <button onclick="openHomeModal()" class="game-btn-hay px-2.5 py-1 rounded-lg text-[11px] font-black text-white whitespace-nowrap cursor-pointer">
          🏠 이사·승급
        </button>
      </div>
      ${quests.map(q => {
        const reward = getQuestReward(q);
        const effDur = q.duration / getQuestSpeedMultiplier();
        const pct = q.unlocked ? Math.min(100, (q.progress / q.duration) * 100) : 0;
        return `
          <div class="bg-[#20283a] p-2.5 rounded-xl border border-slate-700/70 flex flex-col gap-1.5">
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="text-xs font-black text-white truncate">
                  ${q.icon} ${q.name}
                  <span class="text-amber-300 ml-1">${q.unlocked ? `Lv.${q.lv}` : '미개방'}</span>
                </div>
                <div class="text-[11px] text-slate-400">
                  ${effDur.toFixed(1)}초마다 <strong class="text-amber-300">+${reward.toLocaleString()}G</strong> 자동 획득
                </div>
              </div>
              <button data-quest-btn="${q.id}" onclick="buyOrUpgradeQuest('${q.id}')" ${gold < q.cost ? 'disabled' : ''} class="game-btn-gold px-3 py-2 rounded-xl font-black text-xs min-w-[92px] whitespace-nowrap">
                ${q.unlocked ? `강화 💰${q.cost.toLocaleString()}` : `시작 💰${q.cost.toLocaleString()}`}
              </button>
            </div>
            <div class="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
              <div data-quest-prog="${q.id}" class="h-full bg-gradient-to-r from-amber-400 to-orange-500 transition-none" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      }).join('')}
    `;
  } else if (currentAgiteTab === 'upgrade') {
    const skillNames = equippedSkills.map(id => `${SKILLS[id].icon}Lv.${SKILLS[id].lv}`).join(' · ');
    const activeSyns = getActiveSynergies();
    const synBannerHtml = activeSyns.length > 0
      ? `<div class="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/50 text-[10px] font-black text-amber-200 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap">
          <span>⚡ 활성 시너지(${activeSyns.length}):</span>
          ${activeSyns.map(s => `<span class="px-1.5 py-0.5 rounded bg-slate-900/90 text-amber-300 border border-amber-400/30">${s.icon} ${s.name}</span>`).join('')}
        </div>`
      : `<div class="px-2.5 py-1 rounded-xl bg-slate-900/75 border border-slate-800 text-[10px] font-bold text-slate-400 truncate">
          💡 힌트: 특정 무기·옷장·동료 조합 시 추가 시너지 발동! (예: 바리스타+브루, 도사복+청광검)
        </div>`;
    const curCostume = COSTUMES[equippedCostume];
    const curWeapon = WEAPONS[equippedWeapon];
    const effAtk = getEffectiveAtk();
    const effMaxHp = getEffectiveMaxHp();
    const effSpd = getEffectiveAtkRate();
    const effTargets = getEffectiveTargets();
    const equippedUpgradeRows = equippedSkills.map((sId, idx) => {
      const sk = SKILLS[sId];
      if (!sk) return '';
      const isMax = sk.lv >= sk.maxLv;
      const nextCd = calcSkillCooldown(sk.baseCd, Math.min(sk.maxLv, sk.lv + 1));
      return `
        <div class="flex items-center justify-between bg-indigo-950/45 px-3 py-2 rounded-xl border border-indigo-400/35">
          <div class="min-w-0 pr-2">
            <div class="text-xs font-extrabold text-indigo-100 truncate">
              ${sk.icon} [필살기${idx + 1}] ${sk.shortName}
              <span class="text-cyan-300 ml-1">${isMax ? 'Lv.MAX' : `Lv.${sk.lv}`}</span>
            </div>
            <div class="text-[11px] text-cyan-200/90">
              ${isMax ? `⏱️ 최소 쿨타임 ${sk.maxCd.toFixed(1)}s 달성! (위력 +${(sk.lv - 1) * 10}%)` : `⏱️ 쿨타임 ${sk.maxCd.toFixed(1)}s ➔ <strong class="text-amber-300">${nextCd.toFixed(1)}s</strong> · 위력 +10%`}
            </div>
          </div>
          <button onclick="upgradeSkill('${sId}')" ${isMax || gold < sk.cost ? 'disabled' : ''} class="game-btn-blue px-2.5 py-2 rounded-xl font-black text-xs min-w-[88px] text-white whitespace-nowrap">
            ${isMax ? 'MAX' : `쿨감 💰${sk.cost.toLocaleString()}`}
          </button>
        </div>
      `;
    }).join('');
    box.innerHTML = `
      ${synBannerHtml}
      <div class="grid grid-cols-3 gap-1.5">
        <button onclick="openWeaponModal()" class="py-2 px-2 rounded-xl bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/50 text-[11px] font-extrabold text-amber-100 flex flex-col items-start transition">
          <span class="text-[10px] text-amber-300">🔨 대장간</span>
          <span class="text-white font-black truncate w-full text-left">${curWeapon.icon} ${curWeapon.shortName}</span>
        </button>
        <button onclick="openCostumeModal()" class="py-2 px-2 rounded-xl bg-pink-600/30 hover:bg-pink-600/45 border border-pink-400/50 text-[11px] font-extrabold text-pink-100 flex flex-col items-start transition">
          <span class="text-[10px] text-pink-300">👕 옷장</span>
          <span class="text-white font-black truncate w-full text-left">${curCostume.icon} ${curCostume.shortName}</span>
        </button>
        <button onclick="openSkillModal()" class="py-2 px-2 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/45 border border-indigo-400/50 text-[11px] font-extrabold text-indigo-100 flex flex-col items-start transition">
          <span class="text-[10px] text-indigo-300">🎒 필살기 강화</span>
          <span class="text-white font-black truncate w-full text-left">${skillNames}</span>
        </button>
      </div>
      ${equippedUpgradeRows}
      <div class="flex items-center justify-between bg-[#21293a] px-3 py-2 rounded-xl border border-slate-700/60">
        <div>
          <div class="text-xs font-extrabold text-slate-100">⚔️ 기본 공격력 <span class="text-amber-300 ml-1">Lv.${upgrades.atk.lv}</span></div>
          <div class="text-[11px] text-slate-400">총 공격력 ${effAtk.toLocaleString()} (무기·옷장·유물·동료 포함)</div>
        </div>
        <button onclick="buyUpgrade('atk'); renderAgiteTab(true);" ${gold < upgrades.atk.cost ? 'disabled' : ''} class="game-btn-gold px-3 py-2 rounded-xl font-black text-xs min-w-[88px]">💰 ${upgrades.atk.cost.toLocaleString()}</button>
      </div>
      <div class="flex items-center justify-between bg-[#21293a] px-3 py-2 rounded-xl border border-slate-700/60">
        <div>
          <div class="text-xs font-extrabold text-slate-100">⚡ 공격 속도 <span class="text-amber-300 ml-1">Lv.${upgrades.spd.lv}</span></div>
          <div class="text-[11px] text-slate-400">초당 ${effSpd.toFixed(2)}회 발사</div>
        </div>
        <button onclick="buyUpgrade('spd'); renderAgiteTab(true);" ${gold < upgrades.spd.cost ? 'disabled' : ''} class="game-btn-gold px-3 py-2 rounded-xl font-black text-xs min-w-[88px]">💰 ${upgrades.spd.cost.toLocaleString()}</button>
      </div>
      <div class="flex items-center justify-between bg-[#21293a] px-3 py-2 rounded-xl border border-slate-700/60">
        <div>
          <div class="text-xs font-extrabold text-slate-100">💥 다중 웨이브 타격 <span class="text-amber-300 ml-1">Lv.${upgrades.multi.lv}</span></div>
          <div class="text-[11px] text-slate-400">동시 타겟 ${effTargets}마리</div>
        </div>
        <button onclick="buyUpgrade('multi'); renderAgiteTab(true);" ${gold < upgrades.multi.cost ? 'disabled' : ''} class="game-btn-gold px-3 py-2 rounded-xl font-black text-xs min-w-[88px]">💰 ${upgrades.multi.cost.toLocaleString()}</button>
      </div>
      <div class="flex items-center justify-between bg-[#21293a] px-3 py-2 rounded-xl border border-slate-700/60">
        <div>
          <div class="text-xs font-extrabold text-slate-100">❤️ 최대 체력 & 회복 <span class="text-amber-300 ml-1">Lv.${upgrades.hp.lv}</span></div>
          <div class="text-[11px] text-slate-400">최대 체력 ${effMaxHp.toLocaleString()}</div>
        </div>
        <button onclick="buyUpgrade('hp'); renderAgiteTab(true);" ${gold < upgrades.hp.cost ? 'disabled' : ''} class="game-btn-gold px-3 py-2 rounded-xl font-black text-xs min-w-[88px]">💰 ${upgrades.hp.cost.toLocaleString()}</button>
      </div>
    `;
  } else if (currentAgiteTab === 'companion') {
    const activeCount = companions.filter(c => c.summonTimeLeft > 0).length;
    const unlockedPetCount = companions.filter(c => c.unlocked).length;
    box.innerHTML = `
      <div class="flex items-center justify-between px-1 mb-0.5">
        <span class="text-[11px] font-bold text-slate-300">🐾 진안 펫 <strong class="text-amber-300">${companions.length}종</strong> · 📅출석 ${loginDays}일차 · 해금 ${unlockedPetCount}/${companions.length}</span>
        <span class="text-[11px] font-black text-emerald-300">출전중: ${activeCount}/${MAX_ACTIVE_COMPANIONS}</span>
      </div>
      ${companions.map(comp => {
        const condMet = isPetConditionMet(comp);
        const stageLocked = !condMet;
        const isActive = comp.summonTimeLeft > 0;
        const fee = comp.unlocked ? Math.max(20, Math.round(comp.summonCost * 0.3)) : comp.summonCost;
        const canSummon = condMet && gold >= fee;
        const canUpgrade = comp.unlocked && gold >= comp.upgradeCost;
        const isBuru = comp.id === 'buru';
        const buffPct = Math.round((comp.id === 'hyobi'
          ? 0.25 + (comp.lv - 1) * 0.10
          : comp.id === 'bangul'
          ? 0.30 + (comp.lv - 1) * 0.12
          : comp.id === 'tabi'
          ? 0.30 + (comp.lv - 1) * 0.15
          : comp.id === 'buru'
          ? 0.60 + (comp.lv - 1) * 0.25
          : ((comp.buffAtk || comp.buffHp || comp.buffGold || 0.12) * (1 + (comp.lv - 1) * 0.15))) * 100);
        const buffTypeLabel = comp.id === 'bangul' || (comp.buffHp && !comp.buffAtk)
          ? '최대체력'
          : ((comp.id === 'tabi' || (comp.buffGold && !comp.buffAtk)) ? '골드획득' : (comp.id === 'buru' ? '총공격력' : '공격력'));

        return `
          <div class="flex items-center gap-2.5 p-2.5 rounded-xl border ${
            isBuru
              ? (isActive ? 'bg-sky-950/65 border-sky-400/80' : 'bg-slate-900/90 border-sky-500/30')
              : (isActive ? 'bg-[#1f2d3d] border-emerald-400/65' : 'bg-[#1e2536] border-slate-700/70')
          }">
            <div class="w-12 h-12 rounded-xl bg-slate-950/80 border border-slate-700 flex-shrink-0 flex items-center justify-center overflow-hidden">
              <canvas data-comp-preview="${comp.id}" width="48" height="48" style="width:48px;height:48px;"></canvas>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-1 flex-wrap">
                <span class="text-xs font-black ${isBuru ? 'text-sky-300' : 'text-white'} truncate">${comp.name}</span>
                <span class="text-[10px] font-black text-amber-300">Lv.${comp.lv}</span>
                <span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-cyan-200 border border-slate-700">${comp.unlockCondLabel || '진안 펫'}</span>
                <span data-comp-timer="${comp.id}" class="${
                  isActive
                    ? 'text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 whitespace-nowrap'
                    : 'text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 whitespace-nowrap'
                }">
                  ${isActive ? `⏱️ ${formatSummonTime(comp.summonTimeLeft)} 공격·버프중` : (stageLocked ? '🔒 조건미달' : (comp.unlocked ? '소환 대기중' : '해금가능'))}
                </span>
              </div>
              <div class="text-[10px] text-amber-200 font-bold mt-0.5">
                ✨ 소환 버프: ${buffTypeLabel} +${buffPct}% · ${comp.atkInterval.toFixed(1)}초마다 직접 공격
              </div>
              <div class="text-[10px] text-slate-400 leading-snug truncate">${comp.role}</div>
            </div>
            <div class="flex flex-col gap-1 flex-shrink-0">
              <button data-comp-summon-btn="${comp.id}" onclick="summonCompanion('${comp.id}')" ${!canSummon ? 'disabled' : ''} class="${
                stageLocked ? 'game-btn-blue' : (isActive ? 'game-btn-hay' : 'game-btn-gold')
              } px-2.5 py-1.5 rounded-lg font-black text-[11px] min-w-[92px] whitespace-nowrap">
                ${
                  stageLocked
                    ? `🔒 조건미달`
                    : (isActive ? `⏳ 30분리필 💰${fee.toLocaleString()}` : `📣 30분소환 💰${fee.toLocaleString()}`)
                }
              </button>
              ${
                isActive
                  ? `<button onclick="dismissCompanion('${comp.id}')" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-950/80 text-rose-200 border border-rose-500/40 font-black text-[10px] min-w-[92px] whitespace-nowrap cursor-pointer">
                      ↩️ 출전해제
                    </button>`
                  : ''
              }
              ${
                comp.unlocked
                  ? `<button data-comp-upg-btn="${comp.id}" onclick="upgradeCompanion('${comp.id}')" ${!canUpgrade ? 'disabled' : ''} class="game-btn-blue px-2.5 py-1 rounded-lg font-black text-[10px] min-w-[92px] whitespace-nowrap">
                      ⬆️ 강화 💰${comp.upgradeCost.toLocaleString()}
                    </button>`
                  : ''
              }
            </div>
          </div>
        `;
      }).join('')}
    `;

    // Draw live 2D sprite previews inside each Companion card
    companions.forEach(comp => {
      const pCanvas = box.querySelector(`[data-comp-preview="${comp.id}"]`);
      if (pCanvas) {
        const pCtx = pCanvas.getContext('2d');
        pCtx.clearRect(0, 0, 48, 48);
        drawCompanion(pCtx, comp.id, 24, 31, performance.now() / 1000, 0.92);
      }
    });
  } else if (currentAgiteTab === 'artifact') {
    box.innerHTML = `
      <div class="flex items-center justify-between px-1 mb-0.5">
        <span class="text-[11px] font-bold text-slate-300">🏺 환생해도 사라지지 않는 영구 보물!</span>
        <span class="text-[11px] font-black text-amber-300">보유 열쇠: 🔑 ${keys}</span>
      </div>
      ${Object.values(artifacts).map(art => `
        <div class="flex items-center justify-between bg-[#21293a] px-3 py-2.5 rounded-xl border border-amber-500/25">
          <div>
            <div class="text-xs font-black text-white">
              ${art.icon} ${art.name} <span class="text-amber-300 ml-1">Lv.${art.lv}</span>
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">${art.desc}</div>
          </div>
          <button onclick="buyArtifact('${art.id}')" ${keys < art.keyCost ? 'disabled' : ''} class="game-btn-gold px-3 py-2 rounded-xl font-black text-xs min-w-[84px]">
            🔑 ${art.keyCost}
          </button>
        </div>
      `).join('')}
    `;
  } else if (currentAgiteTab === 'rebirth') {
    const reward = getRebirthKeyReward();
    const stepUp = getNextRebirthMilestone();
    box.innerHTML = `
      <div class="bg-[#20283a] p-3.5 rounded-2xl border border-slate-700 flex flex-col gap-2.5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-black text-amber-300">🔄 중년당나귀의 결단: 환생 시스템</span>
          <span class="text-[11px] font-bold text-slate-400">최고 기록: ${maxStage}층</span>
        </div>
        <p class="text-xs text-slate-300 leading-relaxed">
          1층으로 돌아가 골드와 일반 강화를 초기화하는 대신 <strong class="text-amber-300">🔑 황금 편자 열쇠</strong>를 획득합니다. <strong class="text-sky-300">소환 중인 동료 타이머·강화 레벨과 유물은 영구 유지</strong>됩니다!
        </p>
        <div class="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800 flex flex-col gap-1.5">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-300">지금 환생 시 획득 열쇠</span>
            <span class="text-sm font-black text-amber-300">🔑 +${reward}개</span>
          </div>
          <div class="flex items-center justify-between pt-1.5 border-t border-slate-800 text-[11px]">
            <span class="font-bold text-cyan-300">📈 ${stepUp.nextStage}층 돌파 시 예상 열쇠</span>
            <span class="font-black text-emerald-300">🔑 +${stepUp.nextKeys}개 (+${stepUp.deltaKeys} 추가!)</span>
          </div>
        </div>
        <button onclick="triggerRebirth()" ${reward <= 0 ? 'disabled' : ''} class="game-btn-sonic w-full py-3 rounded-xl text-xs sm:text-sm font-black text-white">
          ${reward <= 0 ? '2층 이상 돌파 시 환생 가능' : (rebirthConfirmPending ? `⚠️ 정말 환생할까요? (한 번 더 누르면 +${reward}🔑 획득)` : `🔄 지금 환생하기 (+${reward} 🔑)`)}
        </button>
      </div>
    `;
  }
}


function setSpeed(spd, btn) {
  gameSpeed = spd;
  document.querySelectorAll('.spd-btn').forEach(b => {
    b.className = 'spd-btn px-1.5 py-1 rounded-md text-[11px] font-extrabold bg-slate-800 text-slate-300 border border-slate-700';
  });
  btn.className = 'spd-btn px-1.5 py-1 rounded-md text-[11px] font-extrabold bg-amber-400 text-slate-900 border border-amber-300';
  showToast(`⚡ 전투 속도 ${spd}배속 적용`);
}

function toggleDev() {
  if (!IS_DEV) return;
  const panel = document.getElementById('devPanel');
  panel.classList.toggle('hidden');
  panel.classList.toggle('flex');
}

function addTestGold() {
  if (!IS_DEV) return;
  gold += 5000;
  showToast('💰 테스트 골드 +5,000G 지급!');
  updateUI();
}

function addTestKeys() {
  if (!IS_DEV) return;
  keys += 10;
  showToast('🔑 테스트 황금 열쇠 +10개 지급!');
  updateUI();
  renderAgiteTab(true);
}

function unlockStage50Test() {
  if (!IS_DEV) return;
  maxStage = Math.max(maxStage, 51);
  stage = 51;
  selectedStartStage = 51;
  gold += 5000;
  checkProgressionUnlocks(true);
  if (gameState === 'PLAYING') {
    wave = 1;
    spawnWave();
  }
  updateStartStageDisplay();
  switchAgiteTab('companion');
  showToast('☕ 51층 돌파 처리 완료! [브루]·[명물도감]·[필살기 AUTO] 모두 해금!');
  updateUI();
}

function unlockCodexAndAutoTest() {
  if (!IS_DEV) return;
  maxStage = Math.max(maxStage, AUTO_SKILL_UNLOCK_STAGE);
  stage = Math.max(stage, AUTO_SKILL_UNLOCK_STAGE);
  selectedStartStage = Math.max(selectedStartStage, AUTO_SKILL_UNLOCK_STAGE);
  checkProgressionUnlocks(false);
  updateStartStageDisplay();
  openCodexModal();
  updateUI();
}

// ==================== 📖 JINAN SPECIALTY CODEX & 🤖 SKILL AUTO-CAST CONTROLS ====================
function toggleAutoSkill() {
  ensureAudio();
  const highest = Math.max(stage, maxStage);
  if (!autoSkillUnlocked && highest < AUTO_SKILL_UNLOCK_STAGE) {
    showToast(`🔒 최고 ${AUTO_SKILL_UNLOCK_STAGE}층 도달 시 [필살기 AUTO 자동 시전]이 오픈됩니다! (현재 ${highest}/${AUTO_SKILL_UNLOCK_STAGE}층)`);
    playTone(190, 0.14, 'sawtooth', 0.05);
    return;
  }
  autoSkillUnlocked = true;
  autoSkillEnabled = !autoSkillEnabled;
  playTone(autoSkillEnabled ? 680 : 340, 0.1, 'triangle', 0.06);
  showToast(autoSkillEnabled ? '🤖 필살기 AUTO 시전 ON! 쿨타임마다 자동 발동합니다.' : '✋ 필살기 AUTO 시전 OFF (수동 조작 모드)');
  updateUI();
  saveGameData(false);
}

function openCodexModal() {
  ensureAudio();
  const highest = Math.max(stage, maxStage);
  if (highest < CODEX_UNLOCK_STAGE) {
    showToast(`🔒 최고 ${CODEX_UNLOCK_STAGE}층 도달 시 [📖 진안 명물도감]이 오픈됩니다! (현재 ${highest}/${CODEX_UNLOCK_STAGE}층)`);
    playTone(190, 0.14, 'sawtooth', 0.05);
    return;
  }
  const modal = document.getElementById('codexModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  renderCodexModalCards();
}

function closeCodexModal() {
  const modal = document.getElementById('codexModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  renderAgiteTab(true);
  updateUI();
}

function claimCodexReward(codexId) {
  const item = JINAN_CODEX.find(c => c.id === codexId);
  if (!item || claimedCodexIds.includes(codexId) || !item.check()) return;

  claimedCodexIds.push(codexId);
  keys += item.keyReward;
  if (!equippedTitle) {
    equippedTitle = item.titleName;
  }
  hero.hp = getEffectiveMaxHp();

  ensureAudio();
  playTone(587.3, 0.1, 'triangle', 0.07);
  setTimeout(() => playTone(880.0, 0.22, 'triangle', 0.08), 100);

  showToast(`📖 [${item.name}] 도감 등록! 🔑+${item.keyReward} · ${item.bonusLabel} 영구 적용!`);
  setRandomSpeech(`"진안 명물 [${item.name}] 수집 완료!! 칭호 [${item.titleName}] 획득~ 히이잉!"`);
  renderCodexModalCards();
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function claimAllCodexRewards() {
  let claimedCount = 0;
  let totalKeys = 0;
  JINAN_CODEX.forEach(item => {
    if (!claimedCodexIds.includes(item.id) && item.check()) {
      claimedCodexIds.push(item.id);
      keys += item.keyReward;
      totalKeys += item.keyReward;
      if (!equippedTitle) equippedTitle = item.titleName;
      claimedCount++;
    }
  });

  if (claimedCount === 0) {
    showToast('📖 현재 새로 수령할 수 있는 도감 보상이 없습니다.');
    playTone(220, 0.1, 'sine', 0.05);
    return;
  }

  hero.hp = getEffectiveMaxHp();
  ensureAudio();
  playTone(523.2, 0.1, 'triangle', 0.07);
  setTimeout(() => playTone(784.0, 0.12, 'triangle', 0.08), 90);
  setTimeout(() => playTone(1046.5, 0.24, 'triangle', 0.09), 180);

  showToast(`🎁 명물도감 ${claimedCount}종 일괄 등록! 황금 열쇠 🔑+${totalKeys}개 획득!`);
  renderCodexModalCards();
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function equipCodexTitle(titleName) {
  equippedTitle = equippedTitle === titleName ? '' : titleName;
  ensureAudio();
  playTone(620, 0.09, 'triangle', 0.06);
  showToast(equippedTitle ? `🏅 명예 칭호 [${equippedTitle}] 장착!` : '🏅 칭호를 해제했습니다.');
  renderCodexModalCards();
  updateUI();
  saveGameData(true);
}

function renderCodexModalCards() {
  const container = document.getElementById('codexCardsContainer');
  const badge = document.getElementById('codexProgressBadge');
  const summary = document.getElementById('codexBuffSummary');
  const claimAllBtn = document.getElementById('claimAllCodexBtn');
  if (!container) return;

  if (badge) badge.textContent = `${claimedCodexIds.length} / ${JINAN_CODEX.length} 수집`;
  const totals = getCodexBuffTotals();
  if (summary) {
    summary.textContent = `✨ 도감 누적: 공 +${Math.round(totals.atkPct * 100)}% · 체 +${Math.round(totals.hpPct * 100)}% · 골드 +${Math.round(totals.goldPct * 100)}%${totals.spdAdd > 0 ? ` · 공속 +${totals.spdAdd}/s` : ''}`;
  }
  if (claimAllBtn) {
    claimAllBtn.disabled = !hasClaimableCodexReward();
  }

  container.innerHTML = JINAN_CODEX.map(item => {
    const isClaimed = claimedCodexIds.includes(item.id);
    const isReady = !isClaimed && item.check();
    const isTitleEquipped = equippedTitle === item.titleName;

    return `
      <div class="flex items-center gap-2.5 p-2.5 rounded-xl border-2 transition ${
        isReady
          ? 'bg-teal-950/60 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.22)]'
          : (isClaimed ? 'bg-slate-800/85 border-teal-500/45' : 'bg-slate-900/75 border-slate-800 opacity-80')
      }">
        <div class="w-12 h-12 rounded-xl bg-slate-950/90 border border-slate-700 flex-shrink-0 flex items-center justify-center text-2xl">
          ${isClaimed || isReady ? item.icon : '❔'}
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1 flex-wrap">
            <span class="text-xs font-black text-white truncate">${item.name}</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/30">[${item.titleName}]</span>
          </div>
          <div class="text-[10px] font-bold text-amber-300 mt-0.5">🎁 🔑+${item.keyReward} · ${item.bonusLabel}</div>
          <div class="text-[10px] text-slate-400 truncate">${isClaimed ? item.lore : `달성 조건: ${item.condLabel}`}</div>
        </div>
        <div class="flex flex-col gap-1 flex-shrink-0">
          ${
            isClaimed
              ? `<button onclick="equipCodexTitle('${item.titleName}')" class="${
                  isTitleEquipped ? 'game-btn-hay' : 'game-btn-blue'
                } px-2.5 py-1.5 rounded-lg font-black text-[11px] min-w-[78px] text-white whitespace-nowrap cursor-pointer">
                  ${isTitleEquipped ? '🏅 칭호중' : '🏅 칭호장착'}
                </button>`
              : `<button onclick="claimCodexReward('${item.id}')" ${!isReady ? 'disabled' : ''} class="game-btn-gold px-2.5 py-1.5 rounded-lg font-black text-[11px] min-w-[78px] whitespace-nowrap cursor-pointer">
                  ${isReady ? `🎁 수령(+${item.keyReward}🔑)` : '🔒 미달성'}
                </button>`
          }
        </div>
      </div>
    `;
  }).join('');
}


// ==================== SKILL LOADOUT MODAL (2-SKILL LIMIT) ====================
function openSkillModal() {
  const modal = document.getElementById('skillModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.getElementById('skillModalNotice').textContent = '';
  renderSkillModalCards();
}

function closeSkillModal() {
  const notice = document.getElementById('skillModalNotice');
  if (equippedSkills.length < 2) {
    if (notice) {
      notice.className = 'text-[11px] font-bold text-center text-rose-400 min-h-[16px] mb-1';
      notice.textContent = '⚠️ 전투에 사용할 필살기 2가지를 모두 선택해 주세요!';
    }
    playTone(190, 0.12, 'sawtooth', 0.05);
    return;
  }
  const modal = document.getElementById('skillModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
  renderSkillLoadoutSummary();
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function toggleEquipSkill(skillId) {
  ensureAudio();
  const notice = document.getElementById('skillModalNotice');
  const idx = equippedSkills.indexOf(skillId);
  if (idx !== -1) {
    equippedSkills.splice(idx, 1);
    if (notice) notice.textContent = '';
    playTone(360, 0.08, 'sine', 0.05);
  } else {
    if (equippedSkills.length >= 2) {
      // Replace second slot smoothly or inform player
      equippedSkills[1] = skillId;
      if (notice) {
        notice.className = 'text-[11px] font-bold text-center text-amber-300 min-h-[16px] mb-1';
        notice.textContent = `🔄 슬롯 2 필살기를 [${SKILLS[skillId].shortName}](으)로 교체했습니다!`;
      }
    } else {
      equippedSkills.push(skillId);
      if (notice) notice.textContent = '';
    }
    playTone(580, 0.09, 'triangle', 0.06);
  }
  renderSkillModalCards();
  updateUI();
}

// ==================== 🏠 AGITE REAL ESTATE / MOVING MODAL FUNCTIONS ====================
function canUnlockNextHome() {
  const nextTier = unlockedHomeTier + 1;
  if (nextTier >= AGITE_HOMES.length) return false;
  const nextHome = AGITE_HOMES[nextTier];
  const highestStage = Math.max(stage, maxStage);
  return highestStage >= nextHome.reqStage && gold >= nextHome.goldCost && keys >= nextHome.keyCost;
}

function openHomeModal() {
  ensureAudio();
  const modal = document.getElementById('homeModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  renderHomeModalCards();
}

function closeHomeModal() {
  const modal = document.getElementById('homeModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  renderAgiteTab(true);
  updateUI();
}

function unlockOrSelectHome(tier) {
  ensureAudio();
  const target = AGITE_HOMES[tier];
  if (!target) return;

  if (tier <= unlockedHomeTier) {
    displayedHomeTier = tier;
    playTone(540, 0.09, 'triangle', 0.06);
    setRandomSpeech(target.quote);
    showToast(`🏠 아지트 배경을 [${target.name}](으)로 변경했습니다!`);
    renderHomeModalCards();
    updateUI();
    saveGameData(true);
    return;
  }

  if (tier > unlockedHomeTier + 1) {
    showToast('⚠️ 이전 단계 거처부터 순서대로 이사할 수 있습니다!');
    playTone(190, 0.12, 'sawtooth', 0.05);
    return;
  }

  const highestStage = Math.max(stage, maxStage);
  if (highestStage < target.reqStage) {
    showToast(`🔒 최고 ${target.reqStage}층 도달 시 이사할 수 있습니다! (현재 최고 ${highestStage}층)`);
    playTone(190, 0.12, 'sawtooth', 0.05);
    return;
  }
  if (gold < target.goldCost || keys < target.keyCost) {
    showToast('💰 이사에 필요한 골드 또는 황금 열쇠가 부족합니다!');
    playTone(190, 0.12, 'sawtooth', 0.05);
    return;
  }

  gold -= target.goldCost;
  keys -= target.keyCost;
  unlockedHomeTier = tier;
  displayedHomeTier = tier;
  hero.hp = getEffectiveMaxHp();

  playTone(523.2, 0.1, 'triangle', 0.07);
  setTimeout(() => playTone(659.3, 0.12, 'triangle', 0.08), 90);
  setTimeout(() => playTone(1046.5, 0.24, 'triangle', 0.09), 180);

  setRandomSpeech(target.quote);
  showToast(`🎉 [${target.name}] 이사 성공!! 가문 영구 버프 & 알바 속도 상승!`);
  renderHomeModalCards();
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function testNextHomeUpgrade() {
  if (!IS_DEV) return;
  ensureAudio();
  if (unlockedHomeTier < AGITE_HOMES.length - 1) {
    unlockedHomeTier++;
    displayedHomeTier = unlockedHomeTier;
  } else {
    displayedHomeTier = (displayedHomeTier + 1) % AGITE_HOMES.length;
  }
  const cur = AGITE_HOMES[displayedHomeTier];
  hero.hp = getEffectiveMaxHp();
  setRandomSpeech(cur.quote);
  showToast(`🏠 [테스트] ${cur.name} 적용 완료!`);
  renderAgiteTab(true);
  updateUI();
}

function renderHomeModalCards() {
  const container = document.getElementById('homeCardsContainer');
  const badge = document.getElementById('homeTierBadge');
  const summary = document.getElementById('homeBuffSummary');
  if (!container) return;

  const activeStats = getActiveHomeStats();
  if (badge) badge.textContent = `Lv.${unlockedHomeTier + 1} / ${AGITE_HOMES.length}`;
  if (summary) {
    summary.textContent =
      unlockedHomeTier === 0
        ? '🏡 현재 거처 효과: 기본 옥탑방 (이사 승급 시 공격력·체력·골드·알바속도 영구 상승!)'
        : `🏡 영구 가문 버프: 공 +${Math.round(activeStats.atkBonus * 100)}% · 체 +${Math.round(activeStats.hpBonus * 100)}% · 골드 +${Math.round(activeStats.goldBonus * 100)}% · 알바속도 +${Math.round(activeStats.questSpdBonus * 100)}%`;
  }

  const highestStage = Math.max(stage, maxStage);
  container.innerHTML = AGITE_HOMES.map(h => {
    const isUnlocked = h.tier <= unlockedHomeTier;
    const isDisplayed = h.tier === displayedHomeTier;
    const isNext = h.tier === unlockedHomeTier + 1;
    const canAfford = isNext && highestStage >= h.reqStage && gold >= h.goldCost && keys >= h.keyCost;
    const costLabel =
      h.keyCost > 0
        ? `💰${h.goldCost.toLocaleString()} + 🔑${h.keyCost}`
        : `💰${h.goldCost.toLocaleString()}G`;

    return `
      <div class="flex items-center gap-2.5 p-2.5 rounded-xl border-2 transition ${
        isDisplayed
          ? 'bg-emerald-950/60 border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.2)]'
          : (isUnlocked ? 'bg-slate-800/85 border-slate-600' : 'bg-slate-900/80 border-slate-800')
      }">
        <div class="w-12 h-12 rounded-xl bg-slate-950/90 border border-slate-700 flex-shrink-0 flex items-center justify-center text-2xl">
          ${h.icon}
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1 flex-wrap">
            <span class="text-xs font-black text-white truncate">${h.name}</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${
              isDisplayed ? 'bg-emerald-400 text-slate-950' : (isUnlocked ? 'bg-slate-700 text-emerald-200' : 'bg-slate-800 text-amber-300')
            }">${isDisplayed ? '거주중' : (isUnlocked ? '보유중' : `${h.reqStage}층 해금`)}</span>
          </div>
          <div class="text-[10px] font-bold text-amber-300 mt-0.5">
            ${h.tier === 0 ? '기본 옥탑방 베이스캠프' : `공+${Math.round(h.atkBonus * 100)}% · 체+${Math.round(h.hpBonus * 100)}% · 골드+${Math.round(h.goldBonus * 100)}% · 알바+${Math.round(h.questSpdBonus * 100)}%`}
          </div>
          <div class="text-[10px] text-slate-400 truncate">${h.desc}</div>
        </div>
        <div class="flex-shrink-0">
          ${
            isUnlocked
              ? `<button onclick="unlockOrSelectHome(${h.tier})" ${isDisplayed ? 'disabled' : ''} class="game-btn-hay px-2.5 py-2 rounded-xl font-black text-[11px] min-w-[82px] text-white whitespace-nowrap cursor-pointer">
                  ${isDisplayed ? '🏡 거주중' : '배경적용'}
                </button>`
              : `<button onclick="unlockOrSelectHome(${h.tier})" ${!canAfford ? 'disabled' : ''} class="game-btn-gold px-2.5 py-2 rounded-xl font-black text-[10px] min-w-[86px] whitespace-nowrap cursor-pointer">
                  ${!isNext ? '이전단계 필요' : (highestStage < h.reqStage ? `🔒 ${highestStage}/${h.reqStage}층` : `이사하기\n${costLabel}`)}
                </button>`
          }
        </div>
      </div>
    `;
  }).join('');
}

// ==================== 🔨 WEAPON GACHA & MERGE FORGE FUNCTIONS ====================
function rollSingleWeaponTier(useKey = false, minTier = 0) {
  const r = Math.random();
  let tier = 0;
  if (useKey) {
    // Key pull: A(2) ~ SS(4), small chance SSS(5)
    if (r < 0.50) tier = 2;
    else if (r < 0.82) tier = 3;
    else if (r < 0.97) tier = 4;
    else tier = 5;
  } else {
    if (r < 0.58) tier = 0;
    else if (r < 0.86) tier = 1;
    else if (r < 0.96) tier = 2;
    else if (r < 0.992) tier = 3;
    else tier = 4;
  }
  return Math.max(minTier, tier);
}

function openWeaponModal() {
  ensureAudio();
  const modal = document.getElementById('weaponModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  renderWeaponModalCards();
}

function closeWeaponModal() {
  const modal = document.getElementById('weaponModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  renderAgiteTab(true);
  updateUI();
}

function equipWeapon(wId) {
  const w = WEAPONS[wId];
  if (!w || (!w.unlocked && w.count <= 0)) return;
  equippedWeapon = wId;
  ensureAudio();
  playTone(620, 0.09, 'triangle', 0.06);
  showToast(`⚔️ [${w.icon} ${w.name}] 장착 완료! (${w.bulletDesc})`);
  renderWeaponModalCards();
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function pullWeaponGacha(count, useKey = false) {
  ensureAudio();
  const goldCost = count === 5 ? 1350 : 300 * count;
  if (useKey) {
    if (keys < 1) {
      showToast('🔑 고급 뽑기에 필요한 황금 열쇠가 부족합니다!');
      playTone(180, 0.12, 'sawtooth', 0.05);
      return;
    }
    keys -= 1;
  } else {
    if (gold < goldCost) {
      showToast(`💰 무기 뽑기 골드(${goldCost.toLocaleString()}G)가 부족합니다!`);
      playTone(180, 0.12, 'sawtooth', 0.05);
      return;
    }
    gold -= goldCost;
  }

  const pulledNames = [];
  for (let i = 0; i < count; i++) {
    const guaranteedMin = (!useKey && count >= 5 && i === count - 1) ? 1 : 0;
    const tier = rollSingleWeaponTier(useKey, guaranteedMin);
    const w = WEAPONS[WEAPON_ORDER[tier]];
    w.unlocked = true;
    w.count += 1;
    pulledNames.push(`${w.icon}${w.shortName}`);
    if (w.tier > WEAPONS[equippedWeapon].tier) {
      equippedWeapon = w.id;
    }
  }

  playTone(587.3, 0.09, 'triangle', 0.07);
  setTimeout(() => playTone(880, 0.18, 'triangle', 0.07), 85);

  const notice = document.getElementById('weaponForgeNotice');
  if (notice) {
    notice.textContent = `🎉 획득: ${pulledNames.join(', ')}`;
  }
  showToast(`🔨 무기 뽑기 완료! ${pulledNames.slice(0, 3).join(', ')}${pulledNames.length > 3 ? ` 외 ${pulledNames.length - 3}개` : ''}`);
  renderWeaponModalCards();
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function mergeWeapon(wId) {
  const idx = WEAPON_ORDER.indexOf(wId);
  if (idx < 0 || idx >= WEAPON_ORDER.length - 1) return;
  const cur = WEAPONS[wId];
  const next = WEAPONS[WEAPON_ORDER[idx + 1]];
  if (cur.count < 3) return;

  const pairs = Math.floor(cur.count / 3);
  cur.count -= pairs * 3;
  next.unlocked = true;
  next.count += pairs;
  if (next.tier > WEAPONS[equippedWeapon].tier) {
    equippedWeapon = next.id;
  }

  ensureAudio();
  playTone(659.3, 0.1, 'triangle', 0.07);
  setTimeout(() => playTone(987.8, 0.2, 'triangle', 0.08), 90);
  showToast(`⚒️ 합성 성공! [${next.icon} ${next.name}] +${pairs}개 탄생!`);
  renderWeaponModalCards();
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function mergeAllWeapons() {
  let totalMerged = 0;
  let highestCreated = null;
  for (let i = 0; i < WEAPON_ORDER.length - 1; i++) {
    const cur = WEAPONS[WEAPON_ORDER[i]];
    const next = WEAPONS[WEAPON_ORDER[i + 1]];
    if (cur.count >= 3) {
      const pairs = Math.floor(cur.count / 3);
      cur.count -= pairs * 3;
      next.unlocked = true;
      next.count += pairs;
      totalMerged += pairs;
      highestCreated = next;
      if (next.tier > WEAPONS[equippedWeapon].tier) {
        equippedWeapon = next.id;
      }
    }
  }

  ensureAudio();
  if (totalMerged === 0) {
    showToast('⚒️ 3개 이상 모인 합성 가능한 무기가 없습니다.');
    playTone(220, 0.1, 'sine', 0.05);
    return;
  }

  playTone(523.2, 0.1, 'triangle', 0.07);
  setTimeout(() => playTone(1046.5, 0.22, 'triangle', 0.08), 100);
  const notice = document.getElementById('weaponForgeNotice');
  if (notice && highestCreated) {
    notice.textContent = `⚒️ 일괄 합성 대성공! 최고 [${highestCreated.icon} ${highestCreated.name}] 획득!`;
  }
  showToast(`⚒️ 일괄 합성 완료! 상위 무기 ${totalMerged}회 승급!`);
  renderWeaponModalCards();
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function testWeaponPulls() {
  if (!IS_DEV) return;
  for (let i = 0; i < 10; i++) {
    const tier = rollSingleWeaponTier(false, i === 9 ? 2 : 0);
    const w = WEAPONS[WEAPON_ORDER[tier]];
    w.unlocked = true;
    w.count += 1;
    if (w.tier > WEAPONS[equippedWeapon].tier) {
      equippedWeapon = w.id;
    }
  }
  openWeaponModal();
  showToast('🔨 [테스트] 무료 무기 10연속 뽑기 지급 완료! 일괄 합성을 눌러보세요!');
  updateUI();
}

function renderWeaponModalCards() {
  const container = document.getElementById('weaponCardsContainer');
  const badge = document.getElementById('weaponOwnedBadge');
  const g1 = document.getElementById('gachaBtn1');
  const g5 = document.getElementById('gachaBtn5');
  const gk = document.getElementById('gachaBtnKey');
  const mergeBtn = document.getElementById('mergeAllBtn');
  if (!container) return;

  const unlockedCount = WEAPON_ORDER.filter(id => WEAPONS[id].unlocked).length;
  if (badge) badge.textContent = `${unlockedCount} / ${WEAPON_ORDER.length} 해금`;
  if (g1) g1.disabled = gold < 300;
  if (g5) g5.disabled = gold < 1350;
  if (gk) gk.disabled = keys < 1;
  const anyMergeable = WEAPON_ORDER.slice(0, -1).some(id => WEAPONS[id].count >= 3);
  if (mergeBtn) mergeBtn.disabled = !anyMergeable;

  container.innerHTML = WEAPON_ORDER.map((wId, idx) => {
    const w = WEAPONS[wId];
    const isEquipped = equippedWeapon === wId;
    const canMerge = idx < WEAPON_ORDER.length - 1 && w.count >= 3;

    return `
      <div class="flex items-center gap-2.5 p-2.5 rounded-xl border-2 transition ${
        isEquipped
          ? 'bg-amber-950/55 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.2)]'
          : (w.unlocked ? 'bg-slate-800/85 border-slate-600' : 'bg-slate-900/75 border-slate-800 opacity-75')
      }">
        <div class="w-12 h-12 rounded-xl bg-slate-950/90 border border-slate-700 flex-shrink-0 flex items-center justify-center relative">
          <canvas id="weaponPreview_${wId}" width="48" height="48" style="width:48px;height:48px;"></canvas>
          <span class="absolute bottom-0.5 right-1 px-1 rounded bg-slate-900 text-[9px] font-black text-amber-300">x${w.count}</span>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1 flex-wrap">
            <span class="text-[10px] font-black px-1.5 py-0.5 rounded ${w.gradeCls}">${w.grade}</span>
            <span class="text-xs font-black text-white truncate">${w.icon} ${w.name}</span>
          </div>
          <div class="text-[10px] font-bold text-amber-300 mt-0.5">${w.effectDesc}</div>
          <div class="text-[10px] text-cyan-200/85 truncate">탄환: ${w.bulletDesc}</div>
        </div>
        <div class="flex flex-col gap-1 flex-shrink-0">
          <button onclick="equipWeapon('${wId}')" ${!w.unlocked || isEquipped ? 'disabled' : ''} class="${
            isEquipped ? 'game-btn-hay' : 'game-btn-blue'
          } px-2.5 py-1.5 rounded-lg font-black text-[11px] min-w-[74px] text-white whitespace-nowrap cursor-pointer">
            ${isEquipped ? '장착중' : (w.unlocked ? '장착하기' : '미해금')}
          </button>
          ${
            idx < WEAPON_ORDER.length - 1
              ? `<button onclick="mergeWeapon('${wId}')" ${!canMerge ? 'disabled' : ''} class="game-btn-gold px-2.5 py-1 rounded-lg font-black text-[10px] min-w-[74px] whitespace-nowrap cursor-pointer">
                  합성 (${w.count}/3)
                </button>`
              : ''
          }
        </div>
      </div>
    `;
  }).join('');

  WEAPON_ORDER.forEach(wId => {
    const cvs = document.getElementById(`weaponPreview_${wId}`);
    if (cvs) {
      const wCtx = cvs.getContext('2d');
      wCtx.clearRect(0, 0, 48, 48);
      drawWeaponModel(wCtx, wId, 24, 25, 1.35, 0.25);
    }
  });
}

// ==================== 👕 HIPMANGI COSTUME WARDROBE FUNCTIONS ====================
function openCostumeModal() {
  ensureAudio();
  const modal = document.getElementById('costumeModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  renderCostumeModalCards();
}

function closeCostumeModal() {
  const modal = document.getElementById('costumeModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  renderAgiteTab(true);
  updateUI();
}

function buyOrEquipCostume(cId) {
  ensureAudio();
  const c = COSTUMES[cId];
  if (!c) return;

  if (c.owned) {
    equippedCostume = cId;
    playTone(620, 0.09, 'triangle', 0.06);
    setRandomSpeech(c.quote);
    showToast(`👕 [${c.name}] 착용 완료!`);
    renderCostumeModalCards();
    renderAgiteTab(true);
    updateUI();
    saveGameData(true);
    return;
  }

  if (c.currency === 'gold') {
    if (gold < c.cost) {
      showToast(`💰 코스튬 구매 골드(${c.cost.toLocaleString()}G)가 부족합니다!`);
      playTone(180, 0.12, 'sawtooth', 0.05);
      return;
    }
    gold -= c.cost;
  } else {
    if (keys < c.cost) {
      showToast(`🔑 코스튬 구매 열쇠(${c.cost}개)가 부족합니다!`);
      playTone(180, 0.12, 'sawtooth', 0.05);
      return;
    }
    keys -= c.cost;
  }

  c.owned = true;
  equippedCostume = cId;
  hero.hp = getEffectiveMaxHp();

  playTone(587.3, 0.1, 'triangle', 0.07);
  setTimeout(() => playTone(880.0, 0.2, 'triangle', 0.08), 90);
  setRandomSpeech(c.quote);
  showToast(`✨ [${c.name}] 해금 & 착용 완료! 보유 효과가 영구 적용됩니다!`);
  renderCostumeModalCards();
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function renderCostumeModalCards() {
  const container = document.getElementById('costumeCardsContainer');
  const badge = document.getElementById('costumeCountBadge');
  const summary = document.getElementById('costumeBuffSummary');
  if (!container) return;

  const ownedCount = COSTUME_ORDER.filter(id => COSTUMES[id].owned).length;
  if (badge) badge.textContent = `${ownedCount} / ${COSTUME_ORDER.length} 보유`;

  const atkPct = Math.round((getCostumeAtkMultiplier() - 1) * 100);
  const hpPct = Math.round((getCostumeHpMultiplier() - 1) * 100);
  const goldPct = Math.round((getCostumeGoldMultiplier() - 1) * 100);
  const spdAdd = COSTUMES.baristaKing.owned ? 0.4 : 0;
  if (summary) {
    summary.textContent =
      ownedCount <= 1
        ? '✨ 현재 옷장 보유 효과: 기본 복장 착용 중 (코스튬 구매 시 능력치 영구 중첩!)'
        : `✨ 보유 중첩: 공 +${atkPct}% · 체 +${hpPct}% · 골드 +${goldPct}%${spdAdd > 0 ? ` · 공속 +${spdAdd}/s` : ''}`;
  }

  container.innerHTML = COSTUME_ORDER.map(cId => {
    const c = COSTUMES[cId];
    const isEquipped = equippedCostume === cId;
    const canAfford = c.owned || (c.currency === 'gold' ? gold >= c.cost : keys >= c.cost);
    const priceLabel = c.currency === 'gold' ? `💰 ${c.cost.toLocaleString()}G` : `🔑 ${c.cost} 열쇠`;

    return `
      <div class="flex items-center gap-2.5 p-2.5 rounded-xl border-2 transition ${
        isEquipped
          ? 'bg-pink-950/55 border-pink-400 shadow-[0_0_12px_rgba(244,114,182,0.25)]'
          : (c.owned ? 'bg-slate-800/85 border-slate-600' : 'bg-slate-900/80 border-slate-800')
      }">
        <div class="w-14 h-14 rounded-xl bg-slate-950/90 border border-slate-700 flex-shrink-0 flex items-center justify-center overflow-hidden">
          <canvas id="costumePreview_${cId}" width="56" height="56" style="width:56px;height:56px;"></canvas>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1 flex-wrap">
            <span class="text-xs font-black text-white truncate">${c.icon} ${c.name}</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${
              isEquipped ? 'bg-pink-400 text-slate-950' : (c.owned ? 'bg-slate-700 text-pink-200' : 'bg-slate-800 text-amber-300')
            }">${isEquipped ? '착용중' : (c.owned ? '보유중' : '미보유')}</span>
          </div>
          <div class="text-[10px] font-bold text-amber-300 mt-0.5">${c.bonusDesc}</div>
          <div class="text-[10px] text-slate-400 truncate">${c.quote}</div>
        </div>
        <div class="flex-shrink-0">
          <button onclick="buyOrEquipCostume('${cId}')" ${isEquipped || !canAfford ? 'disabled' : ''} class="${
            c.owned ? (isEquipped ? 'game-btn-hay' : 'game-btn-blue') : 'game-btn-gold'
          } px-2.5 py-2 rounded-xl font-black text-[11px] min-w-[82px] ${c.owned ? 'text-white' : ''} whitespace-nowrap cursor-pointer">
            ${isEquipped ? '👕 착용중' : (c.owned ? '착용하기' : `구매\n${priceLabel}`)}
          </button>
        </div>
      </div>
    `;
  }).join('');

  COSTUME_ORDER.forEach(cId => {
    const cvs = document.getElementById(`costumePreview_${cId}`);
    if (cvs) {
      const cCtx = cvs.getContext('2d');
      cCtx.clearRect(0, 0, 56, 56);
      drawHipmangi(cCtx, 28, 41, 0.3, 0.85, true, cId);
    }
  });
}

function upgradeSkill(skillId) {
  const sk = SKILLS[skillId];
  if (!sk) return;
  ensureAudio();

  if (sk.lv >= sk.maxLv) {
    showToast(`🌟 [${sk.shortName}] 이미 최대 레벨(Lv.${sk.maxLv})입니다!`);
    playTone(440, 0.08, 'sine', 0.05);
    return;
  }
  if (gold < sk.cost) {
    showToast(`💰 필살기 강화 골드(${sk.cost.toLocaleString()}G)가 부족합니다!`);
    playTone(180, 0.14, 'sawtooth', 0.05);
    return;
  }

  const prevMaxCd = sk.maxCd;
  gold -= sk.cost;
  sk.lv += 1;
  sk.cost = Math.round(sk.cost * 1.65);
  syncAllSkillCooldowns();

  // Immediately shave off the reduced cooldown time if currently cooling down!
  if (sk.cd > 0) {
    const diff = Math.max(0, prevMaxCd - sk.maxCd);
    sk.cd = Math.max(0, +(sk.cd - diff).toFixed(2));
  }

  playTone(587.3, 0.09, 'triangle', 0.07);
  setTimeout(() => playTone(880.0, 0.18, 'triangle', 0.08), 80);

  const modalNotice = document.getElementById('skillModalNotice');
  if (modalNotice) {
    modalNotice.className = 'text-[11px] font-bold text-center text-cyan-300 min-h-[16px] mb-1';
    modalNotice.textContent = `⚡ [${sk.shortName}] Lv.${sk.lv} 달성! 쿨타임 ${prevMaxCd.toFixed(1)}s ➔ ${sk.maxCd.toFixed(1)}s 단축!`;
  }
  showToast(`⚡ [${sk.shortName}] Lv.${sk.lv} 강화! 쿨타임 ${prevMaxCd.toFixed(1)}s ➔ ${sk.maxCd.toFixed(1)}s 감소!`);

  const modal = document.getElementById('skillModal');
  if (modal && !modal.classList.contains('hidden')) {
    renderSkillModalCards();
  }
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function renderSkillLoadoutSummary() {
  const names = equippedSkills.map(id => SKILLS[id].shortName).join(' · ');
  const lobbySum = document.getElementById('lobbySkillSummary');
  if (lobbySum) {
    lobbySum.textContent = names || '선택 필요';
  }
}

function renderSkillModalCards() {
  const container = document.getElementById('skillCardsContainer');
  const badge = document.getElementById('modalCountBadge');
  const goldBadge = document.getElementById('skillModalGoldText');
  const confirmBtn = document.getElementById('skillConfirmBtn');
  badge.textContent = `${equippedSkills.length} / 2`;
  if (goldBadge) goldBadge.textContent = `💰 ${gold.toLocaleString()}`;

  for (let i = 0; i < 2; i++) {
    const slotEl = document.getElementById(`modalSlotPreview${i}`);
    const sId = equippedSkills[i];
    if (sId) {
      slotEl.textContent = `슬롯 ${i + 1}: ${SKILLS[sId].icon} ${SKILLS[sId].shortName} (Lv.${SKILLS[sId].lv} · ${SKILLS[sId].maxCd.toFixed(1)}s)`;
      slotEl.className = 'px-2.5 py-1.5 rounded-lg bg-slate-800 border border-amber-400/70 text-xs font-bold text-amber-200 truncate text-center';
    } else {
      slotEl.textContent = `슬롯 ${i + 1}: 비어 있음 (선택)`;
      slotEl.className = 'px-2.5 py-1.5 rounded-lg bg-slate-900 border border-dashed border-slate-600 text-xs font-bold text-slate-500 truncate text-center';
    }
  }

  confirmBtn.textContent = equippedSkills.length === 2 ? '장착 완료 (2/2)' : `2가지를 선택해 주세요 (${equippedSkills.length}/2)`;
  confirmBtn.style.opacity = equippedSkills.length === 2 ? '1' : '0.65';

  container.innerHTML = '';
  SKILL_ORDER.forEach(skillId => {
    const sk = SKILLS[skillId];
    const slotIndex = equippedSkills.indexOf(skillId);
    const isSelected = slotIndex !== -1;
    const isMax = sk.lv >= sk.maxLv;
    const nextCd = calcSkillCooldown(sk.baseCd, Math.min(sk.maxLv, sk.lv + 1));
    const canAfford = !isMax && gold >= sk.cost;

    const card = document.createElement('div');
    card.onclick = () => toggleEquipSkill(skillId);
    card.className = `flex items-center gap-2.5 p-2.5 rounded-xl border-2 cursor-pointer transition ${
      isSelected
        ? 'bg-indigo-950/70 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.2)]'
        : 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
    }`;

    card.innerHTML = `
      <div class="w-14 h-14 rounded-xl bg-slate-900/90 border border-slate-700 flex-shrink-0 overflow-hidden flex items-center justify-center relative">
        <canvas id="previewCanvas_${skillId}" width="56" height="56" style="width:56px;height:56px;"></canvas>
        <span class="absolute bottom-0.5 right-1 px-1 rounded bg-slate-950/85 text-[9px] font-black text-cyan-300">Lv.${sk.lv}</span>
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-1 flex-wrap">
          <span class="text-xs sm:text-sm font-black text-white truncate">${sk.icon} ${sk.name}</span>
          <span class="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
            isSelected ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 text-slate-300'
          }">
            ${isSelected ? `슬롯 ${slotIndex + 1}` : '미장착'}
          </span>
        </div>
        <div class="text-[11px] font-bold text-cyan-300 mt-0.5">
          ${isMax ? `⏱️ 최소 쿨타임 ${sk.maxCd.toFixed(1)}s 달성! (기존 ${sk.baseCd}s)` : `⏱️ 쿨타임 ${sk.maxCd.toFixed(1)}s ➔ <span class="text-amber-300">${nextCd.toFixed(1)}s</span> (-6%/Lv)`}
        </div>
        <div class="text-[10px] text-slate-300 leading-snug mt-0.5 truncate">${sk.tag} · 위력 +${(sk.lv - 1) * 10}%</div>
      </div>
      <div class="flex flex-col gap-1 flex-shrink-0">
        <button onclick="event.stopPropagation(); upgradeSkill('${skillId}');" ${!canAfford ? 'disabled' : ''} class="game-btn-gold px-2.5 py-2 rounded-xl font-black text-[11px] min-w-[82px] whitespace-nowrap cursor-pointer">
          ${isMax ? '🌟 MAX' : `⬆️ 쿨감강화\n💰${sk.cost.toLocaleString()}`}
        </button>
      </div>
    `;
    container.appendChild(card);

    // Render custom 2D modeled icon into each skill card's mini canvas
    const cvs = document.getElementById(`previewCanvas_${skillId}`);
    if (cvs) {
      drawModeledSkillPreview(cvs.getContext('2d'), skillId);
    }
  });
}


function updateUI() {
  const effMaxHp = getEffectiveMaxHp();
  const effAtk = getEffectiveAtk();

  if (isDungeonRaid) {
    document.getElementById('stageText').textContent = `🧧 홍삼 비경 Lv.${raidLevel}`;
  } else {
    const lm = getJinanLandmark(stage);
    document.getElementById('stageText').textContent = `${stage}층(${lm.shortTitle}) - W${wave}/${maxWaves}`;
  }
  document.getElementById('goldText').textContent = `💰 ${gold.toLocaleString()}`;
  const keyEl = document.getElementById('keyText');
  if (keyEl) keyEl.textContent = `🔑 ${keys.toLocaleString()}`;

  // Sync Landmark & Specialty Raid Badges on Battle Canvas
  const lmBadge = document.getElementById('landmarkBadge');
  const thiefBadge = document.getElementById('thiefAlertBadge');
  const raidTimerEl = document.getElementById('raidTimerBadge');
  const battleBbqBtn = document.getElementById('battleBbqBtn');
  const battleRaidBtn = document.getElementById('battleRaidBtn');
  const raidExitBtn = document.getElementById('raidExitBtn');

  const activeThief = monsters.find(m => m.type === 'goldenThief');
  if (thiefBadge) {
    if (activeThief) {
      thiefBadge.classList.remove('hidden');
      thiefBadge.textContent = `🦝 당근도둑 터치! ${Math.max(0, activeThief.escapeTimer).toFixed(1)}s`;
    } else {
      thiefBadge.classList.add('hidden');
    }
  }
  if (battleBbqBtn) {
    if (bbqBuffTimeLeft > 0) {
      battleBbqBtn.textContent = `🍖 BBQ ${formatSummonTime(bbqBuffTimeLeft)}`;
      battleBbqBtn.className = 'px-2 py-0.5 rounded-full bg-amber-600/90 hover:bg-amber-500 border border-yellow-200 text-[10px] font-black text-white shadow cursor-pointer';
    } else {
      const bCost = getBbqCost();
      battleBbqBtn.textContent = bCost === 0 ? '🍖 무료BBQ!' : `🍖 BBQ(${bCost}G)`;
      battleBbqBtn.className = 'px-2 py-0.5 rounded-full bg-orange-950/90 hover:bg-orange-800 border border-amber-400/60 text-[10px] font-black text-amber-200 shadow cursor-pointer';
    }
  }

  if (lmBadge) {
    if (isDungeonRaid) {
      lmBadge.textContent = `🧧 진안 특산물 비경 · 천년 홍삼 골렘 Lv.${raidLevel}`;
      lmBadge.className = 'px-2.5 py-0.5 rounded-full bg-rose-950/90 border border-amber-400/70 text-[10px] sm:text-[11px] font-extrabold text-amber-200 shadow';
    } else {
      const lm = getJinanLandmark(stage);
      lmBadge.textContent = lm.badge;
      lmBadge.className = `px-2.5 py-0.5 rounded-full bg-slate-950/75 border ${lm.borderCls} text-[10px] sm:text-[11px] font-extrabold shadow`;
    }
  }
  if (raidTimerEl) {
    if (isDungeonRaid) {
      raidTimerEl.classList.remove('hidden');
      raidTimerEl.textContent = `⏱️ ${Math.max(0, raidTimeLeft).toFixed(1)}s`;
    } else {
      raidTimerEl.classList.add('hidden');
    }
  }
  if (battleRaidBtn) {
    if (isDungeonRaid) {
      battleRaidBtn.classList.add('hidden');
    } else {
      battleRaidBtn.classList.remove('hidden');
      battleRaidBtn.textContent = `🧧 홍삼던전 (${dungeonTickets})`;
    }
  }
  if (raidExitBtn) {
    if (isDungeonRaid) raidExitBtn.classList.remove('hidden');
    else raidExitBtn.classList.add('hidden');
  }

  // Sync Lobby Specialty Dungeon Bar & Top Bar
  const lStage = document.getElementById('lobbyMaxStageText');
  const lGold = document.getElementById('lobbyGoldText');
  const lKey = document.getElementById('lobbyKeyText');
  const sModalGold = document.getElementById('skillModalGoldText');
  const lDungeonBtn = document.getElementById('lobbyDungeonBtn');
  const lGinsengBadge = document.getElementById('lobbyGinsengBuffBadge');
  const lDungeonDesc = document.getElementById('lobbyDungeonDesc');
  const homeBadgeText = document.getElementById('agiteHomeBadgeText');
  const moveReadyDot = document.getElementById('agiteMoveReadyDot');

  if (sModalGold) sModalGold.textContent = `💰 ${gold.toLocaleString()}`;
  const roomGoldBadge = document.getElementById('agiteRoomGoldBadge');
  if (roomGoldBadge) roomGoldBadge.textContent = `💰 ${gold.toLocaleString()} · 🔑 ${keys}`;
  const roomCompBadge = document.getElementById('lobbyRoomCompBadge');
  if (roomCompBadge) roomCompBadge.textContent = `출전 ${getActiveCompanionsList().length}/${MAX_ACTIVE_COMPANIONS}`;
  if (homeBadgeText) {
    const shownHome = AGITE_HOMES[displayedHomeTier] || AGITE_HOMES[0];
    homeBadgeText.textContent = `${shownHome.icon} ${shownHome.shortName}`;
  }
  if (moveReadyDot) {
    if (canUnlockNextHome()) moveReadyDot.classList.remove('hidden');
    else moveReadyDot.classList.add('hidden');
  }

  if (lStage) lStage.textContent = `🏆 최고 ${maxStage}층`;
  if (lGold) lGold.textContent = `💰 ${gold.toLocaleString()}`;
  if (lKey) lKey.textContent = `🔑 ${keys.toLocaleString()}`;

  // Sync Jinan Codex Unlock / Notification Dot & Equipped Title Badge
  const highestReachedNow = Math.max(stage, maxStage);
  const codexUnlocked = highestReachedNow >= CODEX_UNLOCK_STAGE;
  const codexClaimable = hasClaimableCodexReward();
  const lCodexBtn = document.getElementById('lobbyCodexBtn');
  const bCodexBtn = document.getElementById('battleCodexBtn');
  const lCodexDot = document.getElementById('lobbyCodexDot');
  const bCodexDot = document.getElementById('battleCodexDot');
  const lTitleBadge = document.getElementById('lobbyTitleBadge');
  const bHeroTitle = document.getElementById('battleHeroTitleText');

  if (lCodexBtn) {
    lCodexBtn.innerHTML = `${codexUnlocked ? '📖 도감' : '🔒 도감(3층)'}<span id="lobbyCodexDot" class="${codexClaimable ? '' : 'hidden '}absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 border border-white animate-ping"></span>`;
  }
  if (bCodexBtn) {
    bCodexBtn.innerHTML = `${codexUnlocked ? '📖 도감' : '🔒3층'}<span id="battleCodexDot" class="${codexClaimable ? '' : 'hidden '}absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 border border-white animate-ping"></span>`;
  }
  if (lCodexDot) lCodexDot.classList.toggle('hidden', !codexClaimable);
  if (bCodexDot) bCodexDot.classList.toggle('hidden', !codexClaimable);

  if (lTitleBadge) {
    if (equippedTitle) {
      lTitleBadge.classList.remove('hidden');
      lTitleBadge.textContent = `🏅 ${equippedTitle}`;
    } else {
      lTitleBadge.classList.add('hidden');
    }
  }
  if (bHeroTitle) {
    bHeroTitle.textContent = equippedTitle ? `🐴 [${equippedTitle}] 힙망이` : '🐴 힙망이 체력';
  }

  // Sync 🤖 Ultimate Skill AUTO Toggle Button (Unlocks at Stage 5)
  const autoBtn = document.getElementById('autoSkillBtn');
  if (autoBtn) {
    if (autoSkillUnlocked || highestReachedNow >= AUTO_SKILL_UNLOCK_STAGE) {
      if (autoSkillEnabled) {
        autoBtn.textContent = '🤖 AUTO ON';
        autoBtn.className = 'px-2.5 py-2 rounded-xl text-[11px] font-black bg-gradient-to-b from-emerald-400 to-teal-600 text-slate-950 border border-emerald-200 shadow-[0_0_10px_rgba(52,211,153,0.45)] whitespace-nowrap transition cursor-pointer';
      } else {
        autoBtn.textContent = '🤖 AUTO OFF';
        autoBtn.className = 'px-2.5 py-2 rounded-xl text-[11px] font-black bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-500 whitespace-nowrap transition cursor-pointer';
      }
    } else {
      autoBtn.textContent = `🔒 AUTO(${AUTO_SKILL_UNLOCK_STAGE}층)`;
      autoBtn.className = 'px-2 py-2 rounded-xl text-[11px] font-black bg-slate-900/90 text-slate-500 border border-slate-700 whitespace-nowrap transition cursor-pointer';
    }
  }
  if (lGinsengBadge) {
    lGinsengBadge.textContent = `원기 Lv.${ginsengPowerLv} (+${ginsengPowerLv * 15}%)`;
  }
  if (lDungeonDesc) {
    lDungeonDesc.textContent =
      dungeonTickets > 0
        ? `Lv.${raidLevel} 골렘 토벌 시 🔑열쇠 +${2 + Math.floor(raidLevel / 2)}개 & 영구 공·체 +15%`
        : `입장권 자동 충전 중... (${Math.ceil(ticketRegenTimer)}초 후 +1장 지급)`;
  }
  if (lDungeonBtn) {
    lDungeonBtn.disabled = dungeonTickets <= 0;
    lDungeonBtn.textContent = `🎫 입장 (${dungeonTickets}/${MAX_DUNGEON_TICKETS})`;
  }

  // Sync Lobby Jinan Black Pork BBQ Party Bar
  const lBbqBadge = document.getElementById('lobbyBbqTimerBadge');
  const lBbqBtn = document.getElementById('lobbyBbqBtn');
  const bbqCost = getBbqCost();
  if (lBbqBadge) {
    if (bbqBuffTimeLeft > 0) {
      lBbqBadge.textContent = `🔥 ${formatSummonTime(bbqBuffTimeLeft)} 파티중!`;
      lBbqBadge.className = 'text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-200 border border-amber-400/60 whitespace-nowrap';
    } else {
      lBbqBadge.textContent = '불판 대기중';
      lBbqBadge.className = 'text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-600/50 whitespace-nowrap';
    }
  }
  if (lBbqBtn) {
    lBbqBtn.disabled = gold < bbqCost;
    if (bbqCost === 0) {
      lBbqBtn.textContent = '🍖 무료 시식!';
    } else if (bbqBuffTimeLeft > 0) {
      lBbqBtn.textContent = `🍖 10분리필 💰${bbqCost}`;
    } else {
      lBbqBtn.textContent = `🍖 불판켜기 💰${bbqCost}`;
    }
  }

  document.getElementById('hpText').textContent = `${Math.max(0, Math.ceil(hero.hp))} / ${effMaxHp}`;
  document.getElementById('heroHpFill').style.width = `${Math.max(0, (hero.hp / effMaxHp) * 100)}%`;

  // Update 🎧 DJ Fever Gauge Bar UI
  const feverBox = document.getElementById('feverBarBox');
  const feverLabel = document.getElementById('feverStatusLabel');
  const feverFill = document.getElementById('feverGaugeFill');
  const feverHint = document.getElementById('feverHintLabel');
  if (feverBox && feverLabel && feverFill && feverHint) {
    if (isFeverTime) {
      const pct = Math.max(0, (feverTimeLeft / FEVER_DURATION) * 100);
      feverBox.className = 'fever-active-glow cursor-pointer select-none bg-fuchsia-950/90 px-2.5 py-1 rounded-lg border border-amber-300 flex items-center gap-2 transition';
      feverLabel.textContent = `🎧 FEVER ${feverTimeLeft.toFixed(1)}s`;
      feverLabel.className = 'text-[10px] font-black text-amber-300 whitespace-nowrap';
      feverFill.style.width = `${pct}%`;
      feverHint.textContent = '공속·골드 2배🔥';
    } else {
      feverBox.className = 'cursor-pointer select-none bg-slate-900/95 px-2.5 py-1 rounded-lg border border-fuchsia-500/40 flex items-center gap-2 transition';
      feverLabel.textContent = `🎧 DJ 비트 ${Math.floor(feverGauge)}%`;
      feverLabel.className = 'text-[10px] font-black text-fuchsia-300 whitespace-nowrap';
      feverFill.style.width = `${Math.min(100, feverGauge)}%`;
      feverHint.textContent = '터치 +비트♪';
    }
  }

  // Update Active 30-Min Summoned Companions & Black Pork BBQ Strip in Battle Panel
  const stripEl = document.getElementById('activeSummonStrip');
  if (stripEl) {
    const activeComps = companions.filter(c => c.summonTimeLeft > 0);
    const hasBbq = bbqBuffTimeLeft > 0;
    if (activeComps.length > 0 || hasBbq) {
      stripEl.classList.remove('hidden');
      stripEl.classList.add('flex');
      const bbqChip = hasBbq
        ? `<span class="px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-400/50 text-amber-200">🍖흑돼지BBQ ${formatSummonTime(bbqBuffTimeLeft)}</span>`
        : '';
      const compChips = activeComps
        .map(c => `<span class="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-200">${c.icon}${c.shortName} ${formatSummonTime(c.summonTimeLeft)}</span>`)
        .join('');
      stripEl.innerHTML = `<span class="text-amber-300 font-black">✨ 버프중:</span>${bbqChip}${compChips}`;
    } else {
      stripEl.classList.add('hidden');
      stripEl.classList.remove('flex');
    }
  }

  // Update the 2 Equipped Ultimate Skill Buttons dynamically
  for (let i = 0; i < 2; i++) {
    const btn = document.getElementById(`skillSlotBtn${i}`);
    const sId = equippedSkills[i];
    if (!sId) {
      btn.disabled = true;
      btn.className = 'game-btn-blue px-2.5 py-2 rounded-xl text-xs font-black text-white whitespace-nowrap truncate';
      btn.textContent = '슬롯 비어있음';
      continue;
    }
    const sk = SKILLS[sId];
    btn.className = `${sk.btnClass} px-2.5 py-2 rounded-xl text-xs font-black text-white whitespace-nowrap truncate`;
    if (sk.cd > 0) {
      btn.disabled = true;
      btn.textContent = `${sk.icon} ${sk.shortName} ${sk.cd.toFixed(1)}s`;
    } else {
      btn.disabled = false;
      btn.textContent = `${sk.icon} ${sk.shortName} Lv.${sk.lv}`;
    }
  }
  if (typeof updateNowTodoBar === 'function') {
    updateNowTodoBar();
  }
}

window.openAgiteRoom = openAgiteRoom;
window.closeAgiteRoom = closeAgiteRoom;

function simulateOfflineTest() {
  if (!IS_DEV) return;
  if (typeof openOfflineModal === 'function' && typeof calculateOfflineGold === 'function') {
    const testSec = 3600;
    const reward = calculateOfflineGold(testSec);
    const addedTickets = (typeof MAX_DUNGEON_TICKETS !== 'undefined' ? MAX_DUNGEON_TICKETS : 3) - (typeof dungeonTickets !== 'undefined' ? dungeonTickets : 0);
    if (typeof dungeonTickets !== 'undefined' && typeof MAX_DUNGEON_TICKETS !== 'undefined') dungeonTickets = MAX_DUNGEON_TICKETS;
    openOfflineModal(testSec, reward, addedTickets);
  }
}


if (typeof IS_DEV !== 'undefined' && IS_DEV) {
  const __injectDevTopBtn = () => {
    const topBar = document.getElementById('topBar');
    if (topBar && !document.getElementById('devTopBtn')) {
      const btn = document.createElement('button');
      btn.id = 'devTopBtn';
      btn.type = 'button';
      btn.title = '실시간 테스트 도구';
      btn.className = 'px-1.5 py-1 rounded-md text-[11px] bg-indigo-900/70 border border-indigo-500/60';
      btn.textContent = '🛠️';
      btn.onclick = () => toggleDev();
      const lobbyBtn = topBar.querySelector('button[onclick="goToLobby()"]');
      if (lobbyBtn && lobbyBtn.parentElement) {
        lobbyBtn.parentElement.insertBefore(btn, lobbyBtn);
      } else {
        topBar.appendChild(btn);
      }
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', __injectDevTopBtn);
  } else {
    __injectDevTopBtn();
  }
}


function handleShareClick(place = 'lobby') {
  try {
    trackEvent('share_click', { place: place });
    const url = 'https://feelsolids-oss.github.io/hipmangi-game/';
    if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(url).catch(function () {});
    }
    if (typeof showToast === 'function') {
      showToast('🔗 공유 링크가 복사되었습니다!');
    }
  } catch (e) {}
}
window.handleShareClick = handleShareClick;


// ==================== 🎯 FIRST-5-MIN COACHMARK & "지금 할 일" PRIORITY BAR ====================
const ONBOARDING_STEPS = [
  {
    badge: '가이드 1 / 3',
    title: '① 화면 탭 = 공격과 DJ비트',
    desc: '전투 화면을 탭하면 당근 공격과 함께 DJ 비트 게이지가 차오릅니다. 100%가 되면 피버 타임이 발동합니다!',
    targetId: 'canvasWrap',
    cardPos: 'bottom'
  },
  {
    badge: '가이드 2 / 3',
    title: '② [강화] 탭에서 공격력 업그레이드',
    desc: '하단 [⚔️ 강화] 탭에서 모은 골드로 기본 공격력을 올리면 몬스터와 보스를 훨씬 빠르게 처치할 수 있습니다.',
    targetId: 'battleTabBtn_upgrade',
    cardPos: 'top'
  },
  {
    badge: '가이드 3 / 3',
    title: '③ 대기실 퀘스트방 = 자동 알바',
    desc: '[🏠 대기실]의 퀘스트방에서 자동 알바를 시작해 두면 전투 중에도 24시간 골드가 자동으로 쌓입니다!',
    targetSelector: '#bottomPanel button[onclick="goToLobby()"]',
    cardPos: 'top'
  }
];

function startOnboardingIfNeeded() {
  if (onboardingDone) return;
  onboardingStep = 0;
  renderOnboardingStep();
}

function renderOnboardingStep() {
  const overlay = document.getElementById('onboardingOverlay');
  const spotlight = document.getElementById('coachSpotlight');
  const card = document.getElementById('coachCard');
  const badge = document.getElementById('coachStepBadge');
  const title = document.getElementById('coachTitle');
  const desc = document.getElementById('coachDesc');
  const dots = document.getElementById('coachDots');
  const nextBtn = document.getElementById('coachNextBtn');
  const appEl = document.getElementById('app');
  if (!overlay || !spotlight || !card || !appEl) return;

  if (onboardingDone || gameState !== 'PLAYING') {
    overlay.classList.add('hidden');
    return;
  }

  const step = ONBOARDING_STEPS[onboardingStep] || ONBOARDING_STEPS[0];
  overlay.classList.remove('hidden');

  if (badge) badge.textContent = step.badge;
  if (title) title.textContent = step.title;
  if (desc) desc.textContent = step.desc;
  if (dots) dots.textContent = [0, 1, 2].map(i => (i === onboardingStep ? '●' : '○')).join(' ');
  if (nextBtn) nextBtn.textContent = onboardingStep < 2 ? '다음 ▶' : '완료 ✓';

  const appRect = appEl.getBoundingClientRect();
  const targetEl = step.targetId
    ? document.getElementById(step.targetId)
    : (step.targetSelector ? document.querySelector(step.targetSelector) : null);

  if (targetEl) {
    const tRect = targetEl.getBoundingClientRect();
    const pad = 4;
    const left = Math.max(4, tRect.left - appRect.left - pad);
    const top = Math.max(4, tRect.top - appRect.top - pad);
    const width = Math.min(appRect.width - 8, tRect.width + pad * 2);
    const height = Math.min(appRect.height - 8, tRect.height + pad * 2);
    spotlight.style.left = `${left}px`;
    spotlight.style.top = `${top}px`;
    spotlight.style.width = `${width}px`;
    spotlight.style.height = `${height}px`;
  }

  if (step.cardPos === 'bottom') {
    card.style.top = 'auto';
    card.style.bottom = '18px';
  } else {
    card.style.bottom = 'auto';
    card.style.top = '64px';
  }
}

function nextOnboardingStep() {
  ensureAudio();
  playTone(580, 0.08, 'triangle', 0.05);
  if (onboardingStep < ONBOARDING_STEPS.length - 1) {
    onboardingStep += 1;
    if (onboardingStep === 1) {
      switchAgiteTab('upgrade');
    }
    renderOnboardingStep();
  } else {
    completeOnboarding();
  }
}

function skipOnboarding() {
  ensureAudio();
  playTone(420, 0.08, 'sine', 0.05);
  completeOnboarding();
}

function completeOnboarding() {
  onboardingDone = true;
  const overlay = document.getElementById('onboardingOverlay');
  if (overlay) overlay.classList.add('hidden');
  saveGameData(true);
}

let currentNowTodoAction = 'upgrade';

function computeNowTodoState() {
  // Priority: 1) 살 수 있는 강화 > 2) 보스전 > 3) 퀘스트 수령 > 4) 도감 보상
  const affordableUpgrades = [
    { key: 'atk', label: '공격력', cost: upgrades.atk.cost },
    { key: 'spd', label: '공격속도', cost: upgrades.spd.cost },
    { key: 'multi', label: '다중타격', cost: upgrades.multi.cost },
    { key: 'hp', label: '최대체력', cost: upgrades.hp.cost }
  ].filter(u => gold >= u.cost);

  if (affordableUpgrades.length > 0) {
    affordableUpgrades.sort((a, b) => a.cost - b.cost);
    const topU = affordableUpgrades[0];
    return {
      action: 'upgrade',
      text: `👉 지금 할 일: [${topU.label}] 강화 가능! (💰${topU.cost.toLocaleString()}G)`,
      badge: '강화하기 ▶'
    };
  }

  const isBossActive = !isDungeonRaid && (wave >= maxWaves || monsters.some(m => m.isBoss));
  if (isBossActive) {
    return {
      action: 'boss',
      text: `⚠️ 지금 할 일: ${stage}층 보스전 진행 중! 필살기로 격파하세요`,
      badge: '필살기 ▶'
    };
  }

  const readyMissions = (typeof getClaimableMissions === 'function') ? getClaimableMissions() : [];
  if (readyMissions.length > 0) {
    return {
      action: 'quest',
      text: `🎯 지금 할 일: 목표 미션 [${readyMissions[0].title}] 보상 수령!`,
      badge: '수령하기 ▶'
    };
  }

  if (typeof hasClaimableCodexReward === 'function' && hasClaimableCodexReward()) {
    return {
      action: 'codex',
      text: '📖 지금 할 일: 진안 명물도감 신규 수집 보상 수령 가능!',
      badge: '도감열기 ▶'
    };
  }

  return {
    action: 'upgrade',
    text: `⚔️ 지금 할 일: 자동 사냥으로 골드 모으기 (다음 강화 💰${upgrades.atk.cost.toLocaleString()}G)`,
    badge: '강화탭 ▶'
  };
}

function updateNowTodoBar() {
  try {
    const bar = document.getElementById('nowTodoBar');
    const txt = document.getElementById('nowTodoText');
    const badge = document.getElementById('nowTodoActionBadge');
    if (!bar || !txt || !badge) return;

    const state = computeNowTodoState();
    currentNowTodoAction = state.action;
    if (txt.textContent !== state.text) txt.textContent = state.text;
    if (badge.textContent !== state.badge) badge.textContent = state.badge;
  } catch (e) {
    console.warn('updateNowTodoBar skipped:', e);
  }
}

function handleNowTodoClick() {
  try {
    if (typeof ensureAudio === 'function') ensureAudio();
    if (typeof playTone === 'function') playTone(560, 0.08, 'triangle', 0.05);

    const latestState = (typeof computeNowTodoState === 'function')
      ? computeNowTodoState()
      : { action: currentNowTodoAction || 'upgrade' };
    const act = latestState.action || currentNowTodoAction || 'upgrade';
    currentNowTodoAction = act;

    if (act === 'upgrade') {
      if (typeof switchAgiteTab === 'function') switchAgiteTab('upgrade');
      const panel = document.getElementById('battleTabContent');
      if (panel) panel.scrollTop = 0;
    } else if (act === 'boss') {
      const s0 = equippedSkills && equippedSkills[0];
      const s1 = equippedSkills && equippedSkills[1];
      if (s0 && SKILLS[s0] && SKILLS[s0].cd <= 0 && typeof useEquippedSkill === 'function') {
        useEquippedSkill(0);
      } else if (s1 && SKILLS[s1] && SKILLS[s1].cd <= 0 && typeof useEquippedSkill === 'function') {
        useEquippedSkill(1);
      } else if (typeof openSkillModal === 'function') {
        openSkillModal();
      }
    } else if (act === 'quest') {
      if (typeof switchAgiteTab === 'function') switchAgiteTab('quest');
      const panel = document.getElementById('battleTabContent');
      if (panel) panel.scrollTop = 0;
    } else if (act === 'codex') {
      if (typeof openCodexModal === 'function') openCodexModal();
    }
  } catch (e) {
    console.error('handleNowTodoClick error recovered:', e);
  }
}

window.startOnboardingIfNeeded = startOnboardingIfNeeded;
window.nextOnboardingStep = nextOnboardingStep;
window.skipOnboarding = skipOnboarding;
window.handleNowTodoClick = handleNowTodoClick;


function startWeeklyBossChallenge() {
  syncDailyAndWeeklyResets(true);
  if (weeklyAttemptsLeft <= 0) {
    if (typeof showToast === 'function') showToast('👑 오늘 주간 보스 도전 횟수(3/3)를 모두 사용했습니다!');
    return;
  }
  weeklyAttemptsLeft -= 1;
  isWeeklyBossBattle = true;
  weeklyBossDamageThisRun = 0;
  if (typeof ensureAudio === 'function') {
    ensureAudio();
    playTone(220, 0.14, 'sawtooth', 0.07);
    setTimeout(() => playTone(330, 0.2, 'triangle', 0.08), 100);
  }
  if (typeof showToast === 'function') {
    showToast(`👑 주간 보스 도전 시작! (남은 횟수 ${weeklyAttemptsLeft}/${WEEKLY_BOSS_DAILY_LIMIT}회)`);
  }
  if (typeof startAdventure === 'function' && gameState === 'LOBBY') {
    startAdventure();
  }
  // Ensure a strong weekly boss target exists in current monsters list
  if (typeof monsters !== 'undefined') {
    const existingWb = monsters.find(m => m.isWeeklyBoss);
    if (!existingWb) {
      monsters.push({
        type: 'lion',
        name: '👑 주간 보스: 황금 사자군주',
        isBoss: true,
        isWeeklyBoss: true,
        x: LOGICAL_WIDTH + 90,
        y: 214,
        hp: WEEKLY_BOSS_MAX_HP,
        maxHp: WEEKLY_BOSS_MAX_HP,
        atk: 12,
        spd: 26,
        gold: 500,
        scale: 2.6,
        atkCd: 0,
        anim: 0
      });
    }
  }
  updateUI();
  renderAgiteTab(true);
  saveGameData(true);
}

function recordWeeklyBossDamage(dmg) {
  if (!isWeeklyBossBattle || typeof dmg !== 'number' || !Number.isFinite(dmg) || dmg <= 0) return;
  weeklyBossDamageThisRun += dmg;
  if (weeklyBossDamageThisRun > weeklyBossMaxDamage) {
    weeklyBossMaxDamage = Math.min(WEEKLY_BOSS_MAX_HP * 5, Math.round(weeklyBossDamageThisRun));
  }
}

function buildDailyAndWeeklyQuestTopHtml() {
  try {
  syncDailyAndWeeklyResets(true);
  const selectedMissions = getSelectedDailyMissions();
  const wbStatus = getWeeklyBossTierStatus();
  const wbPct = Math.min(100, Math.round((weeklyBossMaxDamage / WEEKLY_BOSS_MAX_HP) * 100));

  const dailyRowsHtml = selectedMissions.map(m => {
    const cur = getDailyMissionProgress(m);
    const done = cur >= m.target;
    const claimed = dailyClaimedIds.includes(m.id);
    const pct = Math.min(100, Math.round((cur / m.target) * 100));
    const effGold = Math.round(m.goldReward * getGoldMultiplier());
    return `
      <div class="bg-slate-900/90 border border-slate-700/80 rounded-xl p-2 flex flex-col gap-1">
        <div class="flex items-center justify-between gap-1.5">
          <div class="min-w-0">
            <div class="text-[11px] font-black text-white truncate">${m.icon} ${m.title}</div>
            <div class="text-[10px] text-amber-300 font-bold truncate">보상: 🔑+${m.keyReward} · 💰+${effGold.toLocaleString()}G (${Math.min(cur, m.target)}/${m.target})</div>
          </div>
          <button onclick="claimDailyMission('${m.id}')" ${!done || claimed ? 'disabled' : ''} class="${
            claimed ? 'bg-slate-800 text-slate-400 border border-slate-700' : 'game-btn-gold'
          } px-2.5 py-1.5 rounded-lg text-[10px] font-black whitespace-nowrap flex-shrink-0 cursor-pointer">
            ${claimed ? '수령완료' : (done ? '🎁 수령' : `${pct}%`)}
          </button>
        </div>
        <div class="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
          <div class="h-full bg-gradient-to-r from-amber-400 to-emerald-400" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');

  const weeklyCardHtml = `
    <div class="bg-gradient-to-r from-indigo-950/85 via-purple-950/75 to-slate-900/90 border border-amber-400/50 rounded-xl p-2.5 flex flex-col gap-1.5 shadow">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-xs font-black text-amber-300 truncate">👑 주간 보스 (${weeklyResetKey || getKstWeekStartMondayStr()}~)</div>
          <div class="text-[10px] text-slate-300 truncate">최대 피해: <strong class="text-cyan-300">${weeklyBossMaxDamage.toLocaleString()}</strong> / ${WEEKLY_BOSS_MAX_HP.toLocaleString()} (${wbPct}%) · 남은 도전 ${weeklyAttemptsLeft}/${WEEKLY_BOSS_DAILY_LIMIT}회</div>
        </div>
        <button onclick="startWeeklyBossChallenge()" ${weeklyAttemptsLeft <= 0 ? 'disabled' : ''} class="game-btn-sonic px-2.5 py-1.5 rounded-lg text-[10px] font-black text-white whitespace-nowrap flex-shrink-0 cursor-pointer">
          ${weeklyAttemptsLeft > 0 ? '⚔️ 도전' : '소진'}
        </button>
      </div>
      <div class="grid grid-cols-3 gap-1">
        <button onclick="claimWeeklyBossReward('join')" ${!wbStatus.joinEligible || wbStatus.joinClaimed ? 'disabled' : ''} class="${
          wbStatus.joinClaimed ? 'bg-slate-800 text-slate-500' : 'game-btn-gold'
        } py-1 px-1.5 rounded-lg text-[9px] font-black truncate cursor-pointer">
          ${wbStatus.joinClaimed ? '참가✓' : '참가(1🔑)'}
        </button>
        <button onclick="claimWeeklyBossReward('half')" ${!wbStatus.halfEligible || wbStatus.halfClaimed ? 'disabled' : ''} class="${
          wbStatus.halfClaimed ? 'bg-slate-800 text-slate-500' : 'game-btn-gold'
        } py-1 px-1.5 rounded-lg text-[9px] font-black truncate cursor-pointer">
          ${wbStatus.halfClaimed ? '50%✓' : '50%(2🔑)'}
        </button>
        <button onclick="claimWeeklyBossReward('defeat')" ${!wbStatus.defeatEligible || wbStatus.defeatClaimed ? 'disabled' : ''} class="${
          wbStatus.defeatClaimed ? 'bg-slate-800 text-slate-500' : 'game-btn-gold'
        } py-1 px-1.5 rounded-lg text-[9px] font-black truncate cursor-pointer">
          ${wbStatus.defeatClaimed ? '격파✓' : '격파(4🔑)'}
        </button>
      </div>
    </div>
  `;

  return `
    <div class="bg-[#1b2438] border border-amber-400/50 rounded-2xl p-2.5 flex flex-col gap-2 mb-1 shadow">
      <div class="flex items-center justify-between gap-1">
        <span class="text-xs font-black text-amber-300 truncate">📅 오늘의 일일 미션 (3/12 · 00:00 KST 리셋)</span>
        <span class="text-[10px] font-bold text-slate-400 whitespace-nowrap">${dailyLastResetDate || getKstDateStr()}</span>
      </div>
      ${dailyRowsHtml}
      ${weeklyCardHtml}
    </div>
  `;
}

  } catch (e) {
    console.warn('buildDailyAndWeeklyQuestTopHtml fallback:', e);
    return '';
  }
}
window.claimDailyMission = claimDailyMission;
window.startWeeklyBossChallenge = startWeeklyBossChallenge;
window.claimWeeklyBossReward = claimWeeklyBossReward;
