/**
 * ============================================================================
 * [파일 3/5] saveManager.js
 * 역할: 방어적 자동 저장(localStorage), 구버전 세이브 데이터 충돌 방지 복구, 오프라인 방치 보상 정산
 * ============================================================================
 */

// 구버전 세이브 파일에서 누락된 항목이나 NaN 값을 안전하게 보정하는 헬퍼
function safeNum(val, fallback, minVal = 0) {
  return (typeof val === 'number' && Number.isFinite(val)) ? Math.max(minVal, val) : fallback;
}

function formatKoreanDuration(sec) {
  const s = Math.floor(sec);
  if (s < 60) return `${s}초`;
  const m = Math.floor(s / 60);
  const remS = s % 60;
  if (m < 60) return `${m}분 ${remS}초`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return `${h}시간 ${remM}분`;
}

function saveGameData(showBadgePulse = false) {
  try {
    const payload = {
      v: 1,
      savedAt: Date.now(),
      gold,
      keys,
      stage,
      maxStage,
      selectedStartStage,
      raidLevel,
      dungeonTickets,
      ginsengPowerLv,
      bbqBuffTimeLeft,
      bbqPartyCount,
      loginDays,
      lastLoginDateStr,
      unlockedHomeTier,
      welcomeBonusClaimed,
      onboardingDone,
      dailyLastResetDate,
      dailyMaxObservedDate,
      dailySelectedIds: [...dailySelectedIds],
      dailyStats: Object.assign({}, dailyStats),
      dailyClaimedIds: [...dailyClaimedIds],
      weeklyResetKey,
      weeklyMaxObservedWeek,
      weeklyDailyAttemptDate,
      weeklyAttemptsLeft,
      weeklyBossMaxDamage,
      weeklyRewardClaimed: Object.assign({}, weeklyRewardClaimed),
      firstAdventureThiefPending,
      displayedHomeTier,
      introComicSeen,
      claimedMissionIds: [...claimedMissionIds],
      autoSkillUnlocked,
      autoSkillEnabled,
      claimedCodexIds: [...claimedCodexIds],
      equippedTitle,
      equippedCostume,
      ownedCostumes: COSTUME_ORDER.filter(id => COSTUMES[id].owned),
      equippedWeapon,
      weapons: Object.fromEntries(
        WEAPON_ORDER.map(wId => [wId, { unlocked: WEAPONS[wId].unlocked, count: WEAPONS[wId].count }])
      ),
      equippedSkills: [...equippedSkills],
      skillLevels: Object.fromEntries(
        SKILL_ORDER.map(sId => [sId, { lv: SKILLS[sId].lv, cost: SKILLS[sId].cost }])
      ),
      heroBase: {
        atk: hero.atk,
        atkRate: hero.atkRate,
        targets: hero.targets,
        maxHp: hero.maxHp
      },
      upgrades,
      quests: quests.map(q => ({
        id: q.id,
        lv: q.lv,
        unlocked: q.unlocked,
        cost: q.cost,
        progress: q.progress
      })),
      artifacts: Object.fromEntries(
        Object.entries(artifacts).map(([k, a]) => [k, { lv: a.lv, keyCost: a.keyCost }])
      ),
      companions: companions.map(c => ({
        id: c.id,
        unlocked: c.unlocked,
        lv: c.lv,
        summonTimeLeft: c.summonTimeLeft,
        upgradeCost: c.upgradeCost
      }))
    };
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    if (showBadgePulse) {
      const badge = document.getElementById('saveIndicatorBadge');
      if (badge) {
        badge.textContent = '💾 저장완료!';
        setTimeout(() => {
          badge.textContent = '💾 자동저장';
        }, 1200);
      }
    }
  } catch (err) {
    // Ignore storage errors in restricted iframe environments
  }
}

function calculateOfflineGold(elapsedSec) {
  const cappedSec = Math.min(43200, Math.max(0, elapsedSec)); // Max 12 hours idle accumulation
  // 1) Auto-Quest passive earnings
  let questGoldPerSec = 0;
  const qSpdMult = getQuestSpeedMultiplier();
  quests.forEach(q => {
    if (q.unlocked) {
      questGoldPerSec += (getQuestReward(q) / q.duration) * qSpdMult;
    }
  });
  // 2) Jinan Stage Patrol passive monster gold
  const patrolGoldPerSec = Math.pow(1.32, Math.max(1, maxStage) - 1) * 4.5 * getGoldMultiplier();
  return Math.max(15, Math.round((questGoldPerSec + patrolGoldPerSec) * cappedSec * 0.85));
}

