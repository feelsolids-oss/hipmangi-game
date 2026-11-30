/**
 * ============================================================================
 * [파일 2/5] gameData.js
 * 역할: 오디오 신디사이저, 게임 전역 상태, 진안 명물도감, 아지트 부동산, 무기/코스튬/필살기/동료 데이터 및 배율 계산
 * ============================================================================
 */
// Polyfill for ctx.roundRect on older mobile WebViews / browsers
const IS_DEV = new URLSearchParams(location.search).has('dev');

const BALANCE = {
  MONSTER_SCALE: 1.35,
  BOSS_HP_SCALE: 1.36,
  GOLD_SCALE: 1.39,
  MONSTER_ATK_SCALE: 1.0025,
  ATK_GROWTH: 1.19,
  ATK_COST_GROWTH: 1.38,
  SPD_COST_GROWTH: 1.45,
  MULTI_COST_GROWTH: 1.85,
  HP_GROWTH: 1.25,
  HP_COST_GROWTH: 1.35
};

function balanceSim() {
  if (!IS_DEV) return;
  const BASE_STAGE_GOLD = 1086.93;
  const MOB_HP_BASE = 2893.3;
  const WAVE_APPROACH_SEC = 85.0;

  let cumGold = 50;
  let availGold = 50;
  let atkLv = 1;
  let atk = 22;
  let atkCost = 30;
  let cumSec = 0;
  const table = [];

  for (let stg = 1; stg <= 51; stg++) {
    while (availGold >= atkCost) {
      availGold -= atkCost;
      atkLv++;
      atk = Math.round(atk * BALANCE.ATK_GROWTH + 6);
      atkCost = Math.round(atkCost * BALANCE.ATK_COST_GROWTH);
    }

    const isPuma = stg % 2 === 1;
    const bossHp = Math.round((isPuma ? 950 : 1450) * Math.pow(BALANCE.BOSS_HP_SCALE, stg - 1));
    const mobHpSum = Math.round(MOB_HP_BASE * Math.pow(BALANCE.MONSTER_SCALE, stg - 1));
    const bossAtk = Math.round(28 * Math.pow(BALANCE.MONSTER_ATK_SCALE, stg - 1) * 1.54);
    const hitsToDie = Math.ceil(200 / Math.max(1, bossAtk));

    const dps = atk * 1.5 * 2;
    const bossKillSec = bossHp / dps;
    const stageSec = WAVE_APPROACH_SEC + (mobHpSum + bossHp) / dps;
    cumSec += stageSec;

    const stageGold = Math.round(BASE_STAGE_GOLD * Math.pow(BALANCE.GOLD_SCALE, stg - 1));
    cumGold += stageGold;
    availGold += stageGold;

    table.push({
      층: stg,
      누적골드: cumGold.toLocaleString(),
      공격력Lv: atkLv,
      공격력: atk.toLocaleString(),
      보스HP: bossHp.toLocaleString(),
      예상처치초: Number(bossKillSec.toFixed(1)),
      누적시간분: Number((cumSec / 60).toFixed(1)),
      보스공격사망방수: `${hitsToDie}방`
    });
  }
  console.table(table);
  return table;
}
window.balanceSim = balanceSim;


function trackEvent(eventName, params = {}) {
  try {
    if (typeof eventName !== 'string' || !eventName) return;
    const width = (typeof window !== 'undefined' && typeof window.innerWidth === 'number')
      ? window.innerWidth
      : ((typeof screen !== 'undefined' && typeof screen.width === 'number') ? screen.width : 1024);
    const device = width < 500 ? 'mobile' : 'desktop';
    const curMaxStage = (typeof maxStage === 'number' && Number.isFinite(maxStage)) ? maxStage : 1;
    const payload = Object.assign({}, params, {
      device: device,
      max_stage: curMaxStage
    });
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', eventName, payload);
    } else if (typeof gtag === 'function') {
      gtag('event', eventName, payload);
    }
  } catch (e) {
    // Ignore analytics errors (e.g., ad-blockers or network failures)
  }
}


if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const radius = Math.min(typeof r === 'number' ? r : 0, Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + radius, y);
    this.arcTo(x + w, y, x + w, y + h, radius);
    this.arcTo(x + w, y + h, x, y + h, radius);
    this.arcTo(x, y + h, x, y, radius);
    this.arcTo(x, y, x + w, y, radius);
    this.closePath();
    return this;
  };
}

/**
 * ============================================================================
 * 1. WEB AUDIO SYNTHESIZER (No External Audio Assets Needed)
 * ============================================================================
 */
let audioCtx = null;
let bgmEnabled = true;
let bgmTimer = null;
const melody = [261.6, 329.6, 392.0, 523.2, 392.0, 329.6, 293.7, 349.2, 440.0, 392.0, 329.6, 293.7];
const feverMelody = [523.2, 659.3, 784.0, 1046.5, 784.0, 659.3, 587.3, 698.5, 880.0, 1046.5, 880.0, 784.0];
let noteIdx = 0;
let bgmSubTick = 0;

function ensureAudio() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  } catch (e) {
    console.warn('Web Audio API not supported:', e);
  }
}

