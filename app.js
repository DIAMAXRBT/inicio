const SUPABASE_URL = 'https://knirmqyfcvobehjaoqjd.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_J8O2Be_Tvcj91QeAObeIHw_ksgCtTQs';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const CLOUDINARY_CLOUD_NAME = 'dahwsdlhq';
const CLOUDINARY_UPLOAD_PRESET = 'music_unsigned';

const PAYPAL_ENABLED = false; // Cambia a true para reactivar PayPal
const PAYPAL_MAINTENANCE_MSG = 'PayPal desactivado temporalmente. Usa Código de pago (Wallet Nova) o Transferencia Bancaria.';
const PAYPAL_WORKER_URL = 'https://shy-waterfall-828e.jeremymatiasdelrosario.workers.dev';
const PAYPAL_ENV = 'sandbox'; // 'sandbox' para pruebas | 'live' para producción
const PAYPAL_SANDBOX_CLIENT_ID = ''; // Pega aquí tu Client ID de PayPal Sandbox si usas SDK v6
const PAYPAL_LIVE_CLIENT_ID = 'BAAPOI-EEx-anMDcK9PcGG3mpMp3rwSvQawZJBzbLTILkx50k7dcvryc5DFrjtPPaeS792V8zNlqX3Vb88';
const ACTIVE_PAYPAL_CLIENT_ID = PAYPAL_ENV === 'sandbox' ? PAYPAL_SANDBOX_CLIENT_ID : PAYPAL_LIVE_CLIENT_ID;
// Endpoints automáticos apuntando al Worker (si quieres overrides manuales, cámbialos aquí)
const PAYPAL_V6_CLIENT_TOKEN_URL = '';
const PAYPAL_V6_CREATE_ORDER_URL = PAYPAL_WORKER_URL ? `${PAYPAL_WORKER_URL}/create-order` : '';
const PAYPAL_V6_CAPTURE_ORDER_URL = PAYPAL_WORKER_URL ? `${PAYPAL_WORKER_URL}/capture-order` : '';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAAQ4f1wD8W3WOoZANRO5KvOJW2gfP_wwE',
  authDomain: 'bancomovil-421ff.firebaseapp.com',
  projectId: 'bancomovil-421ff',
  storageBucket: 'bancomovil-421ff.firebasestorage.app',
  messagingSenderId: '280973267975',
  appId: '1:280973267975:web:e900962c3c1144bee346a2',
  measurementId: 'G-7VEGD2F3R9'
};

const firebaseDb = (() => {
  if (!window.firebase) return null;
  const app = window.firebase.apps.length
    ? window.firebase.app()
    : window.firebase.initializeApp(FIREBASE_CONFIG);
  return app.firestore();
})();

const WALLET_COLLECTION = 'payment_codes';
const VERIFIED_LOCAL_KEY = 'mitadpay_verified_codes_v1';
const RECEIPTS_LOCAL_KEY = 'mitadpay_transfer_receipts_v1';
const SOUND_PREF_KEY = 'mitadpay_sound_enabled_v1';

// ── EFECTOS DE SONIDO (Web Audio API) ─────────────────────────────────────────
let soundEnabled = (() => {
  try {
    const v = localStorage.getItem(SOUND_PREF_KEY);
    return v === null ? true : v === 'true';
  } catch {
    return true;
  }
})();

let audioCtx = null;

function getAudioContext() {
  if (!soundEnabled) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration = 0.12, type = 'sine', delay = 0, gainPeak = 0.12, endFreq = null) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playSfx(name) {
  if (!soundEnabled) return;
  switch (name) {
    case 'open':
      playTone(440, 0.09, 'triangle', 0, 0.1, 660);
      break;
    case 'close':
      playTone(540, 0.09, 'triangle', 0, 0.09, 310);
      break;
    case 'order_created':
      playTone(523.25, 0.11, 'triangle', 0, 0.12);
      playTone(659.25, 0.11, 'triangle', 0.09, 0.12);
      playTone(783.99, 0.18, 'sine', 0.18, 0.14);
      break;
    case 'order_pending':
      playTone(587.33, 0.13, 'sine', 0, 0.11);
      playTone(523.25, 0.16, 'sine', 0.14, 0.1);
      break;
    case 'order_accepted':
      playTone(587.33, 0.1, 'triangle', 0, 0.12);
      playTone(783.99, 0.12, 'triangle', 0.09, 0.13);
      playTone(1046.5, 0.24, 'sine', 0.19, 0.15);
      break;
    case 'order_rejected':
      playTone(330, 0.15, 'sawtooth', 0, 0.09, 260);
      playTone(220, 0.24, 'sawtooth', 0.14, 0.1, 155);
      break;
    default:
      break;
  }
}

function openOverlay(el) {
  if (!el) return;
  el.classList.add('open');
  playSfx('open');
}

function closeOverlay(el) {
  if (!el) return;
  el.classList.remove('open');
  playSfx('close');
}

function toggleSound(forceState) {
  soundEnabled = typeof forceState === 'boolean' ? forceState : !soundEnabled;
  try { localStorage.setItem(SOUND_PREF_KEY, String(soundEnabled)); } catch {}
  showToast(soundEnabled ? 'Sonidos activados' : 'Sonidos silenciados');
  if (soundEnabled) playSfx('open');
}
window.toggleMitadPaySound = toggleSound;

['pointerdown', 'keydown'].forEach((evt) => {
  document.addEventListener(evt, () => { getAudioContext(); }, { passive: true });
});

const BANK_OPTIONS = [
  {
    id: 'guayaquil',
    name: 'BANCO GUAYAQUIL',
    available: true,
    statusLabel: 'DISPONIBLE',
    statusClass: 'bank-status-ok',
    accountNumber: '0061185776',
    accountHolder: 'JEREMY DEL ROSARIO',
    accountType: 'AHORRO'
  },
  {
    id: 'pichincha',
    name: 'BANCO PICHINCHA',
    available: false,
    statusLabel: 'NO DISPONIBLE',
    statusClass: 'bank-status-off'
  },
  {
    id: 'produbanco',
    name: 'BANCO PRODUBANCO',
    available: false,
    statusLabel: 'EN MANTENIMIENTO',
    statusClass: 'bank-status-maint'
  }
];

const FF_API_BASE = 'https://auraffxserverinfocheckerapi.onrender.com';
const MLBB_WORKER_URL = ['https:/', 'mlbb-api.gdpshubip.workers.dev'].join('/');
const ROBLOX_PROXY_URL = 'https://blue-limit-5041.jeremymatiasdelrosario.workers.dev';
const RECENT_IDS_KEY = 'mitadpay_recent_ids_v1';
const MY_ORDERS_KEY = 'mitadpay_my_orders_v1';

