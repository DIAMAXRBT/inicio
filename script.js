const API_CONFIG = {
  SUPABASE_URL: 'https://knirmqyfcvobehjaoqjd.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_J8O2Be_Tvcj91QeAObeIHw_ksgCtTQs',
  WORKER_URL: 'https://soft-shadow-8f02.j43740411.workers.dev/',
  MODE_STORAGE_KEY: 'mitadpay_topup_mode_v1',
  // Opcional: si tu Worker valida un token de panel, ponlo aquí (nunca PROVIDER_API_KEY de Central One).
  ADMIN_TOKEN: ''
};

// UUIDs reales (product_id) de Central One para cada SKU.
const CENTRAL_ONE_UUID_MAP = {
  // Los 12 SKUs de FREE_FIRE_CATALOG
  'C1-1VV8KDEM': 'e7d8be5d-de17-4731-a3a0-9c6554c5ca78',
  'C1-XRYZEHKP': 'bb0a8212-916e-4c9a-ad22-170fa9732734',
  'C1-VV2BJ3S8': '0cbc02a5-2e65-41d3-899e-917abd1a2dd1',
  'C1-6K7C1XZG': 'afad588d-54f9-4227-9c0b-9889a9135370',
  'C1-1Y48D5A7': '72b92180-b858-41fc-8e9d-bc402c16db80',
  'C1-NRND5B5N': 'e839259e-79e5-474e-b6e8-0c83f876ac6a',
  'C1-1ZMDJ725': '',
  'C1-2RGD544B': '',
  'C1-39V2X9D8': '',
  'C1-Q12G7X1R': '',
  'C1-X56P4V9L': '',
  'C1-D28M9K7T': '',

  // Resto de SKUs de catálogo
  'C1-S8E46XDB': '761db66e-9d2c-4eb3-8fde-acedea51b0e7',
  'C1-G5S7W852': 'a2c30a7f-a7d7-4c26-b08b-06c386a66748',
  'C1-6HEQTJ5C': '396cc5ca-e2dd-466e-ac8f-99264aa555fa',
  'C1-ST4WFTCR': '7de15d87-e816-4968-877b-b79b0a5310e3',
  'C1-70WHG9HB': 'ed14777e-bbc6-40eb-bd42-3dbfc3417b23',
  'C1-T0ZN0GHP': '1f26eb0c-0284-4709-ab57-66005b40252b',
  'C1-13XR6F4N': '23f60acd-57a7-41bc-816e-3c343c3326e9',
  'C1-6BSCVWN5': '67582dd5-78fd-44b3-9540-3a9e2aa715df',
  'C1-CCJQRQSR': '00b19543-cbe8-4c08-909d-1c293f3099b4',
  'C1-2G21BYB6': 'cc05f4d3-dad0-45cb-be17-2b844108b141',
  'C1-W7QHDJJ3': 'b19bf108-ab0c-4ff1-bb64-f15765a0ff3d',
  'C1-B23Z9T0N': '9940ba69-c50b-4268-bb49-ee36f765d129',
  'C1-S20SY47D': 'ed068136-f25b-4486-bdc3-f4654b725030',
  'C1-C37WTBQW': '10b8f3ff-4fe4-452e-adc5-f765b6b1ff1a',
  'C1-M91CEEFR': '63540ac0-e4bf-4ce2-afcc-567fa305418b',
  'C1-APPM4QA9': '89fec3da-b07a-4966-b322-2564967fa1eb',
  'C1-J4M6D9CS': '12ad5a47-2619-4624-84ee-ed1ab5cc9ab8',
  'C1-JBXRM14J': '2766a9db-01d0-4b14-8140-a88b055015b7',
  'C1-741C8WEJ': '57e67fe2-abfd-4533-8037-c81b5799854d',
  'C1-W3KYQ4YN': '580d7e8d-615f-4d79-990c-978a1df1ade9',
  'C1-DZJG7DF3': '949b4c7e-c37c-4b6f-836e-6760ab4c0121',
  'C1-TAQS76RZ': 'c290219c-30d8-44d3-981f-779422554f65',
  'C1-WC17375F': 'a1f7abf0-91ed-4089-8174-db84c82ba6dc',
  'C1-0SGYNYGG': '9f101883-1262-4c12-914f-76b5b270ba43',
  'C1-JJSRX7HM': 'd7c97e88-acdf-4721-b56f-90c76a80be24',
  'C1-040Q8G1V': '6b9bfb24-6dc1-43cd-ad0a-e39513bbfdfc',
  'C1-4ZAD7KCW': '2ca9ed79-5a2c-4143-98f3-4bd09b62f449',
  'C1-1JGG2HSR': '19b1e947-410e-4b7c-872c-a948535ce944',
  'C1-557N3E68': '301289dc-35bc-4102-bd56-1f8629567eb4',
  'C1-QW3B69K0': '66fda745-2421-4e7a-bbf7-1d063c10a181',
  'C1-3ZQDCFP3': 'd32612d6-b1bf-43be-827b-c021d3eed2a6',
  'C1-W0TGXXFA': '4c5b5a5c-d1dd-4225-9cba-0d595d8d1a34',
  'C1-W29HMVQ1': '7e7643a6-d1c2-40e0-a5ef-9dea06a9863b',
  'C1-9M4X7BYJ': '7de9a2ec-3c07-4a45-abc2-4c5ced4065e7',
  'C1-EWHHNJH1': '600bf5a0-1f20-482a-b50e-5acab1a14e9f',
  'C1-H7X9N04J': '9c637ffc-d52a-4c8e-ba12-d3366d3ecef8',
  'C1-MFD6G39E': '7badf2ad-fc46-41cb-9ea8-8a3c73d3c49a',
  'C1-2YKQ6FH9': '27e9e641-f991-4c21-ba9b-32ea7e0d3776',
  'C1-RDWRQ7AJ': '1c9cf7ce-b6b0-4c80-b60a-8b3de30a3a7f',
  'C1-ZY0HB6CQ': '4b4a7d83-dde6-49e4-af7f-ede34b8948ff',
  'C1-2M657T70': '3f6fc0bd-5242-4c74-bd17-6fbd3c7dc929',
  'C1-K74HQMNR': 'd44fbaaf-d99b-42f7-9cb5-8dee09ff8093',
  'C1-1BWGA4RN': 'd9aa8fa4-b8bc-4797-9146-3b14ac32abc2',
  'C1-B3QKY35P': 'b1846795-18ed-45a5-b4a2-a474d018cdd0',
  'C1-GZC342BK': 'c4708987-5f91-4e7d-b314-90ac01482623',
  'C1-9Q4PDGQY': '52459c49-6968-48ed-b621-0407567fabbc',
  'C1-P1WF687K': 'acc500ed-ab74-47bb-b54e-04eb03a4daf7',
  'C1-1ZP8HR9W': '0c59a618-390b-40cf-9690-54fec711d8b5',
  'C1-3CCJFF70': '40c65e52-b6c7-4405-9782-91624dab7e92',
  'C1-6PFAZEKA': 'b6a2ade1-a1a1-4c3f-9ce6-6e66055e2251',
  'C1-8JVQ1FEA': '9474077e-ee5a-4a8f-b805-13a1c5664507',
  'C1-0MRAJ4Q5': '14b4c11c-a38c-4cbd-bdaf-f0fa1246eb00',
  'C1-NNHXTJHW': '55f03bf4-fdc3-4d12-a2f4-c8019bc7bb55',
  'C1-KAV3JSSF': 'daeb527b-9298-4c53-8691-a5cb0ae4f8bc',
  'C1-YV9PFJNJ': '9cde38a9-b039-4a80-acd0-13d9f9c54e46',
  'C1-ZZ7GXGTZ': '2e7e4130-15bd-492a-bbd7-3e6393a3c52a',
  'C1-AC3X8SY9': '9f292348-57db-41c6-b8a4-593e371c6b33',
  'C1-9XNQ1W6P': '0e5bd728-43a5-4f7a-8f41-b3a390222eae',
  'C1-G6CMPBJM': '6ff1df61-cdbd-48da-8790-e102aeb916cf',
  'C1-CCFCMNPY': '0c94f97b-de8b-4a1f-b2b1-971ac0a97f07',
  'C1-1CYRZYY6': 'c44ed742-255f-4172-9bb9-0c36f433a863',
  'C1-B0K0YPRY': 'd3c978cc-e479-48d7-ae67-4a06c9a7c37d',
  'C1-TE349DNJ': '4b7383dd-6749-4ed4-93b6-5b4dcc0eaec5',
  'C1-X16JHBPY': '7303feed-33f2-4f81-a0ab-1e32c3ec6f97',
  'C1-2MPD3VT2': '3f0e472c-531b-4451-a57c-c0695fcb125a',
  'C1-JPPAXN6P': '3d59bf84-9d45-450e-8457-f16270a5e0cf',
  'C1-93MCF8HB': '1697a4c2-20cd-420c-b960-f9ed9443f5ad',
  'C1-FH3RAE3W': '4356f314-1058-409e-b54b-108de92cc05e',
  'C1-S3YMA23R': '2cefb4e1-16b8-4815-b860-2a5ebe27a54f',
  'C1-M606BPHH': '17ca4a22-9d33-4471-8922-84801aed4b5b',
  'C1-AF6HSD20': '4d02da9f-7cdc-4611-8a2e-443faac73cb5',
  'C1-4FTAENGA': '4f202ace-7f00-4760-a761-1bbe33878591',
  'C1-51ZGBPE1': 'd043930a-9d4d-4da8-87a4-abdfd05cebe3',
  'C1-EVG1MKA3': 'c4352253-bb93-4fab-84dd-7f0d8607ce41',
  'C1-RFRV15JN': 'b87f5da3-2b53-4d95-b204-6315094f82b1',
  'C1-BX83Y6NC': '3f16e35a-b93b-4943-9e4e-b8721caf298b',
  'C1-G89GBFNB': '71d54403-46cc-4d8f-a55f-6e4a600ee5ef',
  'C1-WKV0F3P6': 'eecab5ae-4c6e-4600-be0d-64a2a2497727',
  'C1-MVBB9QTF': '0f8599ea-dd5a-4928-80aa-9e565bc7a13b',
  'C1-73X74748': '2a28a263-d391-4cf7-9d14-c408f2a3ddd2',
  'C1-M9XHKTRB': 'f922c2cc-5b8e-449a-b6fd-42a1964ea330',
  'C1-H83398XN': '615f77fc-79fb-4af8-a331-aeb879e0b7ef',
  'C1-C8WGZ5WT': '633211c6-b68d-400a-8cd3-2c6adc7a77f8',
  'C1-9E47CDQ4': 'f7063815-327a-4772-b4f9-3a6d019eae4a',
  'C1-QVT8H9DB': '07da1626-faa2-4495-9dfb-866b6987c299',
  'C1-69GN9JK3': '748cef8f-8106-4d83-a563-be4d1edf0b21',
  'C1-G29C09PD': '1c286ae2-ca16-4879-bf88-c57e67a29929',
  'C1-VGY2QEQD': '9df6a829-3372-4836-972e-113d75522b67',
  'C1-ZKD2E6B5': 'fc33a2ff-5b9e-4600-a6c5-7fc1e5321a1c',
  'C1-3386G1N1': '0c7bcc0c-da3e-4dde-b905-7d504d29f18b',
  'C1-5B8ZMGKB': '4e74c39c-0f2d-4efb-83e1-ea182a536196',
  'C1-Y3KP34MA': 'e815fc80-f947-499b-ada9-05cff0a64d55',
  'C1-1JJ0NKD4': '1c350a9b-e5a1-4132-b9c4-d44ac00041e2',
  'C1-SED6BRSA': '13defc28-1d45-4ce4-9d21-56f0ff536760'
};

