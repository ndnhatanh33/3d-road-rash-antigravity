import './styles.css';
import { BIKES, WEAPONS, UPGRADES, TRACKS, loadSave, writeSave } from './game/data.js';
import { SoundEngine } from './game/audio.js';
import { GameEngine } from './game/engine.js';

let saveState = loadSave();
let currentTab = 'tracks';
const sound = new SoundEngine();

const els = {
  canvas: document.getElementById('game-canvas'),
  speedLines: document.getElementById('speed-lines'),
  garageUi: document.getElementById('garage-ui'),
  cashDisplay: document.getElementById('cash-display'),
  tabContent: document.getElementById('tab-content'),
  raceHud: document.getElementById('race-hud'),
  hudRank: document.getElementById('hud-rank'),
  hudTotal: document.getElementById('hud-total'),
  hudTrackName: document.getElementById('hud-track-name'),
  hudPct: document.getElementById('hud-pct'),
  hudProgressFill: document.getElementById('hud-progress-fill'),
  hudHeat: document.getElementById('hud-heat'),
  hudHpTxt: document.getElementById('hud-hp-txt'),
  hudHpFill: document.getElementById('hud-hp-fill'),
  hudWeaponTxt: document.getElementById('hud-weapon-txt'),
  hudNitroFill: document.getElementById('hud-nitro-fill'),
  hudSpeed: document.getElementById('hud-speed'),
  hudGear: document.getElementById('hud-gear'),
  centerBanner: document.getElementById('center-banner'),
  threatLeft: document.getElementById('threat-left'),
  threatRight: document.getElementById('threat-right'),
  threatRear: document.getElementById('threat-rear'),
  rivalMarkers: document.getElementById('rival-markers'),
  mobileControls: document.getElementById('mobile-controls'),
  pauseModal: document.getElementById('pause-modal'),
  resultsModal: document.getElementById('results-modal'),
  resTitle: document.getElementById('res-title'),
  resDetails: document.getElementById('res-details'),
  settingsModal: document.getElementById('settings-modal')
};

const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
let showTouchControls = isTouchDevice;

let eventTimeout = null;
function handleHudUpdate(data) {
  if (data.countdown !== undefined) {
    els.centerBanner.innerHTML = `<div class="countdown-text">${data.countdown}</div>`;
    if (data.countdown === 'GO!') {
      setTimeout(() => {
        if (els.centerBanner.querySelector('.countdown-text')) els.centerBanner.innerHTML = '';
      }, 750);
    }
    return;
  }
  if (data.event) {
    els.centerBanner.innerHTML = `<div class="event-toast">${data.event}</div>`;
    clearTimeout(eventTimeout);
    eventTimeout = setTimeout(() => {
      els.centerBanner.innerHTML = '';
    }, 1800);
  }
  if (data.speedKmh === undefined) return;

  els.hudSpeed.textContent = data.speedKmh;
  els.hudGear.textContent = data.gear;
  els.hudRank.textContent = data.rank;
  els.hudTotal.textContent = `/${data.totalRacers}`;
  els.hudPct.textContent = `${Math.round(data.progress * 100)}%`;
  els.hudProgressFill.style.width = `${Math.round(data.progress * 100)}%`;

  els.hudHpTxt.textContent = `${data.hp}/${data.maxHp}`;
  els.hudHpFill.style.width = `${Math.max(0, (data.hp / data.maxHp) * 100)}%`;
  els.hudNitroFill.style.width = `${Math.max(0, (data.nitro / data.maxNitro) * 100)}%`;

  const wObj = WEAPONS.find((w) => w.id === data.weaponId);
  els.hudWeaponTxt.textContent = wObj ? wObj.name : 'Nắm Đấm';

  const stars = '★'.repeat(data.heat) + '☆'.repeat(3 - data.heat);
  els.hudHeat.textContent = stars;

  els.speedLines.classList.toggle('active', data.usingNitro || data.speedKmh > 235);
  els.threatLeft.classList.toggle('active', !!data.threatLeft);
  els.threatRight.classList.toggle('active', !!data.threatRight);
  els.threatRear.classList.toggle('active', !!data.threatRear);

  if (data.rivalMarkers) {
    let html = '';
    for (const m of data.rivalMarkers) {
      html += `<div class="rival-marker" style="left:${m.x.toFixed(1)}px;top:${m.y.toFixed(1)}px;">`;
      if (m.windingUp) html += `<span class="rival-windup">⚠️ ĐỠ NGAY!</span>`;
      html += `<span class="rival-name">${m.name}</span>`;
      html += `<div class="rival-hp-bg"><div class="rival-hp-fill" style="width:${Math.round(m.hpPct * 100)}%"></div></div>`;
      html += `</div>`;
    }
    els.rivalMarkers.innerHTML = html;
  }
}