const CATALOG = [
  { id: 'ff', category: 'videojuegos', name: 'Free Fire', sigil: 'FF', icon: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSBH6_uCj2zWoOhazPdqKQK3ZJFmiDskSD920nnSz8Y4Q&s=10', accent: '#f97316', available: true, desc: 'Diamantes, tokens evolutivos y cajas EVO al UID.', inputLabel: 'ID de jugador', inputPlaceholder: 'Ej. 1234567890', verifyType: 'ff', plans: [{ name: '100 + 10 diamantes', price: 1.00, group: 'Diamantes', available: true, paypalUrl: '' }, { name: '310 + 31 diamantes', price: 3.00, group: 'Diamantes', available: true, paypalUrl: '' }, { name: '520 + 52 diamantes', price: 5.00, group: 'Diamantes', available: true, paypalUrl: '' }, { name: '1060 + 106 diamantes', price: 10.00, group: 'Diamantes', available: true, paypalUrl: '' }], customPlans: [] },
  { id: 'ml', category: 'videojuegos', name: 'Mobile Legends', sigil: 'ML', icon: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSPwhpKn9LtvzhIrZdEKxsDA84R_kzKYo8ONF2k8G0awQ&s=10', accent: '#3b82f6', available: true, desc: 'Recarga con ID de usuario y zona.', inputLabel: 'ID y zona', inputPlaceholder: 'Ej. 1594820057', verifyType: 'ml', plans: [{ name: '86 diamantes', price: 1.50, group: 'Diamantes', available: true, paypalUrl: '' }, { name: '172 diamantes', price: 3.00, group: 'Diamantes', available: true, paypalUrl: '' }, { name: '257 diamantes', price: 4.50, group: 'Diamantes', available: true, paypalUrl: '' }, { name: '514 diamantes', price: 8.50, group: 'Diamantes', available: true, paypalUrl: '' }], customPlans: [] },
  { id: 'roblox', category: 'videojuegos', name: 'Roblox', sigil: 'RBX', icon: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSqiRZSrarQ7sk2G9gw5Ubbxmk1PW-h82PW2QaWclc0tQ&s=10', accent: '#94a3b8', available: true, desc: 'Códigos digitales de Robux por User ID.', inputLabel: 'User ID de Roblox', inputPlaceholder: 'Ej. 156', verifyType: 'roblox', plans: [{ name: '400 Robux', price: 5.00, group: 'Robux', available: true, paypalUrl: '' }, { name: '800 Robux', price: 10.00, group: 'Robux', available: true, paypalUrl: '' }, { name: '1700 Robux', price: 20.00, group: 'Robux', available: true, paypalUrl: '' }, { name: '4500 Robux', price: 50.00, group: 'Robux', available: true, paypalUrl: '' }], customPlans: [] },
  { id: 'bloodstrike', category: 'videojuegos', name: 'Blood Strike', sigil: 'BS', icon: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR_QdVa1IEAWtWWKVLtcb8pyb6e0WMTE3wmBc6enw5pXA&s=10', accent: '#ef4444', available: true, desc: 'Gold directo a la cuenta (validación manual).', inputLabel: 'ID de jugador', inputPlaceholder: 'Ej. 276785058198', verifyType: 'bloodstrike', plans: [{ name: '100 + 5 Gold', price: 1.00, group: 'Gold', available: true, paypalUrl: '' }, { name: '300 + 20 Gold', price: 3.00, group: 'Gold', available: true, paypalUrl: '' }, { name: '500 + 40 Gold', price: 5.00, group: 'Gold', available: true, paypalUrl: '' }, { name: '1000 + 100 Gold', price: 10.00, group: 'Gold', available: true, paypalUrl: '' }], customPlans: [] },
  { id: 'pubg', category: 'videojuegos', name: 'PUBG Mobile', sigil: 'UC', icon: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTJQfTjArftVW0HEIEyKcOIXVDTP4BLAIlHMTZhWf7chw&s=10', accent: '#eab308', available: true, desc: 'Paquetes de UC por UID.', inputLabel: 'ID de jugador', inputPlaceholder: 'Ej. 5123456789', verifyType: 'pubg', plans: [{ name: '60 UC', price: 1.00, group: 'UC', available: true, paypalUrl: '' }, { name: '325 UC', price: 5.00, group: 'UC', available: true, paypalUrl: '' }, { name: '660 UC', price: 10.00, group: 'UC', available: true, paypalUrl: '' }, { name: '1800 UC', price: 25.00, group: 'UC', available: true, paypalUrl: '' }], customPlans: [] },
  { id: 'netflix', category: 'streaming', name: 'Netflix', sigil: 'NFX', accent: '#ef4444', available: true, desc: 'Perfil o cuenta mensual HD/4K.', inputLabel: 'Correo o WhatsApp', inputPlaceholder: 'correo@ejemplo.com', plans: [{ name: '1 pantalla · 30 días', price: 5.00, group: 'Pantalla', available: true, paypalUrl: '' }, { name: '2 pantallas · 30 días', price: 8.00, group: 'Pantalla', available: true, paypalUrl: '' }, { name: '3 pantallas · 30 días', price: 12.00, group: 'Pantalla', available: true, paypalUrl: '' }, { name: 'Cuenta completa', price: 14.00, group: 'Cuenta', available: false, paypalUrl: '' }], customPlans: [] },
  { id: 'crunchyroll', category: 'streaming', name: 'Crunchyroll', sigil: 'CR', accent: '#f97316', available: true, desc: 'Mega Fan sin anuncios.', inputLabel: 'Correo o WhatsApp', inputPlaceholder: 'correo@ejemplo.com', plans: [{ name: 'Perfil · 30 días', price: 2.50, group: 'Pantalla', available: true, paypalUrl: '' }, { name: 'Completa · 30 días', price: 5.50, group: 'Cuenta', available: true, paypalUrl: '' }], customPlans: [] },
  { id: 'disney', category: 'streaming', name: 'Disney+', sigil: 'D+', accent: '#60a5fa', available: true, desc: 'Series, cine y deportes.', inputLabel: 'Correo o WhatsApp', inputPlaceholder: 'correo@ejemplo.com', plans: [{ name: '1 pantalla · 30 días', price: 3.50, group: 'Pantalla', available: true, paypalUrl: '' }, { name: 'Cuenta completa', price: 9.50, group: 'Cuenta', available: true, paypalUrl: '' }], customPlans: [] },
  { id: 'prime', category: 'streaming', name: 'Prime Video', sigil: 'PV', accent: '#38bdf8', available: true, desc: 'Catálogo mensual.', inputLabel: 'Correo o WhatsApp', inputPlaceholder: 'correo@ejemplo.com', plans: [{ name: '1 pantalla · 30 días', price: 3.00, group: 'Pantalla', available: true, paypalUrl: '' }, { name: 'Cuenta completa', price: 6.50, group: 'Cuenta', available: true, paypalUrl: '' }], customPlans: [] },
  { id: 'claro', category: 'recargas', name: 'Claro', sigil: 'CLR', accent: '#ef4444', available: true, isCarrier: true, inputLabel: 'Línea Claro (10 dígitos)', inputPlaceholder: '0991234567', saldoPlans: [{ name: 'Saldo $1', price: 1.10, available: true, paypalUrl: '' }, { name: 'Saldo $3', price: 3.10, available: true, paypalUrl: '' }, { name: 'Saldo $5', price: 5.10, available: true, paypalUrl: '' }, { name: 'Saldo $10', price: 10.15, available: true, paypalUrl: '' }], paquetePlans: [{ name: 'Paquete 1 Gigas (1d)', price: 1.15, available: true, paypalUrl: '' }, { name: 'Paquete Redes Ilimitadas (1d)', price: 1.60, available: true, paypalUrl: '' }, { name: 'Paquete Gigas Ilimitados (4h)', price: 2.10, available: true, paypalUrl: '' }, { name: 'Paquete 5 Gigas (3d)', price: 2.60, available: true, paypalUrl: '' }, { name: 'Paquete Redes Ilimitadas (3d)', price: 3.10, available: true, paypalUrl: '' }, { name: 'Paquete 9 Gigas (7d)', price: 3.60, available: true, paypalUrl: '' }, { name: 'Paquete 10 Gigas (10d)', price: 4.10, available: true, paypalUrl: '' }, { name: 'Paquete 8 Gigas (15d)', price: 5.25, available: true, paypalUrl: '' }, { name: 'Paquete 10 Gigas (15d)', price: 5.65, available: true, paypalUrl: '' }, { name: 'Paquete 12 Gigas (25d)', price: 8.15, available: true, paypalUrl: '' }, { name: 'Paquete 16 Gigas (30d)', price: 10.65, available: true, paypalUrl: '' }, { name: 'Paquete 19 Gigas (30d)', price: 12.70, available: true, paypalUrl: '' }, { name: 'Paquete 22 Gigas (30d)', price: 15.70, available: true, paypalUrl: '' }, { name: 'Paquete 27 Gigas (30d)', price: 20.70, available: true, paypalUrl: '' }], customPlans: [] },
  { id: 'tigo', category: 'recargas', name: 'Tigo', sigil: 'TGO', accent: '#60a5fa', available: true, isCarrier: true, inputLabel: 'Línea Tigo (10 dígitos)', inputPlaceholder: '0981234567', saldoPlans: [{ name: 'Saldo $1', price: 1.10, available: true, paypalUrl: '' }, { name: 'Saldo $3', price: 3.10, available: true, paypalUrl: '' }, { name: 'Saldo $5', price: 5.10, available: true, paypalUrl: '' }, { name: 'Saldo $10', price: 10.15, available: true, paypalUrl: '' }], paquetePlans: [{ name: 'Paquete $1 (3d)', price: 1.10, available: true, paypalUrl: '' }, { name: 'Paquete $3 (7d)', price: 3.10, available: true, paypalUrl: '' }, { name: 'Paquete $5 (15d)', price: 5.10, available: true, paypalUrl: '' }, { name: 'Paquete $10 (30d)', price: 10.15, available: true, paypalUrl: '' }], customPlans: [] },
  { id: 'cnt', category: 'recargas', name: 'CNT', sigil: 'CNT', accent: '#38bdf8', available: true, isCarrier: true, inputLabel: 'Línea CNT (10 dígitos)', inputPlaceholder: '0961234567', saldoPlans: [{ name: 'Saldo $1', price: 1.10, available: true, paypalUrl: '' }, { name: 'Saldo $3', price: 3.10, available: true, paypalUrl: '' }, { name: 'Saldo $5', price: 5.10, available: true, paypalUrl: '' }, { name: 'Saldo $10', price: 10.15, available: true, paypalUrl: '' }], paquetePlans: [{ name: 'Paquete 1 GB (1d)', price: 1.10, available: true, paypalUrl: '' }, { name: 'Paquete 2 GB (3d)', price: 2.10, available: true, paypalUrl: '' }, { name: 'Paquete 4 GB (7d)', price: 3.10, available: true, paypalUrl: '' }, { name: 'Paquete 5 GB (30d)', price: 5.10, available: true, paypalUrl: '' }, { name: 'Paquete 7 GB (30d)', price: 6.15, available: true, paypalUrl: '' }, { name: 'Paquete 15 GB (30d)', price: 10.15, available: true, paypalUrl: '' }, { name: 'Paquete 20 GB (30d)', price: 15.20, available: true, paypalUrl: '' }, { name: 'Paquete 25 GB (30d)', price: 20.20, available: true, paypalUrl: '' }], customPlans: [] }
];

const CATEGORY_LABELS = { videojuegos: 'Videojuegos', streaming: 'TV / Suscripción', recargas: 'Saldo o paquete' };

let cart = [];
let currentFilter = 'all';
let searchQuery = '';
let activeProduct = null;
let selectedPlan = null;
let carrierMode = 'saldo';
let authMode = 'login';
let currentUser = null;
let currentProfile = null;
let profileSyncBlocked = false;
let verifiedNickname = null;
let verifiedPlayerInfo = null;
let verifyTimer = null;
let modalDraftAccount = '';
let modalDraftZone = '';
let modalPayMethod = 'Código de pago';
let currentPaymentCode = '';
let myOrders = [];
let paypalV6Session = null;
const lastSeenOrderStatus = new Map();

// ── DESCUENTOS POR SECCIÓN (SUPABASE: promo_codes) ───────────────────────────
let promoCodesBySection = new Map();
let appliedPromo = null;

let bankFlow = {
  items: [],
  subtotal: 0,
  discountUsd: 0,
  promoCode: null,
  total: 0,
  selectedBank: null,
  fullName: '',
  cedula: '',
  orderCode: '',
  receiptDataUrl: '',
  receiptUrl: '',
  step: 'bank'
};

const catalogContainer = document.getElementById('catalogContainer');
const searchInput = document.getElementById('searchInput');
const productModal = document.getElementById('productModal');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const bankTransferModal = document.getElementById('bankTransferModal');
const bankStepKicker = document.getElementById('bankStepKicker');
const bankModalTitle = document.getElementById('bankModalTitle');
const bankTransferBody = document.getElementById('bankTransferBody');
const notifStack = document.getElementById('notifStack');
const cartDrawer = document.getElementById('cartDrawer');
const cartItemsEl = document.getElementById('cartItems');
const cartCountEl = document.getElementById('cartCount');
const cartTotalEl = document.getElementById('cartTotal');
const toastEl = document.getElementById('toast');
const paymentsModal = document.getElementById('paymentsModal');
const paymentsListEl = document.getElementById('paymentsList');
const paymentsCountEl = document.getElementById('paymentsCount');
const realtimeStatusEl = document.getElementById('realtimeStatus');
const paymentMethodSelect = document.getElementById('paymentMethod');
const cartPayCodeBox = document.getElementById('cartPayCodeBox');
const generatedPayCodeEl = document.getElementById('generatedPayCode');
const generateCodeBtn = document.getElementById('generateCodeBtn');
const copyCodeBtn = document.getElementById('copyCodeBtn');
const paypalCardContainer = document.getElementById('paypalCardContainer');
const checkoutBtn = document.getElementById('checkoutBtn');

const promoCodeInput = document.getElementById('promoCodeInput');
const applyPromoBtn = document.getElementById('applyPromoBtn');
const clearPromoBtn = document.getElementById('clearPromoBtn');
const promoFeedbackEl = document.getElementById('promoFeedback');

const openAuthBtn = document.getElementById('openAuthBtn');
const heroAuthBtn = document.getElementById('heroAuthBtn');
const authBtnLabel = document.getElementById('authBtnLabel');
const authModal = document.getElementById('authModal');
const authModalTitle = document.getElementById('authModalTitle');
const tabLoginBtn = document.getElementById('tabLoginBtn');
const tabRegisterBtn = document.getElementById('tabRegisterBtn');
const nameGroup = document.getElementById('nameGroup');
const phoneGroup = document.getElementById('phoneGroup');
const authForm = document.getElementById('authForm');
const authSubmitBtn = document.getElementById('authSubmitBtn');

const accountBanner = document.getElementById('accountBanner');
const bannerName = document.getElementById('bannerName');
const bannerEmail = document.getElementById('bannerEmail');
const bannerPhone = document.getElementById('bannerPhone');
const openProfileBtn = document.getElementById('openProfileBtn');
const logoutBtn = document.getElementById('logoutBtn');

const profileModal = document.getElementById('profileModal');
const profileForm = document.getElementById('profileForm');
const profileIdEl = document.getElementById('profileId');
const profileEmailEl = document.getElementById('profileEmail');
const profilePhoneDisplayEl = document.getElementById('profilePhoneDisplay');
const profileNameInput = document.getElementById('profileNameInput');
const profileUsernameInput = document.getElementById('profileUsernameInput');
const profilePhoneInput = document.getElementById('profilePhoneInput');
const profileBioInput = document.getElementById('profileBioInput');
const profileColorInput = document.getElementById('profileColorInput');

const heroSpotlight = document.getElementById('heroSpotlight');
heroSpotlight?.addEventListener('pointermove', (e) => {
  const rect = heroSpotlight.getBoundingClientRect();
  heroSpotlight.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  heroSpotlight.style.setProperty('--my', `${e.clientY - rect.top}px`);
});

document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
    e.preventDefault();
    searchInput.focus();
  }
});

const cardObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        cardObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeHttpUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  try {
    const u = new URL(val);
    return (u.protocol === 'https:' || u.protocol === 'http:') ? u.toString() : '';
  } catch {
    return '';
  }
}

function normalizeStatus(st) {
  const s = (st || 'pendiente').toLowerCase();
  if (s === 'pagado' || s === 'aprobado' || s === 'aceptado' || s === 'confirmada' || s === 'confirmado') return 'pagado';
  if (s === 'rechazado') return 'rechazado';
  return 'pendiente';
}

function pushNotification(title, body, status = 'pendiente', soundKey = null) {
  if (!notifStack) return;
  const st = normalizeStatus(status);
  const badgeText = st === 'pagado' ? 'ACEPTADO' : st === 'rechazado' ? 'RECHAZADO' : 'PENDIENTE';
  const resolvedSound = soundKey || (st === 'pagado' ? 'order_accepted' : st === 'rechazado' ? 'order_rejected' : 'order_pending');
  playSfx(resolvedSound);

  const card = document.createElement('div');
  card.className = `notif-card is-${st}`;
  card.innerHTML = `
    <div class="notif-head">
      <strong class="notif-title">${escapeHtml(title)}</strong>
      <span class="st-badge st-${st}">${badgeText}</span>
    </div>
    <p class="notif-body">${escapeHtml(body)}</p>
  `;
  notifStack.prepend(card);
  setTimeout(() => card.remove(), 7000);
}

function formatPromoBadge(promo) {
  if (!promo) return '';
  const val = promo.discount_type === 'percent'
    ? `${Number(promo.discount_value)}%`
    : `$${Number(promo.discount_value).toFixed(2)}`;
  return `${promo.code} · -${val}`;
}

function getSectionPromos(productId) {
  const secKey = String(productId || '').toLowerCase();
  const specific = promoCodesBySection.get(secKey) || [];
  const global = promoCodesBySection.get('global') || [];
  return [...specific, ...global];
}

async function loadPromoCodesFromSupabase() {
  try {
    const { data, error } = await supabaseClient
      .from('promo_codes')
      .select('*')
      .eq('active', true);
    if (error || !Array.isArray(data)) return;

    promoCodesBySection = new Map();
    data.forEach((row) => {
      if (row.max_uses !== null && row.max_uses !== undefined && Number(row.uses_count || 0) >= Number(row.max_uses)) {
        return;
      }
      const key = String(row.section_id || 'GLOBAL').toLowerCase();
      if (!promoCodesBySection.has(key)) promoCodesBySection.set(key, []);
      promoCodesBySection.get(key).push(row);
    });

    renderCatalog();
    if (activeProduct && productModal.classList.contains('open')) renderModalContent();
    if (appliedPromo) {
      const stillActive = data.find((r) => String(r.code || '').toUpperCase() === String(appliedPromo.code || '').toUpperCase());
      if (!stillActive) {
        appliedPromo = null;
        clearPromoBtn?.classList.add('hidden');
        if (promoFeedbackEl) {
          promoFeedbackEl.style.color = '#fbbf24';
          promoFeedbackEl.textContent = 'El código anterior ya no está activo.';
        }
        updateCartUI();
      }
    }
  } catch {}
}

function computeCartPricing(items, promo) {
  const subtotal = Number(items.reduce((s, i) => s + Number(i.price || 0), 0).toFixed(2));
  if (!promo || !items.length) {
    return { subtotal, discountUsd: 0, total: subtotal, eligible: false, promoCode: null };
  }

  const sec = String(promo.section_id || 'GLOBAL').toLowerCase();
  const eligibleSubtotal = sec === 'global'
    ? subtotal
    : Number(
        items
          .filter((i) => String(i.productId || '').toLowerCase() === sec)
          .reduce((s, i) => s + Number(i.price || 0), 0)
          .toFixed(2)
      );

  if (eligibleSubtotal <= 0) {
    return { subtotal, discountUsd: 0, total: subtotal, eligible: false, promoCode: null };
  }

  let discountUsd = 0;
  if (promo.discount_type === 'percent') {
    discountUsd = eligibleSubtotal * (Number(promo.discount_value) / 100);
  } else {
    discountUsd = Number(promo.discount_value);
  }

  discountUsd = Math.min(eligibleSubtotal, Math.max(0, Number(discountUsd.toFixed(2))));
  const total = Math.max(0, Number((subtotal - discountUsd).toFixed(2)));
  return { subtotal, discountUsd, total, eligible: true, promoCode: promo.code };
}

async function applyPromoCode(overrideCode = '') {
  const code = String(overrideCode || promoCodeInput?.value || '').trim().toUpperCase();
  if (!cart.length) return showToast('Agrega un producto primero');
  if (!code) return showToast('Escribe un código de descuento');

  if (promoCodeInput && promoCodeInput.value.toUpperCase() !== code) {
    promoCodeInput.value = code;
  }

  const { data, error } = await supabaseClient
    .from('promo_codes')
    .select('*')
    .eq('code', code)
    .eq('active', true)
    .maybeSingle();

  if (error || !data) {
    appliedPromo = null;
    clearPromoBtn?.classList.add('hidden');
    if (promoFeedbackEl) {
      promoFeedbackEl.style.color = 'var(--danger)';
      promoFeedbackEl.textContent = 'Código no válido o inactivo.';
    }
    playSfx('order_rejected');
    updateCartUI();
    return;
  }

  if (data.max_uses !== null && data.max_uses !== undefined && Number(data.uses_count || 0) >= Number(data.max_uses)) {
    appliedPromo = null;
    clearPromoBtn?.classList.add('hidden');
    if (promoFeedbackEl) {
      promoFeedbackEl.style.color = 'var(--danger)';
      promoFeedbackEl.textContent = 'Este código ya alcanzó su límite de usos.';
    }
    playSfx('order_rejected');
    updateCartUI();
    return;
  }

  const sec = String(data.section_id || 'GLOBAL').toLowerCase();
  const matchesSection = sec === 'global' || cart.some((i) => String(i.productId || '').toLowerCase() === sec);
  if (!matchesSection) {
    appliedPromo = null;
    clearPromoBtn?.classList.add('hidden');
    if (promoFeedbackEl) {
      promoFeedbackEl.style.color = '#fbbf24';
      promoFeedbackEl.textContent = `Este código solo aplica a la sección ${String(data.section_id || '').toUpperCase()}.`;
    }
    playSfx('order_rejected');
    updateCartUI();
    return;
  }

  appliedPromo = data;
  clearPromoBtn?.classList.remove('hidden');
  if (promoFeedbackEl) {
    promoFeedbackEl.style.color = 'var(--signal)';
    promoFeedbackEl.textContent = `Aplicado ${formatPromoBadge(data)} en ${String(data.section_id || 'GLOBAL').toUpperCase()}.`;
  }
  playSfx('open');
  showToast(`Descuento ${formatPromoBadge(data)} aplicado`);
  updateCartUI();
}

function clearPromoCode() {
  appliedPromo = null;
  if (promoCodeInput) promoCodeInput.value = '';
  clearPromoBtn?.classList.add('hidden');
  if (promoFeedbackEl) promoFeedbackEl.textContent = '';
  playSfx('close');
  updateCartUI();
}

applyPromoBtn?.addEventListener('click', () => applyPromoCode());
clearPromoBtn?.addEventListener('click', clearPromoCode);
promoCodeInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    applyPromoCode();
  }
});

async function consumePromoUsage(promo) {
  if (!promo?.id) return;
  try {
    const nextUses = Number(promo.uses_count || 0) + 1;
    await supabaseClient
      .from('promo_codes')
      .update({ uses_count: nextUses, updated_at: new Date().toISOString() })
      .eq('id', promo.id);
  } catch {}
}