const FREE_FIRE_CATALOG = [
  { sku: 'C1-1VV8KDEM', name: 'Free Fire 110 Diamantes', type: 'direct', requiresTarget: true, resellerPrice: 0.7099, stock: 999 },
  { sku: 'C1-XRYZEHKP', name: 'Free Fire 341 Diamantes', type: 'direct', requiresTarget: true, resellerPrice: 2.1376, stock: 999 },
  { sku: 'C1-VV2BJ3S8', name: 'Free Fire 572 Diamantes', type: 'direct', requiresTarget: true, resellerPrice: 3.5118, stock: 999 },
  { sku: 'C1-6K7C1XZG', name: 'Free Fire 1,166 Diamantes', type: 'direct', requiresTarget: true, resellerPrice: 6.7182, stock: 999 },
  { sku: 'C1-1Y48D5A7', name: 'Free Fire 2,398 Diamantes', type: 'direct', requiresTarget: true, resellerPrice: 13.2837, stock: 999 },
  { sku: 'C1-NRND5B5N', name: 'Free Fire 6,160 Diamantes', type: 'direct', requiresTarget: true, resellerPrice: 33.8202, stock: 999 },
  { sku: 'C1-1ZMDJ725', name: 'Free Fire 110 Diamantes · PIN', type: 'pin', requiresTarget: false, resellerPrice: 0.7615, stock: 999 },
  { sku: 'C1-2RGD544B', name: 'Free Fire 341 Diamantes · PIN', type: 'pin', requiresTarget: false, resellerPrice: 2.2974, stock: 999 },
  { sku: 'C1-39V2X9D8', name: 'Free Fire 572 Diamantes · PIN', type: 'pin', requiresTarget: false, resellerPrice: 3.7810, stock: 999 },
  { sku: 'C1-Q12G7X1R', name: 'Free Fire 1,166 Diamantes · PIN', type: 'pin', requiresTarget: false, resellerPrice: 7.4998, stock: 999 },
  { sku: 'C1-X56P4V9L', name: 'Free Fire 2,398 Diamantes · PIN', type: 'pin', requiresTarget: false, resellerPrice: 15.0598, stock: 999 },
  { sku: 'C1-D28M9K7T', name: 'Free Fire 6,160 Diamantes · PIN', type: 'pin', requiresTarget: false, resellerPrice: 38.0794, stock: 999 }
];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const sb = window.supabase.createClient(API_CONFIG.SUPABASE_URL, API_CONFIG.SUPABASE_PUBLISHABLE_KEY);