function handleRaceEnd({ rank, time, takedowns, track }) {
  els.raceHud.classList.add('hidden');
  els.mobileControls.classList.add('hidden');
  els.speedLines.classList.remove('active');
  els.rivalMarkers.innerHTML = '';

  const rankMult = rank === 1 ? 1 : rank === 2 ? 0.65 : rank === 3 ? 0.42 : 0.2;
  const raceReward = Math.round(track.prize1st * rankMult);
  const takedownBonus = takedowns * 150;
  const totalEarned = raceReward + takedownBonus;

  saveState.cash += totalEarned;
  saveState.stats.races++;
  if (rank === 1) saveState.stats.wins++;
  saveState.stats.takedowns += takedowns;
  writeSave(saveState);

  els.resTitle.textContent = rank === 1 ? '🏆 QUÁN QUÂN ĐƯỜNG PHỐ!' : `🏁 HẠNG #${rank}`;
  els.resDetails.innerHTML = `
    <div class="result-row"><span>Đường đua:</span><b>${track.name}</b></div>
    <div class="result-row"><span>Thời gian:</span><b>${time.toFixed(1)} giây</b></div>
    <div class="result-row"><span>Hạ gục đối thủ:</span><b>${takedowns} (+$${takedownBonus})</b></div>
    <div class="result-row"><span>Thưởng thứ hạng:</span><b>+$${raceReward}</b></div>
    <div class="result-row" style="color:#fbbf24;font-size:1.05rem;"><span>TỔNG THU NHẬP:</span><b>+$${totalEarned}</b></div>
  `;
  els.resultsModal.classList.remove('hidden');
}

const engine = new GameEngine(els.canvas, sound, handleHudUpdate, handleRaceEnd);
engine.setBloom(saveState.settings.bloom);
engine.showGarage(saveState);