function enforcePayPalDisabledInUI() {
  if (PAYPAL_ENABLED || !paymentMethodSelect) return;
  [...paymentMethodSelect.options].forEach((opt) => {
    const isPaypalOpt = /paypal|tarjeta/i.test(opt.value);
    opt.disabled = isPaypalOpt;
    if (isPaypalOpt && paymentMethodSelect.value === opt.value) {
      paymentMethodSelect.value = 'Código de pago';
    }
  });
  syncCartPayCodeBox();
}

function getLocalReceiptsMap() {
  try { return JSON.parse(localStorage.getItem(RECEIPTS_LOCAL_KEY) || '{}'); } catch { return {}; }
}

function saveLocalReceipt(orderCode, dataUrl) {
  try {
    const map = getLocalReceiptsMap();
    map[orderCode] = dataUrl;
    localStorage.setItem(RECEIPTS_LOCAL_KEY, JSON.stringify(map));
  } catch {}
}

async function uploadReceiptToCloudinary(file, orderCode) {
  if (!file || !CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) return '';
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', 'mitadpay/transferencias');
  if (orderCode) formData.append('public_id', `${orderCode}-${Date.now()}`);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/image/upload`;
  const res = await fetch(endpoint, { method: 'POST', body: formData });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Cloudinary ${res.status}: ${txt || 'Error al subir imagen'}`);
  }
  const data = await res.json();
  return data.secure_url || data.url || '';
}

function generatePaymentCode7() {
  const use7 = Math.random() > 0.35;
  if (use7) return String(Math.floor(1000000 + Math.random() * 9000000));
  return String(Math.floor(100000 + Math.random() * 900000));
}

function getLocalVerifiedMap() {
  try { return JSON.parse(localStorage.getItem(VERIFIED_LOCAL_KEY) || '{}'); } catch { return {}; }
}

function setLocalVerified(orderCode, payCode) {
  try {
    const map = getLocalVerifiedMap();
    map[orderCode] = { payCode, verifiedAt: new Date().toISOString() };
    localStorage.setItem(VERIFIED_LOCAL_KEY, JSON.stringify(map));
  } catch {}
}