const REFUND_STATUS = {
  pending_agent: { label: 'Pendiente agente', dot: 'dot-yellow', badge: 'b-problema' },
  agent_connected: { label: 'Agente conectado', dot: 'dot-blue', badge: 'b-pendiente' },
  approved_closed: { label: 'Cerrado y aprobado', dot: 'dot-green', badge: 'b-pagado' },
  rejected_closed: { label: 'Cerrado y no aprobado', dot: 'dot-red', badge: 'b-reclamo' }
};

function loadSavedMode() {
  try {
    return localStorage.getItem(API_CONFIG.MODE_STORAGE_KEY) === 'live' ? 'live' : 'test';
  } catch {
    return 'test';
  }
}

function saveMode(mode) {
  try {
    localStorage.setItem(API_CONFIG.MODE_STORAGE_KEY, mode);
  } catch {}
}

const STATE = {
  orders: [],
  refunds: [],
  alerts: [],
  tab: 'all',
  query: '',
  sound: true,
  seenOrderKeys: new Set(),
  seenRefundIds: new Set(),
  initialized: false,
  activeRefundId: null,
  refundChannel: null,
  agentTypingTimer: null,
  busyTopups: new Set(),
  topupMode: loadSavedMode()
};

const $ = (id) => document.getElementById(id);

function resolveUuid(item = {}) {
  const candidates = [
    item.catalog_item_id,
    item.product_id,
    CENTRAL_ONE_UUID_MAP[String(item.sku || '').toUpperCase()]
  ];
  return candidates.find((v) => UUID_REGEX.test(String(v || '').trim())) || '';
}

function extractOrderTargetId(order, item = {}) {
  const raw =
    item.account ??
    item.player_id ??
    item.target_payload?.player_id ??
    order?.player_id ??
    order?.account ??
    '';
  return String(raw).trim();
}

function resolveCatalogEntry(item = {}) {
  const sku = String(item.sku || '').toUpperCase();
  const bySku = FREE_FIRE_CATALOG.find((p) => p.sku === sku);
  if (bySku) return bySku;

  const planText = `${item.planName || ''} ${item.productName || ''}`.toLowerCase();
  const isPin = planText.includes('pin');
  if (planText.includes('6,160') || planText.includes('6160')) return FREE_FIRE_CATALOG[isPin ? 11 : 5];
  if (planText.includes('2,398') || planText.includes('2398')) return FREE_FIRE_CATALOG[isPin ? 10 : 4];
  if (planText.includes('1,166') || planText.includes('1166') || planText.includes('1060')) return FREE_FIRE_CATALOG[isPin ? 9 : 3];
  if (planText.includes('572') || planText.includes('520')) return FREE_FIRE_CATALOG[isPin ? 8 : 2];
  if (planText.includes('341') || planText.includes('310')) return FREE_FIRE_CATALOG[isPin ? 7 : 1];
  return FREE_FIRE_CATALOG[isPin ? 6 : 0];
}

function initFreeFireControls() {
  const sel = $('ffProductSelect');
  sel.innerHTML = FREE_FIRE_CATALOG.map((p) =>
    `<option value="${p.sku}">${p.name} · $${p.resellerPrice.toFixed(4)} (${p.type.toUpperCase()})</option>`
  ).join('');
  syncFreeFireUI();
  sel.addEventListener('change', syncFreeFireUI);
}

function getSelectedFreeFireItem() {
  const sku = $('ffProductSelect').value;
  return FREE_FIRE_CATALOG.find((p) => p.sku === sku) || FREE_FIRE_CATALOG[0];
}

function syncFreeFireUI() {
  const item = getSelectedFreeFireItem();
  const playerInput = $('ffPlayerId');
  playerInput.disabled = !item.requiresTarget;
  playerInput.placeholder = item.requiresTarget ? 'Player ID (requerido)' : 'No requiere Player ID (PIN)';
  if (!item.requiresTarget) playerInput.value = '';
  $('ffSkuMeta').textContent = `SKU: ${item.sku} · Costo: $${item.resellerPrice.toFixed(4)} · ${item.requiresTarget ? 'Directo' : 'PIN'}`;
}