function playTone(freq, dur, type = 'triangle', vol = 0.05) {
  if (!bgmEnabled || !audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch (e) {
    // Ignore audio scheduling errors
  }
}

// ==================== 🎬 20-SECOND PURE-CODE OPENING TUNE SYNTHESIZER ====================
let openingBgmTimer = null;
let openingStepIdx = 0;
let openingElapsedSec = 0;
const OPENING_LOOP_SEC = 20.0;

// 20초 분량(80스텝 * 0.25s = 20.0s) 감성 어쿠스틱/일렉피아노 + 붐뱁 힙합 오프닝 악보
// 0~6s: 서울 밤거리 빗속 애환(잔잔한 마이너 피아노 아르페지오)
// 6~13s: 진안 옥탑방 정착 & 마이산 달빛(따뜻한 코드 & 베이스 그루브)
// 13~20s: 용담호 펜트하우스 출정 선언(희망찬 멜로디 리드 & 비트 상승)
const OPENING_MELODY_80 = [
  // 0.0s ~ 5.0s (20 steps: 쓸쓸하고 서정적인 서울 밤거리 도입)
  329.63, 0, 392.00, 0, 493.88, 0, 392.00, 0,
  293.66, 0, 349.23, 0, 440.00, 0, 349.23, 0,
  261.63, 0, 329.63, 0,
  // 5.0s ~ 10.0s (20 steps: 진안 옥탑방 정착과 따뜻한 코드 전개)
  392.00, 0, 293.66, 329.63, 392.00, 0, 440.00, 0,
  523.25, 0, 493.88, 440.00, 392.00, 0, 329.63, 0,
  349.23, 0, 392.00, 440.00,
  // 10.0s ~ 15.0s (20 steps: 마이산 탑사의 빛 & 수호 정령 각성 리듬)
  523.25, 0, 659.25, 0, 587.33, 523.25, 493.88, 0,
  440.00, 0, 523.25, 0, 493.88, 440.00, 392.00, 0,
  440.00, 0, 493.88, 523.25,
  // 15.0s ~ 20.0s (20 steps: 옥탑방 탈출 & 용담호 골든 펜트하우스 출정 피날레)
  659.25, 0, 587.33, 659.25, 783.99, 0, 659.25, 587.33,
  523.25, 0, 587.33, 659.25, 783.99, 0, 880.00, 0,
  783.99, 659.25, 587.33, 523.25
];

const OPENING_BASS_80 = [
  // 0~5s: 부드러운 서브 베이스
  164.81, 0, 0, 0, 164.81, 0, 0, 0,
  146.83, 0, 0, 0, 146.83, 0, 0, 0,
  130.81, 0, 0, 0,
  // 5~10s: 그루브 시작
  196.00, 0, 0, 196.00, 220.00, 0, 0, 196.00,
  130.81, 0, 0, 130.81, 164.81, 0, 0, 164.81,
  174.61, 0, 196.00, 220.00,
  // 10~15s: 힘찬 베이스라인
  130.81, 0, 130.81, 0, 196.00, 0, 196.00, 0,
  220.00, 0, 220.00, 0, 164.81, 0, 164.81, 0,
  174.61, 0, 196.00, 220.00,
  // 15~20s: 클라이맥스 베이스
  130.81, 0, 146.83, 0, 196.00, 0, 164.81, 0,
  130.81, 0, 146.83, 164.81, 196.00, 0, 261.63, 0,
  196.00, 0, 130.81, 0
];

function playOpeningDrumHit(step) {
  if (!bgmEnabled || !audioCtx || step < 20) return; // 첫 5초는 드럼 없는 감성 인트로
  try {
    const now = audioCtx.currentTime;
    // Kick on even beats
    if (step % 4 === 0 || (step >= 40 && step % 4 === 2)) {
      const kickOsc = audioCtx.createOscillator();
      const kickGain = audioCtx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(125, now);
      kickOsc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
      kickGain.gain.setValueAtTime(0.065, now);
      kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      kickOsc.connect(kickGain);
      kickGain.connect(audioCtx.destination);
      kickOsc.start(now);
      kickOsc.stop(now + 0.14);
    }
    // Soft lo-fi snare/clap on step % 8 === 4
    if (step % 8 === 4) {
      const bufferSize = Math.floor(audioCtx.sampleRate * 0.07);
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = noiseBuffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1350, now);
      const nGain = audioCtx.createGain();
      nGain.gain.setValueAtTime(0.025, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(audioCtx.destination);
      noise.start(now);
    }
  } catch (e) {}
}

function startOpeningTune(resetPos = false) {
  stopOpeningTune();
  if (!bgmEnabled) return;
  ensureAudio();
  if (resetPos) {
    openingStepIdx = 0;
    openingElapsedSec = 0;
  }
  openingBgmTimer = setInterval(() => {
    if (!bgmEnabled || !introActive) {
      stopOpeningTune();
      return;
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const idx = openingStepIdx % OPENING_MELODY_80.length;
    const leadFreq = OPENING_MELODY_80[idx];
    const bassFreq = OPENING_BASS_80[idx];

    if (leadFreq > 0) {
      playTone(leadFreq, 0.34, 'triangle', 0.042);
      // Soft octave harmonic shimmer in second half (10s~20s)
      if (idx >= 40) {
        playTone(leadFreq * 2, 0.18, 'sine', 0.015);
      }
    }
    if (bassFreq > 0) {
      playTone(bassFreq, 0.36, 'sine', 0.045);
    }
    playOpeningDrumHit(idx);

    openingStepIdx++;
    openingElapsedSec += 0.25;
    if (openingElapsedSec >= OPENING_LOOP_SEC) {
      openingElapsedSec = 0;
    }
  }, 250);
}

function stopOpeningTune() {
  if (openingBgmTimer) {
    clearInterval(openingBgmTimer);
    openingBgmTimer = null;
  }
}

function startBgmLoop() {
  stopBgmLoop();
  if (!bgmEnabled) return;
  ensureAudio();
  bgmTimer = setInterval(() => {
    if (!bgmEnabled) return;
    bgmSubTick++;
    if (isFeverTime && gameState === 'PLAYING') {
      const fNote = feverMelody[noteIdx % feverMelody.length];
      playTone(fNote, 0.14, 'sawtooth', 0.045);
      if (noteIdx % 2 === 0) playTone(fNote / 2, 0.12, 'triangle', 0.05);
      noteIdx++;
    } else if (bgmSubTick % 2 === 0) {
      const baseNote = melody[noteIdx % melody.length];
      const vol = gameState === 'PLAYING' ? 0.04 : 0.025;
      playTone(baseNote, 0.22, 'triangle', vol);
      if (noteIdx % 2 === 0) {
        playTone(baseNote / 2, 0.2, 'sine', vol);
      }
      noteIdx++;
    }
  }, 120);
}

function stopBgmLoop() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function toggleBgm() {
  bgmEnabled = !bgmEnabled;
  const lobbyBtn = document.getElementById('lobbyBgmBtn');
  const topBtn = document.getElementById('topBgmBtn');
  if (lobbyBtn) lobbyBtn.style.opacity = bgmEnabled ? '1' : '0.45';
  if (topBtn) topBtn.style.opacity = bgmEnabled ? '1' : '0.4';

  if (bgmEnabled) {
    ensureAudio();
    if (introActive) {
      startOpeningTune(false);
    } else {
      startBgmLoop();
    }
    showToast('🎵 배경음악이 켜졌습니다');
  } else {
    stopOpeningTune();
    stopBgmLoop();
    showToast('🔇 배경음악이 꺼졌습니다');
  }
}

/**
 * ============================================================================
 * 2. CORE GAME STATE & PROGRESSION DATA
 * ============================================================================
 */
const LOGICAL_WIDTH = 460;
const LOGICAL_HEIGHT = 320;
const SAVE_STORAGE_KEY = 'hipmangi_adventure_save_v1';

let gameState = 'LOBBY';
let selectedStartStage = 1;
let gameSpeed = 1;
let gold = 50;
let keys = 0;
let stage = 1;
let maxStage = 1;
let wave = 1;
const maxWaves = 4;
let baseMonstersPerWave = 6;
let bossScaleMultiplier = 3.0;
let bgScrollX = 0;

// DJ Fever Time State
const FEVER_DURATION = 12.0;
let isFeverTime = false;
let feverGauge = 0;
let feverTimeLeft = 0;

// 3️⃣ Surprise Golden Carrot Thief & Rooftop Jinan Black Pork BBQ Buff State
const BBQ_DURATION_SEC = 600; // 10 minutes per BBQ feast
let bbqBuffTimeLeft = 0;
let bbqPartyCount = 0;
let thiefSpawnTimer = 18.0; // First surprise thief appears ~18s into adventure!
let firstAdventureThiefPending = true; // 첫 출정 시 황금 당근 도둑 즉시 난입 연출
let welcomeBonusClaimed = false; // 첫 접속 옥탑방 웰컴 보너스 지급 여부
let onboardingDone = false; // 첫 전투 3단계 코치마크 완료 여부
let onboardingStep = 0;

// Jinan Specialty Raid Dungeon State (천년 홍삼 골렘)
const RAID_DURATION = 30.0;
const MAX_DUNGEON_TICKETS = 3;
let isDungeonRaid = false;
let raidTimeLeft = 0;
let raidLevel = 1;
let dungeonTickets = 3;
let ticketRegenTimer = 60.0;
let ginsengPowerLv = 0;
let raidReturnState = 'LOBBY';

// UI & Save Timers
let currentAgiteTab = 'quest';
let rebirthConfirmPending = false;
let toastTimeout = null;
let autoSaveTimer = 5.0;
let pendingOfflineGold = 0;

// ==================== 🎬 KIM BONG-SIK STYLE INTRO COMIC & TITLE SPLASH STATE ====================
let introActive = true;
let introComicSeen = false;
let introStep = 0; // 0~3: 4-Cut Prologue Webtoon, 4: Main Title Splash Screen
const INTRO_CUTS = [
  {
    tag: '제1화 · 서울 오디션 낙방과 밀린 월세',
    text: '"힙합 스타가 될 줄 알았는데... 오디션은 떨어지고 월세 독촉장만 날아오네... 내 청춘 히이잉ㅠ"'
  },
  {
    tag: '제2화 · 당근 한 보따리 들고 내려온 진안 옥탑방',
    text: '"결국 마지막 비상금 털어 내려온 전북 진안의 작은 옥탑방! 생당근 씹으며 눈물 삼킨다..."'
  },
  {
    tag: '제3화 · 마이산 탑사의 빛과 수호 정령들!',
    text: '"그때! 마이산 돌탑에서 황금빛이 터지더니 호랑이 효비·방울이·타비가 전설의 당근 마이크를 건넸다!"'
  },
  {
    tag: '제4화 · 목표는 용담호 골든 펜트하우스!!',
    text: '"좋아 결심했어! 알바 뛰고 던전 쓸어서 옥탑방 탈출하고 진안 최고 부자 당나귀가 되는 거야! Yo!"'
  }
];

// ==================== 📖 JINAN SPECIALTY CODEX (3층 해금) & 🤖 ULTIMATE SKILL AUTO-CAST (5층 해금) ====================
const CODEX_UNLOCK_STAGE = 3;      // 3층 도달 시 [진안 명물도감] 자동 오픈!
const AUTO_SKILL_UNLOCK_STAGE = 5; // 5층 도달 시 [필살기 AUTO 시전] 자동 오픈!
let autoSkillUnlocked = false;
let autoSkillEnabled = false;
let claimedCodexIds = [];
let equippedTitle = '';

const JINAN_CODEX = [
  {
    id: 'maisanWishStone',
    icon: '⛰️',
    name: '마이산 천지탑 소원돌',
    titleName: '탑사 소원성취',
    lore: '비바람에도 흔들리지 않는 마이산 탑사의 신비한 소원돌입니다.',
    condLabel: '최고 3층 도달',
    keyReward: 2,
    atkPct: 0.10,
    hpPct: 0,
    goldPct: 0,
    spdAdd: 0,
    bonusLabel: '영구 공격력 +10%',
    check: () => Math.max(stage, maxStage) >= 3
  },
  {
    id: 'highlandCarrot',
    icon: '🥕',
    name: '진안 고랭지 황금 당근',
    titleName: '당근 소믈리에',
    lore: '일교차 큰 진안 고원에서 자라 아삭함과 당도가 일품인 특등급 당근!',
    condLabel: '기본 공격력 강화 Lv.5 달성',
    keyReward: 2,
    atkPct: 0.15,
    hpPct: 0,
    goldPct: 0,
    spdAdd: 0,
    bonusLabel: '영구 공격력 +15%',
    check: () => upgrades.atk.lv >= 5
  },
  {
    id: 'unilamSpring',
    icon: '🏞️',
    name: '운일암반일암 구름옥수',
    titleName: '구름계곡 유랑자',
    lore: '기암괴석 사이를 흐르는 운일암반일암의 맑고 시원한 옥수입니다.',
    condLabel: '최고 8층 도달',
    keyReward: 3,
    atkPct: 0,
    hpPct: 0.20,
    goldPct: 0,
    spdAdd: 0,
    bonusLabel: '영구 최대체력 +20%',
    check: () => Math.max(stage, maxStage) >= 8
  },
  {
    id: 'blackPork',
    icon: '🍖',
    name: '진안 고원 명품 흑돼지',
    titleName: '흑돼지 미식가',
    lore: '고원 지대에서 건강하게 자라 쫄깃하고 육즙 가득한 진안 별미!',
    condLabel: '옥탑방 흑돼지 바비큐 1회 이상 시식',
    keyReward: 2,
    atkPct: 0,
    hpPct: 0,
    goldPct: 0.20,
    spdAdd: 0,
    bonusLabel: '영구 골드획득 +20%',
    check: () => bbqPartyCount >= 1 || bbqBuffTimeLeft > 0
  },
  {
    id: 'millenniumGinseng',
    icon: '🧧',
    name: '진안 천년 홍삼정',
    titleName: '홍삼 원기왕',
    lore: '대한민국 유일 홍삼특구 진안의 진한 사포닌 원기가 응축된 명물!',
    condLabel: '특산물 던전 홍삼 원기 Lv.1 달성',
    keyReward: 3,
    atkPct: 0.15,
    hpPct: 0.15,
    goldPct: 0,
    spdAdd: 0,
    bonusLabel: '영구 공격력 +15% · 체력 +15%',
    check: () => ginsengPowerLv >= 1
  },
  {
    id: 'guardianTotem',
    icon: '🧚',
    name: '진안 사방 수호신령패',
    titleName: '정령의 벗',
    lore: '효비·방울이·타비 등 진안의 정령들과 깊은 우정을 나눈 증표입니다.',
    condLabel: '정령·동료 2명 이상 소환 해금',
    keyReward: 3,
    atkPct: 0,
    hpPct: 0,
    goldPct: 0.25,
    spdAdd: 0,
    bonusLabel: '영구 골드획득 +25%',
    check: () => companions.filter(c => c.unlocked).length >= 2
  },
  {
    id: 'yongdamOrb',
    icon: '🌅',
    name: '용담호 황금 윤슬보주',
    titleName: '용담호 지배자',
    lore: '용담호의 붉은 노을빛 물결이 보석처럼 굳어 탄생한 영험한 보주!',
    condLabel: '최고 20층 도달',
    keyReward: 5,
    atkPct: 0.30,
    hpPct: 0,
    goldPct: 0,
    spdAdd: 0,
    bonusLabel: '영구 공격력 +30%',
    check: () => Math.max(stage, maxStage) >= 20
  },
  {
    id: 'specialtyBean',
    icon: '☕',
    name: '마이산 고원 스페셜티 원두',
    titleName: '진안의 수호자',
    lore: '수호자 브루가 직접 로스팅한 진안 고원 최상급 크레마 원두입니다.',
    condLabel: '최고 51층 도달 (수호자 브루 해금)',
    keyReward: 8,
    atkPct: 0.40,
    hpPct: 0,
    goldPct: 0,
    spdAdd: 0.25,
    bonusLabel: '영구 공격력 +40% · 공속 +0.25/s',
    check: () => Math.max(stage, maxStage) >= 51
  }
];

function getCodexBuffTotals() {
  let atkPct = 0, hpPct = 0, goldPct = 0, spdAdd = 0;
  JINAN_CODEX.forEach(item => {
    if (claimedCodexIds.includes(item.id)) {
      atkPct += item.atkPct;
      hpPct += item.hpPct;
      goldPct += item.goldPct;
      spdAdd += item.spdAdd;
    }
  });
  return { atkPct, hpPct, goldPct, spdAdd };
}

function hasClaimableCodexReward() {
  if (Math.max(stage, maxStage) < CODEX_UNLOCK_STAGE) return false;
  return JINAN_CODEX.some(item => !claimedCodexIds.includes(item.id) && item.check());
}

function checkProgressionUnlocks(silent = false) {
  const highest = Math.max(stage, maxStage);
  if (!autoSkillUnlocked && highest >= AUTO_SKILL_UNLOCK_STAGE) {
    autoSkillUnlocked = true;
    autoSkillEnabled = true; // Auto-enable upon first unlock for instant gratification!
    if (!silent) {
      ensureAudio();
      playTone(587.3, 0.1, 'triangle', 0.07);
      setTimeout(() => playTone(880.0, 0.22, 'triangle', 0.08), 100);
      showToast('🤖 5층 돌파!! [필살기 AUTO 자동 시전] 기능이 해금되어 켜졌습니다!');
      setRandomSpeech('"오오!! 5층 돌파 기념 [필살기 AUTO] 오픈! 이제 필살기도 알아서 척척 나간다~🤖"');
    }
  }
}

// ==================== 🏠 AGITE REAL ESTATE / MOVING SYSTEM (아지트 이사·승급 5단계) ====================
let unlockedHomeTier = 0;   // Highest unlocked residence index (0 ~ 4) - permanent across Rebirths!
let displayedHomeTier = 0;  // Currently displayed residence theme in Agite Lobby
const AGITE_HOMES = [
  {
    tier: 0,
    id: 'rooftop',
    icon: '⛺',
    name: '정겨운 옥탑방 캠프',
    shortName: 'Lv.1 옥탑방 캠프',
    reqStage: 1,
    goldCost: 0,
    keyCost: 0,
    atkBonus: 0,
    hpBonus: 0,
    goldBonus: 0,
    questSpdBonus: 0,
    desc: '힙망이의 꿈이 시작된 정겨운 옥탑방! 줄조명과 모닥불 낭만이 살아있습니다.',
    quote: '"비록 옥탑방이지만 별빛만큼은 펜트하우스급이지! 히이잉~"'
  },
  {
    tier: 1,
    id: 'glamping',
    icon: '🏕️',
    name: '운일암반일암 계곡 글램핑장',
    shortName: 'Lv.2 계곡 글램핑',
    reqStage: 5,
    goldCost: 1500,
    keyCost: 0,
    atkBonus: 0.15,
    hpBonus: 0.15,
    goldBonus: 0.25,
    questSpdBonus: 0.15,
    desc: '운일암반일암 청정 계곡물 소리와 감성 인디언 텐트가 어우러진 힐링 캠프!',
    quote: '"옥탑방 탈출 성공!! 운일암반일암 계곡 글램핑장 공기 최고다~🏕️"'
  },
  {
    tier: 2,
    id: 'hanok',
    icon: '🏯',
    name: '마이산 명당 한옥별장',
    shortName: 'Lv.3 마이산 한옥별장',
    reqStage: 12,
    goldCost: 6000,
    keyCost: 2,
    atkBonus: 0.40,
    hpBonus: 0.35,
    goldBonus: 0.55,
    questSpdBonus: 0.28,
    desc: '마이산 쌍봉이 한눈에 보이는 기와 처마와 청사초롱 대청마루 명당 별장!',
    quote: '"드디어 내 집 마련! 마이산 기운 받은 한옥 대청마루에서 힙합 한 곡~🏯"'
  },
  {
    tier: 3,
    id: 'spaVilla',
    icon: '♨️',
    name: '진안 고원 홍삼 스파 풀빌라',
    shortName: 'Lv.4 홍삼 스파빌라',
    reqStage: 25,
    goldCost: 22000,
    keyCost: 5,
    atkBonus: 0.85,
    hpBonus: 0.75,
    goldBonus: 0.95,
    questSpdBonus: 0.45,
    desc: '뜨끈한 천년 홍삼 노천탕과 대나무 정원이 딸린 프라이빗 럭셔리 풀빌라!',
    quote: '"퇴근 후 노천 홍삼 스파에 발 담그니까 피로가 싹 풀린다~♨️"'
  },
  {
    tier: 4,
    id: 'penthouse',
    icon: '🏙️',
    name: '용담호 레이크뷰 골든 펜트하우스',
    shortName: 'Lv.5 용담호 펜트하우스',
    reqStage: 40,
    goldCost: 80000,
    keyCost: 12,
    atkBonus: 1.60,
    hpBonus: 1.30,
    goldBonus: 1.60,
    questSpdBonus: 0.65,
    desc: '용담호 파노라마 야경 통유리와 황금 샹들리에가 빛나는 진안 최고급 펜트하우스!',
    quote: '"옥탑방 당나귀에서 용담호 펜트하우스 오너 등극!! 인생 역전 히이잉~🥂"'
  }
];

// ==================== 🏡 AGITE VISITORS & JINAN LANDMARK GIMMICKS ====================
let visitorSpawnTimer = 14.0;
let activeAgiteVisitor = null; // { name, icon, line, rewardGold, rewardKeys }
let landmarkGimmickTimer = 16.0;

const AGITE_VISITORS = [
  { name: '마이산 탑사 도사님', icon: '🧙‍♂️', line: '"허허, 옥탑방 힙합 기운이 마이산 쌍봉까지 닿는구먼! 용돈 받아가게!"', baseGold: 180, keys: 1 },
  { name: '진안 고원 꿀벌 아가씨', icon: '🐝', line: '"고랭지 꽃꿀 모으다 들렀어요! 당근 알바 힘내시라고 조금 챙겨드릴게요~"', baseGold: 220, keys: 0 },
  { name: '용담호 뱃사공 아저씨', icon: '⛵', line: '"용담호 노을 물길 건너다 들렀네! 한 층만 더 넘겨보게나!"', baseGold: 320, keys: 1 }
];

function claimAgiteVisitorGift() {
  if (!activeAgiteVisitor) return;
  const gAmt = Math.round(activeAgiteVisitor.rewardGold * getGoldMultiplier());
  const kAmt = activeAgiteVisitor.rewardKeys || 0;
  gold += gAmt;
  keys += kAmt;
  const vName = activeAgiteVisitor.name;
  activeAgiteVisitor = null;
  visitorSpawnTimer = 28.0;
  ensureAudio();
  playTone(587.3, 0.1, 'triangle', 0.07);
  setTimeout(() => playTone(880, 0.2, 'triangle', 0.08), 90);
  showToast(`🤝 [${vName}] 방문 선물! 💰+${gAmt.toLocaleString()}G${kAmt > 0 ? ` · 🔑+${kAmt}` : ''}!`);
  renderAgiteTab(true);
  updateUI();
  saveGameData(true);
}

function getActiveHomeStats() {
  return AGITE_HOMES[Math.max(0, Math.min(AGITE_HOMES.length - 1, unlockedHomeTier))];
}

// ==================== 1️⃣ WEAPON GACHA & MERGE FORGE STATE (무기 뽑기·합성 대장간) ====================
let equippedWeapon = 'carrotBasic';
const WEAPON_ORDER = [
  'carrotBasic',
  'carrotMic',
  'horseshoeBoomerang',
  'ginsengNunchaku',
  'yongdamSpeaker',
  'maisanSword'
];
const WEAPONS = {
  carrotBasic: {
    id: 'carrotBasic',
    tier: 0,
    grade: 'C · 일반',
    gradeCls: 'bg-slate-700 text-slate-200',
    icon: '🥕',
    name: '유기농 생당근',
    shortName: '생당근',
    unlocked: true,
    count: 1,
    passiveAtkPct: 0.0,
    equipAtkBonus: 0.0,
    critBonus: 0,
    spdBonus: 0,
    targetBonus: 0,
    bulletDesc: '기본 아삭 당근 탄환 발사',
    effectDesc: '기본 지급 무기 (3개 모으면 당근 마이크로 합성!)'
  },
  carrotMic: {
    id: 'carrotMic',
    tier: 1,
    grade: 'B · 고급',
    gradeCls: 'bg-emerald-600/40 text-emerald-200 border border-emerald-400/40',
    icon: '🎤',
    name: '힙합 당근 마이크',
    shortName: '당근 마이크',
    unlocked: false,
    count: 0,
    passiveAtkPct: 0.15,
    equipAtkBonus: 0.25,
    critBonus: 0,
    spdBonus: 0.15,
    targetBonus: 0,
    bulletDesc: '네온 힙합 음표(♪) 비트 탄환 발사',
    effectDesc: '보유 공+15% · 장착 공+25%, 공속 +0.15/s'
  },
  horseshoeBoomerang: {
    id: 'horseshoeBoomerang',
    tier: 2,
    grade: 'A · 희귀',
    gradeCls: 'bg-sky-600/40 text-sky-200 border border-sky-400/40',
    icon: '🪃',
    name: '강철 편자 부메랑',
    shortName: '편자 부메랑',
    unlocked: false,
    count: 0,
    passiveAtkPct: 0.30,
    equipAtkBonus: 0.55,
    critBonus: 0.12,
    spdBonus: 0,
    targetBonus: 0,
    bulletDesc: '고속 회전하는 강철 편자 부메랑 발사',
    effectDesc: '보유 공+30% · 장착 공+55%, 치명타율 +12%'
  },
  ginsengNunchaku: {
    id: 'ginsengNunchaku',
    tier: 3,
    grade: 'S · 영웅',
    gradeCls: 'bg-purple-600/45 text-purple-200 border border-purple-400/50',
    icon: '🧧',
    name: '진안 홍삼 쌍절곤',
    shortName: '홍삼 쌍절곤',
    unlocked: false,
    count: 0,
    passiveAtkPct: 0.60,
    equipAtkBonus: 1.10,
    critBonus: 0.10,
    spdBonus: 0.35,
    targetBonus: 0,
    bulletDesc: '붉은 사포닌 화염 쌍절곤 회전타 발사',
    effectDesc: '보유 공+60% · 장착 공+110%, 공속 +0.35/s, 치명 +10%'
  },
  yongdamSpeaker: {
    id: 'yongdamSpeaker',
    tier: 4,
    grade: 'SS · 전설',
    gradeCls: 'bg-amber-500/35 text-amber-200 border border-amber-400/60',
    icon: '🔊',
    name: '용담호 골든 붐캐논',
    shortName: '골든 붐캐논',
    unlocked: false,
    count: 0,
    passiveAtkPct: 1.10,
    equipAtkBonus: 2.10,
    critBonus: 0.15,
    spdBonus: 0.25,
    targetBonus: 1,
    bulletDesc: '황금 중저음 베이스 음파 링 발사',
    effectDesc: '보유 공+110% · 장착 공+210%, 동시타겟 +1마리!'
  },
  maisanSword: {
    id: 'maisanSword',
    tier: 5,
    grade: 'SSS · 신화',
    gradeCls: 'bg-rose-600/45 text-amber-200 border border-amber-300',
    icon: '🗡️',
    name: '마이산 천지 청광검',
    shortName: '천지 청광검',
    unlocked: false,
    count: 0,
    passiveAtkPct: 2.00,
    equipAtkBonus: 3.80,
    critBonus: 0.25,
    spdBonus: 0.50,
    targetBonus: 1,
    bulletDesc: '마이산의 영기가 깃든 초승달 청광 검기 발사!',
    effectDesc: '보유 공+200% · 장착 공+380%, 치명 +25%, 공속 +0.5, 타겟 +1'
  }
};

// ==================== 1️⃣ HIPMANGI COSTUME WARDROBE STATE (보유 효과 영구 중첩 & 외형 변경) ====================
let equippedCostume = 'default';
const COSTUME_ORDER = ['default', 'goldHipHop', 'ginsengPadding', 'maisanDosa', 'baristaKing'];
const COSTUMES = {
  default: {
    id: 'default',
    icon: '🧢',
    name: '오리지널 데님 힙망이',
    shortName: '데님 오리지널',
    owned: true,
    currency: 'gold',
    cost: 0,
    bonusDesc: '기본 복장 · 자유로운 옥탑방 힙합 스피릿',
    quote: '"역시 청재킷에 빨간 스냅백이 내 시그니처지! Yo!"',
    capMain: '#c8433b',
    capDark: '#8f2923',
    jacketMain: '#2f4d6e',
    jacketSub: '#1f364f',
    sleeveColor: '#36587d',
    shirtColor: '#f4f2ec',
    shoeColor: '#f5f6f8'
  },
  goldHipHop: {
    id: 'goldHipHop',
    icon: '🕶️',
    name: '블링블링 황금 스냅백',
    shortName: '황금 스냅백',
    owned: false,
    currency: 'gold',
    cost: 800,
    bonusDesc: '보유 효과: 모든 골드 획득량 +30% 영구 증가',
    quote: '"블링블링 24K 황금 스냅백에 선글라스 장착! 스웨그 폭발~"',
    capMain: '#facc15',
    capDark: '#ca8a04',
    jacketMain: '#1e293b',
    jacketSub: '#0f172a',
    sleeveColor: '#334155',
    shirtColor: '#fef08a',
    shoeColor: '#fde047'
  },
  ginsengPadding: {
    id: 'ginsengPadding',
    icon: '🧥',
    name: '진안 특산 홍삼 패딩',
    shortName: '홍삼 대장패딩',
    owned: false,
    currency: 'gold',
    cost: 2400,
    bonusDesc: '보유 효과: 최대 체력 +40% & 공격력 +20% 영구 증가',
    quote: '"진안 고원 칼바람도 끄떡없는 뜨끈뜨끈 홍삼 대장패딩!"',
    capMain: '#dc2626',
    capDark: '#991b1b',
    jacketMain: '#b91c1c',
    jacketSub: '#7f1d1d',
    sleeveColor: '#dc2626',
    shirtColor: '#fee2e2',
    shoeColor: '#fca5a5'
  },
  maisanDosa: {
    id: 'maisanDosa',
    icon: '🎩',
    name: '마이산 신비 도사 도포',
    shortName: '마이산 도사복',
    owned: false,
    currency: 'key',
    cost: 4,
    bonusDesc: '보유 효과: 모든 공격력 +45% 영구 증가',
    quote: '"마이산 천지탑의 영험한 기운이 도포 자락에 깃들었다네~"',
    capMain: '#1e293b',
    capDark: '#0f172a',
    jacketMain: '#0ea5e9',
    jacketSub: '#0369a1',
    sleeveColor: '#38bdf8',
    shirtColor: '#f0f9ff',
    shoeColor: '#bae6fd'
  },
  baristaKing: {
    id: 'baristaKing',
    icon: '☕',
    name: '진안 고원 힙합 바리스타',
    shortName: '힙합 바리스타',
    owned: false,
    currency: 'key',
    cost: 7,
    bonusDesc: '보유 효과: 공격속도 +0.4회/초 & 공격력 +50% 영구 증가',
    quote: '"수호자 브루랑 커플룩! 샷 추가한 에스프레소 비트 갑니다!"',
    capMain: '#78350f',
    capDark: '#451a03',
    jacketMain: '#92400e',
    jacketSub: '#451a03',
    sleeveColor: '#34d399',
    shirtColor: '#d1fae5',
    shoeColor: '#d97706'
  }
};

const JINAN_LANDMARKS = [
  {
    id: 'maisan',
    shortTitle: '마이산 쌍봉',
    badge: '⛰️ 진안 명소 · 마이산 쌍봉과 탑사',
    borderCls: 'border-amber-400/50 text-amber-200'
  },
  {
    id: 'unilam',
    shortTitle: '운일암반일암',
    badge: '🏞️ 진안 명소 · 운일암반일암 구름계곡',
    borderCls: 'border-cyan-400/50 text-cyan-200'
  },
  {
    id: 'yongdam',
    shortTitle: '용담호 노을',
    badge: '🌅 진안 명소 · 용담호 노을 물길',
    borderCls: 'border-orange-400/50 text-orange-200'
  }
];

function getJinanLandmark(stg) {
  return JINAN_LANDMARKS[(Math.max(1, stg) - 1) % JINAN_LANDMARKS.length];
}

// Agite Interactive State & Speech Bubbles
let agiteJump = 0;
let speechTimer = 4.5;
let agiteFloatingTexts = [];
let agiteParticles = [];
const BONGSIK_QUOTES = [
  '"오늘도 당근값 벌러 출근해볼까... 히이잉~"',
  '"마이산 돌탑 앞에서 소원 빌었더니 당근이 대풍년!"',
  '"운일암반일암 계곡물에 발 담그고 힙합 듣고 싶다~"',
  '"특산물 던전 천년 홍삼 골렘 잡으면 원기가 펄펄 끓어요!"',
  '"알바 퀘스트 켜두면 가만히 있어도 돈이 벌려요!"',
  '"막히면 환생해서 열쇠 챙기는 게 국룰이지!"',
  '"옥탑방 월세 내려면 거대 퓨마라도 잡아야지..."',
  '"음악은 나의 삶... 홍삼당근은 나의 힘! Yo! ♪"'
];

// Kim Bong-sik Style Auto-Progressing Part-Time Quests (알바 퀘스트)
const quests = [
  {
    id: 'flyer',
    icon: '🥕',
    name: '유기농 당근 전단지 돌리기',
    lv: 1,
     unlocked: true,
    duration: 1.8,
    progress: 0,
    baseReward: 8,
    cost: 25
  },
  {
    id: 'busking',
    icon: '🎤',
    name: '옥탑방 앞 힙합 버스킹',
    lv: 0,
    unlocked: false,
    duration: 3.5,
    progress: 0,
    baseReward: 32,
    cost: 120
  },
  {
    id: 'delivery',
    icon: '📦',
    name: '새벽 건초 상하차 알바',
    lv: 0,
    unlocked: false,
    duration: 6.0,
    progress: 0,
    baseReward: 95,
    cost: 450
  }
];

// Permanent Key Artifacts (보물/유물)
const artifacts = {
  boombox: {
    id: 'boombox',
    icon: '📻',
    name: '전설의 골드 붐박스',
    lv: 0,
    keyCost: 2,
    desc: '모든 공격력 +25% 영구 증가'
  },
  carrotGinseng: {
    id: 'carrotGinseng',
    icon: '🥕',
    name: '천년 묵은 산삼당근',
    lv: 0,
    keyCost: 2,
    desc: '힙망이 최대 체력 +30% 영구 증가'
  },
  luckyShoe: {
    id: 'luckyShoe',
    icon: '🪙',
    name: '행운의 황금 편자',
    lv: 0,
    keyCost: 3,
    desc: '몬스터 및 알바 골드 획득량 +25% 증가'
  }
};

// 4 Summonable Spirit/Guardian Companions (소환 시 기본 버프 즉시 적용 + 30분간 직접 공격!)
const SUMMON_DURATION_SEC = 1800; // 30 minutes (30 * 60s)
const MAX_ACTIVE_COMPANIONS = 5; // 최대 5마리 동시 출전 제한

function getActiveCompanionsList() {
  return companions.filter(c => c && c.summonTimeLeft > 0);
}
// ==================== 🐾 30 JINAN PETS (기존 4종 기본 유지 + 일자별 출석 13종 + 성과 달성 13종) ====================
let loginDays = 1;
let lastLoginDateStr = '';

function getTodayDateKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function recordDailyLoginAttendance(silent = false) {
  const today = getTodayDateKey();
  if (!lastLoginDateStr) {
    lastLoginDateStr = today;
    loginDays = Math.max(1, loginDays);
    return false;
  }
  if (lastLoginDateStr !== today) {
    lastLoginDateStr = today;
    loginDays += 1;
    trackEvent('daily_claim', { day: loginDays });
    if (!silent) {
      showToast(`📅 새날 출석 완료! 누적 접속 ${loginDays}일차 달성!`);
    }
    return true;
  }
  return false;
}

const companions = [
  {
    id: 'hyobi',
    icon: '🐯',
    unlockType: 'base',
    unlockCondLabel: '기본 동료',
    name: '효심깊은 호랑이정령 효비',
    shortName: '호랑이 효비',
    role: '기본 버프: 공격력 +25% · 30분간 화염 발톱 직접 공격 (강화 시 공·화력 상승)',
    buffSummary: '공격력 +25%',
    unlocked: false,
    lv: 1,
    summonTimeLeft: 0,
    reqStage: 1,
    summonCost: 100,
    upgradeCost: 180,
    atkInterval: 1.45,
    cd: 0.4,
    lunge: 0,
    dmgMult: 1.15,
    buffAtk: 0.25,
    buffHp: 0,
    buffGold: 0,
    offsetX: -36,
    offsetY: -12,
    agiteX: 155,
    agiteY: 166
  },
  {
    id: 'bangul',
    icon: '💧',
    unlockType: 'base',
    unlockCondLabel: '기본 동료',
    name: '운일암반일암 물의정령 방울이',
    shortName: '물의정령 방울이',
    role: '기본 버프: 최대체력 +30% · 30분간 청정 물방울 공격 및 타격 시 체력 3% 회복',
    buffSummary: '최대체력 +30%',
    unlocked: false,
    lv: 1,
    summonTimeLeft: 0,
    reqStage: 1,
    summonCost: 220,
    upgradeCost: 360,
    atkInterval: 1.75,
    cd: 0.8,
    lunge: 0,
    dmgMult: 1.0,
    buffAtk: 0,
    buffHp: 0.30,
    buffGold: 0,
    offsetX: -26,
    offsetY: -44,
    agiteX: 282,
    agiteY: 136
  },
  {
    id: 'tabi',
    icon: '🗿',
    unlockType: 'base',
    unlockCondLabel: '기본 동료',
    name: '마이산 탑사의 정령 타비',
    shortName: '탑사정령 타비',
    role: '기본 버프: 골드획득 +30% · 30분간 신비 돌탑 투척(넉백) 공격',
    buffSummary: '골드 +30%',
    unlocked: false,
    lv: 1,
    summonTimeLeft: 0,
    reqStage: 1,
    summonCost: 450,
    upgradeCost: 700,
    atkInterval: 2.1,
    cd: 1.1,
    lunge: 0,
    dmgMult: 1.65,
    buffAtk: 0,
    buffHp: 0,
    buffGold: 0.30,
    offsetX: -48,
    offsetY: 12,
    agiteX: 332,
    agiteY: 168
  },
  {
    id: 'buru',
    icon: '☕',
    unlockType: 'stage',
    unlockCondLabel: '51층 돌파 해금',
    name: '진안군의 수호자 브루',
    shortName: '수호자 브루',
    role: '50층 돌파 동료 · 기본 버프: 총공격력 +60% · 30분간 에스프레소 4중 광역 공격',
    buffSummary: '총공격력 +60%',
    unlocked: false,
    lv: 1,
    summonTimeLeft: 0,
    reqStage: 51,
    summonCost: 2000,
    upgradeCost: 3200,
    atkInterval: 1.25,
    cd: 0.3,
    lunge: 0,
    dmgMult: 2.6,
    buffAtk: 0.60,
    buffHp: 0,
    buffGold: 0,
    offsetX: 4,
    offsetY: -110,
    agiteX: 170,
    agiteY: 68
  },
  { id: 'pet_maisan_meng', icon: '🐱', unlockType: 'login', reqDays: 1, unlockCondLabel: '출석 1일차 해금', name: '마이산 돌탑 멩멩이', shortName: '돌탑 멩멩이', role: '1일차 출석 펫 · 공격력 +12% & 돌탑 기운 탄환', buffSummary: '공격력 +12%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 60, upgradeCost: 120, atkInterval: 1.6, cd: 0.4, lunge: 0, dmgMult: 1.1, buffAtk: 0.12, buffHp: 0, buffGold: 0, offsetX: -20, offsetY: -24, agiteX: 195, agiteY: 158 },
  { id: 'pet_unilam_gajae', icon: '🦀', unlockType: 'login', reqDays: 2, unlockCondLabel: '출석 2일차 해금', name: '운일암 계곡 집게가재', shortName: '계곡 집게가재', role: '2일차 출석 펫 · 최대체력 +14% & 물보라 집게 공격', buffSummary: '최대체력 +14%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 80, upgradeCost: 150, atkInterval: 1.7, cd: 0.5, lunge: 0, dmgMult: 1.15, buffAtk: 0, buffHp: 0.14, buffGold: 0, offsetX: -32, offsetY: 4, agiteX: 255, agiteY: 168 },
  { id: 'pet_yongdam_duck', icon: '🦆', unlockType: 'login', reqDays: 3, unlockCondLabel: '출석 3일차 해금', name: '용담호 노을 물오리', shortName: '노을 물오리', role: '3일차 출석 펫 · 골드획득 +14% & 노을 파동 공격', buffSummary: '골드 +14%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 100, upgradeCost: 180, atkInterval: 1.65, cd: 0.5, lunge: 0, dmgMult: 1.15, buffAtk: 0, buffHp: 0, buffGold: 0.14, offsetX: -18, offsetY: 14, agiteX: 270, agiteY: 154 },
  { id: 'pet_ginseng_sprout', icon: '🌱', unlockType: 'login', reqDays: 4, unlockCondLabel: '출석 4일차 해금', name: '진안 홍삼 새싹이', shortName: '홍삼 새싹이', role: '4일차 출석 펫 · 공격력 +15% & 사포닌 새싹탄', buffSummary: '공격력 +15%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 120, upgradeCost: 210, atkInterval: 1.55, cd: 0.4, lunge: 0, dmgMult: 1.2, buffAtk: 0.15, buffHp: 0, buffGold: 0, offsetX: -40, offsetY: -22, agiteX: 145, agiteY: 142 },
  { id: 'pet_blackpork_pig', icon: '🐷', unlockType: 'login', reqDays: 5, unlockCondLabel: '출석 5일차 해금', name: '고원 흑돼지 꿀꿀이', shortName: '흑돼지 꿀꿀이', role: '5일차 출석 펫 · 골드획득 +18% & 육즙 돌진 공격', buffSummary: '골드 +18%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 140, upgradeCost: 240, atkInterval: 1.7, cd: 0.6, lunge: 0, dmgMult: 1.25, buffAtk: 0, buffHp: 0, buffGold: 0.18, offsetX: -52, offsetY: -4, agiteX: 315, agiteY: 156 },
  { id: 'pet_jeongcheon_sq', icon: '🐿️', unlockType: 'login', reqDays: 6, unlockCondLabel: '출석 6일차 해금', name: '정천면 산골 다람쥐', shortName: '산골 다람쥐', role: '6일차 출석 펫 · 공격력 +18% & 도토리 연사', buffSummary: '공격력 +18%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 160, upgradeCost: 280, atkInterval: 1.4, cd: 0.3, lunge: 0, dmgMult: 1.2, buffAtk: 0.18, buffHp: 0, buffGold: 0, offsetX: -14, offsetY: -36, agiteX: 205, agiteY: 132 },
  { id: 'pet_jucheon_fox', icon: '🦊', unlockType: 'login', reqDays: 7, unlockCondLabel: '출석 7일차 해금', name: '주천면 구름여우', shortName: '구름여우', role: '7일차 출석 펫 · 공격력 +20% & 여우불 탄환', buffSummary: '공격력 +20%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 190, upgradeCost: 320, atkInterval: 1.5, cd: 0.4, lunge: 0, dmgMult: 1.3, buffAtk: 0.20, buffHp: 0, buffGold: 0, offsetX: -28, offsetY: -28, agiteX: 240, agiteY: 128 },
  { id: 'pet_maryeong_firefly', icon: '✨', unlockType: 'login', reqDays: 8, unlockCondLabel: '출석 8일차 해금', name: '마령면 고원 반딧불', shortName: '고원 반딧불', role: '8일차 출석 펫 · 최대체력 +20% & 반짝 섬광탄', buffSummary: '최대체력 +20%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 220, upgradeCost: 360, atkInterval: 1.55, cd: 0.5, lunge: 0, dmgMult: 1.25, buffAtk: 0, buffHp: 0.20, buffGold: 0, offsetX: -44, offsetY: -32, agiteX: 165, agiteY: 118 },
  { id: 'pet_baegun_owl', icon: '🦉', unlockType: 'login', reqDays: 9, unlockCondLabel: '출석 9일차 해금', name: '백운면 별빛 부엉이', shortName: '별빛 부엉이', role: '9일차 출석 펫 · 공격력 +22% & 야간 급습탄', buffSummary: '공격력 +22%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 260, upgradeCost: 420, atkInterval: 1.5, cd: 0.4, lunge: 0, dmgMult: 1.35, buffAtk: 0.22, buffHp: 0, buffGold: 0, offsetX: -8, offsetY: -48, agiteX: 295, agiteY: 115 },
  { id: 'pet_seongsu_chip', icon: '🦔', unlockType: 'login', reqDays: 10, unlockCondLabel: '출석 10일차 해금', name: '성수면 단풍 고슴도치', shortName: '단풍 고슴도치', role: '10일차 출석 펫 · 최대체력 +24% & 단풍 가시탄', buffSummary: '최대체력 +24%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 300, upgradeCost: 480, atkInterval: 1.6, cd: 0.4, lunge: 0, dmgMult: 1.3, buffAtk: 0, buffHp: 0.24, buffGold: 0, offsetX: -38, offsetY: 16, agiteX: 215, agiteY: 174 },
  { id: 'pet_bugwi_frog', icon: '🐸', unlockType: 'login', reqDays: 11, unlockCondLabel: '출석 11일차 해금', name: '부귀면 맑은샘 개구리', shortName: '맑은샘 개구리', role: '11일차 출석 펫 · 골드획득 +24% & 청정 혀치기', buffSummary: '골드 +24%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 340, upgradeCost: 540, atkInterval: 1.45, cd: 0.3, lunge: 0, dmgMult: 1.3, buffAtk: 0, buffHp: 0, buffGold: 0.24, offsetX: -22, offsetY: 18, agiteX: 260, agiteY: 176 },
  { id: 'pet_ancheon_heron', icon: '🦢', unlockType: 'login', reqDays: 12, unlockCondLabel: '출석 12일차 해금', name: '안천면 노을 백로', shortName: '노을 백로', role: '12일차 출석 펫 · 공격력 +26% & 호수 깃털탄', buffSummary: '공격력 +26%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 400, upgradeCost: 620, atkInterval: 1.5, cd: 0.4, lunge: 0, dmgMult: 1.4, buffAtk: 0.26, buffHp: 0, buffGold: 0, offsetX: -54, offsetY: -18, agiteX: 135, agiteY: 152 },
  { id: 'pet_jinaneup_rabbit', icon: '🐇', unlockType: 'login', reqDays: 14, unlockCondLabel: '출석 14일차 해금', name: '진안읍 황금 당근토끼', shortName: '황금 당근토끼', role: '14일차 출석 펫 · 공격력 +28% & 골드 +25%', buffSummary: '공+28%·골드+25%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 500, upgradeCost: 750, atkInterval: 1.35, cd: 0.3, lunge: 0, dmgMult: 1.5, buffAtk: 0.28, buffHp: 0, buffGold: 0.25, offsetX: -16, offsetY: 8, agiteX: 285, agiteY: 162 },
  { id: 'pet_ach_toad', icon: '🐲', unlockType: 'achieve', reqDesc: '최고 3층 도달 (명물도감 오픈)', unlockCondLabel: '성과: 최고 3층 도달', name: '탑사 소원 이무기', shortName: '소원 이무기', role: '3층 성과 펫 · 공격력 +16% & 탑사 기운탄', buffSummary: '공격력 +16%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 130, upgradeCost: 220, atkInterval: 1.55, cd: 0.4, lunge: 0, dmgMult: 1.25, buffAtk: 0.16, buffHp: 0, buffGold: 0, offsetX: -30, offsetY: -36, agiteX: 180, agiteY: 122 },
  { id: 'pet_ach_golem', icon: '🧧', unlockType: 'achieve', reqDesc: '홍삼 원기 Lv.1 이상 달성', unlockCondLabel: '성과: 홍삼 원기 Lv.1', name: '천년 홍삼 미니골렘', shortName: '홍삼 미니골렘', role: '홍삼 성과 펫 · 최대체력 +22% & 홍삼 펀치', buffSummary: '최대체력 +22%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 200, upgradeCost: 340, atkInterval: 1.65, cd: 0.5, lunge: 0, dmgMult: 1.35, buffAtk: 0, buffHp: 0.22, buffGold: 0, offsetX: -46, offsetY: 6, agiteX: 310, agiteY: 145 },
  { id: 'pet_ach_thief', icon: '🦝', unlockType: 'achieve', reqDesc: '상위 무기 1종 이상 해금', unlockCondLabel: '성과: 상위 무기 해금', name: '당근 도둑 수습생', shortName: '도둑 수습생', role: '무기 성과 펫 · 골드획득 +22% & 황금 주머니', buffSummary: '골드 +22%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 180, upgradeCost: 300, atkInterval: 1.5, cd: 0.4, lunge: 0, dmgMult: 1.3, buffAtk: 0, buffHp: 0, buffGold: 0.22, offsetX: -24, offsetY: 16, agiteX: 230, agiteY: 172 },
  { id: 'pet_ach_bbq', icon: '🐗', unlockType: 'achieve', reqDesc: '흑돼지 바비큐 1회 이상 시식', unlockCondLabel: '성과: 흑돼지 BBQ 시식', name: '불판 위 산돼지 꼬마', shortName: '산돼지 꼬마', role: 'BBQ 성과 펫 · 공격력 +20% & 불판 스파크', buffSummary: '공격력 +20%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 170, upgradeCost: 290, atkInterval: 1.55, cd: 0.4, lunge: 0, dmgMult: 1.3, buffAtk: 0.20, buffHp: 0, buffGold: 0, offsetX: -40, offsetY: 12, agiteX: 275, agiteY: 175 },
  { id: 'pet_ach_home2', icon: '🏕️', unlockType: 'achieve', reqDesc: '아지트 Lv.2(글램핑장) 이상 이사', unlockCondLabel: '성과: 아지트 Lv.2 이사', name: '글램핑 캠핑견 멍뭉이', shortName: '캠핑견 멍뭉이', role: '이사 성과 펫 · 최대체력 +25% & 캠프 수호', buffSummary: '최대체력 +25%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 250, upgradeCost: 420, atkInterval: 1.5, cd: 0.4, lunge: 0, dmgMult: 1.35, buffAtk: 0, buffHp: 0.25, buffGold: 0, offsetX: -18, offsetY: 14, agiteX: 150, agiteY: 168 },
  { id: 'pet_ach_stage8', icon: '🏞️', unlockType: 'achieve', reqDesc: '최고 8층 도달', unlockCondLabel: '성과: 최고 8층 도달', name: '운일암 구름수달', shortName: '운일암 수달', role: '8층 성과 펫 · 골드획득 +26% & 계곡 물살', buffSummary: '골드 +26%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 280, upgradeCost: 460, atkInterval: 1.45, cd: 0.4, lunge: 0, dmgMult: 1.4, buffAtk: 0, buffHp: 0, buffGold: 0.26, offsetX: -34, offsetY: 8, agiteX: 245, agiteY: 162 },
  { id: 'pet_ach_stage12', icon: '🏯', unlockType: 'achieve', reqDesc: '최고 12층 도달', unlockCondLabel: '성과: 최고 12층 도달', name: '한옥 마당 청사초롱새', shortName: '청사초롱새', role: '12층 성과 펫 · 공격력 +28% & 홍청 등불탄', buffSummary: '공격력 +28%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 360, upgradeCost: 580, atkInterval: 1.4, cd: 0.3, lunge: 0, dmgMult: 1.45, buffAtk: 0.28, buffHp: 0, buffGold: 0, offsetX: -12, offsetY: -42, agiteX: 295, agiteY: 122 },
  { id: 'pet_ach_costume2', icon: '👕', unlockType: 'achieve', reqDesc: '코스튬 2종 이상 보유', unlockCondLabel: '성과: 코스튬 2종 보유', name: '스웨그 패셔니스타 앵무', shortName: '스웨그 앵무', role: '옷장 성과 펫 · 공격력 +24% & 비트 쪼기', buffSummary: '공격력 +24%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 320, upgradeCost: 520, atkInterval: 1.4, cd: 0.3, lunge: 0, dmgMult: 1.4, buffAtk: 0.24, buffHp: 0, buffGold: 0, offsetX: -28, offsetY: -34, agiteX: 190, agiteY: 126 },
  { id: 'pet_ach_stage20', icon: '🌅', unlockType: 'achieve', reqDesc: '최고 20층 도달', unlockCondLabel: '성과: 최고 20층 도달', name: '용담호 황금 윤슬고양이', shortName: '윤슬 고양이', role: '20층 성과 펫 · 골드획득 +32% & 윤슬 펀치', buffSummary: '골드 +32%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 550, upgradeCost: 850, atkInterval: 1.35, cd: 0.3, lunge: 0, dmgMult: 1.6, buffAtk: 0, buffHp: 0, buffGold: 0.32, offsetX: -42, offsetY: 2, agiteX: 320, agiteY: 158 },
  { id: 'pet_ach_home4', icon: '♨️', unlockType: 'achieve', reqDesc: '아지트 Lv.4(스파빌라) 이상 이사', unlockCondLabel: '성과: 아지트 Lv.4 이사', name: '홍삼 노천탕 카피바라', shortName: '노천 카피바라', role: '스파 성과 펫 · 최대체력 +35% & 온천 힐링', buffSummary: '최대체력 +35%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 700, upgradeCost: 1100, atkInterval: 1.6, cd: 0.4, lunge: 0, dmgMult: 1.55, buffAtk: 0, buffHp: 0.35, buffGold: 0, offsetX: -24, offsetY: 14, agiteX: 210, agiteY: 170 },
  { id: 'pet_ach_codex4', icon: '📖', unlockType: 'achieve', reqDesc: '진안 명물도감 4종 이상 수집', unlockCondLabel: '성과: 도감 4종 수집', name: '진안 특산 박사 올빼미', shortName: '특산 박사새', role: '도감 성과 펫 · 공격력 +32% & 지혜 번개', buffSummary: '공격력 +32%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 650, upgradeCost: 980, atkInterval: 1.35, cd: 0.3, lunge: 0, dmgMult: 1.7, buffAtk: 0.32, buffHp: 0, buffGold: 0, offsetX: -10, offsetY: -44, agiteX: 265, agiteY: 118 },
  { id: 'pet_ach_home5', icon: '🏙️', unlockType: 'achieve', reqDesc: '아지트 Lv.5(펜트하우스) 이사', unlockCondLabel: '성과: 펜트하우스 이사', name: '용담호 골든 백호', shortName: '골든 백호', role: '펜트하우스 펫 · 공격력 +40% & 골드 +30%', buffSummary: '공+40%·골드+30%', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 1200, upgradeCost: 1800, atkInterval: 1.25, cd: 0.25, lunge: 0, dmgMult: 2.0, buffAtk: 0.40, buffHp: 0, buffGold: 0.30, offsetX: -36, offsetY: -10, agiteX: 160, agiteY: 154 },
  { id: 'pet_ach_master', icon: '👑', unlockType: 'achieve', reqDesc: '최고 51층 도달 (수호자 브루 해금)', unlockCondLabel: '성과: 51층 돌파', name: '진안 마스터 황금용마', shortName: '진안 황금용마', role: '최상위 성과 펫 · 공격력 +45% · 체력 +35% · 골드 +35%', buffSummary: '전능력 초강화', unlocked: false, lv: 1, summonTimeLeft: 0, reqStage: 1, summonCost: 1800, upgradeCost: 2600, atkInterval: 1.2, cd: 0.2, lunge: 0, dmgMult: 2.4, buffAtk: 0.45, buffHp: 0.35, buffGold: 0.35, offsetX: -20, offsetY: -28, agiteX: 235, agiteY: 118 }
];

function isPetConditionMet(comp) {
  if (!comp) return false;
  if (comp.unlockType === 'base') return true;
  if (comp.unlockType === 'stage') return Math.max(stage, maxStage) >= (comp.reqStage || 51);
  if (comp.unlockType === 'login') return loginDays >= (comp.reqDays || 1);
  if (comp.unlockType === 'achieve') {
    if (comp.id === 'pet_ach_toad') return Math.max(stage, maxStage) >= 3;
    if (comp.id === 'pet_ach_golem') return ginsengPowerLv >= 1;
    if (comp.id === 'pet_ach_thief') return ['carrotMic', 'horseshoeBoomerang', 'ginsengNunchaku', 'yongdamSpeaker', 'maisanSword'].some(id => WEAPONS[id].unlocked);
    if (comp.id === 'pet_ach_bbq') return bbqPartyCount >= 1 || bbqBuffTimeLeft > 0;
    if (comp.id === 'pet_ach_home2') return unlockedHomeTier >= 1;
    if (comp.id === 'pet_ach_stage8') return Math.max(stage, maxStage) >= 8;
    if (comp.id === 'pet_ach_stage12') return Math.max(stage, maxStage) >= 12;
    if (comp.id === 'pet_ach_costume2') return COSTUME_ORDER.filter(id => COSTUMES[id].owned).length >= 2;
    if (comp.id === 'pet_ach_stage20') return Math.max(stage, maxStage) >= 20;
    if (comp.id === 'pet_ach_home4') return unlockedHomeTier >= 3;
    if (comp.id === 'pet_ach_codex4') return claimedCodexIds.length >= 4;
    if (comp.id === 'pet_ach_home5') return unlockedHomeTier >= 4;
    if (comp.id === 'pet_ach_master') return Math.max(stage, maxStage) >= 51;
  }
  return false;
}


// Hero (Hipmangi) Stats
const hero = {
  x: 82,
  y: 218,
  hp: 200,
  maxHp: 200,
  atk: 22,
  atkRate: 1.5,
  atkCooldown: 0,
  targets: 2,
  animTime: 0,
  kickFlash: 0,
  throwTimer: 0,
  meteorFlash: 0,
  sonicFlash: 0,
  roarTimer: 0,
  screenShake: 0
};

function isCompanionSummoned(id) {
  const c = companions.find(item => item.id === id);
  return Boolean(c && c.summonTimeLeft > 0);
}

function formatSummonTime(sec) {
  const total = Math.max(0, Math.ceil(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getCompanionBuffBonus(id) {
  const c = companions.find(item => item.id === id);
  if (!c || c.summonTimeLeft <= 0) return 0;
  if (id === 'hyobi') return 0.25 + (c.lv - 1) * 0.10;
  if (id === 'bangul') return 0.30 + (c.lv - 1) * 0.12;
  if (id === 'tabi') return 0.30 + (c.lv - 1) * 0.15;
  if (id === 'buru') return 0.60 + (c.lv - 1) * 0.25;
  return (c.buffAtk || 0) + (c.lv - 1) * 0.05;
}

function getAllActivePetsBuffTotals() {
  let atkBonusSum = 0;
  let hpBonusSum = 0;
  let goldBonusSum = 0;
  companions.forEach(c => {
    if (!c || c.summonTimeLeft <= 0) return;
    if (c.id === 'hyobi' || c.id === 'buru' || c.id === 'bangul' || c.id === 'tabi') return;
    const lvScale = 1 + (c.lv - 1) * 0.15;
    atkBonusSum += (c.buffAtk || 0) * lvScale;
    hpBonusSum += (c.buffHp || 0) * lvScale;
    goldBonusSum += (c.buffGold || 0) * lvScale;
  });
  return { atkBonusSum, hpBonusSum, goldBonusSum };
}

function getCostumeAtkMultiplier() {
  let mult = 1;
  if (COSTUMES.ginsengPadding.owned) mult *= 1.20;
  if (COSTUMES.maisanDosa.owned) mult *= 1.45;
  if (COSTUMES.baristaKing.owned) mult *= 1.50;
  return mult;
}

function getCostumeHpMultiplier() {
  let mult = 1;
  if (COSTUMES.ginsengPadding.owned) mult *= 1.40;
  return mult;
}

function getCostumeGoldMultiplier() {
  let mult = 1;
  if (COSTUMES.goldHipHop.owned) mult *= 1.30;
  return mult;
}

function getWeaponAtkMultiplier() {
  let passiveSum = 0;
  WEAPON_ORDER.forEach(wId => {
    const w = WEAPONS[wId];
    if (w.unlocked || w.count > 0) {
      passiveSum += w.passiveAtkPct;
    }
  });
  const eq = WEAPONS[equippedWeapon] || WEAPONS.carrotBasic;
  return (1 + passiveSum) * (1 + eq.equipAtkBonus);
}

function getWeaponBonusCrit() {
  const eq = WEAPONS[equippedWeapon] || WEAPONS.carrotBasic;
  return eq.critBonus || 0;
}

function getEffectiveTargets() {
  const eq = WEAPONS[equippedWeapon] || WEAPONS.carrotBasic;
  return hero.targets + (eq.targetBonus || 0);
}

function getEffectiveAtkRate() {
  const costumeSpd = COSTUMES.baristaKing.owned ? 0.4 : 0;
  const weaponSpd = (WEAPONS[equippedWeapon]?.spdBonus) || 0;
  const codexSpd = getCodexBuffTotals().spdAdd + getSynergySpdAdd();
  const bbqSpd = bbqBuffTimeLeft > 0 ? 0.35 : 0;
  const feverMult = isFeverTime ? 2.0 : 1.0;
  return +((hero.atkRate + costumeSpd + weaponSpd + codexSpd + bbqSpd) * feverMult).toFixed(2);
}

// ==================== ⚡ WEAPON · COSTUME · COMPANION SYNERGY ENGINE ====================
const JINAN_SYNERGIES = [
  {
    id: 'maisanAura',
    icon: '🗡️',
    name: '마이산 도사·청광검 연공',
    desc: '마이산 도사복 장착 + 천지 청광검 해금 시 공격력 +20% & 필살기 위력 +25%',
    check: () => equippedCostume === 'maisanDosa' && WEAPONS.maisanSword.unlocked,
    atkMult: 1.20,
    hpMult: 1.0,
    goldMult: 1.0,
    spdAdd: 0,
    skillMult: 1.25
  },
  {
    id: 'buruBarista',
    icon: '☕',
    name: '브루 & 힙합 바리스타 커플룩',
    desc: '힙합 바리스타 장착 + 수호자 브루 해금 시 공격력 +35% & 공격속도 +0.25/s',
    check: () => equippedCostume === 'baristaKing' && companions.some(c => c.id === 'buru' && c.unlocked),
    atkMult: 1.35,
    hpMult: 1.0,
    goldMult: 1.0,
    spdAdd: 0.25,
    skillMult: 1.0
  },
  {
    id: 'ginsengFeast',
    icon: '🧧',
    name: '홍삼 패딩·쌍절곤 원기조화',
    desc: '홍삼 대장패딩 보유 + 홍삼 쌍절곤 해금 시 최대체력 +25% & 골드 +20%',
    check: () => COSTUMES.ginsengPadding.owned && WEAPONS.ginsengNunchaku.unlocked,
    atkMult: 1.0,
    hpMult: 1.25,
    goldMult: 1.20,
    spdAdd: 0,
    skillMult: 1.0
  },
  {
    id: 'goldenSwag',
    icon: '🔊',
    name: '황금 스웨그 & 붐캐논 앙상블',
    desc: '황금 스냅백 보유 + 골든 붐캐논 해금 시 골드 +35% & 공격력 +15%',
    check: () => COSTUMES.goldHipHop.owned && WEAPONS.yongdamSpeaker.unlocked,
    atkMult: 1.15,
    hpMult: 1.0,
    goldMult: 1.35,
    spdAdd: 0,
    skillMult: 1.0
  }
];

function getActiveSynergies() {
  return JINAN_SYNERGIES.filter(s => s.check());
}

function getSynergyAtkMultiplier() {
  return getActiveSynergies().reduce((acc, s) => acc * s.atkMult, 1);
}

function getSynergyHpMultiplier() {
  return getActiveSynergies().reduce((acc, s) => acc * s.hpMult, 1);
}

function getSynergyGoldMultiplier() {
  return getActiveSynergies().reduce((acc, s) => acc * s.goldMult, 1);
}

function getSynergySpdAdd() {
  return getActiveSynergies().reduce((acc, s) => acc + s.spdAdd, 0);
}

function getSynergySkillMultiplier() {
  return getActiveSynergies().reduce((acc, s) => acc * s.skillMult, 1);
}

function getEffectiveAtk() {
  const artifactMult = 1 + artifacts.boombox.lv * 0.25;
  const hyobiMult = 1 + getCompanionBuffBonus('hyobi');
  const buruMult = 1 + getCompanionBuffBonus('buru');
  const ginsengMult = 1 + ginsengPowerLv * 0.15;
  const homeAtkMult = 1 + getActiveHomeStats().atkBonus;
  const codexAtkMult = 1 + getCodexBuffTotals().atkPct;
  const bbqAtkMult = bbqBuffTimeLeft > 0 ? 1.50 : 1.0;
  const feverAtkMult = isFeverTime ? 1.30 : 1.0;
  const petAtkMult = 1 + getAllActivePetsBuffTotals().atkBonusSum;
  return Math.round(
    hero.atk *
      artifactMult *
      hyobiMult *
      buruMult *
      ginsengMult *
      homeAtkMult *
      codexAtkMult *
      getCostumeAtkMultiplier() *
      petAtkMult *
      getSynergyAtkMultiplier() *
      getWeaponAtkMultiplier() *
      bbqAtkMult *
      feverAtkMult
  );
}

function getEffectiveMaxHp() {
  const artifactMult = 1 + artifacts.carrotGinseng.lv * 0.30;
  const bangulMult = 1 + getCompanionBuffBonus('bangul');
  const ginsengMult = 1 + ginsengPowerLv * 0.15;
  const homeHpMult = 1 + getActiveHomeStats().hpBonus;
  const codexHpMult = 1 + getCodexBuffTotals().hpPct;
  const petHpMult = 1 + getAllActivePetsBuffTotals().hpBonusSum;
  return Math.round(hero.maxHp * artifactMult * bangulMult * ginsengMult * homeHpMult * codexHpMult * getCostumeHpMultiplier() * getSynergyHpMultiplier() * petHpMult);
}

function getGoldMultiplier() {
  const artifactMult = 1 + artifacts.luckyShoe.lv * 0.25;
  const tabiMult = 1 + getCompanionBuffBonus('tabi');
  const homeGoldMult = 1 + getActiveHomeStats().goldBonus;
  const codexGoldMult = 1 + getCodexBuffTotals().goldPct;
  const bbqGoldMult = bbqBuffTimeLeft > 0 ? 1.50 : 1.0;
  const feverGoldMult = isFeverTime ? 2.0 : 1.0;
  const petGoldMult = 1 + getAllActivePetsBuffTotals().goldBonusSum;
  return artifactMult * tabiMult * homeGoldMult * codexGoldMult * getCostumeGoldMultiplier() * getSynergyGoldMultiplier() * bbqGoldMult * feverGoldMult * petGoldMult;
}

function getQuestSpeedMultiplier() {
  return 1 + getActiveHomeStats().questSpdBonus;
}


// 5 Donkey-Themed Ultimate Skills Catalog (Max 2 Equipped + Cooldown Reduction Upgrades)
const SKILLS = {
  sherbet: {
    id: 'sherbet',
    icon: '🍧',
    name: '샤베트슬랑이',
    shortName: '샤베트슬랑이',
    baseCd: 9.0,
    maxCd: 9.0,
    cd: 0,
    lv: 1,
    maxLv: 10,
    cost: 150,
    btnClass: 'game-btn-blue',
    tag: '왁뿌 메테오 · 5초 80% 감속웅덩이',
    desc: '왁뿌볼 느낌의 거대 샤베트슬랑이를 메테오처럼 떨궈 터뜨리고, 5초간 샤베트 웅덩이를 생성해 적들을 80% 느려지게 합니다.'
  },
  meteor: {
    id: 'meteor',
    icon: '☄️',
    name: '거대 당근 메테오',
    shortName: '당근 메테오',
    baseCd: 12.0,
    maxCd: 12.0,
    cd: 0,
    lv: 1,
    maxLv: 10,
    cost: 200,
    btnClass: 'game-btn-meteor',
    tag: '초대형 폭딜 · 6.5배',
    desc: '하늘에서 불타는 초대형 당근 운석을 소환해 전장을 초토화합니다.'
  },
  heeHaw: {
    id: 'heeHaw',
    icon: '🔊',
    name: '히이잉 초음파 괴성',
    shortName: '초음파 괴성',
    baseCd: 10.0,
    maxCd: 10.0,
    cd: 0,
    lv: 1,
    maxLv: 10,
    cost: 160,
    btnClass: 'game-btn-sonic',
    tag: '광역 기절 2.2초 · 4.2배',
    desc: '힙합 확성기로 당나귀 고음 음파를 발사해 모든 적을 기절시킵니다.'
  },
  stampede: {
    id: 'stampede',
    icon: '🐎',
    name: '황금 편자 스탬피드',
    shortName: '편자 스탬피드',
    baseCd: 11.0,
    maxCd: 11.0,
    cd: 0,
    lv: 1,
    maxLv: 10,
    cost: 180,
    btnClass: 'game-btn-stampede',
    tag: '다단히트 돌진 · 5.5배',
    desc: '힙망이 분신들과 회전하는 황금 발굽 편자 무리가 전장을 짓밟고 돌진합니다.'
  },
  hayCart: {
    id: 'hayCart',
    icon: '🛞',
    name: '폭주 건초 수레',
    shortName: '폭주 건초 수레',
    baseCd: 10.0,
    maxCd: 10.0,
    cd: 0,
    lv: 1,
    maxLv: 10,
    cost: 160,
    btnClass: 'game-btn-hay',
    tag: '관통 격파 + 체력 25% 회복',
    desc: '당근 폭탄을 실은 거대 건초 수레를 굴려 적을 뭉개고 체력을 회복합니다.'
  }
};

const SKILL_ORDER = ['sherbet', 'meteor', 'heeHaw', 'stampede', 'hayCart'];
let equippedSkills = ['sherbet', 'meteor']; // Strictly max 2 skills at once

function calcSkillCooldown(baseCd, lv) {
  // 레벨당 쿨타임 6% 단축 (Lv.10 달성 시 최대 54% 쿨타임 감소!)
  const mult = Math.max(0.46, 1 - (lv - 1) * 0.06);
  return +(baseCd * mult).toFixed(1);
}

function getSkillPowerMult(skillId) {
  const sk = SKILLS[skillId];
  if (!sk) return 1;
  return (1 + (sk.lv - 1) * 0.10) * getSynergySkillMultiplier();
}

function syncAllSkillCooldowns() {
  SKILL_ORDER.forEach(sId => {
    const sk = SKILLS[sId];
    sk.maxCd = calcSkillCooldown(sk.baseCd, sk.lv);
    if (sk.cd > sk.maxCd) {
      sk.cd = sk.maxCd;
    }
  });
}

// Upgrade Levels & Costs
const upgrades = {
  atk: { lv: 1, cost: 30 },
  spd: { lv: 1, cost: 40 },
  multi: { lv: 1, cost: 80 },
  hp: { lv: 1, cost: 35 }
};

const HIPMANGI_KILL_BANTER_40 = [
  "[마이산 부부 산신 | 마령·진안읍] 해 뜨기 전 승천하려다 부끄럼 탓에 늦어 바위산이 된 부부 산신 이야기!",
  "[이성계 몽금척 | 은수사·금당사] 꿈속 신령에게 받은 금척(金尺) 전설이 속금산과 몽금척 춤으로 이어졌대!",
  "[마이산 역고드름 | 탑사·은수사] 겨울 정화수 얼음이 하늘로 거꾸로 솟는 신비한 천지공사 전설!",
  "[이갑용 돌탑 | 마이산 탑사] 30년간 혼자 쌓은 80여 기 돌탑이 폭풍에도 굳건한 불가사의한 이야기!",
  "[화엄굴 약수 | 숫마이봉 중턱] 화엄굴 약수를 마시면 아들을 점지받는다는 옛 기자 신앙 이야기!",
  "[운장산 오성대 | 주천·부귀·정천] 송익필 선생이 다섯 성현과 학문을 논하던 오성대와 운장산 유래!",
  "[구봉산 구름다리 | 주천 운일암 인근] 아홉 봉우리 사이를 선녀들이 무지개다리로 건넜다는 구봉산 전설!",
  "[운일암반일암 | 주천 대불리] 험한 절벽과 구름 때문에 햇빛이 반나절만 비쳐 이름 붙은 계곡 이야기!",
  "[성수산 상이암 | 백운 성수산] 왕건과 이성계가 기도를 올리고 개국의 뜻을 이뤘다는 상이암 전설!",
  "[부귀산 명당혈 | 부귀면] 부와 귀를 품은 명당에서 욕심 부린 풍수가가 쫓겨난 교훈 이야기!",
  "[용담 이무기 | 용담면] 천 년 묵은 이무기가 승천하려다 놀란 소리 탓에 용담이 됐다는 전설!",
  "[나옹암 선사 | 마령 동촌리] 나옹선사가 좌선하며 깨달음을 얻고 마르지 않는 샘물이 솟는 나옹암 이야기!",
  "[장군바위 전설 | 진안읍·안천면] 아기장수의 안타까운 사연에 용마가 슬퍼하며 바위가 된 이야기!",
  "[각시·총각바위 | 백운·성수 경계] 이루지 못한 사랑이 마주 선 채 바위로 굳어 전해지는 애절한 전설!",
  "[선녀탕 나무꾼 | 주천·백운 계곡] 달밤 선녀들이 목욕하던 맑은 계곡 소와 날개옷에 얽힌 이야기!",
  "[지네·닭바위 | 동향면] 지네 기운 바위 맞은편에 닭 석물을 세워 마을 평안을 지킨 상극 전설!",
  "[마고할미 바위 | 진안군 전역] 거인 마고할미가 치마폭에 돌을 나르다 내려놓아 생긴 기암괴석 이야기!",
  "[웅치전투 충절 | 부귀 세동리] 왜군조차 조선군의 충의에 감동해 무덤 표식을 세웠다는 웅치전투 이야기!",
  "[전봉준 은거담 | 진안군 일대] 동학농민운동 이후 산간 마을을 지나며 전해진 전봉준 장군의 일화!",
  "[효자 백호 전설 | 안천·상전면] 겨울 산속 병든 어머니 약초를 구하던 효자를 백호가 업어준 이야기!",
  "[열녀비 정절담 | 진안읍·마령면] 전란 속 끝까지 지조와 절개를 지킨 여인들의 기개 어린 이야기!",
  "[박문수 암행어사 | 진안읍] 암행어사 박문수가 기발한 지혜로 억울한 백성을 구해준 민담!",
  "[천자문 바위 | 정천면] 서당 못 가던 소년이 바위에 나뭇가지로 글씨를 익혀 큰 학자가 된 이야기!",
  "[금당사 기우제 | 마령 동촌리] 가뭄마다 금당사 괘불탱화를 걸고 기우제를 지내면 단비가 내린 전설!",
  "[천황사 전나무 | 정천 갈용리] 도선국사가 꽂은 지팡이가 거대한 전나무로 자라 액운을 막아준 이야기!",
  "[진안중평굿 | 성수 중평리] 맹수와 풍년 기원 굿에서 호남좌도 농악의 정수로 발전한 중평굿 이야기!",
  "[홍삼 심마니담 | 진안고원 전역] 백일기도 꿈속 산신령이 일러준 동자삼에서 시작된 진안 홍삼 전설!",
  "[용담댐 망향담 | 용담·정천·안천] 2001년 용담댐 수몰로 고향을 떠나며 실향민들이 남긴 망향의 이야기!",
  "[태고정 이건담 | 용담 수천리] 수몰 위기의 조선시대 정자 태고정을 높은 곳으로 옮겨 지킨 이야기!",
  "[도깨비불 민담 | 모래재·보룡재] 밤고개에서 도깨비불에 홀려 금은보화가 빗자루·개똥이 된 해학 민담!"
];
let hipmangiBanterIdx = 0;
let monsters = [];
let projectiles = [];
let companionProjectiles = [];
let sherbetBalls = [];
let sherbetPuddles = [];
let meteors = [];
let sonicWaves = [];
let stampedes = [];
let hayCarts = [];
let shockwaves = [];
let particles = [];
let damageTexts = [];



// ==================== 📅 KST DAILY MISSIONS (12-POOL -> 3/DAY) & WEEKLY BOSS (MON 00:00 KST) ====================
function getKstNowDate() {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  return new Date(utcMs + 9 * 3600000);
}

function getKstDateStr() {
  const k = getKstNowDate();
  return `${k.getFullYear()}-${String(k.getMonth() + 1).padStart(2, '0')}-${String(k.getDate()).padStart(2, '0')}`;
}

function getKstWeekStartMondayStr() {
  const k = getKstNowDate();
  const day = k.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMon = (day + 6) % 7;
  const mon = new Date(k.getFullYear(), k.getMonth(), k.getDate() - diffToMon);
  return `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, '0')}-${String(mon.getDate()).padStart(2, '0')}`;
}

const DAILY_MISSION_POOL = [
  { id: 'dm_kill_100',     icon: '🐺', title: '몬스터 100마리 처치',      statKey: 'kills',      target: 100,   keyReward: 1, goldReward: 300 },
  { id: 'dm_skill_5',      icon: '☄️', title: '필살기 5회 발동',          statKey: 'skills',     target: 5,     keyReward: 1, goldReward: 250 },
  { id: 'dm_stage_2',      icon: '⛰️', title: '던전 2층 이상 돌파',      statKey: 'stages',     target: 2,     keyReward: 2, goldReward: 500 },
  { id: 'dm_tap_50',       icon: '👆', title: '화면·비트 탭 50회',        statKey: 'taps',       target: 50,    keyReward: 1, goldReward: 220 },
  { id: 'dm_spend_5000',   icon: '💰', title: '골드 5,000 소비',          statKey: 'goldSpent',  target: 5000,  keyReward: 2, goldReward: 600 },
  { id: 'dm_upgrade_8',    icon: '⚔️', title: '스탯 강화 8회 진행',       statKey: 'upgrades',   target: 8,     keyReward: 1, goldReward: 350 },
  { id: 'dm_dungeon_1',    icon: '🧧', title: '홍삼던전 1회 입장',        statKey: 'dungeons',   target: 1,     keyReward: 2, goldReward: 450 },
  { id: 'dm_bbq_1',        icon: '🍖', title: '흑돼지BBQ 파티 1회 발동', statKey: 'bbqs',       target: 1,     keyReward: 1, goldReward: 300 },
  { id: 'dm_pet_1',        icon: '🧚', title: '동료 소환·강화 1회',      statKey: 'pets',       target: 1,     keyReward: 1, goldReward: 320 },
  { id: 'dm_gacha_3',      icon: '🔨', title: '무기 뽑기 3회 진행',       statKey: 'gachas',     target: 3,     keyReward: 1, goldReward: 380 },
  { id: 'dm_rebirth_1',    icon: '🔄', title: '환생 1회 완료',            statKey: 'rebirths',   target: 1,     keyReward: 2, goldReward: 700 },
  { id: 'dm_codex_1',      icon: '📖', title: '도감·미션 보상 1회 수령',  statKey: 'codexClaims',target: 1,     keyReward: 1, goldReward: 280 }
];

let dailyLastResetDate = '';
let dailyMaxObservedDate = '';
let dailySelectedIds = [];
let dailyStats = {
  kills: 0,
  skills: 0,
  stages: 0,
  taps: 0,
  goldSpent: 0,
  upgrades: 0,
  dungeons: 0,
  bbqs: 0,
  pets: 0,
  gachas: 0,
  rebirths: 0,
  codexClaims: 0
};
let dailyClaimedIds = [];

// Weekly Boss state (resets every Monday 00:00 KST, 3 attempts/day)
const WEEKLY_BOSS_MAX_HP = 50000;
const WEEKLY_BOSS_DAILY_LIMIT = 3;
let weeklyResetKey = '';
let weeklyMaxObservedWeek = '';
let weeklyDailyAttemptDate = '';
let weeklyAttemptsLeft = WEEKLY_BOSS_DAILY_LIMIT;
let weeklyBossMaxDamage = 0;
let weeklyRewardClaimed = { join: false, half: false, defeat: false };
let isWeeklyBossBattle = false;
let weeklyBossDamageThisRun = 0;

function pickThreeDailyMissionIds(dateStr) {
  let seed = 0;
  for (let i = 0; i < dateStr.length; i++) {
    seed = (seed * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  const indices = DAILY_MISSION_POOL.map((_, idx) => idx);
  for (let i = indices.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }
  return indices.slice(0, 3).map(idx => DAILY_MISSION_POOL[idx].id);
}

function resetDailyStatsAndClaims(dateStr) {
  dailyLastResetDate = dateStr;
  if (!dailyMaxObservedDate || dateStr > dailyMaxObservedDate) {
    dailyMaxObservedDate = dateStr;
  }
  dailySelectedIds = pickThreeDailyMissionIds(dateStr);
  dailyStats = {
    kills: 0,
    skills: 0,
    stages: 0,
    taps: 0,
    goldSpent: 0,
    upgrades: 0,
    dungeons: 0,
    bbqs: 0,
    pets: 0,
    gachas: 0,
    rebirths: 0,
    codexClaims: 0
  };
  dailyClaimedIds = [];
}

function resetWeeklyBossForWeek(weekMonStr) {
  weeklyResetKey = weekMonStr;
  if (!weeklyMaxObservedWeek || weekMonStr > weeklyMaxObservedWeek) {
    weeklyMaxObservedWeek = weekMonStr;
  }
  weeklyBossMaxDamage = 0;
  weeklyRewardClaimed = { join: false, half: false, defeat: false };
}

function syncDailyAndWeeklyResets(silent = false) {
  const todayKst = getKstDateStr();
  const weekMonKst = getKstWeekStartMondayStr();

  // Monotonic date guard: rolling clock backward (< dailyMaxObservedDate) never triggers reset or duplicate rewards
  if (!dailyMaxObservedDate) {
    dailyMaxObservedDate = todayKst;
  } else if (todayKst > dailyMaxObservedDate) {
    dailyMaxObservedDate = todayKst;
  }

  if (!dailyLastResetDate) {
    resetDailyStatsAndClaims(todayKst);
  } else if (todayKst > dailyLastResetDate) {
    resetDailyStatsAndClaims(todayKst);
    if (!silent && typeof showToast === 'function') {
      showToast('🌅 새로운 하루(00:00 KST)! 오늘의 일일 미션 3종이 갱신되었습니다!');
    }
  } else if (!Array.isArray(dailySelectedIds) || dailySelectedIds.length !== 3) {
    dailySelectedIds = pickThreeDailyMissionIds(dailyLastResetDate || todayKst);
  }

  if (!weeklyMaxObservedWeek) {
    weeklyMaxObservedWeek = weekMonKst;
  } else if (weekMonKst > weeklyMaxObservedWeek) {
    weeklyMaxObservedWeek = weekMonKst;
  }

  if (!weeklyResetKey) {
    resetWeeklyBossForWeek(weekMonKst);
  } else if (weekMonKst > weeklyResetKey) {
    resetWeeklyBossForWeek(weekMonKst);
    if (!silent && typeof showToast === 'function') {
      showToast('👑 주간 보스 리셋(월요일 00:00 KST)! 새 주간 보스 보상에 도전하세요!');
    }
  }

  // Daily 3-attempt recharge for Weekly Boss (monotonic per KST date)
  if (weeklyDailyAttemptDate !== todayKst) {
    if (!weeklyDailyAttemptDate || todayKst > weeklyDailyAttemptDate) {
      weeklyDailyAttemptDate = todayKst;
      weeklyAttemptsLeft = WEEKLY_BOSS_DAILY_LIMIT;
    }
  }
}

function getSelectedDailyMissions() {
  syncDailyAndWeeklyResets(true);
  const ids = (Array.isArray(dailySelectedIds) && dailySelectedIds.length === 3)
    ? dailySelectedIds
    : pickThreeDailyMissionIds(dailyLastResetDate || getKstDateStr());
  return ids.map(id => DAILY_MISSION_POOL.find(m => m.id === id)).filter(Boolean);
}

function getDailyMissionProgress(mission) {
  if (!mission) return 0;
  if (mission.id === 'dm_stage_2') {
    return Math.max(dailyStats.stages || 0, Math.max(stage, maxStage) >= 2 ? 2 : 0);
  }
  return Math.max(0, Number(dailyStats[mission.statKey] || 0));
}

function recordDailyProgress(statKey, amount = 1) {
  syncDailyAndWeeklyResets(true);
  if (!statKey || typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) return;
  dailyStats[statKey] = (dailyStats[statKey] || 0) + amount;
}

function claimDailyMission(missionId) {
  syncDailyAndWeeklyResets(true);
  const mission = DAILY_MISSION_POOL.find(m => m.id === missionId);
  if (!mission) return;
  if (dailyClaimedIds.includes(missionId)) {
    if (typeof showToast === 'function') showToast('✅ 이미 수령한 일일 미션 보상입니다.');
    return;
  }
  const curVal = getDailyMissionProgress(mission);
  if (curVal < mission.target) {
    if (typeof showToast === 'function') showToast(`⏳ 아직 목표(${curVal}/${mission.target})에 도달하지 못했습니다.`);
    return;
  }
  dailyClaimedIds.push(missionId);
  const gAmt = Math.round(mission.goldReward * getGoldMultiplier());
  keys += mission.keyReward;
  gold += gAmt;
  recordDailyProgress('codexClaims', 1);
  if (typeof ensureAudio === 'function') {
    ensureAudio();
    playTone(587.3, 0.1, 'triangle', 0.07);
    setTimeout(() => playTone(880, 0.2, 'triangle', 0.08), 90);
  }
  if (typeof showToast === 'function') {
    showToast(`🎁 [${mission.title}] 수령! 🔑+${mission.keyReward} · 💰+${gAmt.toLocaleString()}G`);
  }
  if (typeof updateUI === 'function') updateUI();
  if (typeof renderAgiteTab === 'function') renderAgiteTab(true);
  if (typeof saveGameData === 'function') saveGameData(true);
}

function getWeeklyBossTierStatus() {
  syncDailyAndWeeklyResets(true);
  const ratio = weeklyBossMaxDamage / WEEKLY_BOSS_MAX_HP;
  return {
    joinEligible: weeklyBossMaxDamage > 0,
    halfEligible: ratio >= 0.5,
    defeatEligible: weeklyBossMaxDamage >= WEEKLY_BOSS_MAX_HP,
    joinClaimed: Boolean(weeklyRewardClaimed && weeklyRewardClaimed.join),
    halfClaimed: Boolean(weeklyRewardClaimed && weeklyRewardClaimed.half),
    defeatClaimed: Boolean(weeklyRewardClaimed && weeklyRewardClaimed.defeat)
  };
}

function claimWeeklyBossReward(tier) {
  syncDailyAndWeeklyResets(true);
  const st = getWeeklyBossTierStatus();
  if (tier === 'join') {
    if (!st.joinEligible || st.joinClaimed) return;
    weeklyRewardClaimed.join = true;
    keys += 1;
    const gAmt = Math.round(500 * getGoldMultiplier());
    gold += gAmt;
    if (typeof showToast === 'function') showToast(`👑 주간보스 [참가] 보상 수령! 🔑+1 · 💰+${gAmt.toLocaleString()}G`);
  } else if (tier === 'half') {
    if (!st.halfEligible || st.halfClaimed) return;
    weeklyRewardClaimed.half = true;
    keys += 2;
    const gAmt = Math.round(1500 * getGoldMultiplier());
    gold += gAmt;
    if (typeof showToast === 'function') showToast(`👑 주간보스 [50% 달성] 보상 수령! 🔑+2 · 💰+${gAmt.toLocaleString()}G`);
  } else if (tier === 'defeat') {
    if (!st.defeatEligible || st.defeatClaimed) return;
    weeklyRewardClaimed.defeat = true;
    keys += 4;
    const gAmt = Math.round(4000 * getGoldMultiplier());
    gold += gAmt;
    if (typeof showToast === 'function') showToast(`👑 주간보스 [격파] 보상 수령! 🔑+4 · 💰+${gAmt.toLocaleString()}G`);
  }
  if (typeof updateUI === 'function') updateUI();
  if (typeof renderAgiteTab === 'function') renderAgiteTab(true);
  if (typeof saveGameData === 'function') saveGameData(true);
}