async function capturePayPalOrderViaWorker(orderId) {
  if (!PAYPAL_ENABLED) {
    return { verified: false, status: 'DISABLED', error: PAYPAL_MAINTENANCE_MSG };
  }
  if (!PAYPAL_WORKER_URL) {
    return { verified: false, status: 'NO_WORKER', error: 'Falta PAYPAL_WORKER_URL' };
  }
  const res = await fetch(`${PAYPAL_WORKER_URL}/capture-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: String(orderId || '').trim() })
  });
  return res.json();
}

async function insertOrderWithRetry(basePayload, fallbackPayload) {
  let code = basePayload.order_code;
  let { error } = await supabaseClient.from('orders').insert(basePayload);

  if (error && (error.code === '23505' || /duplicate key|unique constraint/i.test(error.message))) {
    code = `${basePayload.order_code}-${Math.floor(10 + Math.random() * 89)}`;
    const retry = await supabaseClient.from('orders').insert({ ...basePayload, order_code: code });
    error = retry.error;
  }

  if (error && fallbackPayload) {
    const fb = await supabaseClient.from('orders').insert({ ...fallbackPayload, order_code: code });
    error = fb.error;
  }

  return { error, orderCode: code };
}

async function renderPayPalCardButton() {
  if (!paypalCardContainer) return;
  if (!PAYPAL_ENABLED) {
    paypalCardContainer.classList.add('hidden');
    paypalCardContainer.innerHTML = '';
    checkoutBtn?.classList.remove('hidden');
    return;
  }

  const isCard = /paypal|tarjeta/i.test(String(paymentMethodSelect?.value || ''));
  paypalCardContainer.classList.toggle('hidden', !isCard || !cart.length);
  checkoutBtn?.classList.toggle('hidden', Boolean(isCard && cart.length));

  if (!isCard || !cart.length) {
    paypalCardContainer.innerHTML = '';
    return;
  }

  const pricing = computeCartPricing(cart, appliedPromo);
  const total = pricing.total;
  const itemsSnapshot = [...cart];
  const orderCode = 'EC-' + Math.floor(100000 + Math.random() * 900000);
  const directLinks = itemsSnapshot
    .map((it) => ({ label: `${it.productName} · ${it.planName}`, url: sanitizeHttpUrl(it.paypalUrl) }))
    .filter((x) => x.url);

  const renderStaticFallback = (reason) => {
    const linksHtml = directLinks.length
      ? `<div style="display:flex;flex-direction:column;gap:0.35rem;margin-bottom:0.2rem;">
          ${directLinks.map((lnk) => `<a class="btn-solid" style="text-align:center;padding:0.5rem 0.75rem;font-size:0.82rem;" href="${escapeHtml(lnk.url)}" target="_blank" rel="noopener noreferrer">Pagar con PayPal · ${escapeHtml(lnk.label)} ↗</a>`).join('')}
        </div>`
      : '';

    const sandboxTestBtn = PAYPAL_ENV === 'sandbox'
      ? `<button type="button" class="btn-solid" id="sandboxSimOrderBtn" style="padding:0.45rem 0.7rem;font-size:0.78rem;">Simular pago Sandbox (pendiente)</button>`
      : '';

    paypalCardContainer.innerHTML = `
      <div style="font-size:0.78rem;color:#fbbf24;display:flex;flex-direction:column;gap:0.45rem;background:var(--panel);border:1px solid var(--line);padding:0.65rem;border-radius:8px;">
        ${linksHtml}
        <span>${escapeHtml(reason)}</span>
        <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
          ${sandboxTestBtn}
          <button type="button" class="btn-flat" id="fallbackCardOrderBtn">Registrar tarjeta (pendiente)</button>
          <button type="button" class="btn-flat" id="useTransferFallbackBtn">Transferencia Bancaria</button>
          <button type="button" class="btn-flat" id="useCodeFallbackBtn">Código Wallet Nova</button>
        </div>
      </div>
    `;

    const registerPendingOrder = async (noteText, toastText) => {
      const { error, orderCode: savedCode } = await insertOrderWithRetry({
        order_code: orderCode,
        user_id: currentUser?.id ?? null,
        payment_method: 'Tarjeta (PayPal)',
        payment_verified: false,
        total_usd: total,
        promo_code: pricing.eligible ? pricing.promoCode : null,
        discount_usd: pricing.discountUsd,
        status: 'pendiente',
        admin_note: noteText,
        items: itemsSnapshot
      });
      if (error) return alert('Error en Supabase: ' + error.message);

      if (pricing.eligible) await consumePromoUsage(appliedPromo);
      saveOrderCode(savedCode);
      lastSeenOrderStatus.set(savedCode, 'pendiente');
      cart = [];
      clearPromoCode();
      updateCartUI();
      cartDrawer.classList.remove('open');
      pushNotification('Pedido creado', `Código ${savedCode} · Total $${total.toFixed(2)}`, 'pendiente', 'order_created');
      await loadMyOrders(savedCode);
      openOverlay(paymentsModal);
      showToast(toastText || `Pedido ${savedCode} registrado`);
    };

    document.getElementById('sandboxSimOrderBtn')?.addEventListener('click', () =>
      registerPendingOrder(
        'SANDBOX · Pedido de prueba creado. Verifica con tu ID de orden en Pagos.',
        `Sandbox ${orderCode} creado · Verifica en Pagos`
      )
    );

    document.getElementById('fallbackCardOrderBtn')?.addEventListener('click', () =>
      registerPendingOrder(
        directLinks.length ? `URL PayPal: ${directLinks[0].url}` : 'Pendiente de confirmación de tarjeta',
        `Pedido ${orderCode} registrado`
      )
    );

    document.getElementById('useTransferFallbackBtn')?.addEventListener('click', () => {
      paymentMethodSelect.value = 'Transferencia Bancaria';
      syncCartPayCodeBox();
    });

    document.getElementById('useCodeFallbackBtn')?.addEventListener('click', () => {
      paymentMethodSelect.value = 'Código de pago';
      syncCartPayCodeBox();
    });
  };

  if (directLinks.length && !PAYPAL_V6_CREATE_ORDER_URL) {
    renderStaticFallback('Enlace de PayPal configurado por plan. Abre el botón de arriba o registra el pedido.');
    return;
  }

  if (!ACTIVE_PAYPAL_CLIENT_ID || !window.paypal?.createInstance) {
    renderStaticFallback(
      PAYPAL_ENV === 'sandbox'
        ? 'Worker listo. Configura PAYPAL_SANDBOX_CLIENT_ID para mostrar el botón SDK v6 o usa el respaldo.'
        : 'PayPal SDK v6 requiere Client ID activo para mostrar el botón.'
    );
    return;
  }

  try {
    let instanceConfig = {
      clientId: ACTIVE_PAYPAL_CLIENT_ID,
      components: ['paypal-payments'],
      pageType: 'checkout'
    };

    if (PAYPAL_V6_CLIENT_TOKEN_URL) {
      const tokRes = await fetch(PAYPAL_V6_CLIENT_TOKEN_URL);
      if (tokRes.ok) {
        const tokData = await tokRes.json();
        if (tokData?.clientToken) {
          instanceConfig = {
            clientToken: tokData.clientToken,
            components: ['paypal-payments'],
            pageType: 'checkout'
          };
        }
      }
    }

    const sdkInstance = await window.paypal.createInstance(instanceConfig);
    const eligible = await sdkInstance.findEligibleMethods({
      currencyCode: 'USD',
      amount: total.toFixed(2)
    });

    if (!eligible?.isEligible?.('paypal')) {
      renderStaticFallback('PayPal v6 no disponible para este monto/origen en el navegador.');
      return;
    }

    paypalCardContainer.innerHTML = `<paypal-button id="paypalV6Btn"></paypal-button>`;
    const v6Btn = document.getElementById('paypalV6Btn');

    paypalV6Session = sdkInstance.createPayPalOneTimePaymentSession({
      onApprove: async (data) => {
        const orderId = data?.orderId || '';
        const cap = orderId ? await capturePayPalOrderViaWorker(orderId) : { verified: false, status: 'MISSING_ORDER_ID' };
        const verified = Boolean(cap?.verified);

        const { error, orderCode: savedCode } = await insertOrderWithRetry({
          order_code: orderCode,
          user_id: currentUser?.id ?? null,
          payment_method: 'Tarjeta (PayPal API v2)',
          payment_code: cap?.captureId || orderId || null,
          payment_verified: verified,
          total_usd: total,
          promo_code: pricing.eligible ? pricing.promoCode : null,
          discount_usd: pricing.discountUsd,
          status: 'pendiente',
          admin_note: verified
            ? `VERIFICADO API v2 · ENVIAR RECARGA · Capture: ${cap.captureId || orderId} · Pagador: ${cap.payerEmail || '-'}`
            : `NO VERIFICADO (${cap?.status || 'FAILED'}) · Orden: ${orderId}`,
          items: itemsSnapshot
        });

        if (error) return alert('Error al registrar en Supabase: ' + error.message);

        if (pricing.eligible) await consumePromoUsage(appliedPromo);
        saveOrderCode(savedCode);
        lastSeenOrderStatus.set(savedCode, 'pendiente');
        cart = [];
        clearPromoCode();
        updateCartUI();
        cartDrawer.classList.remove('open');
        pushNotification(
          verified ? 'Verificado · Enviar recarga' : 'Pedido pendiente',
          `Pedido ${savedCode} · Estado PayPal: ${cap?.status || 'FAILED'}`,
          verified ? 'pagado' : 'pendiente',
          verified ? 'order_accepted' : 'order_pending'
        );
        await loadMyOrders(savedCode);
        openOverlay(paymentsModal);
        showToast(verified ? `Verificado · Enviar recarga (${savedCode})` : `Pendiente · ${savedCode}`);
      },
      onCancel: () => { playSfx('close'); showToast('Pago cancelado'); },
      onError: (err) => {
        console.error('PayPal v6 error:', err);
        playSfx('order_rejected');
        renderStaticFallback('No se pudo completar la sesión de PayPal v6.');
      }
    });

    v6Btn?.addEventListener('click', async () => {
      if (!PAYPAL_V6_CREATE_ORDER_URL) {
        renderStaticFallback('Configura PAYPAL_WORKER_URL para crear órdenes.');
        return;
      }
      const description = itemsSnapshot.map((it) => `${it.productName} (${it.planName})`).join(', ');
      const orderPromise = fetch(PAYPAL_V6_CREATE_ORDER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderCode, totalUsd: total, description })
      }).then((r) => r.json());
      await paypalV6Session.start({ presentationMode: 'auto' }, orderPromise);
    });
  } catch (err) {
    console.warn('PayPal v6 init:', err);
    renderStaticFallback('SDK v6 no pudo inicializarse en estático; usa el respaldo.');
  }
}

function syncCartPayCodeBox() {
  const isCodeMethod = paymentMethodSelect.value === 'Código de pago';
  cartPayCodeBox.classList.toggle('hidden', !isCodeMethod);
  if (isCodeMethod && !currentPaymentCode) {
    currentPaymentCode = generatePaymentCode7();
  }
  generatedPayCodeEl.textContent = currentPaymentCode || '—';
  renderPayPalCardButton();
}

paymentMethodSelect?.addEventListener('change', () => {
  if (!PAYPAL_ENABLED && /paypal|tarjeta/i.test(String(paymentMethodSelect.value || ''))) {
    paymentMethodSelect.value = 'Código de pago';
    showToast(PAYPAL_MAINTENANCE_MSG);
  }
  syncCartPayCodeBox();
});
generateCodeBtn?.addEventListener('click', () => {
  currentPaymentCode = generatePaymentCode7();
  generatedPayCodeEl.textContent = currentPaymentCode;
  playSfx('open');
  showToast(`Código generado: ${currentPaymentCode}`);
});
copyCodeBtn?.addEventListener('click', async () => {
  if (!currentPaymentCode) return showToast('Genera un código primero');
  try {
    await navigator.clipboard.writeText(currentPaymentCode);
    playSfx('open');
    showToast('Código copiado');
  } catch {
    showToast(currentPaymentCode);
  }
});

function extractOrderPayCode(order) {
  if (order?.payment_code) return String(order.payment_code).trim();
  const m = String(order?.order_code || '').match(/(\d{6,7})$/);
  return m ? m[1] : '';
}

function isOrderPaymentVerified(order) {
  if (order?.payment_verified === true) return true;
  if (/^VERIFICADO/i.test(String(order?.admin_note || ''))) return true;
  const localMap = getLocalVerifiedMap();
  return Boolean(localMap[order?.order_code]);
}

async function publishPaymentCodeToFirestore(payCode, orderCode, amountUsd, items = []) {
  if (!firebaseDb || !payCode) return;
  const label = Array.isArray(items) && items.length
    ? items.map((it) => `${it.productName} (${it.planName})`).join(', ')
    : 'MitadPay';

  await firebaseDb.collection(WALLET_COLLECTION).doc(String(payCode).toUpperCase()).set({
    code: String(payCode).toUpperCase(),
    orderCode,
    amount: Number(amountUsd),
    merchant: 'MitadPay',
    label,
    used: false,
    paid: false,
    status: 'pending',
    createdAt: Date.now()
  }, { merge: true });
}

async function verifyWalletPaymentCode(code, expectedTotalUsd) {
  if (!firebaseDb) return { ok: false, reason: 'Firebase no está cargado en esta página.' };
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) return { ok: false, reason: 'Código de pago inválido.' };

  try {
    const snap = await firebaseDb.collection(WALLET_COLLECTION).doc(cleanCode).get();
    if (!snap.exists) return { ok: false, reason: `El código ${cleanCode} no existe en Wallet Nova.` };
    const data = snap.data() || {};
    const statusLower = String(data.status || '').toLowerCase();
    const paidFlag =
      data.paid === true ||
      data.used === true ||
      ['paid', 'pagado', 'used', 'verificado', 'completado'].includes(statusLower);

    const amount = Number(data.amount ?? data.total_usd ?? data.monto ?? 0);
    const amountOk = amount <= 0 || Math.abs(amount - Number(expectedTotalUsd)) < 0.02;

    if (!paidFlag) return { ok: false, reason: 'El código aún no ha sido pagado en Wallet Nova.' };
    if (!amountOk) return { ok: false, reason: `Monto distinto: pagado $${amount.toFixed(2)}, esperado $${Number(expectedTotalUsd).toFixed(2)}.` };
    return { ok: true, data };
  } catch (err) {
    return { ok: false, reason: 'Error al consultar Firebase: ' + err.message };
  }
}

async function markOrderVerifiedPendingDelivery(orderCode, payCode) {
  setLocalVerified(orderCode, payCode);
  let { error } = await supabaseClient
    .from('orders')
    .update({
      payment_verified: true,
      payment_code: payCode,
      status: 'pendiente',
      admin_note: `VERIFICADO en Wallet Nova (${payCode}) · Pendiente de enviar recarga`
    })
    .eq('order_code', orderCode);

  if (error) {
    const fb = await supabaseClient
      .from('orders')
      .update({
        status: 'pendiente',
        admin_note: `VERIFICADO en Wallet Nova (${payCode}) · Pendiente de enviar recarga`
      })
      .eq('order_code', orderCode);
    error = fb.error;
  }
  if (error) throw error;
}

function getSavedOrderCodes() {
  try {
    const arr = JSON.parse(localStorage.getItem(MY_ORDERS_KEY) || '[]');
    return Array.isArray(arr) ? arr.slice(0, 25) : [];
  } catch {
    return [];
  }
}

function saveOrderCode(code) {
  if (!code) return;
  try {
    const next = [code, ...getSavedOrderCodes().filter((c) => c !== code)].slice(0, 25);
    localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(next));
  } catch {}
}

function getRecentIds(productId) {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_IDS_KEY) || '{}');
    return Array.isArray(raw[productId]) ? raw[productId] : [];
  } catch {
    return [];
  }
}

function saveRecentId(productId, accountValue) {
  if (!accountValue) return;
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_IDS_KEY) || '{}');
    const list = Array.isArray(raw[productId]) ? raw[productId] : [];
    const next = [accountValue, ...list.filter((x) => x !== accountValue)].slice(0, 3);
    raw[productId] = next;
    localStorage.setItem(RECENT_IDS_KEY, JSON.stringify(raw));
  } catch {}
}

function getProductPlansForMode(product, mode = 'saldo') {
  if (!product) return [];
  const base = product.isCarrier
    ? (mode === 'paquete' ? (product.paquetePlans || []) : (product.saldoPlans || []))
    : (product.plans || []);
  const custom = !product.isCarrier && Array.isArray(product.customPlans)
    ? product.customPlans.filter((p) => p && p.name)
    : [];
  return [...base, ...custom];
}

async function applyCatalogOverridesFromSupabase() {
  try {
    const { data, error } = await supabaseClient.from('catalog_overrides').select('*');
    if (error || !Array.isArray(data)) return;

    const map = Object.fromEntries(data.map((row) => [row.id, row]));
    CATALOG.forEach((prod) => {
      const ov = map[prod.id];
      if (!ov) return;
      if (typeof ov.available === 'boolean') prod.available = ov.available;

      const pov = ov.plan_overrides || {};
      const meta = pov.__meta || {};
      if (meta.name) prod.name = String(meta.name);
      if (meta.category && CATEGORY_LABELS[meta.category]) prod.category = meta.category;

      ['plans', 'saldoPlans', 'paquetePlans'].forEach((groupKey) => {
        if (!Array.isArray(prod[groupKey])) return;
        prod[groupKey].forEach((plan, idx) => {
          const entry = pov[`${groupKey}:${idx}`];
          if (!entry) return;
          if (entry.name) plan.name = String(entry.name);
          if (typeof entry.price === 'number' && Number.isFinite(entry.price)) plan.price = Number(entry.price);
          if (typeof entry.available === 'boolean') plan.available = entry.available;
          if (entry.paypal_url !== undefined) plan.paypalUrl = sanitizeHttpUrl(entry.paypal_url);
        });
      });

      if (Array.isArray(pov.__custom_plans)) {
        prod.customPlans = pov.__custom_plans
          .filter((p) => p && p.name)
          .map((p, idx) => {
            const entry = pov[`custom:${idx}`] || {};
            return {
              name: entry.name ? String(entry.name) : String(p.name),
              price: entry.price !== undefined && Number.isFinite(Number(entry.price))
                ? Number(Number(entry.price).toFixed(2))
                : Number(Number(p.price || 0).toFixed(2)),
              group: p.group || 'Extra',
              available: entry.available !== undefined ? Boolean(entry.available) : (p.available !== false),
              paypalUrl: sanitizeHttpUrl(entry.paypal_url || p.paypal_url || '')
            };
          });
      }
    });

    renderCatalog();
    if (activeProduct && productModal.classList.contains('open')) renderModalContent();
  } catch {}
}

async function loadMyOrders(extraCode = '') {
  const codes = new Set(getSavedOrderCodes());
  if (extraCode) codes.add(extraCode.trim().toUpperCase());

  const queries = [];
  if (currentUser?.id) {
    queries.push(supabaseClient.from('orders').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false }).limit(25));
  }
  if (codes.size) {
    queries.push(supabaseClient.from('orders').select('*').in('order_code', [...codes]).order('created_at', { ascending: false }).limit(25));
  }

  const merged = new Map();
  for (const q of queries) {
    const { data, error } = await q;
    if (!error && Array.isArray(data)) {
      data.forEach((row) => merged.set(row.id, row));
    }
  }

  myOrders = [...merged.values()].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  myOrders.forEach((o) => {
    if (o.order_code) lastSeenOrderStatus.set(o.order_code, normalizeStatus(o.status));
  });
  paymentsCountEl.textContent = myOrders.length;
  renderPaymentsModal();
}

function renderPaymentsModal(filterCode = '') {
  const q = filterCode.trim().toLowerCase();
  const list = q
    ? myOrders.filter((o) => String(o.order_code || '').toLowerCase().includes(q) || extractOrderPayCode(o).toLowerCase().includes(q))
    : myOrders;

  if (!list.length) {
    paymentsListEl.innerHTML = '<div class="pay-order-card" style="color:var(--muted);">No se encontraron pedidos. Registra uno o busca tu código.</div>';
    return;
  }

  const localReceipts = getLocalReceiptsMap();

  paymentsListEl.innerHTML = list.map((o) => {
    const st = normalizeStatus(o.status);
    const label = st === 'pagado' ? 'ACEPTADO' : st === 'rechazado' ? 'RECHAZADO' : 'PENDIENTE';
    const verified = isOrderPaymentVerified(o);
    const payCode = extractOrderPayCode(o);
    const isCodeOrder = String(o.payment_method || '').toLowerCase().includes('código');
    const isBankOrder = String(o.payment_method || '').toLowerCase().includes('transferencia');
    const isPaypalOrder = /paypal|tarjeta/i.test(String(o.payment_method || ''));
    const paypalSent = /PAYPAL EN VERIFICACIÓN/i.test(String(o.admin_note || ''));
    const receiptSrc = o.receipt_url || localReceipts[o.order_code] || '';
    const items = Array.isArray(o.items) ? o.items.map((it) => `${escapeHtml(it.productName)} (${escapeHtml(it.planName)})`).join(', ') : '';
    const discountLine = Number(o.discount_usd || 0) > 0
      ? `<div style="font-size:0.76rem;color:var(--signal);">Cupón ${escapeHtml(o.promo_code || '')}: -$${Number(o.discount_usd).toFixed(2)}</div>`
      : '';

    return `
      <div class="pay-order-card">
        <div class="pay-order-top">
          <strong class="mono">${escapeHtml(o.order_code || o.id)}</strong>
          <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
            ${isBankOrder && st === 'pendiente' ? `<span class="st-badge st-verificado">EN VERIFICACIÓN</span>` : ''}
            ${verified ? `<span class="st-badge st-verificado">VERIFICADO</span>` : ''}
            <span class="st-badge st-${st}">${label}</span>
          </div>
        </div>
        <div style="font-size:0.84rem;color:var(--ink);">${items || 'Pedido'}</div>
        ${discountLine}
        ${o.bank_name ? `<div style="font-size:0.78rem;color:var(--muted);">Banco: <strong style="color:var(--ink);">${escapeHtml(o.bank_name)}</strong> · ${escapeHtml(o.customer_name || '')} (${escapeHtml(o.customer_cedula || '')})</div>` : ''}
        ${payCode ? `<div class="mono" style="font-size:0.78rem;color:var(--signal);">Código / Ref: <strong>${escapeHtml(payCode)}</strong></div>` : ''}
        <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--muted);flex-wrap:wrap;gap:0.4rem;">
          <span>Método: ${escapeHtml(o.payment_method || '-')}</span>
          <strong class="mono" style="color:var(--ink);">$${Number(o.total_usd || 0).toFixed(2)}</strong>
        </div>
        ${receiptSrc ? `<img src="${escapeHtml(receiptSrc)}" alt="Comprobante de transferencia" class="receipt-preview" />` : ''}
        ${isCodeOrder && !verified && st === 'pendiente' ? `
          <div style="display:flex;gap:0.45rem;flex-wrap:wrap;margin-top:0.25rem;">
            <button type="button" class="btn-solid verify-pay-btn" data-order-code="${escapeHtml(o.order_code)}" data-pay-code="${escapeHtml(payCode)}" data-total="${Number(o.total_usd || 0).toFixed(2)}" style="padding:0.48rem 0.85rem;font-size:0.8rem;">
              Ya pagué y verificar
            </button>
          </div>
        ` : ''}
        ${isPaypalOrder && !verified && st === 'pendiente' && !paypalSent ? (
          PAYPAL_ENABLED
            ? `
              <form class="paypal-verify-form" data-order-code="${escapeHtml(o.order_code)}" style="display:flex;flex-direction:column;gap:0.45rem;margin-top:0.35rem;padding-top:0.5rem;border-top:1px solid var(--line);">
                <small style="color:var(--signal);font-weight:700;font-size:0.76rem;">Verifica tu orden de PayPal con la API:</small>
                <input type="text" name="ppTxnId" required placeholder="ID de orden PayPal (ej. 5O190127TN364715T)" style="background:var(--bg);border:1px solid var(--line);color:var(--ink);padding:0.45rem 0.65rem;border-radius:6px;font-size:0.8rem;" />
                <input type="email" name="ppEmail" required placeholder="Correo de PayPal del pagador" style="background:var(--bg);border:1px solid var(--line);color:var(--ink);padding:0.45rem 0.65rem;border-radius:6px;font-size:0.8rem;" />
                <button type="submit" class="btn-solid" style="padding:0.48rem 0.85rem;font-size:0.8rem;">Verificar con PayPal API</button>
              </form>
            `
            : `<div style="font-size:0.76rem;color:#fbbf24;margin-top:0.3rem;">${escapeHtml(PAYPAL_MAINTENANCE_MSG)}</div>`
        ) : ''}
        ${verified && st === 'pendiente' ? `<div style="font-size:0.76rem;color:#38bdf8;">Pago verificado · Pendiente de enviar la recarga.</div>` : ''}
        ${o.admin_note ? `<div style="font-size:0.78rem;color:#fbbf24;">Nota: ${escapeHtml(o.admin_note)}</div>` : ''}
      </div>
    `;
  }).join('');

  paymentsListEl.querySelectorAll('.verify-pay-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const orderCode = btn.dataset.orderCode;
      const payCode = btn.dataset.payCode;
      const expectedTotal = Number(btn.dataset.total || 0);
      btn.disabled = true;
      btn.textContent = 'Verificando…';
      try {
        const res = await verifyWalletPaymentCode(payCode, expectedTotal);
        if (!res.ok) {
          playSfx('order_rejected');
          showToast(res.reason);
          alert(res.reason);
          return;
        }
        await markOrderVerifiedPendingDelivery(orderCode, payCode);
        playSfx('order_pending');
        showToast('VERIFICADO · Pendiente de recarga');
        await loadMyOrders(orderCode);
      } catch (err) {
        playSfx('order_rejected');
        alert('Error: ' + err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Ya pagué y verificar';
      }
    });
  });

  paymentsListEl.querySelectorAll('.paypal-verify-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!PAYPAL_ENABLED) {
        alert(PAYPAL_MAINTENANCE_MSG);
        return;
      }
      const orderCode = form.dataset.orderCode;
      const orderId = form.ppTxnId.value.trim();
      const ppEmail = form.ppEmail.value.trim().toLowerCase();
      const submitBtn = form.querySelector('button[type="submit"]');

      submitBtn.disabled = true;
      submitBtn.textContent = 'Consultando API…';

      try {
        const cap = await capturePayPalOrderViaWorker(orderId);
        const verified = Boolean(cap?.verified);
        const payerMatch = !cap?.payerEmail || !ppEmail || cap.payerEmail.toLowerCase() === ppEmail;
        const finalVerified = verified && payerMatch;

        const note = finalVerified
          ? `VERIFICADO API v2 · ENVIAR RECARGA · Capture: ${cap.captureId || orderId} · Correo: ${cap.payerEmail || ppEmail}`
          : `NO VERIFICADO (${cap?.status || 'FAILED'}) · Orden: ${orderId} · Correo: ${ppEmail}`;

        const updatePayload = {
          payment_code: cap?.captureId || orderId,
          payment_verified: finalVerified,
          status: 'pendiente',
          admin_note: note
        };

        const { error } = await supabaseClient
          .from('orders')
          .update(updatePayload)
          .eq('order_code', orderCode);

        if (error) {
          const fb = await supabaseClient
            .from('orders')
            .update({ status: 'pendiente', admin_note: note })
            .eq('order_code', orderCode);
          if (fb.error) throw fb.error;
        }

        if (finalVerified) setLocalVerified(orderCode, cap?.captureId || orderId);
        pushNotification(
          finalVerified ? 'Verificado · Enviar recarga' : 'No verificado',
          finalVerified ? `${orderCode} confirmado por PayPal.` : `${orderCode}: ${cap?.error || cap?.status || 'No se pudo verificar.'}`,
          finalVerified ? 'pagado' : 'rechazado',
          finalVerified ? 'order_accepted' : 'order_rejected'
        );
        showToast(finalVerified ? 'Verificado · Enviar recarga' : 'No verificado por PayPal');
        await loadMyOrders(orderCode);
      } catch (err) {
        playSfx('order_rejected');
        alert('Error al verificar con PayPal: ' + err.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Verificar con PayPal API';
      }
    });
  });
}

function subscribeRealtime() {
  supabaseClient
    .channel('mitadpay-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'catalog_overrides' }, () => {
      applyCatalogOverridesFromSupabase();
      showToast('Catálogo actualizado en tiempo real');
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'promo_codes' }, () => {
      loadPromoCodesFromSupabase();
      showToast('Códigos de descuento actualizados');
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
      const row = payload.new || payload.old;
      const savedCodes = new Set(getSavedOrderCodes());
      const isMine = (row?.user_id && currentUser?.id && row.user_id === currentUser.id) || (row?.order_code && savedCodes.has(row.order_code));
      if (isMine) {
        loadMyOrders();
        if (payload.eventType === 'INSERT' && payload.new) {
          const st = normalizeStatus(payload.new.status);
          lastSeenOrderStatus.set(payload.new.order_code, st);
          pushNotification('Pedido creado', `Código ${payload.new.order_code} · Total $${Number(payload.new.total_usd || 0).toFixed(2)}`, st, 'order_created');
        } else if (payload.eventType === 'UPDATE' && payload.new?.status) {
          const st = normalizeStatus(payload.new.status);
          const prev = lastSeenOrderStatus.get(payload.new.order_code);
          if (prev === st) return;
          lastSeenOrderStatus.set(payload.new.order_code, st);
          const msg = st === 'pagado'
            ? `Tu pedido ${payload.new.order_code} fue ACEPTADO.`
            : st === 'rechazado'
              ? `Tu pedido ${payload.new.order_code} fue RECHAZADO.`
              : `Tu pedido ${payload.new.order_code} está PENDIENTE.`;
          const soundKey = st === 'pagado' ? 'order_accepted' : st === 'rechazado' ? 'order_rejected' : 'order_pending';
          pushNotification('Actualización de pedido', msg, st, soundKey);
          showToast(`Pedido ${payload.new.order_code}: ${st.toUpperCase()}`);
        }
      }
    })
    .subscribe((status) => {
      if (realtimeStatusEl) {
        realtimeStatusEl.textContent = status === 'SUBSCRIBED' ? 'Realtime: activo' : `Realtime: ${status.toLowerCase()}`;
      }
    });
}

function getCategoryConfig(product) {
  if (product.category === 'videojuegos') {
    return { kicker: 'VIDEOJUEGOS · RECARGA DIRECTA', step1Title: 'Tu ID de juego', step2Title: 'Elegí tu pack', summaryLabel: 'Pack', accountLabel: 'Cuenta', pointsLabel: 'Puntos MP', pointsCalc: (p) => `+${Math.max(1, Math.round(p * 0.6))} MP Points`, ctaLabel: 'Agregar al carrito', payments: ['Código de pago', 'Transferencia Bancaria', 'Binance Pay'] };
  }
  if (product.category === 'streaming') {
    return { kicker: 'STREAMING · ACCESO 30 DÍAS', step1Title: 'Datos de entrega', step2Title: 'Elegí tu plan', summaryLabel: 'Plan', accountLabel: 'Destino', pointsLabel: 'Beneficio', pointsCalc: () => 'Reposición garantizada', ctaLabel: 'Agregar suscripción', payments: ['Código de pago', 'Transferencia Bancaria', 'Banco Guayaquil / PayPhone'] };
  }
  return { kicker: 'OPERADORA EC · SALDO Y PAQUETES', step1Title: 'Tu línea móvil', step2Title: 'Elegí saldo o paquete', summaryLabel: 'Recarga', accountLabel: 'Número', pointsLabel: 'Despacho', pointsCalc: () => 'Automático / Manual EC', ctaLabel: 'Agregar recarga', payments: ['Código de pago', 'Transferencia Bancaria'] };
}

function openPayPalInfoModal({ productName, planName, price, account, paypalUrl, orderCode = '' }) {
  if (!PAYPAL_ENABLED) {
    showToast(PAYPAL_MAINTENANCE_MSG);
    alert(PAYPAL_MAINTENANCE_MSG);
    return;
  }
  const code = orderCode || ('EC-' + Math.floor(100000 + Math.random() * 900000));
  const safeUrl = sanitizeHttpUrl(paypalUrl);

  bankStepKicker.textContent = 'PAYPAL API v2 · VERIFICACIÓN REAL';
  bankModalTitle.textContent = 'VERIFICAR CON ORDEN Y CORREO';
  bankTransferBody.innerHTML = `
    <div class="kv-box">
      <div><span>Producto</span><strong>${escapeHtml(productName)}</strong></div>
      <div><span>Plan</span><strong>${escapeHtml(planName)}</strong></div>
      <div><span>Cuenta / ID</span><strong class="mono">${escapeHtml(account || '—')}</strong></div>
      <div><span>Código</span><strong class="mono">${escapeHtml(code)}</strong></div>
    </div>

    ${safeUrl ? `
      <div style="margin-bottom:0.75rem;">
        <a class="btn-flat full" style="display:block;text-align:center;" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">
          Abrir enlace de PayPal ↗
        </a>
      </div>
    ` : ''}

    <form id="paypalModalVerifyForm" style="display:flex;flex-direction:column;gap:0.65rem;">
      <div class="field">
        <label for="ppModalTxnId">ID de orden de PayPal</label>
        <input type="text" id="ppModalTxnId" required placeholder="Ej. 5O190127TN364715T" />
      </div>
      <div class="field">
        <label for="ppModalEmail">Correo de PayPal del pagador</label>
        <input type="email" id="ppModalEmail" required placeholder="correo@ejemplo.com" />
      </div>
      <div id="ppVerifyFeedback" class="hidden" style="padding:0.65rem;border-radius:8px;font-size:0.82rem;border:1px solid var(--line);"></div>
      <div style="display:flex;gap:0.55rem;flex-wrap:wrap;">
        <button type="button" class="btn-ghost" id="cancelPpModalBtn">Cancelar</button>
        <button type="submit" class="btn-solid" style="flex:1;" id="submitPpModalBtn">Capturar y verificar con PayPal</button>
      </div>
    </form>
  `;

  openOverlay(bankTransferModal);

  document.getElementById('cancelPpModalBtn')?.addEventListener('click', () => {
    closeOverlay(bankTransferModal);
  });

  document.getElementById('paypalModalVerifyForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const orderId = document.getElementById('ppModalTxnId').value.trim();
    const ppEmail = document.getElementById('ppModalEmail').value.trim().toLowerCase();
    const submitBtn = document.getElementById('submitPpModalBtn');
    const feedback = document.getElementById('ppVerifyFeedback');

    submitBtn.disabled = true;
    submitBtn.textContent = 'Verificando…';

    const items = [{
      productId: activeProduct?.id || '',
      productName,
      planName,
      price: Number(price || 0),
      account: account || '—',
      paymentHint: 'Tarjeta (PayPal)',
      paypalUrl: safeUrl,
      verifiedNickname: verifiedNickname || null,
      playerInfo: verifiedPlayerInfo || null
    }];

    try {
      const cap = await capturePayPalOrderViaWorker(orderId);
      const payerMatch = !cap?.payerEmail || !ppEmail || cap.payerEmail.toLowerCase() === ppEmail;
      const verified = Boolean(cap?.verified) && payerMatch;

      const note = verified
        ? `VERIFICADO API v2 · ENVIAR RECARGA a ${account || '—'} · Capture: ${cap.captureId || orderId} · Correo: ${cap.payerEmail || ppEmail}`
        : `NO VERIFICADO (${cap?.status || 'FAILED'}) · Orden: ${orderId} · Correo: ${ppEmail}`;

      const basePayload = {
        order_code: code,
        user_id: currentUser?.id ?? null,
        payment_method: 'Tarjeta (PayPal API v2)',
        payment_code: cap?.captureId || orderId,
        payment_verified: verified,
        total_usd: Number(price || 0),
        status: 'pendiente',
        admin_note: note,
        items
      };

      const fallbackPayload = {
        order_code: code,
        user_id: currentUser?.id ?? null,
        payment_method: 'Tarjeta (PayPal API v2)',
        total_usd: Number(price || 0),
        status: 'pendiente',
        admin_note: note,
        items
      };

      const { error, orderCode: savedCode } = await insertOrderWithRetry(basePayload, fallbackPayload);
      if (error) throw error;

      saveOrderCode(savedCode);
      lastSeenOrderStatus.set(savedCode, 'pendiente');
      if (verified) setLocalVerified(savedCode, cap?.captureId || orderId);
      await loadMyOrders(savedCode);

      feedback.classList.remove('hidden');
      if (verified) {
        feedback.style.color = 'var(--signal)';
        feedback.style.background = 'rgba(56, 229, 141, 0.08)';
        feedback.innerHTML = `<strong>VERIFICADO:</strong> Pago cobrado en PayPal. Tienes que enviar la recarga a <span class="mono">${escapeHtml(account || '—')}</span> (${escapeHtml(planName)}).`;
        pushNotification('Verificado · Enviar recarga', `${savedCode} · ${account || '—'}`, 'pagado', 'order_accepted');
        showToast('Verificado · Enviar recarga');
      } else {
        const reason = cap?.error || `Estado PayPal: ${cap?.status || 'FAILED'}`;
        feedback.style.color = '#fbbf24';
        feedback.style.background = 'rgba(251, 191, 36, 0.08)';
        feedback.innerHTML = `<strong>No se pudo verificar:</strong> ${escapeHtml(reason)}`;
        pushNotification('No verificado', `${savedCode} · ${reason}`, 'rechazado', 'order_rejected');
        showToast('No verificado por PayPal');
      }
    } catch (err) {
      playSfx('order_rejected');
      feedback.classList.remove('hidden');
      feedback.style.color = 'var(--danger)';
      feedback.textContent = 'Error al verificar: ' + err.message;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Capturar y verificar con PayPal';
    }
  });
}

function openBankTransferFlow(itemsSnapshot, pricing) {
  bankFlow = {
    items: itemsSnapshot,
    subtotal: pricing.subtotal,
    discountUsd: pricing.discountUsd,
    promoCode: pricing.eligible ? pricing.promoCode : null,
    total: pricing.total,
    selectedBank: null,
    fullName: currentProfile?.full_name || '',
    cedula: '',
    orderCode: 'EC-' + Math.floor(100000 + Math.random() * 900000),
    receiptDataUrl: '',
    receiptUrl: '',
    step: 'bank'
  };
  renderBankFlow();
  openOverlay(bankTransferModal);
}

function renderBankFlow() {
  if (bankFlow.step === 'bank') {
    bankStepKicker.textContent = 'PASO 1 DE 3 · TRANSFERENCIA BANCARIA';
    bankModalTitle.textContent = 'ELIGE TU BANCO';
    bankTransferBody.innerHTML = `
      <div class="bank-grid">
        ${BANK_OPTIONS.map((b) => `
          <button type="button" class="bank-card" data-bank-id="${b.id}" ${b.available ? '' : 'disabled'}>
            <div class="bank-card-head">
              <strong>${escapeHtml(b.name)}</strong>
              <span class="${b.statusClass}">${escapeHtml(b.statusLabel)}</span>
            </div>
            ${b.available ? `
              <div class="bank-meta">Nº DE CUENTA: <strong class="mono">${escapeHtml(b.accountNumber)}</strong></div>
              <div class="bank-meta">NOMBRE DE CUENTA: <strong>${escapeHtml(b.accountHolder)}</strong></div>
              <div class="bank-meta">CUENTA: <strong>${escapeHtml(b.accountType)}</strong></div>
            ` : `
              <div class="bank-meta">Este banco no está habilitado en este momento.</div>
            `}
          </button>
        `).join('')}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">
        <span class="mono" style="font-size:0.85rem;color:var(--signal);">Total a transferir: USD ${bankFlow.total.toFixed(2)}</span>
        <button type="button" class="btn-ghost" id="cancelBankFlowBtn">Cancelar</button>
      </div>
    `;

    bankTransferBody.querySelectorAll('.bank-card:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = BANK_OPTIONS.find((x) => x.id === btn.dataset.bankId);
        if (!chosen) return;
        bankFlow.selectedBank = chosen;
        bankFlow.step = 'info';
        playSfx('open');
        renderBankFlow();
      });
    });
    document.getElementById('cancelBankFlowBtn')?.addEventListener('click', () => closeOverlay(bankTransferModal));
    return;
  }

  if (bankFlow.step === 'info') {
    bankStepKicker.textContent = 'PASO 2 DE 3 · DATOS DEL TRANSFERENTE';
    bankModalTitle.textContent = 'LLENA TU INFORMACION';
    bankTransferBody.innerHTML = `
      <form id="bankInfoForm">
        <div class="field">
          <label for="bankFullName">NOMBRE Y APELLIDO COMPLETO</label>
          <input type="text" id="bankFullName" required value="${escapeHtml(bankFlow.fullName)}" placeholder="Ej. Jeremy Matías Del Rosario" />
        </div>
        <div class="field">
          <label for="bankCedula">CEDULA</label>
          <input type="text" id="bankCedula" required inputmode="numeric" maxlength="13" value="${escapeHtml(bankFlow.cedula)}" placeholder="Ej. 0912345678" />
        </div>
        <div class="field">
          <label for="bankSelectedDisplay">BANCO</label>
          <input type="text" id="bankSelectedDisplay" readonly value="${escapeHtml(bankFlow.selectedBank?.name || '')}" />
        </div>
        <div style="display:flex;gap:0.55rem;flex-wrap:wrap;">
          <button type="button" class="btn-ghost" id="backToBanksBtn">Volver</button>
          <button type="submit" class="btn-solid" style="flex:1;" id="createBankOrderBtn">Continuar y registrar pedido</button>
        </div>
      </form>
    `;

    document.getElementById('backToBanksBtn')?.addEventListener('click', () => {
      bankFlow.step = 'bank';
      playSfx('close');
      renderBankFlow();
    });

    document.getElementById('bankInfoForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fullName = document.getElementById('bankFullName').value.trim();
      const cedula = document.getElementById('bankCedula').value.trim();
      if (!fullName || !cedula) return alert('Completa nombre y cédula.');

      const btn = document.getElementById('createBankOrderBtn');
      btn.disabled = true;
      btn.textContent = 'Registrando…';

      bankFlow.fullName = fullName;
      bankFlow.cedula = cedula;

      const payload = {
        order_code: bankFlow.orderCode,
        user_id: currentUser?.id ?? null,
        payment_method: 'Transferencia Bancaria',
        bank_name: bankFlow.selectedBank.name,
        customer_name: fullName,
        customer_cedula: cedula,
        total_usd: bankFlow.total,
        promo_code: bankFlow.promoCode,
        discount_usd: bankFlow.discountUsd,
        status: 'pendiente',
        admin_note: 'EN VERIFICACIÓN · Esperando foto de transferencia',
        items: bankFlow.items
      };

      const { error, orderCode: savedCode } = await insertOrderWithRetry(payload, {
        order_code: bankFlow.orderCode,
        user_id: currentUser?.id ?? null,
        payment_method: 'Transferencia Bancaria',
        total_usd: bankFlow.total,
        status: 'pendiente',
        admin_note: `${bankFlow.selectedBank.name} · ${fullName} · CI ${cedula} · EN VERIFICACIÓN`,
        items: bankFlow.items
      });

      if (error) {
        btn.disabled = false;
        btn.textContent = 'Continuar y registrar pedido';
        playSfx('order_rejected');
        return alert('Error en Supabase: ' + error.message);
      }

      if (bankFlow.promoCode && appliedPromo) await consumePromoUsage(appliedPromo);
      bankFlow.orderCode = savedCode;
      saveOrderCode(bankFlow.orderCode);
      lastSeenOrderStatus.set(bankFlow.orderCode, 'pendiente');
      cart = [];
      clearPromoCode();
      updateCartUI();
      cartDrawer.classList.remove('open');
      bankFlow.step = 'receipt';
      pushNotification('Pedido creado', `Código ${bankFlow.orderCode} · Sube la foto de tu transferencia.`, 'pendiente', 'order_created');
      await loadMyOrders(bankFlow.orderCode);
      renderBankFlow();
    });
    return;
  }

  bankStepKicker.textContent = 'PASO 3 DE 3 · COMPROBANTE (CLOUDINARY)';
  bankModalTitle.textContent = 'PEDIDO REALIZADO · SUBE LA FOTO DE LA TRANSFERENCIA BANCARIA';
  bankTransferBody.innerHTML = `
    <div class="kv-box">
      <div><span>Código de pedido</span><strong class="mono">${escapeHtml(bankFlow.orderCode)}</strong></div>
      <div><span>Banco</span><strong>${escapeHtml(bankFlow.selectedBank?.name || '')}</strong></div>
      <div><span>Nombre</span><strong>${escapeHtml(bankFlow.fullName)}</strong></div>
      <div><span>Cédula</span><strong class="mono">${escapeHtml(bankFlow.cedula)}</strong></div>
      <div><span>Total USD</span><strong class="mono" style="color:var(--signal);">$${bankFlow.total.toFixed(2)}</strong></div>
      <div><span>Estado</span><strong class="mono" style="color:#38bdf8;">EN VERIFICACIÓN</strong></div>
    </div>

    <div class="upload-dropzone">
      <label for="receiptFileInput" style="font-weight:700;cursor:pointer;">Selecciona la foto de tu transferencia bancaria</label>
      <input type="file" id="receiptFileInput" accept="image/*" />
      <img id="receiptPreviewImg" class="receipt-preview ${bankFlow.receiptDataUrl ? '' : 'hidden'}" src="${escapeHtml(bankFlow.receiptDataUrl)}" alt="Vista previa" />
    </div>

    <div style="display:flex;gap:0.55rem;flex-wrap:wrap;">
      <button type="button" class="btn-solid" style="flex:1;" id="submitReceiptBtn">Subir a Cloudinary · EN VERIFICACIÓN</button>
      <button type="button" class="btn-flat" id="viewOrdersFromBankBtn">Ver en Pagos</button>
    </div>
  `;

  const fileInput = document.getElementById('receiptFileInput');
  const previewImg = document.getElementById('receiptPreviewImg');

  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      bankFlow.receiptDataUrl = String(reader.result || '');
      previewImg.src = bankFlow.receiptDataUrl;
      previewImg.classList.remove('hidden');
      playSfx('open');
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('submitReceiptBtn')?.addEventListener('click', async () => {
    const file = fileInput?.files?.[0];
    if (!file && !bankFlow.receiptDataUrl) return alert('Sube primero la foto de la transferencia.');

    const btn = document.getElementById('submitReceiptBtn');
    btn.disabled = true;
    btn.textContent = 'Subiendo a Cloudinary…';

    try {
      if (bankFlow.receiptDataUrl) saveLocalReceipt(bankFlow.orderCode, bankFlow.receiptDataUrl);

      let uploadedUrl = bankFlow.receiptUrl || '';
      if (file) {
        uploadedUrl = await uploadReceiptToCloudinary(file, bankFlow.orderCode);
        bankFlow.receiptUrl = uploadedUrl;
      }

      const upd = await supabaseClient
        .from('orders')
        .update({
          status: 'pendiente',
          receipt_url: uploadedUrl || null,
          admin_note: `EN VERIFICACIÓN · Comprobante Cloudinary (${bankFlow.selectedBank?.name || ''})`
        })
        .eq('order_code', bankFlow.orderCode);

      if (upd.error) {
        await supabaseClient
          .from('orders')
          .update({
            status: 'pendiente',
            admin_note: `EN VERIFICACIÓN · ${uploadedUrl || 'Comprobante adjunto'} (${bankFlow.selectedBank?.name || ''})`
          })
          .eq('order_code', bankFlow.orderCode);
      }

      pushNotification('EN VERIFICACIÓN', `Foto subida a Cloudinary para ${bankFlow.orderCode}. Estado: PENDIENTE.`, 'pendiente', 'order_pending');
      showToast('EN VERIFICACIÓN');
      await loadMyOrders(bankFlow.orderCode);
      bankTransferModal.classList.remove('open');
      openOverlay(paymentsModal);
    } catch (err) {
      playSfx('order_rejected');
      alert('Error al subir a Cloudinary: ' + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Subir a Cloudinary · EN VERIFICACIÓN';
    }
  });

  document.getElementById('viewOrdersFromBankBtn')?.addEventListener('click', () => {
    bankTransferModal.classList.remove('open');
    loadMyOrders(bankFlow.orderCode);
    openOverlay(paymentsModal);
  });
}

function setAuthMode(mode) {
  authMode = mode;
  const isRegister = mode === 'register';
  authModalTitle.textContent = isRegister ? 'Crear cuenta' : 'Iniciar sesión';
  authSubmitBtn.textContent = isRegister ? 'Crear y guardar' : 'Entrar';
  tabLoginBtn.classList.toggle('active', !isRegister);
  tabRegisterBtn.classList.toggle('active', isRegister);
  nameGroup.classList.toggle('hidden', !isRegister);
  phoneGroup.classList.toggle('hidden', !isRegister);
}

async function upsertProfile(user, extra = {}) {
  const payload = {
    id: user.id,
    email: user.email,
    full_name: extra.full_name ?? user.user_metadata?.full_name ?? '',
    phone: extra.phone ?? user.user_metadata?.phone ?? '',
    username: extra.username ?? currentProfile?.username ?? '',
    bio: extra.bio ?? currentProfile?.bio ?? '',
    banner_color: extra.banner_color ?? currentProfile?.banner_color ?? '#38e58d',
    updated_at: new Date().toISOString()
  };
  if (profileSyncBlocked) return payload;

  const { data, error } = await supabaseClient
    .from('profiles')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();

  if (error) {
    if (error.code === '42501' || /permission denied|403/i.test(error.message)) {
      profileSyncBlocked = true;
    }
    return payload;
  }
  return data;
}

async function loadProfile(user) {
  const { data, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error && (error.code === '42501' || /permission denied|403/i.test(error.message))) {
    profileSyncBlocked = true;
  }
  currentProfile = data || (profileSyncBlocked ? null : await upsertProfile(user));
  renderAccountUI();
}

function renderAccountUI() {
  if (!currentUser) {
    authBtnLabel.textContent = 'Acceder';
    accountBanner.classList.add('hidden');
    return;
  }
  const fullName = currentProfile?.full_name || currentUser.user_metadata?.full_name || 'Cuenta';
  const email = currentProfile?.email || currentUser.email || '-';
  const phone = currentProfile?.phone || currentUser.user_metadata?.phone || 'Sin teléfono';
  authBtnLabel.textContent = fullName.split(' ')[0];
  accountBanner.classList.remove('hidden');
  bannerName.textContent = fullName;
  bannerEmail.textContent = email;
  bannerPhone.textContent = phone;
  profileIdEl.textContent = currentUser.id.slice(0, 8) + '…';
  profileEmailEl.textContent = email;
  profilePhoneDisplayEl.textContent = phone;
  profileNameInput.value = fullName === 'Cuenta' ? '' : fullName;
  profilePhoneInput.value = phone === 'Sin teléfono' ? '' : phone;
  if (profileUsernameInput) profileUsernameInput.value = currentProfile?.username || '';
  if (profileBioInput) profileBioInput.value = currentProfile?.bio || '';
  if (profileColorInput) profileColorInput.value = currentProfile?.banner_color || '#38e58d';
}

supabaseClient.auth.onAuthStateChange(async (_event, session) => {
  currentUser = session?.user ?? null;
  profileSyncBlocked = false;
  if (currentUser) await loadProfile(currentUser);
  else renderAccountUI();
  loadMyOrders();
});

async function initAuth() {
  const { data } = await supabaseClient.auth.getSession();
  currentUser = data.session?.user ?? null;
  if (currentUser) await loadProfile(currentUser);
  else renderAccountUI();
  loadMyOrders();
}

openAuthBtn.addEventListener('click', () => {
  if (currentUser) openOverlay(profileModal);
  else { setAuthMode('login'); openOverlay(authModal); }
});
heroAuthBtn.addEventListener('click', () => {
  if (currentUser) openOverlay(profileModal);
  else { setAuthMode('register'); openOverlay(authModal); }
});
tabLoginBtn.addEventListener('click', () => setAuthMode('login'));
tabRegisterBtn.addEventListener('click', () => setAuthMode('register'));
openProfileBtn.addEventListener('click', () => openOverlay(profileModal));
logoutBtn.addEventListener('click', async () => { await supabaseClient.auth.signOut(); playSfx('close'); showToast('Sesión cerrada'); });

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fullName = document.getElementById('authName').value.trim();
  const email = document.getElementById('authEmail').value.trim();
  const phone = document.getElementById('authPhone').value.trim();
  const password = document.getElementById('authPassword').value;
  authSubmitBtn.disabled = true;
  try {
    if (authMode === 'register') {
      const { data, error } = await supabaseClient.auth.signUp({ email, password, options: { data: { full_name: fullName, phone } } });
      if (error) throw error;
      if (data.session?.user) {
        currentUser = data.session.user;
        profileSyncBlocked = false;
        currentProfile = await upsertProfile(currentUser, { full_name: fullName, phone });
        renderAccountUI();
        authModal.classList.remove('open');
        openOverlay(profileModal);
        showToast('Cuenta guardada en Supabase');
      } else {
        closeOverlay(authModal);
        alert('Revisa tu correo para confirmar la cuenta.');
      }
    } else {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
      currentUser = data.user;
      profileSyncBlocked = false;
      await loadProfile(currentUser);
      authModal.classList.remove('open');
      openOverlay(profileModal);
      showToast('Sesión iniciada');
    }
    authForm.reset();
    loadMyOrders();
  } catch (err) {
    playSfx('order_rejected');
    alert('Error: ' + err.message);
  } finally {
    authSubmitBtn.disabled = false;
  }
});

profileForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentUser) return;
  const fullName = profileNameInput.value.trim();
  const phone = profilePhoneInput.value.trim();
  const username = profileUsernameInput?.value.trim().replace(/^@+/, '') || '';
  const bio = profileBioInput?.value.trim() || '';
  const bannerColor = profileColorInput?.value || '#38e58d';

  await supabaseClient.auth.updateUser({ data: { full_name: fullName, phone } });
  profileSyncBlocked = false;
  currentProfile = await upsertProfile(currentUser, {
    full_name: fullName,
    phone,
    username,
    bio,
    banner_color: bannerColor
  });
  renderAccountUI();

  const iframe = document.getElementById('profilesIframe');
  if (iframe && iframe.src && iframe.src !== 'about:blank') {
    iframe.contentWindow?.location.reload();
  }

  playSfx('order_accepted');
  showToast('Perfil actualizado en Supabase');
});

function setVerifyStatus(box, state, text) {
  const colors = { idle: 'var(--muted)', loading: '#38bdf8', ok: 'var(--signal)', warn: '#f59e0b', error: 'var(--danger)' };
  box.style.color = colors[state] || 'var(--muted)';
  box.textContent = text;
}

function renderVerifyCard(container, game, info) {
  if (!info) { container.innerHTML = ''; return; }
  let badge = 'CUENTA', rows = [];
  if (game === 'ff') {
    badge = 'FREE FIRE';
    rows = [['Jugador', info.name || '-'], ['UID', info.uid || '-'], ['Región', info.region_name || '-'], ['Nivel', info.level ?? '-'], ['Likes', info.likes ?? '-'], ['Clan', info.guild?.name || info.guild?.guild_name || '-']];
  } else if (game === 'ml') {
    badge = 'MLBB';
    rows = [['Jugador', info.nickname || '-'], ['User ID', info.userId || '-'], ['Zona', info.zoneId || '-'], ['Estado', 'Verificado']];
  } else if (game === 'roblox') {
    badge = 'ROBLOX';
    rows = [['Usuario', info.name || '-'], ['Display', info.displayName || '-'], ['User ID', info.id ?? '-'], ['Estado', info.isBanned ? 'Suspendida' : 'Activa']];
  } else if (game === 'bloodstrike') {
    badge = 'BLOOD STRIKE';
    rows = [['ID ingresado', info.uid || '-'], ['Validación', 'Manual al procesar']];
  }
  container.innerHTML = `<div style="margin-top:0.55rem;background:var(--panel);border:1px solid var(--line-strong);border-radius:10px;padding:0.75rem;"><div style="display:flex;justify-content:space-between;margin-bottom:0.4rem;"><strong style="font-size:0.8rem;color:var(--signal);">Cuenta verificada</strong><span class="mono" style="font-size:0.7rem;color:var(--muted);">${badge}</span></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:0.35rem 0.65rem;font-size:0.76rem;">${rows.map(([l, v]) => `<div><span style="color:var(--muted);font-size:0.68rem;display:block;">${escapeHtml(l)}</span><strong class="mono">${escapeHtml(v)}</strong></div>`).join('')}</div></div>`;
}