function syncModeUI() {
  const isLive = STATE.topupMode === 'live';
  $('chkModeTest').checked = !isLive;
  $('chkModeLive').checked = isLive;
  $('lblCheckTest').classList.toggle('active-test', !isLive);
  $('lblCheckLive').classList.toggle('active-live', isLive);
  const pill = $('modePill');
  pill.textContent = isLive ? 'RECARGA DE VERDAD' : 'PRUEBA';
  pill.classList.toggle('is-test', !isLive);
  const ffBtn = $('btnFfDispatch');
  if (ffBtn) {
    ffBtn.className = isLive ? 'live-armed' : 'warn';
    ffBtn.textContent = isLive ? 'Recargar Free Fire' : 'Probar Free Fire';
  }
}

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function safeHttpUrl(u) {
  const raw = String(u || '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') ? parsed.href : '';
  } catch {
    return '';
  }
}

function normStatus(s) {
  const v = String(s || 'pendiente').toLowerCase();
  if (['pagado', 'aprobado', 'aceptado', 'confirmada', 'confirmado'].includes(v)) return 'pagado';
  if (v === 'rechazado') return 'rechazado';
  return 'pendiente';
}

function classifyOrder(o) {
  const st = normStatus(o.status);
  const note = String(o.admin_note || '').toLowerCase();
  const isClaim = st === 'rechazado' || /reclamo|disputa|devol|reposici|fraude/.test(note);
  const isProblem = !isClaim && st === 'pendiente' && (
    o.payment_verified === false ||
    /no verificado|error|fallo|duda|incompleto|monto/.test(note)
  );
  return { st, isClaim, isProblem };
}

function isAlreadyDispatched(o) {
  const note = String(o?.admin_note || '');
  return /\[RECARGA DE VERDAD\]\s*OK\s*·\s*TX/i.test(note) || /\bCO-ORD-\d{8}-[A-Z0-9]+\b/i.test(note);
}

function isOrderLocked(o) {
  return isAlreadyDispatched(o);
}

function findOrderByCode(orderCode) {
  return STATE.orders.find((o) => String(o.order_code || o.id) === String(orderCode));
}

function formatOrderSummary(o) {
  const items = Array.isArray(o?.items) ? o.items : [];
  if (!items.length) return 'Sin ítems';
  return items
    .map((it) => `${it.productName || it.productId || 'Item'} (${it.sku || it.planName || '-'}) · ID: ${extractOrderTargetId(o, it) || '-'}`)
    .join(' | ');
}

function formatApiError(data, status) {
  const raw = data?.error ?? data?.message ?? data?.detail ?? data;
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (raw && typeof raw === 'object') {
    try {
      return raw.message || raw.detail || raw.code || JSON.stringify(raw);
    } catch {
      return `HTTP ${status}`;
    }
  }
  return `HTTP ${status}`;
}

function playBeep(kind = 'pending') {
  if (!STATE.sound) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'claim' ? 'sawtooth' : 'triangle';
    const freqs = kind === 'claim' ? [340, 220] : kind === 'problem' ? [520, 410] : [660, 880];
    osc.frequency.setValueAtTime(freqs[0], ctx.currentTime);
    osc.frequency.setValueAtTime(freqs[1], ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.34);
  } catch {}
}

async function sendSystemNotification(title, body, tag) {
  const safeTitle = String(title || 'MitadPay Admin');
  const safeBody = String(body || '');
  const safeTag = String(tag || '');

  if (window.AndroidBridge && typeof window.AndroidBridge.notify === 'function') {
    try { window.AndroidBridge.notify(safeTitle, safeBody, safeTag); return true; } catch {}
  }
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      if (navigator.serviceWorker?.ready) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(safeTitle, { body: safeBody, tag: safeTag, renotify: true });
        return true;
      }
      new Notification(safeTitle, { body: safeBody, tag: safeTag });
      return true;
    } catch {}
  }
  return false;
}