// ================= GARAGE UI RENDERING =================
function renderGarageTab() {
  els.cashDisplay.textContent = saveState.cash.toLocaleString();
  const c = els.tabContent;
  c.innerHTML = '';

  if (currentTab === 'tracks') {
    for (const t of TRACKS) {
      const selected = saveState.selectedTrack === t.id;
      const card = document.createElement('button');
      card.className = `item-card ${selected ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="item-title">
          <span>${t.name}</span>
          <span style="color:#fbbf24;font-size:0.78rem;">🏆 $${t.prize1st}</span>
        </div>
        <div class="item-sub">${t.subtitle} · Độ khó ${'🔥'.repeat(t.difficulty)}</div>
        <div><span class="${selected ? 'btn-equipped' : 'btn-buy'}">${selected ? 'ĐÃ CHỌN' : 'CHỌN MAP'}</span></div>
      `;
      card.onclick = () => {
        sound.playClick();
        saveState.selectedTrack = t.id;
        writeSave(saveState);
        renderGarageTab();
      };
      c.appendChild(card);
    }
  } else if (currentTab === 'bikes') {
    for (const b of BIKES) {
      const owned = saveState.unlockedBikes.includes(b.id);
      const selected = saveState.selectedBike === b.id;
      const card = document.createElement('div');
      card.className = `item-card ${selected ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="item-title">
          <span>${b.name}</span>
          <span style="font-size:0.75rem;color:#38bdf8;">${b.stats.speed} KM/H</span>
        </div>
        <div class="item-sub">${b.subtitle}</div>
        <div class="stat-bars">
          <div>Tốc độ<div class="stat-track"><div class="stat-fill" style="width:${(b.stats.speed / 320) * 100}%"></div></div></div>
          <div>Giáp<div class="stat-track"><div class="stat-fill" style="width:${b.stats.armor}%"></div></div></div>
        </div>
      `;
      const btn = document.createElement('button');
      if (selected) {
        btn.className = 'btn-equipped';
        btn.textContent = 'ĐANG SỬ DỤNG';
      } else if (owned) {
        btn.className = 'btn-buy';
        btn.textContent = 'CHỌN XE';
      } else {
        btn.className = 'btn-buy';
        btn.textContent = `MUA $${b.price}`;
      }
      btn.onclick = () => {
        sound.playClick();
        if (owned) {
          saveState.selectedBike = b.id;
        } else if (saveState.cash >= b.price) {
          saveState.cash -= b.price;
          saveState.unlockedBikes.push(b.id);
          saveState.selectedBike = b.id;
          sound.playParry();
        } else {
          btn.textContent = 'KHÔNG ĐỦ TIỀN!';
          return;
        }
        writeSave(saveState);
        engine.showGarage(saveState);
        renderGarageTab();
      };
      card.appendChild(btn);
      c.appendChild(card);
    }
  } else if (currentTab === 'weapons') {
    for (const w of WEAPONS) {
      const owned = saveState.unlockedWeapons.includes(w.id);
      const selected = saveState.selectedWeapon === w.id;
      const card = document.createElement('div');
      card.className = `item-card ${selected ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="item-title">
          <span>${w.name}</span>
          <span style="font-size:0.75rem;color:#f43f5e;">DMG ${w.damage}</span>
        </div>
        <div class="item-sub">${w.desc}</div>
      `;
      const btn = document.createElement('button');
      if (selected) {
        btn.className = 'btn-equipped';
        btn.textContent = 'ĐANG TRANG BỊ';
      } else if (owned) {
        btn.className = 'btn-buy';
        btn.textContent = 'TRANG BỊ';
      } else {
        btn.className = 'btn-buy';
        btn.textContent = `MUA $${w.price}`;
      }
      btn.onclick = () => {
        sound.playClick();
        if (owned) {
          saveState.selectedWeapon = w.id;
        } else if (saveState.cash >= w.price) {
          saveState.cash -= w.price;
          saveState.unlockedWeapons.push(w.id);
          saveState.selectedWeapon = w.id;
          sound.playParry();
        } else {
          btn.textContent = 'KHÔNG ĐỦ TIỀN!';
          return;
        }
        writeSave(saveState);
        engine.showGarage(saveState);
        renderGarageTab();
      };
      card.appendChild(btn);
      c.appendChild(card);
    }
  } else if (currentTab === 'upgrades') {
    for (const u of UPGRADES) {
      const lvl = saveState.upgrades[u.id] || 0;
      const cost = u.baseCost * (lvl + 1);
      const maxed = lvl >= u.maxLevel;
      const card = document.createElement('div');
      card.className = 'item-card';
      card.innerHTML = `
        <div class="item-title">
          <span>${u.name}</span>
          <span style="color:#38bdf8;font-size:0.78rem;">LV ${lvl}/${u.maxLevel}</span>
        </div>
        <div class="item-sub">${u.desc}</div>
      `;
      const btn = document.createElement('button');
      btn.className = maxed ? 'btn-equipped' : 'btn-buy';
      btn.textContent = maxed ? 'TỐI ĐA' : `NÂNG CẤP $${cost}`;
      btn.onclick = () => {
        if (maxed) return;
        sound.playClick();
        if (saveState.cash >= cost) {
          saveState.cash -= cost;
          saveState.upgrades[u.id] = lvl + 1;
          sound.playParry();
          writeSave(saveState);
          renderGarageTab();
        } else {
          btn.textContent = 'KHÔNG ĐỦ TIỀN!';
        }
      };
      card.appendChild(btn);
      c.appendChild(card);
    }
  }
}

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.onclick = () => {
    sound.playClick();
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentTab = btn.dataset.tab;
    renderGarageTab();
  };
});

function launchRace() {
  sound.init();
  sound.playClick();
  els.garageUi.classList.add('hidden');
  els.resultsModal.classList.add('hidden');
  els.pauseModal.classList.add('hidden');
  els.raceHud.classList.remove('hidden');

  const track = TRACKS.find((t) => t.id === saveState.selectedTrack) || TRACKS[0];
  els.hudTrackName.textContent = track.name;
  els.mobileControls.classList.toggle('hidden', !showTouchControls);
  engine.input.throttle = saveState.settings.autoGas;
  engine.startRace(saveState);
}

document.getElementById('btn-start-race').onclick = launchRace;
document.getElementById('btn-res-retry').onclick = launchRace;

function returnToGarage() {
  sound.playClick();
  els.resultsModal.classList.add('hidden');
  els.pauseModal.classList.add('hidden');
  els.raceHud.classList.add('hidden');
  els.mobileControls.classList.add('hidden');
  els.speedLines.classList.remove('active');
  els.rivalMarkers.innerHTML = '';
  els.garageUi.classList.remove('hidden');
  engine.showGarage(saveState);
  renderGarageTab();
}

document.getElementById('btn-res-garage').onclick = returnToGarage;
document.getElementById('btn-quit-race').onclick = returnToGarage;