async function verifyFreeFire(uid, statusBox, cardBox) {
  const cleanUid = uid.replace(/\D/g, '');
  verifiedNickname = null; verifiedPlayerInfo = null; renderVerifyCard(cardBox, 'ff', null);
  if (!/^[0-9]{5,}$/.test(cleanUid)) return setVerifyStatus(statusBox, 'error', 'Ingresa un UID numérico de al menos 5 dígitos.');
  setVerifyStatus(statusBox, 'loading', 'Consultando UID de Free Fire...');
  try {
    const res = await fetch(`${FF_API_BASE}/api/player?uid=${encodeURIComponent(cleanUid)}`);
    const data = await res.json();
    const player = data?.player;
    if (data?.success && player?.name) {
      verifiedNickname = player.name;
      verifiedPlayerInfo = { uid: player.uid || cleanUid, name: player.name, region_name: player.region_name, level: player.level, likes: player.likes, guild: player.guild };
      setVerifyStatus(statusBox, 'ok', 'Cuenta encontrada');
      renderVerifyCard(cardBox, 'ff', verifiedPlayerInfo);
      playSfx('open');
    } else setVerifyStatus(statusBox, 'error', 'No se pudo verificar el UID.');
  } catch { setVerifyStatus(statusBox, 'error', 'Error al conectar con el verificador.'); }
}