function triggerAlert(kind, title, body, orderCode = '', opts = {}) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind, title, body, orderCode,
    at: new Date().toLocaleTimeString()
  };
  STATE.alerts.unshift(entry);
  STATE.alerts = STATE.alerts.slice(0, 80);

  const stack = $('toastStack');
  while (stack.children.length >= 3) stack.lastElementChild.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<strong style="color:${kind === 'claim' ? 'var(--danger)' : kind === 'problem' ? 'var(--warn)' : 'var(--info)'}">${esc(title)}</strong><div style="color:var(--muted);margin-top:0.2rem;">${esc(body)}</div>`;
  stack.prepend(toast);
  setTimeout(() => toast.remove(), 6000);

  playBeep(kind);
  if (!opts.skipSystem) sendSystemNotification(title, body, orderCode || entry.id);
  if (STATE.tab === 'alerts') render();
}

async function dispatchPayload({ orderCode, totalUsd, items, updateOrderInDb = false }) {
  if (STATE.busyTopups.has(orderCode)) return;
  const mode = STATE.topupMode;
  const modeLabel = mode === 'live' ? 'RECARGA DE VERDAD' : 'PRUEBA';
  const summary = items.map((it) => `${it.productName} (${it.sku}) · ID: ${it.account || '-'}`).join(' | ');
  const existing = findOrderByCode(orderCode);

  if (mode === 'live' && existing && isOrderLocked(existing)) {
    return triggerAlert(
      'problem',
      `Bloqueado · ${orderCode}`,
      'Esta orden ya fue enviada y aceptada; sus acciones están bloqueadas.',
      orderCode,
      { skipSystem: true }
    );
  }

  if (mode === 'live') {
    const ok = confirm(
      `¿Ejecutar RECARGA DE VERDAD para ${orderCode} ($${Number(totalUsd || 0).toFixed(4)})?\n` +
      `Detalle: ${summary}`
    );
    if (!ok) return;
  }

  STATE.busyTopups.add(orderCode);
  render();

  const normalizedItems = items.map((it) => {
    const uuid = resolveUuid(it);
    const payload = {
      ...it,
      target_payload: it.account
        ? { player_id: String(it.account).trim(), server: it.region || 'LATAM' }
        : undefined
    };
    if (uuid) payload.catalog_item_id = uuid;
    return payload;
  });

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (API_CONFIG.ADMIN_TOKEN) headers['X-Admin-Token'] = API_CONFIG.ADMIN_TOKEN;

    const res = await fetch(API_CONFIG.WORKER_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        mode,
        dry_run: mode === 'test',
        order_code: orderCode,
        total_usd: Number(totalUsd || 0),
        items: normalizedItems
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.ok === false) {
      throw new Error(formatApiError(data, res.status));
    }

    const txId = String(
      data.txId ||
      data.provider_order_id ||
      data.transaction_id ||
      data.id ||
      `${mode.toUpperCase()}-${Date.now().toString().slice(-6)}`
    );
    const note = `[${modeLabel}] OK · TX ${txId}`;

    if (mode === 'live' && updateOrderInDb) {
      const current = findOrderByCode(orderCode);
      const { error: updErr } = await sb
        .from('orders')
        .update({
          status: 'pagado',
          admin_note: [current?.admin_note, note].filter(Boolean).join(' · ')
        })
        .eq('order_code', orderCode);
      if (updErr) throw new Error(updErr.message || 'No se pudo actualizar en Supabase');
    }

    triggerAlert('pending', `${modeLabel} · ${orderCode}`, `TX ${txId}`, orderCode, { skipSystem: true });
    if (updateOrderInDb) await loadOrders(false);
  } catch (err) {
    triggerAlert('problem', `Error ${modeLabel} · ${orderCode}`, err?.message || 'Fallo en Worker', orderCode);
  } finally {
    STATE.busyTopups.delete(orderCode);
    render();
  }
}

async function acceptAndDispatchOrder(orderCode) {
  const order = findOrderByCode(orderCode);
  if (!order) return;
  if (STATE.topupMode === 'live' && isOrderLocked(order)) return;

  const rawItems = Array.isArray(order.items) && order.items.length ? order.items : [{}];
  const preparedItems = [];

  for (const it of rawItems) {
    const cat = resolveCatalogEntry(it);
    const targetId = extractOrderTargetId(order, it);
    if (cat.requiresTarget && !targetId) {
      return triggerAlert(
        'problem',
        `Falta ID · ${orderCode}`,
        `El pedido no trae Player ID para ${cat.name}.`,
        orderCode,
        { skipSystem: true }
      );
    }
    preparedItems.push({
      ...it,
      productId: it.productId || 'free_fire',
      productName: it.productName || cat.name,
      sku: it.sku || cat.sku,
      type: it.type || cat.type,
      region: it.region || 'LATAM',
      account: targetId || null
    });
  }

  await dispatchPayload({
    orderCode,
    totalUsd: Number(order.total_usd || preparedItems[0]?.price || 0),
    items: preparedItems,
    updateOrderInDb: true
  });
}

async function runTopupApi(orderCode) {
  const order = findOrderByCode(orderCode);
  if (!order) return;
  if (STATE.topupMode === 'live' && isOrderLocked(order)) return;

  const selectedFf = getSelectedFreeFireItem();
  const rawItems = Array.isArray(order.items) && order.items.length
    ? order.items
    : [{
        productId: 'free_fire',
        productName: selectedFf.name,
        sku: selectedFf.sku,
        region: 'LATAM',
        account: extractOrderTargetId(order, {}) || $('ffPlayerId').value.trim() || ''
      }];

  const normalizedItems = rawItems.map((it) => ({
    ...it,
    productId: it.productId || 'free_fire',
    sku: it.sku || selectedFf.sku,
    region: it.region || 'LATAM',
    account: extractOrderTargetId(order, it) || null
  }));

  await dispatchPayload({
    orderCode,
    totalUsd: Number(order.total_usd || selectedFf.resellerPrice || 0),
    items: normalizedItems,
    updateOrderInDb: true
  });
}

async function dispatchFreeFireManual() {
  const item = getSelectedFreeFireItem();
  const playerId = $('ffPlayerId').value.trim();
  if (item.requiresTarget && !playerId) {
    return triggerAlert('problem', 'Falta Player ID', `${item.name} requiere recarga directa (player_id).`, item.sku, { skipSystem: true });
  }
  const orderCode = ($('ffOrderCode').value.trim() || `FF-${Date.now().toString().slice(-6)}`).toUpperCase();
  await dispatchPayload({
    orderCode,
    totalUsd: item.resellerPrice,
    items: [{
      productId: 'free_fire',
      productName: item.name,
      sku: item.sku,
      type: item.type,
      region: 'LATAM',
      account: playerId || null
    }],
    updateOrderInDb: false
  });
}

function openReceiptModal(url) {
  const safe = safeHttpUrl(url);
  if (!safe) return;
  $('lightboxImg').src = safe;
  $('imgLightbox').classList.add('open');
}

function closeReceiptModal(event) {
  if (event && event.target && event.target.id !== 'imgLightbox' && event.target.id !== 'btnCloseLightbox') return;
  $('imgLightbox').classList.remove('open');
  $('lightboxImg').src = '';
}

function renderKpis() {
  let pending = 0, problems = 0, claims = 0;
  for (const o of STATE.orders) {
    const c = classifyOrder(o);
    if (c.isClaim) claims++;
    else if (c.isProblem) problems++;
    else if (c.st === 'pendiente') pending++;
  }
  const activeRefunds = STATE.refunds.filter((r) => !['approved_closed', 'rejected_closed'].includes(r.status)).length;
  $('kPending').textContent = pending;
  $('kProblems').textContent = problems;
  $('kClaims').textContent = claims;
  $('kRefunds').textContent = activeRefunds;
}

function renderRefundsGrid(q) {
  const list = STATE.refunds.filter((r) => {
    if (!q) return true;
    return `${r.order_code || ''} ${r.customer_name || ''} ${r.reason || ''} ${r.status || ''}`.toLowerCase().includes(q);
  });
  if (!list.length) return '<div class="empty">No hay solicitudes de reembolso.</div>';

  return list.map((r) => {
    const meta = REFUND_STATUS[r.status] || REFUND_STATUS.pending_agent;
    return `
      <article class="card ${r.status === 'rejected_closed' ? 'is-claim' : r.status === 'pending_agent' ? 'is-problem' : ''}">
        <div class="card-top">
          <strong class="mono">${esc(r.order_code)}</strong>
          <span class="badge ${meta.badge}"><i class="dot ${meta.dot}"></i>${esc(meta.label)}</span>
        </div>
        <div class="meta">
          <div><strong>Usuario:</strong> ${esc(r.customer_name || 'Cliente')}</div>
          <div><strong>Motivo:</strong> ${esc(r.reason || '-')}</div>
          <div><strong>Escritura cliente:</strong> ${r.user_can_write ? 'Habilitada' : 'Bloqueada'} · <strong>Escribiendo:</strong> ${r.user_typing ? '•••' : 'No'}</div>
        </div>
        <div class="card-actions">
          <button type="button" class="info" data-refund-connect="${esc(r.id)}">Conectar (Azul)</button>
          <button type="button" data-refund-chat="${esc(r.id)}">Abrir chat</button>
          <button type="button" class="primary" data-refund-close="${esc(r.id)}" data-refund-status="approved_closed">Aprobar (Verde)</button>
          <button type="button" class="danger" data-refund-close="${esc(r.id)}" data-refund-status="rejected_closed">Rechazar (Rojo)</button>
        </div>
      </article>
    `;
  }).join('');
}

function render() {
  renderKpis();
  const grid = $('feedGrid');
  const q = STATE.query.trim().toLowerCase();

  if (STATE.tab === 'alerts') {
    if (!STATE.alerts.length) {
      grid.innerHTML = '<div class="empty">Sin alertas registradas aún.</div>';
      return;
    }
    grid.innerHTML = STATE.alerts.map((a) => `
      <article class="card ${a.kind === 'claim' ? 'is-claim' : a.kind === 'problem' ? 'is-problem' : ''}">
        <div class="card-top">
          <span class="badge ${a.kind === 'claim' ? 'b-reclamo' : a.kind === 'problem' ? 'b-problema' : 'b-pendiente'}">${esc(a.kind)}</span>
          <span class="mono" style="font-size:0.74rem;color:var(--muted);">${esc(a.at)}</span>
        </div>
        <strong>${esc(a.title)}</strong>
        <div class="meta">${esc(a.body)}</div>
      </article>
    `).join('');
    return;
  }

  if (STATE.tab === 'refunds') {
    grid.innerHTML = renderRefundsGrid(q);
    return;
  }

  const list = STATE.orders.filter((o) => {
    const c = classifyOrder(o);
    if (STATE.tab === 'pending' && !(c.st === 'pendiente' && !c.isProblem && !c.isClaim)) return false;
    if (STATE.tab === 'problems' && !c.isProblem) return false;
    if (STATE.tab === 'claims' && !c.isClaim) return false;
    if (!q) return true;
    const hay = `${o.order_code || ''} ${o.bank_name || ''} ${o.payment_method || ''} ${o.admin_note || ''} ${o.customer_name || ''} ${formatOrderSummary(o)}`.toLowerCase();
    return hay.includes(q);
  });

  if (!list.length) {
    grid.innerHTML = '<div class="empty">No hay registros en esta vista.</div>';
    return;
  }

  const isLive = STATE.topupMode === 'live';

  grid.innerHTML = list.map((o) => {
    const code = String(o.order_code || o.id);
    const c = classifyOrder(o);
    const busy = STATE.busyTopups.has(code);
    const sent = isOrderLocked(o);
    const locked = busy || sent;
    const badgeClass = c.isClaim ? 'b-reclamo' : c.isProblem ? 'b-problema' : c.st === 'pagado' ? 'b-pagado' : 'b-pendiente';
    const badgeText = c.isClaim ? 'RECLAMO / RECHAZADO' : c.isProblem ? 'PROBLEMA' : c.st === 'pagado' ? 'ACEPTADO' : 'PENDIENTE';
    const itemsText = Array.isArray(o.items) ? formatOrderSummary(o) : '';
    const actionCls = sent ? '' : (isLive ? 'live-armed' : 'warn');
    const actionTxt = busy ? 'Enviando…' : (sent ? 'Enviada / Bloqueada' : (isLive ? 'Recargar de verdad' : 'Probar recarga'));
    const safeReceipt = safeHttpUrl(o.receipt_url);

    return `
      <article class="card ${c.isClaim ? 'is-claim' : c.isProblem ? 'is-problem' : ''}">
        <div class="card-top">
          <strong class="mono">${esc(code)}</strong>
          <span class="badge ${badgeClass}">${badgeText}</span>
        </div>
        <div class="meta">
          <div><strong>Total:</strong> <span class="mono">$${Number(o.total_usd || 0).toFixed(2)}</span> · <strong>Método:</strong> ${esc(o.payment_method || '-')}</div>
          ${o.bank_name ? `<div><strong>Banco:</strong> ${esc(o.bank_name)} · ${esc(o.customer_name || '')}</div>` : ''}
          ${itemsText ? `<div><strong>Detalle:</strong> ${esc(itemsText)}</div>` : ''}
          ${o.admin_note ? `<div style="color:var(--warn);"><strong>Nota:</strong> ${esc(o.admin_note)}</div>` : ''}
        </div>
        ${safeReceipt ? `<img class="receipt" src="${esc(safeReceipt)}" alt="Comprobante" data-receipt-url="${esc(safeReceipt)}" />` : ''}
        <div class="card-actions">
          <button type="button" class="primary" ${locked ? 'disabled' : ''} data-accept-send="${esc(code)}">${busy ? 'Enviando…' : (sent ? 'Ya enviada' : 'Aceptar y enviar')}</button>
          <button type="button" class="${actionCls}" ${locked ? 'disabled' : ''} data-topup="${esc(code)}">${actionTxt}</button>
          <button type="button" ${locked ? 'disabled' : ''} data-status-code="${esc(code)}" data-status="pagado">Aceptar</button>
          <button type="button" class="warn" ${locked ? 'disabled' : ''} data-problem-code="${esc(code)}">Problema</button>
          <button type="button" class="danger" ${locked ? 'disabled' : ''} data-status-code="${esc(code)}" data-status="rechazado">Reclamo / Rechazar</button>
        </div>
      </article>
    `;
  }).join('');
}

$('feedGrid').addEventListener('click', (e) => {
  const img = e.target.closest('img[data-receipt-url]');
  if (img) return openReceiptModal(img.dataset.receiptUrl);

  const acceptSendBtn = e.target.closest('button[data-accept-send]');
  if (acceptSendBtn) {
    const o = findOrderByCode(acceptSendBtn.dataset.acceptSend);
    if (o && isOrderLocked(o)) return;
    return acceptAndDispatchOrder(acceptSendBtn.dataset.acceptSend);
  }

  const topupBtn = e.target.closest('button[data-topup]');
  if (topupBtn) {
    const o = findOrderByCode(topupBtn.dataset.topup);
    if (o && isOrderLocked(o)) return;
    return runTopupApi(topupBtn.dataset.topup);
  }

  const statusBtn = e.target.closest('button[data-status-code]');
  if (statusBtn) {
    const o = findOrderByCode(statusBtn.dataset.statusCode);
    if (o && isOrderLocked(o)) return;
    return setOrderStatus(statusBtn.dataset.statusCode, statusBtn.dataset.status);
  }

  const probBtn = e.target.closest('button[data-problem-code]');
  if (probBtn) {
    const o = findOrderByCode(probBtn.dataset.problemCode);
    if (o && isOrderLocked(o)) return;
    return flagProblem(probBtn.dataset.problemCode);
  }

  const connBtn = e.target.closest('button[data-refund-connect]');
  if (connBtn) return connectRefundAgent(connBtn.dataset.refundConnect);

  const chatBtn = e.target.closest('button[data-refund-chat]');
  if (chatBtn) return openRefundChat(chatBtn.dataset.refundChat);

  const closeBtn = e.target.closest('button[data-refund-close]');
  if (closeBtn) return closeRefundCase(closeBtn.dataset.refundClose, closeBtn.dataset.refundStatus);
});

async function setOrderStatus(orderCode, status) {
  const o = findOrderByCode(orderCode);
  if (o && isOrderLocked(o)) return;
  const { error } = await sb.from('orders').update({ status }).eq('order_code', orderCode);
  if (error) return triggerAlert('problem', 'Error al actualizar', error.message, orderCode);
  triggerAlert('pending', `Pedido ${orderCode}`, `Marcado como ${status.toUpperCase()}`, orderCode, { skipSystem: true });
  await loadOrders(false);
}

async function flagProblem(orderCode) {
  const o = findOrderByCode(orderCode);
  if (o && isOrderLocked(o)) return;
  const note = prompt('Describe el problema del pedido ' + orderCode + ':', 'Revisar comprobante o UID del jugador');
  if (note === null) return;
  const { error } = await sb.from('orders').update({ status: 'pendiente', admin_note: 'PROBLEMA: ' + note }).eq('order_code', orderCode);
  if (error) return triggerAlert('problem', 'Error al reportar', error.message, orderCode);
  triggerAlert('problem', `Problema en ${orderCode}`, note, orderCode, { skipSystem: true });
  await loadOrders(false);
}

async function connectRefundAgent(caseId) {
  const { error } = await sb.from('refund_cases').update({
    status: 'agent_connected',
    agent_online: true,
    user_can_write: true,
    updated_at: new Date().toISOString()
  }).eq('id', caseId);
  if (error) return triggerAlert('problem', 'Error reembolso', error.message, caseId);
  await sb.from('refund_messages').insert({
    case_id: caseId,
    sender_role: 'system',
    sender_name: 'Soporte',
    body: 'Un agente de soporte se ha conectado al chat.'
  });
  await loadRefunds(false);
  await openRefundChat(caseId);
}

async function closeRefundCase(caseId, status) {
  const text = status === 'approved_closed'
    ? 'El reembolso fue aprobado y el caso quedó cerrado.'
    : 'El reembolso no fue aprobado y el caso quedó cerrado.';
  const { error } = await sb.from('refund_cases').update({
    status,
    agent_typing: false,
    user_can_write: false,
    updated_at: new Date().toISOString()
  }).eq('id', caseId);
  if (error) return triggerAlert('problem', 'Error reembolso', error.message, caseId);
  await sb.from('refund_messages').insert({
    case_id: caseId,
    sender_role: 'system',
    sender_name: 'Soporte',
    body: text
  });
  await loadRefunds(false);
  if (STATE.activeRefundId === caseId) await loadRefundMessages(caseId);
}

async function loadRefundMessages(caseId) {
  await sb.from('refund_messages')
    .update({ read_at: new Date().toISOString() })
    .eq('case_id', caseId)
    .eq('sender_role', 'user')
    .is('read_at', null);

  const { data } = await sb.from('refund_messages')
    .select('*')
    .eq('case_id', caseId)
    .order('created_at', { ascending: true });

  $('drawerMessages').innerHTML = (data || []).map((m) => `
    <div class="msg ${esc(m.sender_role)}">
      <div>${esc(m.body)}</div>
      <div class="msg-meta">
        <span>${esc(m.sender_name)}</span>
        ${m.sender_role === 'user' ? `<span class="checks ${m.read_at ? 'read' : ''}">${m.read_at ? '✓✓ leído' : '✓✓'}</span>` : ''}
      </div>
    </div>
  `).join('');
  $('drawerMessages').scrollTop = $('drawerMessages').scrollHeight;
}

async function openRefundChat(caseId) {
  const c = STATE.refunds.find((r) => r.id === caseId);
  if (!c) return;
  STATE.activeRefundId = caseId;
  $('refundDrawer').classList.add('open');
  $('drawerTitle').textContent = `Reembolso · ${c.order_code}`;
  $('drawerMeta').textContent = `Usuario: ${c.customer_name} · Estado: ${c.status}`;
  $('drawerTyping').textContent = c.user_typing ? 'El cliente está escribiendo •••' : '';

  await loadRefundMessages(caseId);

  if (STATE.refundChannel) {
    try { await sb.removeChannel(STATE.refundChannel); } catch {}
  }
  STATE.refundChannel = sb.channel(`admin-refund-${caseId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'refund_cases', filter: `id=eq.${caseId}` }, (p) => {
      if (p.new) {
        $('drawerMeta').textContent = `Usuario: ${p.new.customer_name} · Estado: ${p.new.status}`;
        $('drawerTyping').textContent = p.new.user_typing ? 'El cliente está escribiendo •••' : '';
      }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'refund_messages', filter: `case_id=eq.${caseId}` }, () => {
      loadRefundMessages(caseId);
    })
    .subscribe();
}