document.getElementById('btn-pause').onclick = () => {
  sound.playClick();
  const paused = engine.togglePause();
  els.pauseModal.classList.toggle('hidden', !paused);
};
document.getElementById('btn-resume').onclick = () => {
  sound.playClick();
  engine.togglePause();
  els.pauseModal.classList.add('hidden');
};

// Settings Modal
const setSfx = document.getElementById('set-sfx');
const setMusic = document.getElementById('set-music');
const setAutoGas = document.getElementById('set-autogas');
const setBloom = document.getElementById('set-bloom');
const setTouch = document.getElementById('set-touch');

setSfx.checked = saveState.settings.sfx;
setMusic.checked = saveState.settings.music;
setAutoGas.checked = saveState.settings.autoGas;
setBloom.checked = saveState.settings.bloom;
setTouch.checked = showTouchControls;
sound.setSettings(setSfx.checked, setMusic.checked);

document.getElementById('btn-settings').onclick = () => {
  sound.playClick();
  els.settingsModal.classList.remove('hidden');
};
document.getElementById('btn-close-settings').onclick = () => {
  sound.playClick();
  saveState.settings.sfx = setSfx.checked;
  saveState.settings.music = setMusic.checked;
  saveState.settings.autoGas = setAutoGas.checked;
  saveState.settings.bloom = setBloom.checked;
  showTouchControls = setTouch.checked;
  sound.setSettings(setSfx.checked, setMusic.checked);
  engine.setBloom(setBloom.checked);
  writeSave(saveState);
  els.settingsModal.classList.add('hidden');
};

// ================= KEYBOARD CONTROLS =================
const keys = new Set();
function syncKeyboardInput() {
  let steer = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) steer -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) steer += 1;
  engine.input.steer = steer;
  engine.input.brake = keys.has('KeyS') || keys.has('ArrowDown');
  engine.input.nitro = keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight');
  engine.input.throttle = saveState.settings.autoGas || keys.has('KeyW') || keys.has('ArrowUp');
}

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    if (engine.mode === 'racing') e.preventDefault();
  }
  keys.add(e.code);
  syncKeyboardInput();

  if (e.code === 'KeyJ' || e.code === 'KeyZ') engine.triggerAttack('left', 'strike');
  if (e.code === 'KeyL' || e.code === 'KeyX') engine.triggerAttack('right', 'strike');
  if (e.code === 'KeyF') engine.triggerAttack('auto', 'kick');
  if (e.code === 'KeyK' || e.code === 'KeyC') engine.triggerParry();
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (engine.mode === 'racing' || engine.mode === 'paused') {
      const paused = engine.togglePause();
      els.pauseModal.classList.toggle('hidden', !paused);
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  syncKeyboardInput();
});

// ================= MOBILE TOUCH CONTROLS =================
let steerLeftHeld = false;
let steerRightHeld = false;
function syncTouchSteer() {
  engine.input.steer = (steerRightHeld ? 1 : 0) - (steerLeftHeld ? 1 : 0);
}

const touchLeft = document.getElementById('touch-left');
const touchRight = document.getElementById('touch-right');

touchLeft.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  steerLeftHeld = true;
  touchLeft.classList.add('pressed');
  syncTouchSteer();
});
const releaseLeft = () => {
  steerLeftHeld = false;
  touchLeft.classList.remove('pressed');
  syncTouchSteer();
};
touchLeft.addEventListener('pointerup', releaseLeft);
touchLeft.addEventListener('pointercancel', releaseLeft);
touchLeft.addEventListener('pointerleave', releaseLeft);

touchRight.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  steerRightHeld = true;
  touchRight.classList.add('pressed');
  syncTouchSteer();
});
const releaseRight = () => {
  steerRightHeld = false;
  touchRight.classList.remove('pressed');
  syncTouchSteer();
};
touchRight.addEventListener('pointerup', releaseRight);
touchRight.addEventListener('pointercancel', releaseRight);
touchRight.addEventListener('pointerleave', releaseRight);

document.getElementById('touch-strike').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  engine.triggerAttack('auto', 'strike');
});
document.getElementById('touch-kick').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  engine.triggerAttack('auto', 'kick');
});
document.getElementById('touch-parry').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  engine.triggerParry();
});

const touchNitro = document.getElementById('touch-nitro');
touchNitro.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  engine.input.nitro = true;
});
touchNitro.addEventListener('pointerup', () => { engine.input.nitro = false; });
touchNitro.addEventListener('pointercancel', () => { engine.input.nitro = false; });

renderGarageTab();