async function verifyMobileLegends(userId, zoneId, statusBox, cardBox) {
  const id = userId.trim(), server = zoneId.trim();
  verifiedNickname = null; verifiedPlayerInfo = null; renderVerifyCard(cardBox, 'ml', null);
  if (id.length < 5 || server.length < 4) return setVerifyStatus(statusBox, 'idle', 'Ingresa User ID y Zona.');
  setVerifyStatus(statusBox, 'loading', 'Buscando jugador en Mobile Legends...');
  try {
    const res = await fetch(`${MLBB_WORKER_URL}/?id=${encodeURIComponent(id)}&server=${encodeURIComponent(server)}`);
    const data = await res.json();
    if (data?.ok && data?.nickname) {
      verifiedNickname = data.nickname; verifiedPlayerInfo = { userId: id, zoneId: server, nickname: data.nickname };
      setVerifyStatus(statusBox, 'ok', 'Cuenta encontrada'); renderVerifyCard(cardBox, 'ml', verifiedPlayerInfo);
      playSfx('open');
    } else setVerifyStatus(statusBox, 'error', data?.error || 'Cuenta no encontrada.');
  } catch { setVerifyStatus(statusBox, 'error', 'Error al conectar con MLBB.'); }
}

async function verifyRoblox(userId, statusBox, cardBox) {
  const cleanId = userId.replace(/\D/g, '');
  verifiedNickname = null; verifiedPlayerInfo = null; renderVerifyCard(cardBox, 'roblox', null);
  if (!/^[0-9]+$/.test(cleanId)) return setVerifyStatus(statusBox, 'error', 'Ingresa un User ID numérico.');
  setVerifyStatus(statusBox, 'loading', 'Consultando Roblox...');
  try {
    const res = await fetch(`${ROBLOX_PROXY_URL}/?userId=${encodeURIComponent(cleanId)}`);
    const data = await res.json();
    if (data?.id && data?.name) {
      verifiedNickname = data.name;
      verifiedPlayerInfo = { id: data.id, name: data.name, displayName: data.displayName || data.name, isBanned: Boolean(data.isBanned) };
      setVerifyStatus(statusBox, 'ok', 'Cuenta encontrada'); renderVerifyCard(cardBox, 'roblox', verifiedPlayerInfo);
      playSfx('open');
    } else setVerifyStatus(statusBox, 'error', 'No se pudo verificar el User ID.');
  } catch { setVerifyStatus(statusBox, 'error', 'Error al conectar con Roblox.'); }
}