function closeRefundDrawer() {
  if (STATE.activeRefundId) {
    sb.from('refund_cases').update({ agent_online: false, agent_typing: false }).eq('id', STATE.activeRefundId);
  }
  STATE.activeRefundId = null;
  $('refundDrawer').classList.remove('open');
}

$('btnCloseDrawer').addEventListener('click', closeRefundDrawer);
$('imgLightbox').addEventListener('click', closeReceiptModal);

$('drawerReplyInput').addEventListener('input', () => {
  if (!STATE.activeRefundId) return;
  sb.from('refund_cases').update({ agent_typing: true }).eq('id', STATE.activeRefundId);
  clearTimeout(STATE.agentTypingTimer);
  STATE.agentTypingTimer = setTimeout(() => {
    sb.from('refund_cases').update({ agent_typing: false }).eq('id', STATE.activeRefundId);
  }, 1400);
});

$('drawerReplyForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!STATE.activeRefundId) return;
  const body = $('drawerReplyInput').value.trim();
  if (!body) return;
  $('drawerReplyInput').value = '';
  await sb.from('refund_messages').insert({
    case_id: STATE.activeRefundId,
    sender_role: 'agent',
    sender_name: 'Agente Soporte',
    body,
    delivered: true
  });
  await sb.from('refund_cases').update({ agent_typing: false, agent_online: true }).eq('id', STATE.activeRefundId);
});

