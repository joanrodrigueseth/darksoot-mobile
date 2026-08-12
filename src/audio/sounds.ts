import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from 'expo-audio';
import { getCachedSettings, loadSettings } from '../settings/storage';

const themeSource = require('../../assets/sounds/theme.mp3');
const callingSource = require('../../assets/sounds/calling.mp3');
const notificationSource = require('../../assets/sounds/notification.mp3');
const storeSource = require('../../assets/sounds/store.mp3');
const gameOverSource = require('../../assets/sounds/gameover.mp3');

let themePlayer: AudioPlayer | null = null;
let callingPlayer: AudioPlayer | null = null;
let notificationPlayer: AudioPlayer | null = null;
let storePlayer: AudioPlayer | null = null;
let gameOverPlayer: AudioPlayer | null = null;
let audioReady = false;

async function ensureAudioMode() {
  if (audioReady) return;
  await setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: false,
    interruptionMode: 'duckOthers',
  });
  audioReady = true;
}

async function soundAllowed() {
  await loadSettings();
  return getCachedSettings().soundEnabled;
}

async function notifyAllowed() {
  await loadSettings();
  const s = getCachedSettings();
  return s.soundEnabled && s.notifyEnabled;
}

function releasePlayer(player: AudioPlayer | null) {
  if (!player) return;
  try {
    player.pause();
    player.remove();
  } catch {
    // ignore
  }
}

export async function playTheme() {
  try {
    if (!(await soundAllowed())) return;
    await ensureAudioMode();
    releasePlayer(themePlayer);
    themePlayer = createAudioPlayer(themeSource);
    themePlayer.loop = true;
    themePlayer.volume = 0.65;
    themePlayer.play();
  } catch (e) {
    console.warn('theme play failed', e);
  }
}

export async function stopTheme() {
  releasePlayer(themePlayer);
  themePlayer = null;
}

export async function playCalling() {
  try {
    if (!(await soundAllowed())) return;
    await ensureAudioMode();
    await stopTheme();
    releasePlayer(callingPlayer);
    callingPlayer = createAudioPlayer(callingSource);
    callingPlayer.loop = true;
    callingPlayer.volume = 0.85;
    callingPlayer.play();
  } catch (e) {
    console.warn('calling play failed', e);
  }
}

export async function stopCalling() {
  releasePlayer(callingPlayer);
  callingPlayer = null;
}

/** One-shot tone when new messages arrive outside the open chat. */
export async function playNotification() {
  try {
    if (!(await notifyAllowed())) return;
    await ensureAudioMode();
    releasePlayer(notificationPlayer);
    notificationPlayer = createAudioPlayer(notificationSource);
    notificationPlayer.loop = false;
    notificationPlayer.volume = 0.9;
    notificationPlayer.play();
  } catch (e) {
    console.warn('notification play failed', e);
  }
}

/** Shop jingle when opening the Loja tab. */
export async function playStore() {
  try {
    if (!(await soundAllowed())) return;
    await ensureAudioMode();
    releasePlayer(storePlayer);
    storePlayer = createAudioPlayer(storeSource);
    storePlayer.loop = false;
    storePlayer.volume = 0.75;
    storePlayer.play();
  } catch (e) {
    console.warn('store play failed', e);
  }
}

export async function stopStore() {
  releasePlayer(storePlayer);
  storePlayer = null;
}

/** One-shot when the minigame runs out of moves. */
export async function playGameOver() {
  try {
    if (!(await soundAllowed())) return;
    await ensureAudioMode();
    releasePlayer(gameOverPlayer);
    gameOverPlayer = createAudioPlayer(gameOverSource);
    gameOverPlayer.loop = false;
    gameOverPlayer.volume = 0.85;
    gameOverPlayer.play();
  } catch (e) {
    console.warn('gameover play failed', e);
  }
}

export async function stopGameOver() {
  releasePlayer(gameOverPlayer);
  gameOverPlayer = null;
}

export async function stopAllSounds() {
  await Promise.all([stopTheme(), stopCalling(), stopStore(), stopGameOver()]);
  releasePlayer(notificationPlayer);
  notificationPlayer = null;
}