function applyBloodStrikeFallback(playerId, statusBox, cardBox) {
  const cleanId = playerId.trim();
  verifiedNickname = null; verifiedPlayerInfo = null;
  if (cleanId.length < 4) { renderVerifyCard(cardBox, 'bloodstrike', null); return setVerifyStatus(statusBox, 'idle', 'Validación manual al procesar.'); }
  verifiedPlayerInfo = { uid: cleanId, manualValidation: true };
  setVerifyStatus(statusBox, 'warn', 'Validación manual al procesar.'); renderVerifyCard(cardBox, 'bloodstrike', verifiedPlayerInfo);
}

function renderSigil(item) {
  const safeIcon = sanitizeHttpUrl(item?.icon || '');
  if (safeIcon) {
    return `<span class="sigil" style="padding:0;overflow:hidden;background:transparent;"><img src="${escapeHtml(safeIcon)}" alt="${escapeHtml(item.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;" onerror="this.parentElement.textContent='${escapeHtml(item.sigil)}';this.parentElement.style.color='${escapeHtml(item.accent)}';" /></span>`;
  }
  return `<span class="sigil" style="color:${escapeHtml(item.accent)}">${escapeHtml(item.sigil)}</span>`;
}

function renderCatalog() {
  catalogContainer.innerHTML = '';
  const cats = currentFilter === 'all' ? ['videojuegos', 'streaming', 'recargas'] : [currentFilter];
  const q = searchQuery.toLowerCase();
  cats.forEach((cat) => {
    const items = CATALOG.filter((i) => i.category === cat && (i.name.toLowerCase().includes(q) || i.desc.toLowerCase().includes(q)));
    if (!items.length) return;
    const h2 = document.createElement('h2'); h2.className = 'cat-heading'; h2.textContent = CATEGORY_LABELS[cat]; catalogContainer.appendChild(h2);
    const grid = document.createElement('div'); grid.className = 'catalog-grid';
    items.forEach((item, idx) => {
      const pool = getProductPlansForMode(item, 'saldo');
      const prices = pool.map((p) => Number(p.price)).filter((n) => Number.isFinite(n));
      const minPrice = prices.length ? Math.min(...prices) : 0;
      const isAvailable = item.available !== false;
      const promos = getSectionPromos(item.id);
      const promoHtml = promos.length
        ? `<div class="mono" style="margin-top:0.45rem;font-size:0.72rem;color:var(--signal);">Cupón: ${escapeHtml(formatPromoBadge(promos[0]))}</div>`
        : '';
      const card = document.createElement('article');
      card.className = 'item-card';
      card.style.transitionDelay = `${Math.min(idx * 45, 220)}ms`;
      card.innerHTML = `<div class="item-top">${renderSigil(item)}<span class="stock-pill ${isAvailable ? 'is-available' : 'is-unavailable'}">${isAvailable ? 'Disponible' : 'No disponible'}</span></div><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.desc)}</p>${promoHtml}<div class="item-foot"><span class="price-from mono">desde $${minPrice.toFixed(2)}</span><span class="mono">→</span></div>`;
      card.addEventListener('click', () => { if (!isAvailable) { playSfx('order_rejected'); return showToast(`${item.name} no disponible`); } openProductModal(item); });
      grid.appendChild(card); cardObserver.observe(card);
    });
    catalogContainer.appendChild(grid);
  });
}

function openProductModal(product) {
  activeProduct = product; carrierMode = 'saldo'; verifiedNickname = null; verifiedPlayerInfo = null; modalDraftAccount = ''; modalDraftZone = ''; clearTimeout(verifyTimer);
  const cfg = getCategoryConfig(product); modalPayMethod = cfg.payments[0];
  const pool = getProductPlansForMode(product, 'saldo');
  selectedPlan = pool.find((p) => p.available !== false) || pool[0] || { name: 'Plan básico', price: 1.00, available: true, paypalUrl: '' };
  const kickerEl = document.getElementById('modalKicker'); if (kickerEl) kickerEl.textContent = cfg.kicker;
  renderModalContent(); openOverlay(productModal);
}

function renderModalContent() {
  const cfg = getCategoryConfig(activeProduct);
  modalTitle.textContent = activeProduct.name;
  const plans = getProductPlansForMode(activeProduct, carrierMode);
  if (!plans.some((p) => p.name === selectedPlan?.name)) selectedPlan = plans.find((p) => p.available !== false) || plans[0] || { name: 'Plan básico', price: 1.00, available: true, paypalUrl: '' };
  const isPlanAvailable = selectedPlan?.available !== false;
  const planPaypalUrl = sanitizeHttpUrl(selectedPlan?.paypalUrl || '');
  const recentIds = getRecentIds(activeProduct.id);
  const sectionPromos = getSectionPromos(activeProduct.id);
  const promoBannerHtml = sectionPromos.length
    ? `<div style="margin-top:0.55rem;padding:0.5rem 0.7rem;border-radius:8px;border:1px solid var(--signal);background:rgba(56,229,141,0.08);display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
        <span style="font-size:0.78rem;color:var(--signal);">Código activo: <strong class="mono">${escapeHtml(formatPromoBadge(sectionPromos[0]))}</strong></span>
        <button type="button" class="btn-flat" id="useModalPromoBtn" data-code="${escapeHtml(sectionPromos[0].code)}" style="padding:0.3rem 0.65rem;font-size:0.74rem;">Usar en carrito</button>
      </div>`
    : '';
  const toggle = activeProduct.isCarrier ? `<div class="seg-control"><button type="button" class="seg-btn ${carrierMode === 'saldo' ? 'active' : ''}" id="modeSaldoBtn">Saldo normal</button><button type="button" class="seg-btn ${carrierMode === 'paquete' ? 'active' : ''}" id="modePaqueteBtn">Paquete</button></div>` : '';
  const savedChipsHtml = recentIds.length ? `<div class="saved-ids-row">${recentIds.map((val, idx) => `<button type="button" class="saved-id-chip" data-saved="${escapeHtml(val)}"><small>${idx === 0 ? 'ÚLTIMO USADO' : 'GUARDADO'}</small><span class="mono">${escapeHtml(val)}</span></button>`).join('')}</div>` : '';
  const accountFields = activeProduct.verifyType === 'ml'
    ? `<div style="display:grid;grid-template-columns:2fr 1fr;gap:0.55rem;"><div class="field"><label for="accountInput">User ID</label><input type="text" id="accountInput" inputmode="numeric" value="${escapeHtml(modalDraftAccount)}" placeholder="1594820057" /></div><div class="field"><label for="zoneInput">Zona</label><input type="text" id="zoneInput" inputmode="numeric" value="${escapeHtml(modalDraftZone)}" placeholder="5448" /></div></div>`
    : `<div class="field"><label for="accountInput">${escapeHtml(activeProduct.inputLabel)}</label><input type="text" id="accountInput" ${activeProduct.verifyType === 'roblox' ? 'inputmode="numeric"' : ''} value="${escapeHtml(modalDraftAccount)}" placeholder="${escapeHtml(activeProduct.inputPlaceholder)}" /></div>`;
  const verifyBlock = activeProduct.verifyType === 'bloodstrike'
    ? `<div style="background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:0.5rem 0.7rem;"><span id="verifyStatus" style="font-size:0.78rem;color:#f59e0b;">Validación manual al procesar.</span></div><div id="verifyCardBox"></div>`
    : ['ff', 'ml', 'roblox'].includes(activeProduct.verifyType)
      ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:0.6rem;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:0.5rem 0.7rem;"><span id="verifyStatus" style="font-size:0.78rem;color:var(--muted);">Sin verificar</span><button type="button" class="btn-flat" id="verifyIdBtn">Verificar ID</button></div><div id="verifyCardBox"></div>`
      : '';
  const destinationPreview = activeProduct.verifyType === 'ml' && modalDraftZone ? `${modalDraftAccount || '—'} (${modalDraftZone})` : (modalDraftAccount || '—');
  const paypalActionHtml = PAYPAL_ENABLED && (planPaypalUrl || PAYPAL_WORKER_URL || PAYPAL_ENV === 'sandbox')
    ? `<div style="display:flex;flex-direction:column;gap:0.35rem;margin-top:0.45rem;">
        ${planPaypalUrl ? `<a class="btn-flat full" style="display:block;text-align:center;" href="${escapeHtml(planPaypalUrl)}" target="_blank" rel="noopener noreferrer">Abrir PayPal · ${escapeHtml(selectedPlan.name)} ↗</a>` : ''}
        <button type="button" class="btn-solid full" id="openPayPalInfoBtn" style="background:transparent;color:var(--signal);border:1px solid var(--signal);">
          Pagar con PayPal · Verificar orden
        </button>
        <small style="display:block;color:var(--muted);font-size:0.7rem;text-align:center;">
          Paga en PayPal y verifica tu ID de orden + correo con la API.
        </small>
      </div>`
    : '';

  modalBody.innerHTML = `<div class="checkout-layout"><div><section class="step-box"><div class="step-head"><div class="step-title"><span class="step-num">1</span> ${cfg.step1Title}</div><span class="mono" style="font-size:0.72rem;color:var(--muted);">Mis IDs ${recentIds.length}</span></div>${savedChipsHtml}${accountFields}${verifyBlock}${promoBannerHtml}</section><section class="step-box"><div class="step-head"><div class="step-title"><span class="step-num">2</span> ${cfg.step2Title}</div></div>${toggle}<div class="pack-grid-v2">${plans.map((p, i) => { const ok = p.available !== false; const grp = p.group ? `<span class="pack-badge">${escapeHtml(p.group)}</span>` : ''; return `<button type="button" class="pack-card ${selectedPlan.name === p.name ? 'selected' : ''} ${ok ? '' : 'is-unavailable'}" data-idx="${i}">${grp}<div style="font-weight:700;font-size:0.84rem;">${escapeHtml(p.name)}</div><div class="pack-price">USD ${Number(p.price || 0).toFixed(2)}</div><div class="pack-meta"><span class="stock-tag ${ok ? 'ok' : 'no'}">${ok ? 'Disponible' : 'No disponible'}</span><span class="mono" style="color:var(--muted);">${cfg.pointsCalc(Number(p.price || 0))}</span></div></button>`; }).join('')}</div></section></div><aside class="summary-card"><div style="display:flex;justify-content:space-between;align-items:center;"><div><strong style="display:block;font-size:0.95rem;">${escapeHtml(activeProduct.name)}</strong><small class="mono" style="color:var(--muted);font-size:0.7rem;">RESUMEN DEL PEDIDO</small></div>${renderSigil(activeProduct)}</div><div class="summary-rows"><div><span>${cfg.summaryLabel}</span><strong id="sumPlan">${escapeHtml(selectedPlan.name)}</strong></div><div><span>${cfg.accountLabel}</span><strong class="mono" id="sumAccount">${escapeHtml(destinationPreview)}</strong></div><div><span>${cfg.pointsLabel}</span><strong class="mono" style="color:var(--signal);">${cfg.pointsCalc(Number(selectedPlan.price || 0))}</strong></div><div><span>Total</span><strong class="mono" id="sumTotal">USD ${Number(selectedPlan.price || 0).toFixed(2)}</strong></div></div><div class="mono" style="font-size:0.7rem;color:var(--muted);margin-bottom:0.4rem;">PAGÁS CON</div><div class="pay-radio-list">${cfg.payments.map((m) => `<button type="button" class="pay-radio ${modalPayMethod === m ? 'active' : ''}" data-pay="${escapeHtml(m)}"><span>${escapeHtml(m)}</span><span class="mono">${modalPayMethod === m ? '●' : '○'}</span></button>`).join('')}</div><button class="btn-solid full" id="addToCartBtn" type="button" ${isPlanAvailable ? '' : 'disabled'}>${isPlanAvailable ? `${cfg.ctaLabel} · $${Number(selectedPlan.price || 0).toFixed(2)}` : 'No disponible'}</button>${paypalActionHtml}<div class="trust-strip"><div class="trust-cell">Pago seguro</div><div class="trust-cell">Entrega ágil</div><div class="trust-cell">Soporte 24/7</div></div></aside></div>`;

  document.getElementById('useModalPromoBtn')?.addEventListener('click', (e) => {
    const code = e.currentTarget.dataset.code || '';
    if (promoCodeInput) promoCodeInput.value = code;
    productModal.classList.remove('open');
    enforcePayPalDisabledInUI();
    syncCartPayCodeBox();
    openOverlay(cartDrawer);
    if (cart.length) applyPromoCode(code);
    else showToast(`Código ${code} listo; agrega el producto al carrito`);
  });

  document.getElementById('modeSaldoBtn')?.addEventListener('click', () => { carrierMode = 'saldo'; playSfx('open'); renderModalContent(); });
  document.getElementById('modePaqueteBtn')?.addEventListener('click', () => { carrierMode = 'paquete'; playSfx('open'); renderModalContent(); });
  modalBody.querySelectorAll('.pack-card').forEach((btn) => btn.addEventListener('click', () => { selectedPlan = plans[Number(btn.dataset.idx)]; playSfx('open'); renderModalContent(); }));
  modalBody.querySelectorAll('.pay-radio').forEach((btn) => btn.addEventListener('click', () => { modalPayMethod = btn.dataset.pay; playSfx('open'); renderModalContent(); }));

  const accountInput = document.getElementById('accountInput');
  const zoneInput = document.getElementById('zoneInput');
  const sumAccount = document.getElementById('sumAccount');
  const verifyStatus = document.getElementById('verifyStatus');
  const verifyCardBox = document.getElementById('verifyCardBox');
  const verifyIdBtn = document.getElementById('verifyIdBtn');

  modalBody.querySelectorAll('.saved-id-chip').forEach((chip) => chip.addEventListener('click', () => {
    modalDraftAccount = chip.dataset.saved; accountInput.value = modalDraftAccount;
    if (sumAccount) sumAccount.textContent = modalDraftAccount; triggerVerify();
  }));

  const triggerVerify = () => {
    modalDraftAccount = accountInput?.value.trim() || ''; modalDraftZone = zoneInput?.value.trim() || '';
    if (sumAccount) sumAccount.textContent = activeProduct.verifyType === 'ml' && modalDraftZone ? `${modalDraftAccount || '—'} (${modalDraftZone})` : (modalDraftAccount || '—');
    verifiedNickname = null; verifiedPlayerInfo = null;
    if (verifyCardBox) renderVerifyCard(verifyCardBox, activeProduct.verifyType, null);
    clearTimeout(verifyTimer);
    if (!verifyStatus) return;
    if (activeProduct.verifyType === 'ff') { if (modalDraftAccount.length >= 5) verifyTimer = setTimeout(() => verifyFreeFire(modalDraftAccount, verifyStatus, verifyCardBox), 600); }
    else if (activeProduct.verifyType === 'ml') { if (modalDraftAccount.length >= 5 && modalDraftZone.length >= 4) verifyTimer = setTimeout(() => verifyMobileLegends(modalDraftAccount, modalDraftZone, verifyStatus, verifyCardBox), 600); }
    else if (activeProduct.verifyType === 'roblox') { if (modalDraftAccount) verifyTimer = setTimeout(() => verifyRoblox(modalDraftAccount, verifyStatus, verifyCardBox), 600); }
    else if (activeProduct.verifyType === 'bloodstrike') applyBloodStrikeFallback(modalDraftAccount, verifyStatus, verifyCardBox);
  };

  accountInput?.addEventListener('input', triggerVerify);
  zoneInput?.addEventListener('input', triggerVerify);
  verifyIdBtn?.addEventListener('click', () => {
    clearTimeout(verifyTimer);
    if (activeProduct.verifyType === 'ff') verifyFreeFire(accountInput.value.trim(), verifyStatus, verifyCardBox);
    else if (activeProduct.verifyType === 'ml') verifyMobileLegends(accountInput.value.trim(), zoneInput?.value.trim() || '', verifyStatus, verifyCardBox);
    else if (activeProduct.verifyType === 'roblox') verifyRoblox(accountInput.value.trim(), verifyStatus, verifyCardBox);
  });

  document.getElementById('addToCartBtn').addEventListener('click', () => {
    if (selectedPlan?.available === false) { playSfx('order_rejected'); return alert('Este plan no está disponible.'); }
    const account = accountInput.value.trim(), zone = zoneInput?.value.trim() || '';
    if (!account) { playSfx('order_rejected'); return alert('Completa: ' + activeProduct.inputLabel); }
    if (activeProduct.verifyType === 'ml' && !zone) { playSfx('order_rejected'); return alert('Completa la Zona.'); }
    if (activeProduct.verifyType === 'bloodstrike' && !verifiedPlayerInfo) verifiedPlayerInfo = { uid: account, manualValidation: true };
    const destination = activeProduct.verifyType === 'ml' ? `${account} (${zone})` : account;
    saveRecentId(activeProduct.id, destination);
    cart.push({
      productId: activeProduct.id,
      productName: activeProduct.name,
      planName: selectedPlan.name,
      price: Number(selectedPlan.price || 0),
      account: destination,
      paymentHint: modalPayMethod,
      paypalUrl: sanitizeHttpUrl(selectedPlan.paypalUrl || ''),
      verifiedNickname: verifiedNickname || null,
      playerInfo: verifiedPlayerInfo || null
    });
    paymentMethodSelect.value = modalPayMethod;
    enforcePayPalDisabledInUI();
    syncCartPayCodeBox();
    updateCartUI(true);
    productModal.classList.remove('open');
    playSfx('open');
    showToast(`${activeProduct.name} agregado`);
  });

  document.getElementById('openPayPalInfoBtn')?.addEventListener('click', () => {
    if (!PAYPAL_ENABLED) return showToast(PAYPAL_MAINTENANCE_MSG);
    const account = accountInput?.value.trim() || '';
    const zone = zoneInput?.value.trim() || '';
    if (!account) return alert('Completa primero: ' + activeProduct.inputLabel);
    if (activeProduct.verifyType === 'ml' && !zone) return alert('Completa la Zona.');
    const destination = activeProduct.verifyType === 'ml' ? `${account} (${zone})` : account;
    saveRecentId(activeProduct.id, destination);
    openPayPalInfoModal({
      productName: activeProduct.name,
      planName: selectedPlan.name,
      price: Number(selectedPlan.price || 0),
      account: destination,
      paypalUrl: planPaypalUrl
    });
  });
}