function orderKey(o) {
  return `${o.order_code || o.id}:${normStatus(o.status)}:${o.admin_note || ''}`;
}

async function loadOrders(notifyNew = true) {
  const { data, error } = await sb.from('orders').select('*').order('created_at', { ascending: false }).limit(80);
  if (error) { $('rtLabel').textContent = 'Error Supabase'; return; }
  STATE.orders = Array.isArray(data) ? data : [];

  if (!STATE.initialized) {
    for (const o of STATE.orders) STATE.seenOrderKeys.add(orderKey(o));
  } else if (notifyNew && !document.hidden) {
    for (const o of STATE.orders) {
      const k = orderKey(o);
      if (!STATE.seenOrderKeys.has(k)) {
        const c = classifyOrder(o);
        const code = o.order_code || o.id || 'ORDEN';
        triggerAlert(c.isClaim ? 'claim' : c.isProblem ? 'problem' : 'pending', `Pedido ${code}`, `$${Number(o.total_usd || 0).toFixed(2)}`, code);
      }
      STATE.seenOrderKeys.add(k);
    }
  } else {
    for (const o of STATE.orders) STATE.seenOrderKeys.add(orderKey(o));
  }
  render();
}

async function loadRefunds(notifyNew = true) {
  const { data, error } = await sb.from('refund_cases').select('*').order('created_at', { ascending: false }).limit(50);
  if (error) return;
  STATE.refunds = Array.isArray(data) ? data : [];

  if (!STATE.initialized) {
    for (const r of STATE.refunds) STATE.seenRefundIds.add(r.id);
    STATE.initialized = true;
  } else if (notifyNew && !document.hidden) {
    for (const r of STATE.refunds) {
      if (!STATE.seenRefundIds.has(r.id)) {
        triggerAlert('claim', `Reembolso ${r.order_code}`, `${r.customer_name}: ${r.reason}`, r.order_code);
      }
      STATE.seenRefundIds.add(r.id);
    }
  }
  render();
}