function openOfflineModal(elapsedSec, rewardGold, rechargedTickets) {
  pendingOfflineGold = rewardGold;
  const modal = document.getElementById('offlineModal');
  const timeEl = document.getElementById('offlineTimeText');
  const goldEl = document.getElementById('offlineGoldRewardText');
  const ticketEl = document.getElementById('offlineTicketNote');
  if (!modal) return;

  timeEl.textContent = `자리 비운 시간: ${formatKoreanDuration(Math.min(43200, elapsedSec))} (최대 12시간 정산)`;
  goldEl.textContent = `💰 +${rewardGold.toLocaleString()} G`;
  ticketEl.textContent = rechargedTickets > 0 ? `🎫 특산물 홍삼던전 입장권 +${rechargedTickets}장 자동 충전 완료!` : '옥탑방 알바와 순찰대는 쉬지 않습니다!';
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function claimOfflineReward() {
  if (pendingOfflineGold > 0) {
    gold += pendingOfflineGold;
    ensureAudio();
    playTone(587.3, 0.12, 'triangle', 0.07);
    setTimeout(() => playTone(880.0, 0.22, 'triangle', 0.08), 100);
    showToast(`🌙 방치 정산 골드 +${pendingOfflineGold.toLocaleString()}G 수령 완료!`);
    setRandomSpeech(`"다녀오셨어요?! 자리 비운 동안 +${pendingOfflineGold.toLocaleString()}G 벌어뒀지롱~ 히이잉!"`);
    pendingOfflineGold = 0;
  }
  const modal = document.getElementById('offlineModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
  saveGameData(true);
  renderAgiteTab(true);
  updateUI();
}

function simulateOfflineTest() {
  const testSec = 3600; // Simulate 1 hour offline!
  const reward = calculateOfflineGold(testSec);
  const addedTickets = MAX_DUNGEON_TICKETS - dungeonTickets;
  dungeonTickets = MAX_DUNGEON_TICKETS;
  openOfflineModal(testSec, reward, addedTickets);
}

function loadGameData() {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return;

    if (Number.isFinite(data.gold)) gold = Math.max(0, data.gold);
    if (Number.isFinite(data.keys)) keys = Math.max(0, data.keys);
    if (Number.isFinite(data.stage)) stage = Math.max(1, data.stage);
    if (Number.isFinite(data.maxStage)) maxStage = Math.max(1, data.maxStage);
    if (Number.isFinite(data.selectedStartStage)) selectedStartStage = Math.max(1, data.selectedStartStage);
    if (Number.isFinite(data.raidLevel)) raidLevel = Math.max(1, data.raidLevel);
    if (Number.isFinite(data.dungeonTickets)) dungeonTickets = Math.min(MAX_DUNGEON_TICKETS, Math.max(0, data.dungeonTickets));
    if (Number.isFinite(data.ginsengPowerLv)) ginsengPowerLv = Math.max(0, data.ginsengPowerLv);
    if (Number.isFinite(data.bbqBuffTimeLeft)) bbqBuffTimeLeft = Math.max(0, data.bbqBuffTimeLeft);
    if (Number.isFinite(data.bbqPartyCount)) bbqPartyCount = Math.max(0, data.bbqPartyCount);
    if (Number.isFinite(data.loginDays)) loginDays = Math.max(1, Math.floor(data.loginDays));
    if (typeof data.lastLoginDateStr === 'string') lastLoginDateStr = data.lastLoginDateStr;
    if (typeof data.welcomeBonusClaimed === 'boolean') welcomeBonusClaimed = data.welcomeBonusClaimed;
    onboardingDone = (typeof data.onboardingDone === 'boolean') ? data.onboardingDone : false;
    if (typeof data.dailyLastResetDate === 'string') dailyLastResetDate = data.dailyLastResetDate;
    if (typeof data.dailyMaxObservedDate === 'string') dailyMaxObservedDate = data.dailyMaxObservedDate;
    if (Array.isArray(data.dailySelectedIds)) {
      dailySelectedIds = data.dailySelectedIds.filter(id => DAILY_MISSION_POOL.some(m => m.id === id)).slice(0, 3);
    }
    if (data.dailyStats && typeof data.dailyStats === 'object') {
      Object.keys(dailyStats).forEach(k => {
        if (Number.isFinite(data.dailyStats[k])) dailyStats[k] = Math.max(0, data.dailyStats[k]);
      });
    }
    if (Array.isArray(data.dailyClaimedIds)) {
      dailyClaimedIds = [...new Set(data.dailyClaimedIds)];
    }
    if (typeof data.weeklyResetKey === 'string') weeklyResetKey = data.weeklyResetKey;
    if (typeof data.weeklyMaxObservedWeek === 'string') weeklyMaxObservedWeek = data.weeklyMaxObservedWeek;
    if (typeof data.weeklyDailyAttemptDate === 'string') weeklyDailyAttemptDate = data.weeklyDailyAttemptDate;
    if (Number.isFinite(data.weeklyAttemptsLeft)) weeklyAttemptsLeft = Math.max(0, Math.min(WEEKLY_BOSS_DAILY_LIMIT, Math.floor(data.weeklyAttemptsLeft)));
    if (Number.isFinite(data.weeklyBossMaxDamage)) weeklyBossMaxDamage = Math.max(0, data.weeklyBossMaxDamage);
    if (data.weeklyRewardClaimed && typeof data.weeklyRewardClaimed === 'object') {
      weeklyRewardClaimed = {
        join: Boolean(data.weeklyRewardClaimed.join),
        half: Boolean(data.weeklyRewardClaimed.half),
        defeat: Boolean(data.weeklyRewardClaimed.defeat)
      };
    }
    if (typeof syncDailyAndWeeklyResets === 'function') {
      syncDailyAndWeeklyResets(true);
    }
    if (typeof data.firstAdventureThiefPending === 'boolean') firstAdventureThiefPending = data.firstAdventureThiefPending;
    if (Number.isFinite(data.unlockedHomeTier)) {
      unlockedHomeTier = Math.max(0, Math.min(AGITE_HOMES.length - 1, data.unlockedHomeTier));
    }
    if (Number.isFinite(data.displayedHomeTier)) {
      displayedHomeTier = Math.max(0, Math.min(unlockedHomeTier, data.displayedHomeTier));
    }
    if (typeof data.introComicSeen === 'boolean') introComicSeen = data.introComicSeen;
    if (Array.isArray(data.claimedMissionIds)) {
      claimedMissionIds = data.claimedMissionIds.filter(id => JINAN_MISSIONS.some(m => m.id === id));
    }
    if (typeof data.autoSkillUnlocked === 'boolean') autoSkillUnlocked = data.autoSkillUnlocked;
    if (typeof data.autoSkillEnabled === 'boolean') autoSkillEnabled = data.autoSkillEnabled;
    if (Array.isArray(data.claimedCodexIds)) {
      claimedCodexIds = data.claimedCodexIds.filter(id => JINAN_CODEX.some(c => c.id === id));
    }
    if (typeof data.equippedTitle === 'string') {
      equippedTitle = data.equippedTitle;
    }
    checkProgressionUnlocks(true);

    if (Array.isArray(data.ownedCostumes)) {
      data.ownedCostumes.forEach(cId => {
        if (COSTUMES[cId]) COSTUMES[cId].owned = true;
      });
    }
    if (data.equippedCostume && COSTUMES[data.equippedCostume]?.owned) {
      equippedCostume = data.equippedCostume;
    }
    if (data.weapons && typeof data.weapons === 'object') {
      WEAPON_ORDER.forEach(wId => {
        if (data.weapons[wId]) {
          WEAPONS[wId].unlocked = Boolean(data.weapons[wId].unlocked);
          WEAPONS[wId].count = Math.max(0, data.weapons[wId].count ?? 0);
        }
      });
      WEAPONS.carrotBasic.unlocked = true;
      if (WEAPONS.carrotBasic.count < 1 && !WEAPON_ORDER.slice(1).some(id => WEAPONS[id].unlocked)) {
        WEAPONS.carrotBasic.count = 1;
      }
    }
    if (data.equippedWeapon && WEAPONS[data.equippedWeapon]?.unlocked) {
      equippedWeapon = data.equippedWeapon;
    }
    if (Array.isArray(data.equippedSkills) && data.equippedSkills.length === 2) {
      const migratedSkills = data.equippedSkills.map(id => (id === 'kick' ? 'sherbet' : id));
      if (migratedSkills.every(id => Boolean(SKILLS[id]))) {
        equippedSkills = migratedSkills;
      }
    }
    if (data.skillLevels && typeof data.skillLevels === 'object') {
      SKILL_ORDER.forEach(sId => {
        if (data.skillLevels[sId] && SKILLS[sId]) {
          SKILLS[sId].lv = Math.max(1, Math.min(SKILLS[sId].maxLv, data.skillLevels[sId].lv || 1));
          SKILLS[sId].cost = Math.max(50, data.skillLevels[sId].cost || SKILLS[sId].cost);
        }
      });
      syncAllSkillCooldowns();
    }
    if (data.heroBase) {
      if (Number.isFinite(data.heroBase.atk) && data.heroBase.atk > 0) hero.atk = data.heroBase.atk;
      if (Number.isFinite(data.heroBase.atkRate) && data.heroBase.atkRate > 0) hero.atkRate = data.heroBase.atkRate;
      if (Number.isFinite(data.heroBase.targets) && data.heroBase.targets > 0) hero.targets = data.heroBase.targets;
      if (Number.isFinite(data.heroBase.maxHp) && data.heroBase.maxHp > 0) hero.maxHp = data.heroBase.maxHp;
    }
    if (data.upgrades) {
      ['atk', 'spd', 'multi', 'hp'].forEach(k => {
        if (data.upgrades[k]) {
          upgrades[k].lv = data.upgrades[k].lv || 1;
          upgrades[k].cost = data.upgrades[k].cost || upgrades[k].cost;
        }
      });
    }
    if (Array.isArray(data.quests)) {
      data.quests.forEach(savedQ => {
        const targetQ = quests.find(q => q.id === savedQ.id);
        if (targetQ) {
          targetQ.lv = savedQ.lv ?? targetQ.lv;
          targetQ.unlocked = Boolean(savedQ.unlocked);
          targetQ.cost = savedQ.cost || targetQ.cost;
          targetQ.progress = savedQ.progress || 0;
        }
      });
    }
    if (data.artifacts) {
      Object.keys(artifacts).forEach(k => {
        if (data.artifacts[k]) {
          artifacts[k].lv = data.artifacts[k].lv || 0;
          artifacts[k].keyCost = data.artifacts[k].keyCost || artifacts[k].keyCost;
        }
      });
    }
    if (Array.isArray(data.companions)) {
      data.companions.forEach(savedC => {
        const targetC = companions.find(c => c.id === savedC.id);
        if (targetC) {
          targetC.unlocked = Boolean(savedC.unlocked);
          targetC.lv = savedC.lv || 1;
          targetC.summonTimeLeft = Math.max(0, savedC.summonTimeLeft || 0);
          targetC.upgradeCost = savedC.upgradeCost || targetC.upgradeCost;
        }
      });
      const activeLoaded = companions.filter(c => c.summonTimeLeft > 0).sort((a, b) => b.summonTimeLeft - a.summonTimeLeft);
      if (activeLoaded.length > MAX_ACTIVE_COMPANIONS) {
        activeLoaded.slice(MAX_ACTIVE_COMPANIONS).forEach(extra => {
          extra.summonTimeLeft = 0;
        });
      }
    }

    hero.hp = getEffectiveMaxHp();

    // Offline Time Elapsed Processing (15s minimum away to trigger welcome-back settlement)
    if (typeof data.savedAt === 'number') {
      const elapsedSec = (Date.now() - data.savedAt) / 1000;
      if (elapsedSec > 0) {
        // Update companion summon timers, BBQ buff & recharge dungeon tickets while away
        companions.forEach(c => {
          if (c.summonTimeLeft > 0) {
            c.summonTimeLeft = Math.max(0, c.summonTimeLeft - elapsedSec);
          }
        });
        if (bbqBuffTimeLeft > 0) {
          bbqBuffTimeLeft = Math.max(0, bbqBuffTimeLeft - elapsedSec);
        }
        const gainedTickets = Math.min(MAX_DUNGEON_TICKETS - dungeonTickets, Math.floor(elapsedSec / 60));
        if (gainedTickets > 0) {
          dungeonTickets += gainedTickets;
        }
        if (elapsedSec >= 15) {
          const reward = calculateOfflineGold(elapsedSec);
          openOfflineModal(elapsedSec, reward, gainedTickets);
        }
      }
    }
  } catch (err) {
    console.warn('Save load skipped:', err);
  }
}

function resetSaveData() {
  if (!IS_DEV) return;
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch (e) {}
  location.reload();
}

window.addEventListener('beforeunload', () => saveGameData(false));