function updateCartUI(animateBadge = false) {
  cartCountEl.textContent = cart.length;
  if (animateBadge) { cartCountEl.classList.remove('bump'); void cartCountEl.offsetWidth; cartCountEl.classList.add('bump'); }

  const pricing = computeCartPricing(cart, appliedPromo);
  const discountRowHtml = pricing.eligible && pricing.discountUsd > 0
    ? `<div style="display:flex;justify-content:space-between;font-size:0.8rem;color:var(--signal);margin-bottom:0.25rem;"><span>Descuento (${escapeHtml(pricing.promoCode)})</span><strong class="mono">-$${pricing.discountUsd.toFixed(2)}</strong></div>`
    : '';

  const totalLineEl = cartTotalEl?.parentElement;
  if (totalLineEl) {
    let discEl = totalLineEl.parentElement?.querySelector('#cartDiscountLine');
    if (discountRowHtml) {
      if (!discEl) {
        discEl = document.createElement('div');
        discEl.id = 'cartDiscountLine';
        totalLineEl.parentElement?.insertBefore(discEl, totalLineEl);
      }
      discEl.innerHTML = discountRowHtml;
    } else if (discEl) {
      discEl.remove();
    }
  }

  cartTotalEl.textContent = `$${pricing.total.toFixed(2)}`;
  cartItemsEl.innerHTML = cart.length
    ? cart.map((item, i) => `<div class="cart-row"><div><strong>${escapeHtml(item.productName)}</strong><small>${escapeHtml(item.planName)} · ${escapeHtml(item.account)} · $${item.price.toFixed(2)}</small></div><button class="rm-btn" data-rm="${i}" type="button">×</button></div>`).join('')
    : '<p style="color:var(--muted);text-align:center;margin-top:2rem;">Sin ítems en el carrito.</p>';
  cartItemsEl.querySelectorAll('.rm-btn').forEach((b) => b.addEventListener('click', () => { cart.splice(Number(b.dataset.rm), 1); playSfx('close'); updateCartUI(); }));
  renderPayPalCardButton();
}

let toastTimer;
function showToast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

const newsBtns = [...document.querySelectorAll('.feed-btn')];
const newsCounter = document.getElementById('newsCounter');
const newsDetail = document.getElementById('newsDetail');
newsBtns.forEach((btn, idx) => btn.addEventListener('click', () => {
  newsBtns.forEach((b) => b.classList.remove('active')); btn.classList.add('active');
  newsCounter.textContent = `0${idx + 1}/0${newsBtns.length}`; newsDetail.textContent = btn.dataset.detail;
  playSfx('open');
}));

const ACTIVITY = [['val***', 'Free Fire · 520 diamantes'], ['cam***', 'Claro · Paquete 5 Gigas'], ['dan***', 'Netflix · 1 pantalla'], ['jos***', 'Roblox · 800 Robux']];
let actIdx = 0;
setInterval(() => { actIdx = (actIdx + 1) % ACTIVITY.length; document.getElementById('tickerUser').textContent = ACTIVITY[actIdx][0]; document.getElementById('tickerMsg').textContent = ACTIVITY[actIdx][1]; }, 4200);

searchInput.addEventListener('input', (e) => { searchQuery = e.target.value; renderCatalog(); });
document.querySelectorAll('.filter-chip').forEach((chip) => chip.addEventListener('click', () => {
  document.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('active')); chip.classList.add('active');
  currentFilter = chip.dataset.filter; playSfx('open'); renderCatalog();
}));

document.getElementById('openPaymentsBtn').addEventListener('click', () => { loadMyOrders(); openOverlay(paymentsModal); });
document.getElementById('closePaymentsBtn').addEventListener('click', () => closeOverlay(paymentsModal));
document.getElementById('refreshPaymentsBtn').addEventListener('click', () => { playSfx('open'); loadMyOrders(document.getElementById('lookupOrderInput').value); });
document.getElementById('lookupOrderForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = document.getElementById('lookupOrderInput').value.trim().toUpperCase();
  if (!code) return renderPaymentsModal('');
  saveOrderCode(code);
  await loadMyOrders(code);
  renderPaymentsModal(code);
  playSfx('open');
});

document.getElementById('closeBankModalBtn').addEventListener('click', () => closeOverlay(bankTransferModal));
document.getElementById('closeModalBtn').addEventListener('click', () => closeOverlay(productModal));
document.getElementById('closeAuthBtn').addEventListener('click', () => closeOverlay(authModal));
document.getElementById('closeProfileBtn').addEventListener('click', () => closeOverlay(profileModal));
document.getElementById('openCartBtn').addEventListener('click', () => { enforcePayPalDisabledInUI(); syncCartPayCodeBox(); openOverlay(cartDrawer); });
document.getElementById('closeCartBtn').addEventListener('click', () => closeOverlay(cartDrawer));
[productModal, authModal, profileModal, paymentsModal, bankTransferModal].forEach((m) => m.addEventListener('click', (e) => { if (e.target === m) closeOverlay(m); }));

checkoutBtn.addEventListener('click', async () => {
  if (!cart.length) { playSfx('order_rejected'); return alert('Agrega un producto primero.'); }
  const method = paymentMethodSelect.value;
  if (!PAYPAL_ENABLED && /paypal|tarjeta/i.test(String(method || ''))) {
    playSfx('order_rejected');
    return alert(PAYPAL_MAINTENANCE_MSG);
  }
  const pricing = computeCartPricing(cart, appliedPromo);
  const total = pricing.total;
  const itemsSnapshot = [...cart];

  if (method === 'Transferencia Bancaria') {
    openBankTransferFlow(itemsSnapshot, pricing);
    return;
  }

  const isCodePayment = method === 'Código de pago';
  const payCode = isCodePayment ? (currentPaymentCode || generatePaymentCode7()) : '';
  const orderCode = isCodePayment ? `EC-${payCode}` : 'EC-' + Math.floor(100000 + Math.random() * 900000);

  const { error, orderCode: savedCode } = await insertOrderWithRetry(
    {
      order_code: orderCode,
      user_id: currentUser?.id ?? null,
      payment_method: method,
      payment_code: payCode || null,
      payment_verified: false,
      total_usd: total,
      promo_code: pricing.eligible ? pricing.promoCode : null,
      discount_usd: pricing.discountUsd,
      status: 'pendiente',
      items: itemsSnapshot
    },
    {
      order_code: orderCode,
      user_id: currentUser?.id ?? null,
      payment_method: method,
      total_usd: total,
      status: 'pendiente',
      items: itemsSnapshot
    }
  );

  if (error) { playSfx('order_rejected'); return alert('Error en Supabase: ' + error.message); }

  if (pricing.eligible) await consumePromoUsage(appliedPromo);

  if (isCodePayment) {
    try {
      await publishPaymentCodeToFirestore(payCode, savedCode, total, itemsSnapshot);
    } catch (fbErr) {
      console.warn('No se pudo publicar el código en Firestore:', fbErr.message);
    }
  }

  saveOrderCode(savedCode);
  lastSeenOrderStatus.set(savedCode, 'pendiente');
  currentPaymentCode = '';
  generatedPayCodeEl.textContent = '—';
  cart = [];
  clearPromoCode();
  updateCartUI();
  cartDrawer.classList.remove('open');
  pushNotification('Pedido creado', `Código ${savedCode} · Total $${total.toFixed(2)}`, 'pendiente', 'order_created');
  await loadMyOrders(savedCode);
  openOverlay(paymentsModal);
  showToast(isCodePayment ? `Código de pago ${payCode} creado` : `Pedido ${savedCode} registrado`);
});

renderCatalog();
updateCartUI();
enforcePayPalDisabledInUI();
syncCartPayCodeBox();
initAuth();
applyCatalogOverridesFromSupabase();
loadPromoCodesFromSupabase();
subscribeRealtime();

// ── MODO NAVIDEÑO: NIEVE Y CONTADOR 2026 → 2027 ──────────────────────────────
(function initChristmasMode() {
  const snowLayer = document.getElementById('snowLayer');
  if (snowLayer) {
    const snowflakeSvg = `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
        <g stroke="#0f344c" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M32 6V58M9.5 19L54.5 45M9.5 45L54.5 19"/>
          <path d="M32 14L26 9M32 14L38 9M32 50L26 55M32 50L38 55"/>
          <path d="M16.5 23L10 25M16.5 23L17 16M47.5 41L54 39M47.5 41L47 48"/>
          <path d="M16.5 41L10 39M16.5 41L17 48M47.5 23L54 25M47.5 23L47 16"/>
        </g>
        <g stroke="#5ea0cf" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M32 6V58M9.5 19L54.5 45M9.5 45L54.5 19"/>
          <path d="M32 14L26 9M32 14L38 9M32 50L26 55M32 50L38 55"/>
          <path d="M16.5 23L10 25M16.5 23L17 16M47.5 41L54 39M47.5 41L47 48"/>
          <path d="M16.5 41L10 39M16.5 41L17 48M47.5 23L54 25M47.5 23L47 16"/>
        </g>
      </svg>
    `;

    const isMobile = window.innerWidth < 768;
    const count = isMobile ? 16 : 28;

    for (let i = 0; i < count; i++) {
      const flake = document.createElement('div');
      flake.className = 'snowflake';
      const size = 14 + Math.random() * 18;
      flake.style.width = `${size}px`;
      flake.style.height = `${size}px`;
      flake.style.left = `${Math.random() * 100}%`;
      flake.style.animationDuration = `${7 + Math.random() * 9}s`;
      flake.style.animationDelay = `${-Math.random() * 12}s`;
      flake.style.setProperty('--drift', `${(Math.random() * 44 - 22).toFixed(0)}px`);
      flake.style.opacity = String((0.45 + Math.random() * 0.45).toFixed(2));
      flake.innerHTML = snowflakeSvg;
      snowLayer.appendChild(flake);
    }
  }

  const target = new Date('2027-01-01T00:00:00-05:00').getTime();
  const dEl = document.getElementById('nyDays');
  const hEl = document.getElementById('nyHours');
  const mEl = document.getElementById('nyMinutes');
  const sEl = document.getElementById('nySeconds');
  const titleEl = document.getElementById('nyTitle');
  const subEl = document.getElementById('nySub');

  if (!dEl || !hEl || !mEl || !sEl) return;

  const pad = (n) => String(Math.max(0, n)).padStart(2, '0');

  function updateCountdown() {
    const diff = target - Date.now();

    if (diff <= 0) {
      dEl.textContent = '00';
      hEl.textContent = '00';
      mEl.textContent = '00';
      sEl.textContent = '00';
      if (titleEl) titleEl.textContent = '¡Feliz Año Nuevo 2027!';
      if (subEl) subEl.textContent = 'Gracias por acompañarnos en el 2026 · MitadPay EC';
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    dEl.textContent = pad(days);
    hEl.textContent = pad(hours);
    mEl.textContent = pad(minutes);
    sEl.textContent = pad(seconds);
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);
})();