function subscribeRealtime() {
  sb.channel('admin-apk-orders')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => loadOrders(true))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'refund_cases' }, (p) => {
      loadRefunds(true);
      if (STATE.activeRefundId && p.new?.id === STATE.activeRefundId) {
        $('drawerTyping').textContent = p.new.user_typing ? 'El cliente está escribiendo •••' : '';
      }
    })
    .subscribe((st) => {
      $('rtLabel').textContent = st === 'SUBSCRIBED' ? 'Realtime activo' : st;
    });
}

$('btnFfDispatch').addEventListener('click', dispatchFreeFireManual);
$('chkModeTest').addEventListener('change', () => {
  STATE.topupMode = $('chkModeTest').checked ? 'test' : 'live';
  saveMode(STATE.topupMode);
  syncModeUI();
  render();
});
$('chkModeLive').addEventListener('change', () => {
  STATE.topupMode = $('chkModeLive').checked ? 'live' : 'test';
  saveMode(STATE.topupMode);
  syncModeUI();
  render();
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { loadOrders(false); loadRefunds(false); }
});
$('tabs').addEventListener('click', (e) => {
  const btn = e.target.closest('.tab');
  if (!btn) return;
  document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
  btn.classList.add('active');
  STATE.tab = btn.dataset.tab;
  render();
});
$('searchInput').addEventListener('input', (e) => { STATE.query = e.target.value; render(); });
$('btnRefresh').addEventListener('click', () => { loadOrders(false); loadRefunds(false); });
$('btnSound').addEventListener('click', () => {
  STATE.sound = !STATE.sound;
  $('btnSound').textContent = STATE.sound ? 'Sonido: ON' : 'Sonido: OFF';
});
$('btnPushPerm').addEventListener('click', async () => {
  if (window.AndroidBridge?.requestNotificationPermission) {
    window.AndroidBridge.requestNotificationPermission();
    return triggerAlert('pending', 'Permiso APK', 'Solicitado al sistema Android.', '', { skipSystem: true });
  }
  if (!('Notification' in window)) return;
  const perm = await Notification.requestPermission();
  triggerAlert('pending', 'Permiso de alertas', `Estado: ${perm}`, '', { skipSystem: true });
});
$('btnTestAlert').addEventListener('click', () => {
  triggerAlert('pending', 'Pedido pendiente', 'Código EC-TEST · $1.00 · Prueba de alerta APK.', 'EC-TEST');
});

initFreeFireControls();
syncModeUI();
loadOrders(false);
loadRefunds(false);
subscribeRealtime();
setInterval(() => { if (!document.hidden) { loadOrders(true); loadRefunds(true); } }, 20000);