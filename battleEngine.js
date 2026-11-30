/**
 * ============================================================================
 * [파일 5/5] battleEngine.js
 * 역할: 전투 루프(stepGameFrame), 웨이브·보스·홍삼던전·당근도둑 스폰, 필살기 5종 발동, 피버/흑돼지BBQ 및 부팅
 * ============================================================================
 */
// ==================== 🍖 JINAN BLACK PORK BBQ & 🦝 GOLDEN CARROT THIEF LOGIC ====================
let heroBubbleText = '';
let heroBubbleTimer = 0;
const HERO_BUBBLE_SHOW_SEC = 10.0;
const HERO_BUBBLE_GAP_SEC = 5.0;
const HERO_BUBBLE_INTERVAL_SEC = HERO_BUBBLE_SHOW_SEC + HERO_BUBBLE_GAP_SEC;
let heroBubbleCycleTimer = 0.8;
let stageTimerSec = 0;

function getBbqCost() {
  if (bbqPartyCount === 0) return 0; // First Jinan Black Pork BBQ tasting is FREE!
  return Math.min(2500, 250 + (bbqPartyCount - 1) * 150);
}

function activateBlackPorkBbq(isFreeTest = false) {
  ensureAudio();
  const cost = isFreeTest ? 0 : getBbqCost();
  if (!isFreeTest && gold < cost) {
    showToast(`💰 진안 흑돼지 바비큐 재료비(${cost.toLocaleString()}G)가 부족합니다!`);
    playTone(180, 0.14, 'sawtooth', 0.05);
    return;
  }

  gold -= cost;
  if (!isFreeTest) bbqPartyCount++;
  bbqBuffTimeLeft = BBQ_DURATION_SEC; // Full 10:00 sizzling buff!
  hero.hp = getEffectiveMaxHp();

  playTone(440, 0.1, 'triangle', 0.07);
  setTimeout(() => playTone(554.4, 0.1, 'triangle', 0.07), 90);
  setTimeout(() => playTone(659.3, 0.22, 'triangle', 0.08), 180);

  setRandomSpeech('"치이익~ 진안 고원 흑돼지 삼겹살 기름칠 완료!! 10분간 파워·골드 대폭발~🍖"');
  showToast('🍖 진안 흑돼지 바비큐 파티 시작! 10분간 공격력+50% · 골드+50% · 공속UP · 체력재생!');

  if (gameState === 'LOBBY') {
    for (let i = 0; i < 10; i++) {
      agiteParticles.push({
        x: 298 + (Math.random() - 0.5) * 32,
        y: 168,
        vx: (Math.random() - 0.5) * 90,
        vy: -50 - Math.random() * 70,
        color: i % 2 === 0 ? '#fb923c' : '#fde047',
        life: 0.75
      });
    }
  }

  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function spawnGoldenCarrotThief(forceTest = false) {
  if (forceTest && gameState === 'LOBBY') {
    startAdventure();
  }
  if (gameState !== 'PLAYING' || isDungeonRaid) {
    if (forceTest) showToast('⚠️ 홍삼 비경에서는 당근 도둑이 출몰하지 않습니다!');
    return;
  }
  const existing = monsters.find(m => m.type === 'goldenThief');
  if (existing) {
    existing.escapeTimer = 10.0;
    showToast('🦝 황금 당근 도둑이 전장에 있습니다! 도망치기 전에 터치·공격하세요!');
    return;
  }

  const hpScaleFactor = Math.pow(BALANCE.MONSTER_SCALE, stage - 1) * (1 + (wave - 1) * 0.18);
  const goldScaleFactor = Math.pow(BALANCE.GOLD_SCALE, stage - 1) * (1 + (wave - 1) * 0.18);
  const atkScaleFactor = Math.pow(BALANCE.MONSTER_ATK_SCALE, stage - 1) * (1 + (wave - 1) * 0.18);
  const thiefHp = Math.max(120, Math.round(240 * scaleFactor));
  const jackpotBaseGold = Math.round(320 * scaleFactor);

  monsters.push({
    type: 'goldenThief',
    name: '황금 당근 도둑',
    isBoss: false,
    isThief: true,
    x: LOGICAL_WIDTH + 20,
    y: 178,
    hp: thiefHp,
    maxHp: thiefHp,
    atk: 0,
    spd: 72,
    gold: jackpotBaseGold,
    scale: 1.18,
    atkCd: 99,
    escapeTimer: 10.0,
    maxEscapeTimer: 10.0,
    anim: 0
  });

  thiefSpawnTimer = 32 + Math.random() * 12;
  ensureAudio();
  playTone(784, 0.09, 'square', 0.06);
  setTimeout(() => playTone(987.8, 0.14, 'square', 0.06), 90);
  showToast('🚨 돌발! [황금 당근 도둑] 출현!! 10초 안에 터치·처치하면 열쇠&보따리 대박!');
  updateUI();
}

// ==================== 🎧 DJ FEVER TIME & 💾 AUTO-SAVE / OFFLINE IDLE LOGIC ====================
function addFeverCharge(amount) {
  if (isFeverTime) return;
  feverGauge = Math.min(100, feverGauge + amount);
  if (feverGauge >= 100) {
    activateFeverTime();
  }
}

function activateFeverTime() {
  isFeverTime = true;
  feverGauge = 100;
  feverTimeLeft = FEVER_DURATION;
  hero.screenShake = 0.28;
  ensureAudio();
  playTone(523.2, 0.1, 'sawtooth', 0.07);
  setTimeout(() => playTone(659.3, 0.1, 'sawtooth', 0.07), 80);
  setTimeout(() => playTone(1046.5, 0.24, 'sawtooth', 0.08), 160);
  showToast('🎧 DJ FEVER TIME 폭발!! 12초간 공격속도 2배 · 골드 2배 · 공격력 +30%!');
  updateUI();
}

function triggerFeverTest() {
  if (gameState === 'LOBBY') {
    startAdventure();
  }
  activateFeverTime();
}

function tapFeverBar() {
  if (gameState !== 'PLAYING') return;
  ensureAudio();
  if (isFeverTime) {
    showToast(`🎧 DJ 피버 타임 진행 중! (${feverTimeLeft.toFixed(1)}초 남음)`);
    return;
  }
  playTone(640 + Math.random() * 180, 0.06, 'triangle', 0.04);
  addFeverCharge(8);
  damageTexts.push({
    x: hero.x + (Math.random() - 0.5) * 24,
    y: hero.y - 48,
    text: '♪ 비트 +8%',
    color: '#f472b6',
    life: 0.65
  });
  updateUI();
}

function tapBattleBeat(e) {
  if (gameState !== 'PLAYING') return;
  ensureAudio();
  const rect = battleCanvas.getBoundingClientRect();
  const lx = e ? ((e.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_WIDTH : hero.x;
  const ly = e ? ((e.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_HEIGHT : hero.y - 30;

  // Direct Tap Strike on Surprise Golden Carrot Thief!
  const thief = monsters.find(m => m.type === 'goldenThief');
  if (thief && Math.hypot(thief.x - lx, (thief.y - 16) - ly) < 54) {
    const tapDmg = Math.max(Math.round(getEffectiveAtk() * 1.4), Math.round(thief.maxHp * 0.14));
    const dropCoin = Math.max(5, Math.round(thief.gold * 0.08 * getGoldMultiplier()));
    thief.hp -= tapDmg;
    thief.x = Math.min(LOGICAL_WIDTH - 35, thief.x + 14);
    gold += dropCoin;
    addFeverCharge(7);
    playTone(880 + Math.random() * 180, 0.08, 'triangle', 0.06);
    damageTexts.push({
      x: thief.x,
      y: thief.y - 44,
      text: `👊꿀밤 -${tapDmg} (+${dropCoin}G)`,
      color: '#fde047',
      life: 0.8
    });
    for (let k = 0; k < 6; k++) {
      particles.push({
        x: thief.x,
        y: thief.y - 18,
        vx: (Math.random() - 0.5) * 130,
        vy: -30 - Math.random() * 90,
        color: '#facc15',
        size: 4.5,
        life: 0.45
      });
    }
    checkMonsterDeaths();
    updateUI();
    return;
  }

  if (!isFeverTime) {
    addFeverCharge(5);
  }
  playTone(580 + Math.random() * 200, 0.05, 'sine', 0.035);
  const notes = ['♪', '♫', '♬', '🎧'];
  damageTexts.push({
    x: Math.max(30, Math.min(LOGICAL_WIDTH - 40, lx)),
    y: Math.max(40, Math.min(LOGICAL_HEIGHT - 30, ly)),
    text: isFeverTime ? `${notes[Math.floor(Math.random() * notes.length)]} FEVER!` : `${notes[Math.floor(Math.random() * notes.length)]} +5%`,
    color: isFeverTime ? '#38bdf8' : '#f472b6',
    life: 0.65
  });
  updateUI();
}


// ==================== SPECIALTY DAILY DUNGEON: 1,000-YEAR RED GINSENG GOLEM ====================
function startGinsengDungeon(freeTest = false) {
  if (isDungeonRaid) {
    showToast('🧧 이미 천년 홍삼 골렘 토벌 중입니다!');
    return;
  }
  if (!freeTest && dungeonTickets <= 0) {
    showToast(`🎫 입장권 충전 중입니다! (${Math.ceil(ticketRegenTimer)}초 후 +1장 자동 충전)`);
    playTone(180, 0.15, 'sawtooth', 0.06);
    return;
  }

  ensureAudio();
  if (!freeTest) {
    dungeonTickets--;
  }

  raidReturnState = gameState;
  isDungeonRaid = true;
  raidTimeLeft = RAID_DURATION;
  hero.hp = getEffectiveMaxHp();

  document.getElementById('lobbyScreen').style.display = 'none';
  gameState = 'PLAYING';
  switchAgiteTab(currentAgiteTab);
  resizeCanvases();
  ensureGameLoop();
  spawnGinsengRaidBoss();
  startBgmLoop();
  showToast(`🧧 [진안 특산물 던전 Lv.${raidLevel}] 천년 홍삼 골렘 출현!!`);
  trackEvent('dungeon_enter', { level: raidLevel });
  updateUI();
}

function testGinsengRaid() {
  dungeonTickets = MAX_DUNGEON_TICKETS;
  startGinsengDungeon(true);
}

function spawnGinsengRaidBoss() {
  monsters = [];
  projectiles = [];
  companionProjectiles = [];

  // Scale raid difficulty cleanly with raidLevel so every player can enjoy Lv.1 right away!
  const raidScale = Math.pow(1.55, raidLevel - 1);
  const golemHp = Math.round(1350 * raidScale);
  const golemAtk = Math.round(24 * raidScale);

  // Spawn 3 Cute Red Ginseng Sprouts (홍삼 동자) ahead of the Golem
  for (let i = 0; i < 3; i++) {
    monsters.push({
      type: 'ginsengling',
      name: '진안 홍삼 동자',
      isBoss: false,
      x: LOGICAL_WIDTH - 10 + i * 38,
      y: 190 + i * 22,
      hp: Math.round(110 * raidScale),
      maxHp: Math.round(110 * raidScale),
      atk: Math.round(10 * raidScale),
      spd: 44,
      gold: Math.round(45 * raidScale),
      scale: 1.05,
      atkCd: 0,
      anim: i * 1.4
    });
  }

  // Spawn Giant 1,000-Year Red Ginseng Golem Boss
  monsters.push({
    type: 'ginsengGolem',
    name: `🧧 특산물 보스: 천년 홍삼 골렘 (Lv.${raidLevel})`,
    isBoss: true,
    x: LOGICAL_WIDTH + 85,
    y: 214,
    hp: golemHp,
    maxHp: golemHp,
    atk: golemAtk,
    spd: 28,
    gold: Math.round(450 * raidScale),
    scale: 2.35,
    atkCd: 0,
    anim: 0
  });

  document.getElementById('bossNameText').textContent = `🧧 천년 홍삼 골렘 Lv.${raidLevel} (특산물 보스)`;
  document.getElementById('bossHpFill').style.width = '100%';
  document.getElementById('bossHud').classList.remove('hidden');
  document.getElementById('bossHud').classList.add('flex');
  playTone(130, 0.45, 'sawtooth', 0.08);
}

function exitGinsengDungeon(isVictory) {
  if (!isDungeonRaid) return;
  isDungeonRaid = false;
  raidTimeLeft = 0;

  if (raidReturnState === 'LOBBY') {
    gameState = 'LOBBY';
    document.getElementById('lobbyScreen').style.display = 'flex';
    setRandomSpeech(
      isVictory
        ? `"천년 홍삼 골렘 격파!! 홍삼 원기가 펄펄 끓는다~ (원기 Lv.${ginsengPowerLv})"`
        : '"홍삼 골렘 녀석 단단하네... 동료랑 장비 좀 챙겨서 다시 가자!"'
    );
    updateStartStageDisplay();
    renderAgiteTab(true);
    resizeCanvases();
  } else {
    gameState = 'PLAYING';
    hero.hp = getEffectiveMaxHp();
    spawnWave();
    renderAgiteTab(true);
  }
  updateUI();
}


function startAdventure() {
  ensureAudio();
  isDungeonRaid = false;
  raidTimeLeft = 0;
  stage = selectedStartStage;
  wave = 1;
  stageTimerSec = 0;
  trackEvent('battle_start', { stage: stage });
  hero.hp = getEffectiveMaxHp();
  document.getElementById('lobbyScreen').style.display = 'none';
  gameState = 'PLAYING';
  switchAgiteTab(currentAgiteTab);
  resizeCanvases();
  ensureGameLoop();
  spawnWave();
  startBgmLoop();
  const lm = getJinanLandmark(stage);
  showToast(`${lm.badge} 출정!`);
  if (typeof startOnboardingIfNeeded === 'function') {
    startOnboardingIfNeeded();
  }
  if (firstAdventureThiefPending && !isDungeonRaid) {
    firstAdventureThiefPending = false;
    setTimeout(() => {
      if (gameState === 'PLAYING' && !isDungeonRaid) {
        spawnGoldenCarrotThief(false);
      }
    }, 350);
  }
  updateUI();
}

function goToLobby() {
  isDungeonRaid = false;
  raidTimeLeft = 0;
  gameState = 'LOBBY';
  document.getElementById('lobbyScreen').style.display = 'flex';
  setRandomSpeech('"휴~ 역시 집(옥탑방)이 최고야! 정비 좀 해볼까?"');
  updateStartStageDisplay();
  renderAgiteTab(true);
  resizeCanvases();
  updateUI();
}


function jumpToBoss() {
  if (!IS_DEV) return;
  if (isDungeonRaid) {
    showToast('🧧 현재 특산물 보스(천년 홍삼 골렘) 전투 중입니다!');
    return;
  }
  wave = maxWaves;
  spawnWave();
  showToast('⚠️ 보스 웨이브 즉시 호출!');
}

function changeWaveSize(delta) {
  baseMonstersPerWave = Math.max(3, Math.min(18, baseMonstersPerWave + delta));
  showToast(`🐺 기본 웨이브 몬스터 수: ${baseMonstersPerWave}마리`);
  if (wave < maxWaves) spawnWave();
}

function toggleBossScale() {
  bossScaleMultiplier = bossScaleMultiplier === 3.0 ? 3.8 : (bossScaleMultiplier === 3.8 ? 2.4 : 3.0);
  document.getElementById('bossScaleTxt').textContent = bossScaleMultiplier.toFixed(1) + 'x';
  monsters.forEach(m => {
    if (m.isBoss) m.scale = bossScaleMultiplier;
  });
  showToast(`👑 보스 크기 배율: ${bossScaleMultiplier.toFixed(1)}x`);
}

/**
 * ============================================================================
 * 4. WAVE & BOSS SPAWN LOGIC
 * ============================================================================
 */
function spawnWave() {
  monsters = [];
  projectiles = [];
  const scaleFactor = Math.pow(1.45, stage - 1) * (1 + (wave - 1) * 0.18);

  if (wave < maxWaves) {
    document.getElementById('bossHud').classList.add('hidden');
    document.getElementById('bossHud').classList.remove('flex');

    const count = baseMonstersPerWave + Math.floor(wave * 1.5);

    for (let i = 0; i < count; i++) {
      let type = 'wolf';
      const roll = Math.random();
      if (wave === 1) type = roll < 0.7 ? 'wolf' : 'tiger';
      else if (wave === 2) type = roll < 0.35 ? 'wolf' : (roll < 0.8 ? 'tiger' : 'firebear');
      else type = roll < 0.2 ? 'wolf' : (roll < 0.55 ? 'tiger' : 'firebear');

      const statMap = {
        wolf:     { name: '늑대',   hp: 45,  atk: 7,  spd: 56, gold: 12, scale: 0.95 },
        tiger:    { name: '호랑이', hp: 80,  atk: 12, spd: 46, gold: 20, scale: 1.1 },
        firebear: { name: '불곰',   hp: 135, atk: 17, spd: 35, gold: 32, scale: 1.28 }
      }[type];

      monsters.push({
        type,
        name: statMap.name,
        isBoss: false,
        x: LOGICAL_WIDTH + 15 + (i * 42) + Math.random() * 25,
        y: 188 + (i % 3) * 26,
        hp: Math.round(statMap.hp * hpScaleFactor),
        maxHp: Math.round(statMap.hp * hpScaleFactor),
        atk: Math.round(statMap.atk * atkScaleFactor),
        spd: statMap.spd + Math.random() * 8,
        gold: Math.round(statMap.gold * goldScaleFactor),
        scale: statMap.scale,
        atkCd: 0,
        anim: Math.random() * 10
      });
    }
  } else {
    // Boss Wave: Odd Stages = Giant Puma, Even Stages = Giant Lion King
    const isPuma = (stage % 2 === 1);
    const bossType = isPuma ? 'puma' : 'lion';
    const bossName = isPuma ? `⚠️ ${stage}층 보스: 거대 퓨마` : `⚠️ ${stage}층 보스: 거대사자왕`;
    const bossHp = Math.round((isPuma ? 950 : 1450) * Math.pow(BALANCE.BOSS_HP_SCALE, stage - 1));

    // Spawn 3 escort monsters ahead of the boss
    for (let i = 0; i < 3; i++) {
      monsters.push({
        type: isPuma ? 'tiger' : 'firebear',
        name: isPuma ? '호랑이' : '불곰',
        isBoss: false,
        x: LOGICAL_WIDTH + i * 38,
        y: 190 + i * 24,
        hp: Math.round(90 * hpScaleFactor),
        maxHp: Math.round(90 * hpScaleFactor),
        atk: Math.round(12 * atkScaleFactor),
        spd: 45,
        gold: Math.round(25 * goldScaleFactor),
        scale: 1.1,
        atkCd: 0,
        anim: i
      });
    }

    // Spawn Giant Boss
    monsters.push({
      type: bossType,
      name: bossName,
      isBoss: true,
      x: LOGICAL_WIDTH + 110,
      y: 215,
      hp: bossHp,
      maxHp: bossHp,
      atk: Math.round(28 * atkScaleFactor),
      spd: 30,
      gold: Math.round(220 * goldScaleFactor),
      scale: bossScaleMultiplier,
      atkCd: 0,
      anim: 0
    });

    document.getElementById('bossNameText').textContent = bossName;
    document.getElementById('bossHpFill').style.width = '100%';
    document.getElementById('bossHud').classList.remove('hidden');
    document.getElementById('bossHud').classList.add('flex');
    trackEvent('boss_enter', { stage: stage });
    playTone(140, 0.45, 'sawtooth', 0.08);
  }
  updateUI();
}

/**
 * ============================================================================
 * 5. UPGRADES & ACTIVE SKILLS
 * ============================================================================
 */
function buyUpgrade(key) {
  const u = upgrades[key];
  if (gold < u.cost) return;
  gold -= u.cost;
  u.lv++;
  if (typeof recordDailyProgress === 'function') {
    recordDailyProgress('upgrades', 1);
    recordDailyProgress('goldSpent', u.cost);
  }
  trackEvent('upgrade_buy', { type: key, lv: u.lv });
  playTone(580, 0.12, 'sine', 0.06);

  if (key === 'atk') {
    hero.atk = Math.round(hero.atk * BALANCE.ATK_GROWTH + 6);
    u.cost = Math.round(u.cost * BALANCE.ATK_COST_GROWTH);
  } else if (key === 'spd') {
    hero.atkRate = +(hero.atkRate + 0.22).toFixed(2);
    u.cost = Math.round(u.cost * BALANCE.SPD_COST_GROWTH);
  } else if (key === 'multi') {
    hero.targets += 1;
    u.cost = Math.round(u.cost * BALANCE.MULTI_COST_GROWTH);
  } else if (key === 'hp') {
    hero.maxHp = Math.round(hero.maxHp * BALANCE.HP_GROWTH + 40);
    hero.hp = Math.min(getEffectiveMaxHp(), hero.hp + Math.round(getEffectiveMaxHp() * 0.4));
    u.cost = Math.round(u.cost * BALANCE.HP_COST_GROWTH);
  }
  updateUI();
}


// ==================== 5 DONKEY ULTIMATE SKILL EXECUTIONS ====================
function useEquippedSkill(slotIdx) {
  if (gameState !== 'PLAYING') return;
  const skillId = equippedSkills[slotIdx];
  if (!skillId || !SKILLS[skillId]) return;
  const sk = SKILLS[skillId];
  if (sk.cd > 0) return;

  ensureAudio();
  sk.cd = sk.maxCd;
  trackEvent('skill_use', { id: skillId });
  if (typeof recordDailyProgress === 'function') recordDailyProgress('skills', 1);
  addFeverCharge(12);

  if (skillId === 'sherbet') {
    triggerSherbetSlangi();
  } else if (skillId === 'meteor') {
    triggerCarrotMeteor();
  } else if (skillId === 'heeHaw') {
    triggerHeeHawSonic();
  } else if (skillId === 'stampede') {
    triggerGoldenStampede();
  } else if (skillId === 'hayCart') {
    triggerRunawayHayCart();
  }
  const activeSummonedComp = companions.find(c => c.summonTimeLeft > 0);
  if (activeSummonedComp) {
    activeSummonedComp.lunge = 1.0;
    damageTexts.push({
      x: hero.x + 18,
      y: hero.y - 68,
      text: `${activeSummonedComp.icon} ${activeSummonedComp.shortName} 호응!`,
      color: '#6ee7b7',
      life: 0.75
    });
  }
  updateUI();
}

// 1) 🍧 샤베트슬랑이 (Wakppu-Ball Style Throw -> Meteor Drop -> 5s 80% Slow Puddle!)
function triggerSherbetSlangi() {
  const visibleMobs = monsters.filter(m => m.x < LOGICAL_WIDTH + 30);
  let targetX = 285;
  if (visibleMobs.length > 0) {
    const avgX = visibleMobs.reduce((sum, m) => sum + m.x, 0) / visibleMobs.length;
    targetX = Math.max(165, Math.min(390, avgX));
  }

  hero.throwTimer = 0.42;

  // Launch burst from Hipmangi's hand as he tosses the Wakppu Sherbet Ball skyward
  for (let i = 0; i < 10; i++) {
    particles.push({
      x: hero.x + 22,
      y: hero.y - 26,
      vx: 45 + Math.random() * 80,
      vy: -120 - Math.random() * 90,
      color: i % 2 === 0 ? '#22d3ee' : '#f472b6',
      size: 4,
      life: 0.32
    });
  }

  sherbetBalls.push({
    startX: Math.max(40, targetX - 185),
    startY: -115,
    x: Math.max(40, targetX - 185),
    y: -115,
    tx: targetX,
    ty: 214,
    progress: 0,
    duration: 0.48,
    wobble: Math.random() * Math.PI * 2
  });

  playTone(540, 0.1, 'sine', 0.06);
  setTimeout(() => playTone(760, 0.12, 'triangle', 0.06), 70);
  setTimeout(() => playTone(340, 0.22, 'sine', 0.06), 160);
  showToast('🍧 샤베트슬랑이 투척!! 왁뿌볼 메테오 낙하!');
}

function playMeteorSound(isImpact) {
  if (!bgmEnabled || !audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    if (!isImpact) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(720, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(160, audioCtx.currentTime + 0.45);
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.005, audioCtx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.45);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(32, audioCtx.currentTime + 0.42);
      gain.gain.setValueAtTime(0.11, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.42);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.42);
    }
  } catch (e) {}
}

// 2) ☄️ 거대 당근 메테오 (Modeled Giant Flaming Carrot from Sky)
function triggerCarrotMeteor() {
  const visibleMobs = monsters.filter(m => m.x < LOGICAL_WIDTH + 30);
  let targetX = 295;
  if (visibleMobs.length > 0) {
    const avgX = visibleMobs.reduce((sum, m) => sum + m.x, 0) / visibleMobs.length;
    targetX = Math.max(175, Math.min(390, avgX));
  }

  meteors.push({
    startX: targetX - 190,
    startY: -110,
    x: targetX - 190,
    y: -110,
    tx: targetX,
    ty: 212,
    progress: 0,
    duration: 0.48
  });

  playMeteorSound(false);
  showToast('☄️ 거대 당근 메테오 소환!!');
}

// 3) 🔊 히이잉 초음파 괴성 (Modeled Hip-Hop Megaphone + Neon Sonic Boom + Stun)
function triggerHeeHawSonic() {
  hero.roarTimer = 0.65;
  hero.sonicFlash = 0.35;
  hero.screenShake = 0.28;

  // Iconic Donkey "Hee-Haw!" two-tone synth cry
  playTone(680, 0.18, 'sawtooth', 0.07);
  setTimeout(() => playTone(310, 0.32, 'sawtooth', 0.08), 160);

  for (let i = 0; i < 3; i++) {
    sonicWaves.push({
      x: hero.x + 36,
      y: hero.y - 24,
      r: 14 + i * 18,
      maxR: 380,
      life: 0.65,
      maxLife: 0.65,
      delay: i * 0.08
    });
  }

  monsters.forEach(m => {
    if (m.x < LOGICAL_WIDTH + 50) {
      const dmg = Math.round(getEffectiveAtk() * 4.2 * getSkillPowerMult('heeHaw'));
      m.hp -= dmg;
      m.stunTimer = 2.2; // Stun all hit enemies (including Boss!)
      damageTexts.push({
        x: m.x,
        y: m.y - 46,
        text: `🔊${dmg} 기절!`,
        color: '#f72585',
        life: 1.0
      });
    }
  });

  showToast('🔊 히이잉~!! 초음파 괴성으로 적 전체 기절!');
  checkMonsterDeaths();
}

// 4) 🐎 황금 편자 스탬피드 (Modeled Phantom Donkey Herd & Spinning Golden Horseshoes)
function triggerGoldenStampede() {
  hero.screenShake = 0.35;
  playTone(190, 0.15, 'triangle', 0.08);
  setTimeout(() => playTone(240, 0.18, 'triangle', 0.08), 110);
  setTimeout(() => playTone(290, 0.22, 'triangle', 0.08), 220);

  for (let i = 0; i < 5; i++) {
    stampedes.push({
      x: -30 - i * 58,
      y: 186 + (i % 3) * 24,
      spd: 540 + (i % 2) * 40,
      rot: i * 1.1,
      hitSet: new Set()
    });
  }
  showToast('🐎 황금 편자 스탬피드 돌진!!');
}

// 5) 🛞 폭주 건초 수레 (Modeled Wooden Donkey Hay Cart + Carrot Bombs + Heal)
function triggerRunawayHayCart() {
  playTone(150, 0.25, 'square', 0.07);
  setTimeout(() => playTone(440, 0.2, 'sine', 0.07), 120);

  // Heal Hipmangi 25% of Max HP with fresh hay & carrots
  const effMaxHp = getEffectiveMaxHp();
  const healAmt = Math.round(effMaxHp * 0.25);
  hero.hp = Math.min(effMaxHp, hero.hp + healAmt);
  damageTexts.push({
    x: hero.x,
    y: hero.y - 52,
    text: `💚+${healAmt} 회복`,
    color: '#52b788',
    life: 1.0
  });

  hayCarts.push({
    x: hero.x + 15,
    y: 210,
    spd: 390,
    wheelRot: 0,
    hitSet: new Set()
  });

  showToast('🛞 폭주 건초 수레 발진! (+체력 25% 회복)');
}


function checkMonsterDeaths() {
  let defeatedRaidBoss = false;

  for (let i = monsters.length - 1; i >= 0; i--) {
    const m = monsters[i];
    if (m.hp <= 0) {
      if (typeof recordDailyProgress === 'function') recordDailyProgress('kills', 1);
      addFeverCharge(m.isBoss ? 25 : (m.type === 'goldenThief' ? 35 : 4.5));
      const earnedGold = Math.round(m.gold * getGoldMultiplier());

      gold += earnedGold;
      damageTexts.push({
        x: m.x,
        y: m.y - 30,
        text: m.type === 'goldenThief' ? `🎊대박 +${earnedGold.toLocaleString()}G!` : `+${earnedGold}G`,
        color: '#ffd166',
        life: m.type === 'goldenThief' ? 1.25 : 0.9
      });
      for (let p = 0; p < (m.isBoss || m.type === 'goldenThief' ? 26 : 8); p++) {
        particles.push({
          x: m.x,
          y: m.y - 20,
          vx: (Math.random() - 0.5) * 195,
          vy: (Math.random() - 0.7) * 195,
          color: m.type === 'goldenThief' || m.type === 'ginsengGolem' ? '#fde047' : (m.isBoss ? '#ff595e' : '#ff9f1c'),
          size: m.isBoss || m.type === 'goldenThief' ? 6 : 4,
          life: 0.65
        });
      }

      if (m.type === 'goldenThief') {
        keys += 1;
        const bonusTier = rollSingleWeaponTier(false, 0);
        const droppedW = WEAPONS[WEAPON_ORDER[bonusTier]];
        droppedW.unlocked = true;
        droppedW.count += 1;
        if (droppedW.tier > WEAPONS[equippedWeapon].tier) {
          equippedWeapon = droppedW.id;
        }
        playTone(659.3, 0.1, 'triangle', 0.07);
        setTimeout(() => playTone(1046.5, 0.22, 'triangle', 0.08), 90);
        showToast(`🦝 황금 당근 도둑 검거!! 💰+${earnedGold.toLocaleString()}G · 🔑+1 · [${droppedW.icon}${droppedW.shortName}] 획득!`);
      } else if (m.isBoss) {
        if (m.type === 'ginsengGolem') {
          defeatedRaidBoss = true;
        } else {
          const timeBonus = isDungeonRaid ? 0 : 1;
          keys += 1 + timeBonus;
          showToast(`🎉 ${stage}층 보스 격파! 황금 열쇠 🔑+${1 + timeBonus} 획득(격파 보너스 포함)!`);
        }
      }
      monsters.splice(i, 1);
    }
  }

  // Handle Specialty Dungeon Victory (1,000-Year Red Ginseng Golem Cleared!)
  if (isDungeonRaid && (defeatedRaidBoss || monsters.length === 0)) {
    const bonusKeys = 2 + Math.floor(raidLevel / 2);
    const bonusGold = Math.round(600 * Math.pow(1.45, raidLevel - 1) * getGoldMultiplier());
    keys += bonusKeys;
    gold += bonusGold;
    ginsengPowerLv += 1;
    raidLevel += 1;
    hero.hp = getEffectiveMaxHp();

    playTone(523.2, 0.14, 'triangle', 0.08);
    setTimeout(() => playTone(659.3, 0.14, 'triangle', 0.08), 110);
    setTimeout(() => playTone(784.0, 0.28, 'triangle', 0.09), 220);

    showToast(`🧧 천년 홍삼 골렘 토벌 성공! 🔑+${bonusKeys} · 💰+${bonusGold.toLocaleString()}G · 홍삼원기 Lv.${ginsengPowerLv}!`);
    exitGinsengDungeon(true);
    return;
  }

  if (!isDungeonRaid && monsters.length === 0 && gameState === 'PLAYING') {
    const effMaxHp = getEffectiveMaxHp();
    if (wave < maxWaves) {
      wave++;
      hero.hp = Math.min(effMaxHp, hero.hp + effMaxHp * 0.15);
    } else {
      const clearedStage = stage;
      const elapsedSec = Math.round(stageTimerSec * 10) / 10;
      trackEvent('stage_clear', { stage: clearedStage, elapsed_sec: elapsedSec });
      if (typeof recordDailyProgress === 'function') recordDailyProgress('stages', 1);
      stageTimerSec = 0;
      stage++;
      if (stage > maxStage) {
        const prevMax = maxStage;
        maxStage = stage;
        selectedStartStage = maxStage;
        if (prevMax < CODEX_UNLOCK_STAGE && maxStage >= CODEX_UNLOCK_STAGE) {
          showToast('📖 3층 돌파!! [진안 명물도감]이 오픈되었습니다! 보상을 수령하세요!');
          setRandomSpeech('"3층 돌파 기념 [📖 진안 명물도감] 오픈!! 열쇠랑 영구 버프 챙기러 가자~!"');
        }
        if (prevMax < AUTO_SKILL_UNLOCK_STAGE && maxStage >= AUTO_SKILL_UNLOCK_STAGE) {
          checkProgressionUnlocks(false);
        }
        if (prevMax < 51 && maxStage >= 51) {
          showToast('☕ 50층 돌파 달성!! 동료 탭에서 [진안군의 수호자 브루]가 해금되었습니다!');
        }
      }
      wave = 1;
      hero.hp = effMaxHp;
      const nextLm = getJinanLandmark(stage);
      showToast(`${nextLm.badge} 진입!`);
    }
    spawnWave();
  }
}


function updateAutoQuests(rawDt) {
  let earnedAny = false;
  const spdMult = getQuestSpeedMultiplier();
  quests.forEach(q => {
    if (!q.unlocked) return;
    q.progress += rawDt * spdMult;
    if (q.progress >= q.duration) {
      const cycles = Math.floor(q.progress / q.duration);
      q.progress %= q.duration;
      gold += getQuestReward(q) * cycles;
      earnedAny = true;
    }
  });
  if (earnedAny) {
    updateUI();
  }
  if (currentAgiteTab === 'quest') {
    renderAgiteTab(false);
  }
}


let lastTime = performance.now();
let gameLoopRunning = false;

function ensureGameLoop() {
  if (gameLoopRunning) return;
  gameLoopRunning = true;
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function gameLoop(now) {
  requestAnimationFrame(gameLoop);
  try {
    stepGameFrame(now);
  } catch (err) {
    console.error('Frame error recovered:', err);
  }
}

function stepGameFrame(now) {
  if (typeof now !== 'number' || !Number.isFinite(now)) {
    now = performance.now();
  }
  let rawDt = (now - lastTime) / 1000;
  if (!Number.isFinite(rawDt) || rawDt < 0) {
    rawDt = 0.016;
  }
  rawDt = Math.min(0.05, rawDt);
  lastTime = now;

  // Periodic Auto-Save every 5 seconds
  autoSaveTimer -= rawDt;
  if (autoSaveTimer <= 0) {
    autoSaveTimer = 5.0;
    saveGameData(true);
  }

  // Tick DJ Fever Time Countdown
  if (isFeverTime) {
    feverTimeLeft -= rawDt;
    if (feverTimeLeft <= 0) {
      isFeverTime = false;
      feverTimeLeft = 0;
      feverGauge = 0;
      showToast('🎧 DJ 피버 타임 종료! 다시 비트를 모아보세요!');
      updateUI();
    }
  }

  // Auto-recharge Daily Specialty Dungeon Tickets (1 ticket per 60s up to max 3)
  if (dungeonTickets < MAX_DUNGEON_TICKETS) {
    ticketRegenTimer -= rawDt;
    if (ticketRegenTimer <= 0) {
      dungeonTickets++;
      ticketRegenTimer = 60.0;
      updateUI();
    }
  }

  // Auto-progress Kim Bong-sik Part-Time Quests 24/7 (in both Lobby & Battle!)
  updateAutoQuests(rawDt);

  // Tick 10-Minute Jinan Black Pork BBQ Party Buff Timer (in both Lobby & Battle!)
  if (bbqBuffTimeLeft > 0) {
    bbqBuffTimeLeft = Math.max(0, bbqBuffTimeLeft - rawDt);
    if (gameState === 'PLAYING') {
      const effMax = getEffectiveMaxHp();
      hero.hp = Math.min(effMax, hero.hp + effMax * 0.03 * rawDt);
    }
    if (bbqBuffTimeLeft === 0) {
      showToast('🍖 진안 흑돼지 바비큐 파티 버프가 종료되었습니다! 다시 불판을 켜보세요!');
      updateUI();
    }
  }

  // Tick 30-Minute Real-Time Summon Timers for Active Companions (in both Lobby & Battle!)
  let expiredAnyCompanion = false;
  companions.forEach(comp => {
    if (comp.lunge > 0) {
      comp.lunge = Math.max(0, comp.lunge - rawDt * 4.5);
    }
    if (comp.summonTimeLeft > 0) {
      comp.summonTimeLeft = Math.max(0, comp.summonTimeLeft - rawDt);
      if (comp.summonTimeLeft === 0) {
        expiredAnyCompanion = true;
        showToast(`⏳ [${comp.shortName}]의 30분 소환 시간이 만료되었습니다! 동료 탭에서 재소환하세요.`);
      }
    }
  });
  if (expiredAnyCompanion) {
    hero.hp = Math.min(hero.hp, getEffectiveMaxHp());
    renderAgiteTab(true);
    updateUI();
  } else if (currentAgiteTab === 'companion') {
    renderAgiteTab(false);
  }

  // Render Intro 4-Cut Comic & Main Title Poster while Intro Overlay is Active
  if (introActive) {
    if (introCanvas.width === 0 || introCanvas.height === 0) {
      resizeCanvases();
    }
    const iw = introCanvas.width;
    const ih = introCanvas.height;
    if (iw > 0 && ih > 0) {
      iCtx.save();
      iCtx.scale(iw / 460, ih / 720);
      drawIntroScene(iCtx, introStep, now / 1000);
      iCtx.restore();
    }
    return;
  }

  // Render Interactive Agite Basecamp when in Lobby
  if (gameState === 'LOBBY') {
    if (!activeAgiteVisitor) {
      visitorSpawnTimer -= rawDt;
      if (visitorSpawnTimer <= 0) {
        const pick = AGITE_VISITORS[Math.floor(Math.random() * AGITE_VISITORS.length)];
        activeAgiteVisitor = {
          name: pick.name,
          icon: pick.icon,
          line: pick.line,
          rewardGold: Math.max(80, Math.round(pick.baseGold * Math.pow(1.22, maxStage - 1))),
          rewardKeys: pick.keys
        };
        setRandomSpeech(`"${pick.icon} ${pick.name}님이 아지트에 놀러 오셨어요!"`);
        if (currentAgiteTab === 'quest') renderAgiteTab(true);
      }
    }
    if (agiteJump > 0) agiteJump = Math.max(0, agiteJump - rawDt * 3.2);
    speechTimer -= rawDt;
    if (speechTimer <= 0) {
      setRandomSpeech();
    }
    for (let i = agiteParticles.length - 1; i >= 0; i--) {
      const pt = agiteParticles[i];
      pt.x += pt.vx * rawDt;
      pt.y += pt.vy * rawDt;
      pt.life -= rawDt;
      if (pt.life <= 0) agiteParticles.splice(i, 1);
    }
    for (let i = agiteFloatingTexts.length - 1; i >= 0; i--) {
      const ft = agiteFloatingTexts[i];
      ft.y -= 28 * rawDt;
      ft.life -= rawDt;
      if (ft.life <= 0) agiteFloatingTexts.splice(i, 1);
    }

    if (lobbyCanvas.width === 0 || lobbyCanvas.height === 0) {
      resizeCanvases();
    }
    const lw = lobbyCanvas.width;
    const lh = lobbyCanvas.height;
    if (lw > 0 && lh > 0) {
      lCtx.save();
      lCtx.scale(lw / 460, lh / 220);
      drawAgiteBasecamp(lCtx, now / 1000);
      lCtx.restore();
    }
    return;
  }

  // Battle Simulation Update
  const dt = rawDt * gameSpeed;
  if (!isDungeonRaid) stageTimerSec += rawDt;

  // Jinan Landmark Stage Gimmick every 16s during normal stages
  if (!isDungeonRaid) {
    landmarkGimmickTimer -= rawDt;
    if (landmarkGimmickTimer <= 0) {
      landmarkGimmickTimer = 16.0;
      const lm = getJinanLandmark(stage);
      const effMax = getEffectiveMaxHp();
      if (lm.id === 'maisan') {
        addFeverCharge(14);
        damageTexts.push({ x: hero.x + 12, y: hero.y - 54, text: '⛰️마이산 기운 +14%', color: '#fde047', life: 0.9 });
      } else if (lm.id === 'unilam') {
        const healAmt = Math.max(10, Math.round(effMax * 0.14));
        hero.hp = Math.min(effMax, hero.hp + healAmt);
        damageTexts.push({ x: hero.x + 12, y: hero.y - 54, text: `🏞️계곡 회복 +${healAmt}`, color: '#67e8f9', life: 0.9 });
      } else {
        const bonusG = Math.max(15, Math.round(18 * Math.pow(1.32, stage - 1) * getGoldMultiplier()));
        gold += bonusG;
        damageTexts.push({ x: hero.x + 12, y: hero.y - 54, text: `🌅윤슬 골드 +${bonusG}`, color: '#fb923c', life: 0.9 });
      }
    }
  }
  hero.animTime += dt;

  // Periodic Surprise Golden Carrot Thief Spawn during Normal Stages
  if (!isDungeonRaid) {
    const hasThief = monsters.some(m => m.type === 'goldenThief');
    if (!hasThief) {
      thiefSpawnTimer -= rawDt;
      if (thiefSpawnTimer <= 0) {
        spawnGoldenCarrotThief(false);
      }
    }
  }

  // Update Specialty Dungeon Raid Countdown Timer
  if (isDungeonRaid) {
    raidTimeLeft -= rawDt;
    if (raidTimeLeft <= 0) {
      showToast('⏱️ 제한 시간이 종료되어 일반 모드로 복귀합니다! 스펙업 후 재도전하세요!');
      exitGinsengDungeon(false);
      return;
    }
  }

  SKILL_ORDER.forEach(sId => {
    if (SKILLS[sId].cd > 0) {
      SKILLS[sId].cd = Math.max(0, SKILLS[sId].cd - rawDt);
    }
  });

  // 🤖 Auto-Cast Equipped Ultimate Skills when Unlocked (Stage 5+) & Enabled
  if (autoSkillUnlocked && autoSkillEnabled && monsters.some(m => m.x < LOGICAL_WIDTH - 10)) {
    for (let slotIdx = 0; slotIdx < 2; slotIdx++) {
      const sId = equippedSkills[slotIdx];
      if (sId && SKILLS[sId] && SKILLS[sId].cd <= 0) {
        useEquippedSkill(slotIdx);
        break; // Trigger one skill per frame cleanly
      }
    }
  }

  if (hero.kickFlash > 0) {
    hero.kickFlash -= rawDt;
  }
  if (hero.meteorFlash > 0) {
    hero.meteorFlash -= rawDt;
  }
  if (hero.sonicFlash > 0) {
    hero.sonicFlash -= rawDt;
  }
  if (hero.throwTimer > 0) {
    hero.throwTimer = Math.max(0, hero.throwTimer - rawDt);
  }
  if (hero.roarTimer > 0) {
    hero.roarTimer -= rawDt;
  }
  heroBubbleCycleTimer -= rawDt;
  if (heroBubbleCycleTimer <= 0) {
    heroBubbleCycleTimer = HERO_BUBBLE_INTERVAL_SEC;
    if (typeof HIPMANGI_KILL_BANTER_40 !== 'undefined' && HIPMANGI_KILL_BANTER_40.length > 0) {
      heroBubbleText = HIPMANGI_KILL_BANTER_40[hipmangiBanterIdx % HIPMANGI_KILL_BANTER_40.length];
      hipmangiBanterIdx++;
      heroBubbleTimer = HERO_BUBBLE_SHOW_SEC;
    }
  }
  if (heroBubbleTimer > 0) {
    heroBubbleTimer = Math.max(0, heroBubbleTimer - rawDt);
    if (heroBubbleTimer === 0) heroBubbleText = '';
  }
  if (hero.screenShake > 0) {
    hero.screenShake = Math.max(0, hero.screenShake - rawDt);
  }

  // 1) Update Falling Sherbet Slangi Balls (왁뿌볼 메테오 낙하 -> 5초 80% 감속 웅덩이 생성!)
  for (let i = sherbetBalls.length - 1; i >= 0; i--) {
    const sb = sherbetBalls[i];
    sb.wobble += rawDt;
    sb.progress += (rawDt * (1 + (gameSpeed - 1) * 0.3)) / sb.duration;
    const p = Math.min(1, sb.progress);
    sb.x = sb.startX + (sb.tx - sb.startX) * p;
    sb.y = sb.startY + (sb.ty - sb.startY) * p;

    // Chilly Sherbet Droplet Trail while falling
    if (Math.random() < 0.85) {
      particles.push({
        x: sb.x - 10 + (Math.random() - 0.5) * 18,
        y: sb.y - 12 + (Math.random() - 0.5) * 18,
        vx: -45 + (Math.random() - 0.5) * 40,
        vy: -45 + (Math.random() - 0.5) * 40,
        color: Math.random() < 0.6 ? '#67e8f9' : '#f472b6',
        size: 4.5,
        life: 0.3
      });
    }

    if (sb.progress >= 1) {
      hero.kickFlash = 0.36;
      hero.screenShake = 0.28;
      // Juicy "Wakppu!" Splat Sound
      playTone(320, 0.12, 'triangle', 0.08);
      setTimeout(() => playTone(165, 0.24, 'sine', 0.08), 55);

      // Spawn 5-Second 80%-Slow Sherbet Puddle!
      sherbetPuddles.push({
        x: sb.tx,
        y: sb.ty,
        rx: 96,
        ry: 22,
        life: 5.0,
        maxLife: 5.0,
        anim: 0
      });

      shockwaves.push({
        x: sb.tx,
        y: sb.ty,
        r: 14,
        maxR: 130,
        life: 0.38,
        maxLife: 0.38
      });

      // Splat Burst of Cyan, Mint & Strawberry Sherbet Blobs
      for (let k = 0; k < 26; k++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 55 + Math.random() * 185;
        const splatColors = ['#22d3ee', '#a5f3fc', '#f472b6', '#6ee7b7'];
        particles.push({
          x: sb.tx,
          y: sb.ty - 8,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          color: splatColors[k % splatColors.length],
          size: 4.5 + Math.random() * 4.5,
          life: 0.5 + Math.random() * 0.25
        });
      }

      // Splash Impact Damage to Nearby Monsters
      monsters.forEach(m => {
        if (m.x < LOGICAL_WIDTH + 55) {
          const dmg = Math.round(getEffectiveAtk() * 4.2 * getSkillPowerMult('sherbet'));
          m.hp -= dmg;
          damageTexts.push({
            x: m.x + (Math.random() - 0.5) * 14,
            y: m.y - 44,
            text: `🍧왁뿌! ${dmg}`,
            color: '#67e8f9',
            life: 0.95
          });
        }
      });

      showToast('🍧 왁뿌!! 샤베트 웅덩이 생성! (5초간 몬스터 80% 감속)');
      sherbetBalls.splice(i, 1);
      checkMonsterDeaths();
    }
  }

  // Update Active 5-Second Sherbet Puddles
  for (let i = sherbetPuddles.length - 1; i >= 0; i--) {
    const pd = sherbetPuddles[i];
    pd.life -= rawDt;
    pd.anim += rawDt;
    if (Math.random() < 0.28) {
      particles.push({
        x: pd.x + (Math.random() - 0.5) * pd.rx * 1.5,
        y: pd.y + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 14,
        vy: -25 - Math.random() * 20,
        color: Math.random() < 0.7 ? '#a5f3fc' : '#f9a8d4',
        size: 3,
        life: 0.35
      });
    }
    if (pd.life <= 0) {
      sherbetPuddles.splice(i, 1);
    }
  }

  // 3) Update Hee-Haw Sonic Boom Rings
  for (let i = sonicWaves.length - 1; i >= 0; i--) {
    const sw = sonicWaves[i];
    if (sw.delay > 0) {
      sw.delay -= rawDt;
      continue;
    }
    sw.life -= rawDt;
    const p = 1 - Math.max(0, sw.life / sw.maxLife);
    sw.r = 18 + (sw.maxR - 18) * p;
    if (sw.life <= 0) sonicWaves.splice(i, 1);
  }

  // 4) Update Golden Horseshoe Stampede
  for (let i = stampedes.length - 1; i >= 0; i--) {
    const st = stampedes[i];
    st.x += st.spd * rawDt;
    st.rot += 14 * rawDt;

    if (Math.random() < 0.55) {
      particles.push({
        x: st.x - 12,
        y: st.y + 10,
        vx: -50 - Math.random() * 40,
        vy: -15 - Math.random() * 35,
        color: Math.random() < 0.5 ? '#fde047' : '#d6d3d1',
        size: 4,
        life: 0.3
      });
    }

    // Multi-hit each monster once per galloping phantom donkey/horseshoe
    monsters.forEach(m => {
      if (!st.hitSet.has(m) && Math.abs(m.x - st.x) < 34) {
        st.hitSet.add(m);
        const dmg = Math.round(getEffectiveAtk() * 1.1 * getSkillPowerMult('stampede')); // 5 stampedes * 1.1 = 5.5x total AoE!
        m.hp -= dmg;
        m.x += m.isBoss ? 6 : 18;
        damageTexts.push({
          x: m.x + (Math.random() - 0.5) * 18,
          y: m.y - 36 - (i % 3) * 10,
          text: `🐎${dmg}`,
          color: '#fde047',
          life: 0.7
        });
      }
    });
    checkMonsterDeaths();

    if (st.x > LOGICAL_WIDTH + 80) {
      stampedes.splice(i, 1);
    }
  }

  // 5) Update Runaway Hay Bale Cart
  for (let i = hayCarts.length - 1; i >= 0; i--) {
    const hc = hayCarts[i];
    hc.x += hc.spd * rawDt;
    hc.wheelRot += 14 * rawDt;

    if (Math.random() < 0.6) {
      particles.push({
        x: hc.x - 24,
        y: hc.y - 10 + (Math.random() - 0.5) * 16,
        vx: -40 - Math.random() * 40,
        vy: -25 - Math.random() * 40,
        color: Math.random() < 0.6 ? '#eab308' : '#ff7b00',
        size: 4,
        life: 0.35
      });
    }

    monsters.forEach(m => {
      if (!hc.hitSet.has(m) && Math.abs(m.x - hc.x) < 42) {
        hc.hitSet.add(m);
        const dmg = Math.round(getEffectiveAtk() * 5.0 * getSkillPowerMult('hayCart'));
        m.hp -= dmg;
        m.x += m.isBoss ? 20 : 55;
        hero.screenShake = 0.18;
        playTone(130, 0.12, 'sawtooth', 0.06);
        damageTexts.push({
          x: m.x,
          y: m.y - 44,
          text: `🛞${dmg}`,
          color: '#80ed99',
          life: 0.85
        });
      }
    });
    checkMonsterDeaths();

    if (hc.x > LOGICAL_WIDTH + 60) {
      hayCarts.splice(i, 1);
    }
  }

  // Update Falling Giant Carrot Meteors
  for (let i = meteors.length - 1; i >= 0; i--) {
    const mt = meteors[i];
    mt.progress += (rawDt * (1 + (gameSpeed - 1) * 0.3)) / mt.duration;
    const p = Math.min(1, mt.progress);
    mt.x = mt.startX + (mt.tx - mt.startX) * p;
    mt.y = mt.startY + (mt.ty - mt.startY) * p;

    // Fiery trail particles while falling
    for (let f = 0; f < 2; f++) {
      particles.push({
        x: mt.x - 18 + (Math.random() - 0.5) * 22,
        y: mt.y - 24 + (Math.random() - 0.5) * 22,
        vx: -60 + (Math.random() - 0.5) * 50,
        vy: -70 + (Math.random() - 0.5) * 50,
        color: Math.random() < 0.5 ? '#ff5400' : '#ffd166',
        size: 5 + Math.random() * 4,
        life: 0.32
      });
    }

    // Impact Explosion!
    if (mt.progress >= 1) {
      hero.meteorFlash = 0.42;
      hero.screenShake = 0.35;
      playMeteorSound(true);

      shockwaves.push({
        x: mt.tx,
        y: mt.ty,
        r: 12,
        maxR: 165,
        life: 0.45,
        maxLife: 0.45
      });

      // Burst of fiery embers & carrot chunks
      for (let k = 0; k < 30; k++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 210;
        const colors = ['#ff5400', '#ff9f1c', '#ffd166', '#38b000'];
        particles.push({
          x: mt.tx,
          y: mt.ty - 10,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          color: colors[k % colors.length],
          size: 4 + Math.random() * 5,
          life: 0.55 + Math.random() * 0.25
        });
      }

      // Massive AoE Meteor Damage to all monsters on battlefield
      monsters.forEach(m => {
        if (m.x < LOGICAL_WIDTH + 60) {
          const dmg = Math.round(getEffectiveAtk() * 6.5 * getSkillPowerMult('meteor'));
          m.hp -= dmg;
          m.x += m.isBoss ? 18 : 45;
          damageTexts.push({
            x: m.x + (Math.random() - 0.5) * 14,
            y: m.y - 48,
            text: `☄️${dmg}`,
            color: '#ff9f1c',
            life: 0.95
          });
        }
      });

      meteors.splice(i, 1);
      checkMonsterDeaths();
    }
  }

  // Update Explosion Shockwaves
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.life -= rawDt;
    const prog = 1 - Math.max(0, sw.life / sw.maxLife);
    sw.r = 12 + (sw.maxR - 12) * prog;
    if (sw.life <= 0) shockwaves.splice(i, 1);
  }

  // Parallax Scroll if path is clear
  const frontMob = monsters.reduce((min, m) => (m.x < min ? m.x : min), 999);
  if (frontMob > 145) {
    bgScrollX = (bgScrollX + dt * 65) % LOGICAL_WIDTH;
  }
  // Auto Multi-Target Weapon Attack
  hero.atkCooldown -= dt;
  if (hero.atkCooldown <= 0 && monsters.length > 0) {
    const inRange = monsters
      .filter(m => m.x < LOGICAL_WIDTH - 5)
      .sort((a, b) => a.x - b.x)
      .slice(0, getEffectiveTargets());

    if (inRange.length > 0) {
      hero.atkCooldown = 1 / getEffectiveAtkRate();
      playTone(420 + Math.random() * 60, 0.06, 'sine', 0.03);
      const curAtk = getEffectiveAtk();
      inRange.forEach(target => {
        projectiles.push({
          weaponId: equippedWeapon,
          x: hero.x + 24,
          y: hero.y - 16,
          tx: target,
          spd: equippedWeapon === 'maisanSword' ? 480 : 395,
          dmg: curAtk
        });
      });
    }
  }
  // Summoned Companions (30-Min Active Duration) Direct Attacks & Support Effects
  const visibleEnemies = monsters.filter(m => m.x < LOGICAL_WIDTH - 4).sort((a, b) => a.x - b.x);
  companions.forEach(comp => {
    if (comp.summonTimeLeft <= 0) return;
    comp.cd -= dt;
    if (comp.cd <= 0 && visibleEnemies.length > 0) {
      comp.cd = comp.atkInterval;
      comp.lunge = 1.0; // Attack lunge motion!
      const startX = hero.x + comp.offsetX + 14;
      const startY = hero.y + comp.offsetY - 6;
      const baseDmg = Math.round(getEffectiveAtk() * comp.dmgMult * (1 + (comp.lv - 1) * 0.25));

      if (comp.id === 'buru') {
        // 진안군의 수호자 브루: Piercing Espresso Shot hitting up to 4 enemies at once!
        const targets = visibleEnemies.slice(0, 4);
        targets.forEach(tMob => {
          companionProjectiles.push({
            type: 'buru',
            x: startX,
            y: startY,
            tx: tMob,
            spd: 520,
            dmg: baseDmg
          });
        });
      } else {
        const target = visibleEnemies[0];
        companionProjectiles.push({
          type: comp.id,
          x: startX,
          y: startY,
          tx: target,
          spd: comp.id === 'tabi' ? 340 : 430,
          dmg: baseDmg
        });
        // 방울이: Heals Hipmangi 3% Max HP with clean Unilam-Banilam spring water on every attack!
        if (comp.id === 'bangul') {
          const heal = Math.max(2, Math.round(getEffectiveMaxHp() * 0.03));
          hero.hp = Math.min(getEffectiveMaxHp(), hero.hp + heal);
        }
      }
    }
  });

  // Update Companion Projectiles
  for (let i = companionProjectiles.length - 1; i >= 0; i--) {
    const cp = companionProjectiles[i];
    if (!monsters.includes(cp.tx)) {
      companionProjectiles.splice(i, 1);
      continue;
    }
    const dx = cp.tx.x - cp.x;
    const dy = (cp.tx.y - 14) - cp.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 18) {
      cp.tx.hp -= cp.dmg;
      if (cp.type === 'tabi') {
        cp.tx.x += cp.tx.isBoss ? 5 : 16; // Stone pagoda knockback!
      }
      const colorMap = {
        hyobi: '#fb923c',
        bangul: '#38bdf8',
        tabi: '#fde047',
        buru: '#f59e0b'
      };
      const iconMap = {
        hyobi: '🐾',
        bangul: '💧',
        tabi: '🗿',
        buru: '☕'
      };
      damageTexts.push({
        x: cp.tx.x + (Math.random() - 0.5) * 18,
        y: cp.tx.y - 32 * cp.tx.scale,
        text: `${iconMap[cp.type]}${cp.dmg}`,
        color: colorMap[cp.type] || '#fff',
        life: 0.6
      });
      companionProjectiles.splice(i, 1);
      checkMonsterDeaths();
    } else {
      cp.x += (dx / dist) * cp.spd * dt;
      cp.y += (dy / dist) * cp.spd * dt;
    }
  }

  // Update Projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    if (!monsters.includes(p.tx)) {
      projectiles.splice(i, 1);
      continue;
    }
    const dx = p.tx.x - p.x;
    const dy = (p.tx.y - 12) - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 18) {
      addFeverCharge(1.2);
      const critChance = Math.min(0.75, 0.2 + getWeaponBonusCrit());
      const isCrit = Math.random() < critChance;
      const finalDmg = isCrit ? Math.round(p.dmg * 1.85) : p.dmg;
      p.tx.hp -= finalDmg;
      if (p.tx.isWeeklyBoss && typeof recordWeeklyBossDamage === 'function') recordWeeklyBossDamage(finalDmg);
      const hitColorMap = {
        carrotBasic: '#ff9f1c',
        carrotMic: '#f472b6',
        horseshoeBoomerang: '#38bdf8',
        ginsengNunchaku: '#ef4444',
        yongdamSpeaker: '#facc15',
        maisanSword: '#7dd3fc'
      };
      const sparkColor = hitColorMap[p.weaponId] || '#ff9f1c';
      damageTexts.push({
        x: p.tx.x + (Math.random() - 0.5) * 16,
        y: p.tx.y - 25 * p.tx.scale,
        text: isCrit ? `⚡${finalDmg}` : `${finalDmg}`,
        color: isCrit ? '#ffd166' : '#ffffff',
        life: 0.55
      });
      particles.push({
        x: p.x,
        y: p.y,
        vx: (Math.random() - 0.5) * 95,
        vy: (Math.random() - 0.5) * 95,
        color: sparkColor,
        size: p.weaponId === 'maisanSword' ? 5 : 3.5,
        life: 0.28
      });
      projectiles.splice(i, 1);
      checkMonsterDeaths();
    } else {
      p.x += (dx / dist) * p.spd * dt;
      p.y += (dy / dist) * p.spd * dt;
    }
  }

  // Update Monsters
  for (let mIdx = monsters.length - 1; mIdx >= 0; mIdx--) {
    const m = monsters[mIdx];
    m.anim += dt;

    // Check if Monster is Stepping on any Active Sherbet Puddle (80% Slow -> 0.2x Speed!)
    const inSherbetPuddle = sherbetPuddles.some(pd => Math.abs(m.x - pd.x) <= pd.rx + 12);
    m.slowedBySherbet = inSherbetPuddle;
    const moveSpdMult = inSherbetPuddle ? 0.2 : 1.0;

    // Special AI for Surprise Golden Carrot Thief (Runs in, dances with golden sack, flees after 10s!)
    if (m.type === 'goldenThief') {
      m.escapeTimer -= rawDt;
      if (Math.random() < 0.3) {
        particles.push({
          x: m.x + 8,
          y: m.y - 22,
          vx: (Math.random() - 0.5) * 30,
          vy: -35,
          color: '#fde047',
          size: 3,
          life: 0.35
        });
      }
      if (m.stunTimer && m.stunTimer > 0) {
        m.stunTimer = Math.max(0, m.stunTimer - rawDt);
      } else {
        const patrolX = 215 + Math.sin(m.anim * 3.5) * 55;
        if (m.x > patrolX + 8) {
          m.x -= m.spd * moveSpdMult * dt;
        } else {
          m.x += (patrolX - m.x) * Math.min(1, dt * 3 * moveSpdMult);
        }
      }

      if (m.escapeTimer <= 0) {
        for (let s = 0; s < 14; s++) {
          particles.push({
            x: m.x,
            y: m.y - 14,
            vx: (Math.random() - 0.5) * 140,
            vy: (Math.random() - 0.5) * 140,
            color: '#cbd5e1',
            size: 5,
            life: 0.5
          });
        }
        damageTexts.push({
          x: m.x - 20,
          y: m.y - 36,
          text: '💨 연막탄 도주!',
          color: '#cbd5e1',
          life: 0.9
        });
        showToast('💨 황금 당근 도둑이 연막탄을 터뜨리고 도망쳤습니다!');
        monsters.splice(mIdx, 1);
      }
      continue;
    }

    if (m.stunTimer && m.stunTimer > 0) {
      m.stunTimer = Math.max(0, m.stunTimer - rawDt);
      if (m.isBoss) {
        document.getElementById('bossHpFill').style.width = `${Math.max(0, (m.hp / m.maxHp) * 100)}%`;
      }
      continue; // Stunned monsters cannot walk or attack!
    }
    if (m.type === 'firebear' && Math.random() < 0.35) {
      particles.push({
        x: m.x + (Math.random() - 0.5) * 20,
        y: m.y - 18,
        vx: (Math.random() - 0.5) * 20,
        vy: -45,
        color: '#ff5400',
        size: 3,
        life: 0.35
      });
    }
    const stopX = hero.x + (m.isBoss ? 68 : 42);
    if (m.x > stopX) {
      m.x -= m.spd * moveSpdMult * dt;
    } else {
      m.atkCd -= dt * moveSpdMult;
      if (m.atkCd <= 0) {
        m.atkCd = 1.1;
        hero.hp -= m.atk;
        damageTexts.push({
          x: hero.x,
          y: hero.y - 38,
          text: `-${m.atk}`,
          color: '#ff595e',
          life: 0.6
        });
        if (hero.hp <= 0) {
          hero.hp = getEffectiveMaxHp();
          if (isDungeonRaid) {
            showToast('💫 천년 홍삼 골렘의 일격에 후퇴합니다! 강화 후 다시 도전하세요!');
            exitGinsengDungeon(false);
          } else {
            wave = 1;
            showToast('💫 체력이 소진되어 Wave 1부터 재정비합니다!');
            spawnWave();
          }
          break;
        }
      }
    }
    if (m.isBoss) {
      document.getElementById('bossHpFill').style.width = `${Math.max(0, (m.hp / m.maxHp) * 100)}%`;
    }
  }

  // Update Particles & Floating Damage Texts
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= rawDt;
    if (pt.life <= 0) particles.splice(i, 1);
  }

  for (let i = damageTexts.length - 1; i >= 0; i--) {
    const dtTxt = damageTexts[i];
    dtTxt.y -= 32 * rawDt;
    dtTxt.life -= rawDt;
    if (dtTxt.life <= 0) damageTexts.splice(i, 1);
  }

  // ==================== BATTLE CANVAS RENDERING ====================
  if (battleCanvas.width === 0 || battleCanvas.height === 0) {
    resizeCanvases();
  }
  const bw = battleCanvas.width;
  const bh = battleCanvas.height;
  if (bw > 0 && bh > 0) {
    bCtx.save();
    bCtx.scale(bw / LOGICAL_WIDTH, bh / LOGICAL_HEIGHT);

    // Apply Camera Screen Shake on Heavy Skill Impacts
    if (hero.screenShake > 0) {
      const mag = hero.screenShake * 18;
      bCtx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    bCtx.clearRect(-20, -20, LOGICAL_WIDTH + 40, LOGICAL_HEIGHT + 40);

    // Render Jinan Landmark Scenic Stage Background or Specialty Red Ginseng Sanctuary!
    drawJinanBattleBackground(bCtx, stage, bgScrollX, isDungeonRaid, hero.animTime);

    // 🎧 DJ FEVER TIME Stage Lasers, Equalizer Bars & Spinning Vinyl Aura!
    if (isFeverTime) {
      bCtx.save();
      // Sweeping Neon Club Spotlight Beams from Top
      const beamColors = ['rgba(244, 114, 182, 0.18)', 'rgba(56, 189, 248, 0.18)', 'rgba(250, 204, 21, 0.18)'];
      for (let b = 0; b < 3; b++) {
        const bx = 90 + b * 140;
        const swing = Math.sin(now / 180 + b * 2.1) * 95;
        bCtx.fillStyle = beamColors[b];
        bCtx.beginPath();
        bCtx.moveTo(bx, 0);
        bCtx.lineTo(bx + swing - 55, LOGICAL_HEIGHT);
        bCtx.lineTo(bx + swing + 55, LOGICAL_HEIGHT);
        bCtx.closePath();
        bCtx.fill();
      }

      // Neon Audio Spectrum Equalizer along Horizon
      for (let eq = 0; eq < 22; eq++) {
        const eqH = 8 + Math.abs(Math.sin(now / 90 + eq * 0.7)) * 28;
        bCtx.fillStyle = eq % 2 === 0 ? 'rgba(244, 114, 182, 0.45)' : 'rgba(56, 189, 248, 0.45)';
        bCtx.fillRect(10 + eq * 20, 170 - eqH, 13, eqH);
      }

      // Spinning Golden-Neon DJ Vinyl Record Beneath Hipmangi!
      bCtx.translate(hero.x, hero.y + 18);
      bCtx.scale(1, 0.32);
      bCtx.rotate(now / 160);
      bCtx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      bCtx.strokeStyle = '#f472b6';
      bCtx.lineWidth = 4;
      bCtx.beginPath();
      bCtx.arc(0, 0, 44, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.stroke();
      bCtx.strokeStyle = '#38bdf8';
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.arc(0, 0, 28, 0, Math.PI * 2);
      bCtx.stroke();
      bCtx.fillStyle = '#facc15';
      bCtx.beginPath();
      bCtx.arc(0, 0, 12, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.restore();
    }

    // Cyan Target Indicator for Incoming Sherbet Slangi Ball
    sherbetBalls.forEach(sb => {
      bCtx.save();
      bCtx.strokeStyle = 'rgba(34, 211, 238, 0.9)';
      bCtx.fillStyle = 'rgba(34, 211, 238, 0.2)';
      bCtx.lineWidth = 2.5;
      bCtx.beginPath();
      bCtx.ellipse(sb.tx, sb.ty + 10, 78, 18, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.stroke();
      bCtx.restore();
    });

    // Render Active 5-Second Sherbet Puddles on the Ground (Under Entities)
    sherbetPuddles.forEach(pd => {
      drawSherbetPuddle(bCtx, pd);
    });

    // Red Warning Target Circle for Incoming Giant Carrot Meteors
    meteors.forEach(mt => {
      bCtx.save();
      bCtx.strokeStyle = 'rgba(255, 59, 48, 0.85)';
      bCtx.fillStyle = 'rgba(255, 59, 48, 0.22)';
      bCtx.lineWidth = 2.5;
      bCtx.beginPath();
      bCtx.ellipse(mt.tx, mt.ty + 10, 56, 15, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.stroke();
      bCtx.restore();
    });

    // Expanding Ground Shockwaves
    shockwaves.forEach(sw => {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      bCtx.save();
      bCtx.strokeStyle = `rgba(255, 209, 102, ${alpha})`;
      bCtx.lineWidth = 5 * alpha + 1;
      bCtx.beginPath();
      bCtx.ellipse(sw.x, sw.y + 8, sw.r, sw.r * 0.3, 0, 0, Math.PI * 2);
      bCtx.stroke();
      bCtx.restore();
    });

    // Donkey Kick, Meteor & Sonic Screen Flash
    if (hero.kickFlash > 0) {
      bCtx.fillStyle = `rgba(76, 201, 240, ${hero.kickFlash * 0.45})`;
      bCtx.fillRect(-20, -20, LOGICAL_WIDTH + 40, LOGICAL_HEIGHT + 40);
    }
    if (hero.meteorFlash > 0) {
      bCtx.fillStyle = `rgba(255, 123, 0, ${hero.meteorFlash * 0.5})`;
      bCtx.fillRect(-20, -20, LOGICAL_WIDTH + 40, LOGICAL_HEIGHT + 40);
    }
    if (hero.sonicFlash > 0) {
      bCtx.fillStyle = `rgba(247, 37, 133, ${hero.sonicFlash * 0.4})`;
      bCtx.fillRect(-20, -20, LOGICAL_WIDTH + 40, LOGICAL_HEIGHT + 40);
    }

    // Depth-sorted Entities (Hero, Active 30-Min Summoned Companions, Monsters, Stampede Herd & Hay Carts)
    const renderList = [
      { y: hero.y, draw: () => {
        drawHipmangi(bCtx, hero.x, hero.y, hero.animTime, 1.22, false);
        if (heroBubbleText && heroBubbleTimer > 0) {
          bCtx.save();
          bCtx.font = '900 12.5px "Noto Sans KR", sans-serif';
          const maxW = 325;
          const words = heroBubbleText.split(' ');
          const lines = [];
          let cur = '';
          for (const w of words) {
            const test = cur ? `${cur} ${w}` : w;
            if (bCtx.measureText(test).width > maxW && cur) {
              lines.push(cur);
              cur = w;
            } else {
              cur = test;
            }
          }
          if (cur) lines.push(cur);
          const lineH = 16;
          const boxW = Math.min(340, Math.max(120, Math.max(...lines.map(l => bCtx.measureText(l).width)) + 8));
          const bx = Math.max(8, Math.min(LOGICAL_WIDTH - boxW - 8, hero.x - 16));
          const by = Math.max(24, hero.y - 58 - lines.length * lineH);
          bCtx.textAlign = 'left';
          lines.forEach((ln, idx) => {
            const ty = by + 12 + idx * lineH;
            bCtx.strokeStyle = 'rgba(9, 13, 22, 0.92)';
            bCtx.lineWidth = 4;
            bCtx.strokeText(ln, bx, ty);
            bCtx.fillStyle = '#fef08a';
            bCtx.fillText(ln, bx, ty);
          });
          bCtx.restore();
        }
      } },
      ...companions
        .filter(c => c.summonTimeLeft > 0)
        .slice(0, MAX_ACTIVE_COMPANIONS)
        .map((c, idx, arr) => {
          const slots = [
            { x: hero.x - 42, y: hero.y - 46, scale: 0.96 },
            { x: hero.x + 36, y: hero.y - 52, scale: 0.96 },
            { x: hero.x - 54, y: hero.y + 8,  scale: 1.00 },
            { x: hero.x - 8,  y: hero.y - 76, scale: 0.94 },
            { x: hero.x + 48, y: hero.y - 6,  scale: 0.98 }
          ];
          const pos = slots[idx % slots.length];
          const cx = pos.x;
          const cy = pos.y;
          const petScale = pos.scale;

          return {
            y: cy,
            draw: () => {
              const lungeOffset = Math.sin((c.lunge || 0) * Math.PI) * 8;
              const bobY = Math.sin(hero.animTime * 4.5 + idx * 1.1) * 2.2;
              const dx = cx + lungeOffset;
              const dy = cy + bobY;
              drawCompanion(bCtx, c.id, dx, dy, hero.animTime, petScale);
              bCtx.save();
              bCtx.font = '800 7.5px "Noto Sans KR", sans-serif';
              bCtx.textAlign = 'center';
              bCtx.fillStyle = 'rgba(9, 13, 22, 0.78)';
              bCtx.fillRect(dx - 15, dy - 28 * petScale - 8, 30, 9.5);
              bCtx.fillStyle = '#6ee7b7';
              bCtx.fillText(formatSummonTime(c.summonTimeLeft), dx, dy - 28 * petScale - 0.5);
              bCtx.restore();
            }
          };
        }),
      ...monsters.map(m => ({ y: m.y, draw: () => drawMonster(bCtx, m) })),
      ...stampedes.map(st => ({
        y: st.y,
        draw: () => {
          // Galloping Phantom Hip-Hop Donkey Aura + Spinning Golden Horseshoe
          bCtx.save();
          bCtx.globalAlpha = 0.55;
          drawHipmangi(bCtx, st.x - 18, st.y, st.rot, 0.88, false);
          bCtx.restore();
          drawHorseshoeModel(bCtx, st.x + 12, st.y - 12, 16, st.rot, '#fef08a', '#f59e0b');
        }
      })),
      ...hayCarts.map(hc => ({
        y: hc.y,
        draw: () => drawHayCartModel(bCtx, hc.x, hc.y, hc.wheelRot, 1.05)
      }))
    ].sort((a, b) => a.y - b.y);
    renderList.forEach(item => item.draw());

    // Render Falling Wakppu-Ball Style Sherbet Slangi Meteors
    sherbetBalls.forEach(sb => {
      drawSherbetSlangiBall(bCtx, sb.x, sb.y, 26, sb.wobble);
    });

    // Render Modeled Hip-Hop Megaphone & Hee-Haw Sonic Boom Waves
    if (hero.roarTimer > 0) {
      bCtx.save();
      bCtx.translate(hero.x + 28, hero.y - 26);
      bCtx.fillStyle = '#f72585';
      bCtx.strokeStyle = '#1e1b4b';
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.moveTo(-6, -3);
      bCtx.lineTo(16, -13);
      bCtx.lineTo(16, 9);
      bCtx.lineTo(-6, 3);
      bCtx.closePath();
      bCtx.fill();
      bCtx.stroke();
      bCtx.font = '900 15px "Noto Sans KR", sans-serif';
      bCtx.fillStyle = '#fde047';
      bCtx.fillText('히이잉~!! ♫', 22, -10);
      bCtx.restore();
    }

    sonicWaves.forEach(sw => {
      if (sw.delay > 0) return;
      const alpha = Math.max(0, sw.life / sw.maxLife);
      bCtx.save();
      bCtx.strokeStyle = `rgba(247, 37, 133, ${alpha})`;
      bCtx.lineWidth = 4 * alpha + 1.5;
      bCtx.beginPath();
      bCtx.arc(sw.x, sw.y, sw.r, -0.65, 0.65);
      bCtx.stroke();
      bCtx.strokeStyle = `rgba(76, 201, 240, ${alpha * 0.9})`;
      bCtx.lineWidth = 2.5;
      bCtx.beginPath();
      bCtx.arc(sw.x, sw.y, sw.r * 0.88, -0.55, 0.55);
      bCtx.stroke();
      bCtx.restore();
    });

    // Giant Carrot Meteors Falling from Sky
    meteors.forEach(mt => {
      const angle = Math.atan2(mt.ty - mt.startY, mt.tx - mt.startX);
      bCtx.save();
      bCtx.translate(mt.x, mt.y);
      bCtx.rotate(angle);

      // Outer Flame Aura
      const auraGrad = bCtx.createRadialGradient(5, 0, 8, -15, 0, 58);
      auraGrad.addColorStop(0, 'rgba(255, 230, 100, 0.95)');
      auraGrad.addColorStop(0.5, 'rgba(255, 84, 0, 0.75)');
      auraGrad.addColorStop(1, 'rgba(217, 4, 41, 0)');
      bCtx.fillStyle = auraGrad;
      bCtx.beginPath();
      bCtx.ellipse(-10, 0, 62, 30, 0, 0, Math.PI * 2);
      bCtx.fill();

      // Lush Green Carrot Leaves at Tail
      bCtx.fillStyle = '#38b000';
      bCtx.strokeStyle = '#1b4332';
      bCtx.lineWidth = 2;
      [-0.4, 0, 0.4].forEach(rot => {
        bCtx.save();
        bCtx.translate(-36, 0);
        bCtx.rotate(rot);
        bCtx.beginPath();
        bCtx.ellipse(-14, 0, 16, 6, 0, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.stroke();
        bCtx.restore();
      });

      // Giant Carrot Body (Pointing towards impact!)
      bCtx.fillStyle = '#ff7b00';
      bCtx.strokeStyle = '#78290f';
      bCtx.lineWidth = 2.5;
      bCtx.beginPath();
      bCtx.moveTo(38, 0); // Sharp tip
      bCtx.quadraticCurveTo(-10, -22, -36, -15);
      bCtx.quadraticCurveTo(-44, 0, -36, 15);
      bCtx.quadraticCurveTo(-10, 22, 38, 0);
      bCtx.closePath();
      bCtx.fill();
      bCtx.stroke();

      // Carrot Highlight & Ridges
      bCtx.fillStyle = '#ffb703';
      bCtx.beginPath();
      bCtx.ellipse(-6, -6, 22, 5, 0.08, 0, Math.PI * 2);
      bCtx.fill();

      bCtx.strokeStyle = '#c84b31';
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.moveTo(-22, -12);
      bCtx.lineTo(-18, -3);
      bCtx.moveTo(-6, 11);
      bCtx.lineTo(-2, 2);
      bCtx.moveTo(10, -7);
      bCtx.lineTo(12, 0);
      bCtx.stroke();

      bCtx.restore();
    });

    // Equipped Weapon Basic Attack Projectiles
    projectiles.forEach(p => {
      drawWeaponProjectile(bCtx, p, hero.animTime);
    });

    // Magic Doll Projectiles (효비 발톱파, 방울이 청정수, 타비 돌탑석, 브루 수호청광)
    companionProjectiles.forEach(cp => {
      bCtx.save();
      bCtx.translate(cp.x, cp.y);
      if (cp.type === 'hyobi') {
        bCtx.strokeStyle = '#fb923c';
        bCtx.lineWidth = 2.5;
        bCtx.beginPath();
        bCtx.arc(0, 0, 7, -0.8, 0.8);
        bCtx.stroke();
      } else if (cp.type === 'bangul') {
        bCtx.fillStyle = '#38bdf8';
        bCtx.beginPath();
        bCtx.arc(0, 0, 5.5, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.fillStyle = '#e0f2fe';
        bCtx.beginPath();
        bCtx.arc(-1.5, -1.5, 2, 0, Math.PI * 2);
        bCtx.fill();
      } else if (cp.type === 'tabi') {
        bCtx.fillStyle = '#d6d3d1';
        bCtx.strokeStyle = '#fde047';
        bCtx.lineWidth = 1.8;
        bCtx.beginPath();
        bCtx.arc(0, 0, 6.5, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.stroke();
      } else if (cp.type === 'buru') {
        // Golden Crema Roasted Coffee Bean Shot
        bCtx.fillStyle = '#78350f';
        bCtx.strokeStyle = '#fde047';
        bCtx.lineWidth = 1.8;
        bCtx.shadowColor = '#f59e0b';
        bCtx.shadowBlur = 8;
        bCtx.beginPath();
        bCtx.ellipse(0, 0, 8.5, 5.5, 0.2, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.stroke();
        bCtx.strokeStyle = '#d97706';
        bCtx.lineWidth = 1.2;
        bCtx.beginPath();
        bCtx.moveTo(-5, -0.5);
        bCtx.quadraticCurveTo(0, 2, 5, 0.5);
        bCtx.stroke();
      }
      bCtx.restore();
    });

    // Particles & Floating Numbers
    particles.forEach(pt => {
      bCtx.fillStyle = pt.color;
      bCtx.fillRect(pt.x, pt.y, pt.size, pt.size);
    });
    damageTexts.forEach(t => {
      bCtx.font = '900 13px "Noto Sans KR", sans-serif';
      bCtx.fillStyle = '#000';
      bCtx.fillText(t.text, t.x + 1, t.y + 1);
      bCtx.fillStyle = t.color;
      bCtx.fillText(t.text, t.x, t.y);
    });

    bCtx.restore();
  }

  updateUI();
}

// Boot Game Immediately without Waiting for Slow External Fonts
let isGameBooted = false;
function bootGame() {
  if (isGameBooted) return;
  isGameBooted = true;
  trackEvent('page_view');
  loadGameData();
  if (typeof syncDailyAndWeeklyResets === 'function') syncDailyAndWeeklyResets(false);
  recordDailyLoginAttendance(false);
  // First time watching -> start at Cut 1 (0) of the 4-cut comic; returning -> show Main Title Poster (4)!
  introStep = introComicSeen ? 4 : 0;
  introActive = true;
  if (bgmEnabled) {
    startOpeningTune(true);
  }
  syncIntroUI();
  resizeCanvases();
  renderSkillLoadoutSummary();
  updateStartStageDisplay();
  renderAgiteTab(true);
  updateUI();
  ensureGameLoop();
  setTimeout(resizeCanvases, 120);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootGame);
} else {
  bootGame();
}
window.addEventListener('load', () => {
  bootGame();
  resizeCanvases();
});
