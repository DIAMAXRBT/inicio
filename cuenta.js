(() => {
  const MODAL_ID = 'cuentaSubModal';
  const STYLE_ID = 'cuentaSubModalStyle';
  const STORAGE_ORDERS_KEY = 'mitadpay_my_orders_v1';
  const STORAGE_IDS_KEY = 'mitadpay_saved_player_ids_v1';
  const RECEIPTS_LOCAL_KEY = 'mitadpay_transfer_receipts_v1';

  // Credenciales Cloudinary (alineadas con app.js)
  const CLOUDINARY_CLOUD_NAME =
    window.CLOUDINARY_CLOUD_NAME ||
    (typeof window.cloudinaryCloudName === 'string' ? window.cloudinaryCloudName : '') ||
    'dahwsdlhq';
  const CLOUDINARY_UPLOAD_PRESET =
    window.CLOUDINARY_UPLOAD_PRESET ||
    (typeof window.cloudinaryUploadPreset === 'string' ? window.cloudinaryUploadPreset : '') ||
    'music_unsigned';
  const CLOUDINARY_FOLDER = 'mitadpay/transferencias';

  // Ajuste para catálogo económico (tope de referencia $0.75)
  const MAX_LOW_PRICE_USD = 0.75;
  const LOW_PRICE_MIN_PTS = 10; // Piso por pedido aceptado <= $0.75 para no frenar el Nivel 1
  const LOW_PRICE_BONUS_MULT = 1; // 1 = sin extra; sube a 1.5 o 2 si quieres acelerar

  const LEVEL_TIERS = [
    {
      level: 3,
      minPts: 500,
      name: 'Oro Brillante',
      frameClass: 'c-frame-gold',
      discountText: '5% a 10% enviado a WhatsApp o correo',
      benefits: [
        'Perfil y marco de oro brillante',
        'Descuento del 5% al 10% enviado a tu WhatsApp o correo',
        'Atención al cliente súper rápido'
      ]
    },
    {
      level: 2,
      minPts: 250,
      name: 'Plata Brillante',
      frameClass: 'c-frame-silver',
      discountText: '2% a 4% en evento especial',
      benefits: [
        'Perfil y marco de plata brillante',
        'Descuento del 2% al 4% en evento especial',
        'Atención al cliente mejorado'
      ]
    },
    {
      level: 1,
      minPts: 10,
      name: 'Bronce',
      frameClass: 'c-frame-bronze',
      discountText: '1% de descuento',
      benefits: [
        'Perfil de bronce',
        'Descuento de 1%',
        'Atención al cliente rápido'
      ]
    }
  ];

  let activeTab = 'perfil';
  let authMode = 'login';
  let editingProfile = false;
  let ordersCache = [];
  let authListenerBound = false;
  const receiptDrafts = new Map(); // orderKey -> { file, previewUrl }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getSupabase() {
    return window.supabaseClient || null;
  }

  function getCurrentUser() {
    return window.currentUser || null;
  }

  function getCurrentProfile() {
    return window.currentProfile || null;
  }

  function toast(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
  }

  function playSound(name) {
    if (typeof window.playSfx === 'function') window.playSfx(name);
  }

  function clearReceiptDrafts() {
    for (const draft of receiptDrafts.values()) {
      if (draft?.previewUrl) {
        try { URL.revokeObjectURL(draft.previewUrl); } catch {}
      }
    }
    receiptDrafts.clear();
  }

  function getLocalReceiptsMap() {
    try { return JSON.parse(localStorage.getItem(RECEIPTS_LOCAL_KEY) || '{}'); } catch { return {}; }
  }

  function saveLocalReceipt(orderCode, dataUrl) {
    if (!orderCode || !dataUrl) return;
    try {
      const map = getLocalReceiptsMap();
      map[String(orderCode)] = dataUrl;
      localStorage.setItem(RECEIPTS_LOCAL_KEY, JSON.stringify(map));
    } catch {}
  }

  function hasOrderReceipt(order) {
    if (!order) return false;
    if (order.receipt_url) return true;
    const note = String(order.admin_note || '');
    if (/https?:\/\/res\.cloudinary\.com\/\S+/i.test(note)) return true;
    const code = String(order.order_code || '');
    return Boolean(code && getLocalReceiptsMap()[code]);
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      reader.readAsDataURL(file);
    });
  }

  async function uploadReceiptToCloudinary(file, order) {
    const orderCode = String(order?.order_code || order?.id || 'pedido').replace(/[^a-zA-Z0-9_-]/g, '');

    if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
      formData.append('folder', CLOUDINARY_FOLDER);
      formData.append('public_id', `${orderCode}-factura-${Date.now()}`);

      const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/image/upload`;
      const res = await fetch(endpoint, { method: 'POST', body: formData });
      const data = await res.json().catch(() => ({}));
      if (res.ok && (data.secure_url || data.url)) {
        const url = data.secure_url || data.url;
        saveLocalReceipt(order.order_code || order.id, url);
        return { url, storage: 'cloudinary' };
      }
      throw new Error(data?.error?.message || `Cloudinary ${res.status}`);
    }

    const dataUrl = await fileToDataUrl(file);
    saveLocalReceipt(order.order_code || order.id, dataUrl);
    return { url: dataUrl, storage: 'local' };
  }

  function normalizeOrderStatus(st) {
    const s = String(st || 'pendiente').toLowerCase().trim();
    if (['pagado', 'aprobado', 'aceptado', 'confirmada', 'confirmado'].includes(s)) {
      return { cls: 'st-pagado', label: 'ACEPTADO', isAccepted: true };
    }
    if (s === 'rechazado') return { cls: 'st-rechazado', label: 'RECHAZADO', isAccepted: false };
    return { cls: 'st-pendiente', label: 'PENDIENTE', isAccepted: false };
  }

  function computeOrderPoints(order) {
    if (!normalizeOrderStatus(order?.status).isAccepted) return 0;
    const usd = Math.max(0, Number(order?.total_usd || 0));
    const basePts = Math.round(usd * 10);

    if (usd > 0 && usd <= MAX_LOW_PRICE_USD) {
      const scaled = Math.round(basePts * LOW_PRICE_BONUS_MULT);
      return Math.max(LOW_PRICE_MIN_PTS, scaled);
    }
    return basePts;
  }

  function computeLevelStats(orders = []) {
    const acceptedOrders = orders.filter((o) => normalizeOrderStatus(o.status).isAccepted);
    const acceptedUsd = acceptedOrders.reduce((sum, o) => sum + Math.max(0, Number(o.total_usd || 0)), 0);
    const pts = acceptedOrders.reduce((sum, o) => sum + computeOrderPoints(o), 0);

    let tier = null;
    if (pts >= 500) tier = LEVEL_TIERS[0];
    else if (pts >= 250) tier = LEVEL_TIERS[1];
    else if (pts >= 10) tier = LEVEL_TIERS[2];

    let nextTier = null;
    let progress = 0;

    if (!tier) {
      nextTier = LEVEL_TIERS[2];
      progress = Math.min(100, Math.round((pts / 10) * 100));
    } else if (tier.level === 1) {
      nextTier = LEVEL_TIERS[1];
      progress = Math.min(100, Math.max(0, Math.round(((pts - 10) / (250 - 10)) * 100)));
    } else if (tier.level === 2) {
      nextTier = LEVEL_TIERS[0];
      progress = Math.min(100, Math.max(0, Math.round(((pts - 250) / (500 - 250)) * 100)));
    } else {
      progress = 100;
    }

    const ptsToNext = nextTier ? Math.max(0, nextTier.minPts - pts) : 0;

    return {
      acceptedCount: acceptedOrders.length,
      acceptedUsd,
      pts,
      tier,
      nextTier,
      ptsToNext,
      progress
    };
  }

  function getLocalSavedIds() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_IDS_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  function saveLocalId(entry) {
    const list = getLocalSavedIds();
    const filtered = list.filter(
      (x) => !(String(x.game) === String(entry.game) && String(x.player_id) === String(entry.player_id))
    );
    const next = [entry, ...filtered].slice(0, 30);
    try {
      localStorage.setItem(STORAGE_IDS_KEY, JSON.stringify(next));
    } catch {}
    return next;
  }

  function removeLocalId(game, playerId) {
    const next = getLocalSavedIds().filter(
      (x) => !(String(x.game) === String(game) && String(x.player_id) === String(playerId))
    );
    try {
      localStorage.setItem(STORAGE_IDS_KEY, JSON.stringify(next));
    } catch {}
    return next;
  }

  function injectModalStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 9999;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 0.9rem;
        background: rgba(4, 8, 15, 0.82);
        backdrop-filter: blur(8px);
      }
      #${MODAL_ID}.open {
        display: flex !important;
      }
      #${MODAL_ID} .cuenta-shell {
        position: relative;
        width: min(760px, 96vw);
        max-height: 92vh;
        overflow-y: auto;
        overflow-x: hidden;
        background: #0d131d;
        color: #eef3f9;
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 16px;
        padding: 1.15rem 1.2rem 1.25rem;
        box-shadow: 0 26px 70px rgba(0, 0, 0, 0.65);
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
      }
      #${MODAL_ID} .c-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        flex-wrap: wrap;
        flex-shrink: 0;
      }
      #${MODAL_ID} .c-user {
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }
      #${MODAL_ID} .c-avatar {
        width: 48px;
        height: 48px;
        border-radius: 12px;
        display: grid;
        place-items: center;
        font-weight: 700;
        font-size: 1rem;
        color: #06120c;
        background: var(--c-accent, #38e58d);
        border: 2px solid rgba(148, 163, 184, 0.35);
        flex-shrink: 0;
        transition: box-shadow 0.2s ease, border-color 0.2s ease;
      }
      #${MODAL_ID} .c-avatar.c-frame-bronze {
        border-color: #d97706;
        box-shadow: 0 0 0 2px rgba(217, 119, 6, 0.35), 0 0 14px rgba(217, 119, 6, 0.3);
      }
      #${MODAL_ID} .c-avatar.c-frame-silver {
        border-color: #e2e8f0;
        box-shadow: 0 0 0 2px rgba(226, 232, 240, 0.55), 0 0 18px rgba(186, 230, 253, 0.55);
      }
      #${MODAL_ID} .c-avatar.c-frame-gold {
        border-color: #fbbf24;
        box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.75), 0 0 22px rgba(245, 158, 11, 0.7);
      }
      #${MODAL_ID} .c-user-title { font-weight: 700; font-size: 1rem; line-height: 1.2; }
      #${MODAL_ID} .c-user-sub { font-size: 0.8rem; color: #94a3b8; }
      #${MODAL_ID} .c-top-actions { display: flex; align-items: center; gap: 0.45rem; }
      #${MODAL_ID} .c-pill {
        background: rgba(15, 23, 42, 0.9);
        border: 1px solid rgba(148, 163, 184, 0.25);
        color: #38e58d;
        border-radius: 999px;
        padding: 0.34rem 0.72rem;
        font-size: 0.78rem;
        font-weight: 700;
      }
      #${MODAL_ID} .c-icon-btn {
        width: 36px; height: 36px; border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.24);
        background: rgba(15, 23, 42, 0.85); color: #e2e8f0;
        cursor: pointer; font-size: 1.05rem; display: grid; place-items: center;
      }
      #${MODAL_ID} .c-icon-btn:hover { border-color: #38e58d; color: #38e58d; }
      #${MODAL_ID} .c-level-card {
        flex-shrink: 0;
        background: linear-gradient(180deg, rgba(18, 28, 42, 0.95), rgba(13, 19, 29, 0.95));
        border: 1px solid rgba(148, 163, 184, 0.18);
        border-radius: 12px; padding: 0.75rem 0.9rem;
      }
      #${MODAL_ID} .c-level-head {
        display: flex; justify-content: space-between; align-items: center;
        font-size: 0.82rem; margin-bottom: 0.45rem; gap: 0.5rem; flex-wrap: wrap;
      }
      #${MODAL_ID} .c-level-bar {
        height: 8px; border-radius: 999px;
        background: rgba(148, 163, 184, 0.18); overflow: hidden;
      }
      #${MODAL_ID} .c-level-fill {
        height: 100%; border-radius: 999px;
        background: linear-gradient(90deg, #d97706, #e2e8f0, #fbbf24);
        transition: width 0.25s ease;
      }
      #${MODAL_ID} .c-tabs {
        display: flex; align-items: center; gap: 0.4rem; flex-shrink: 0;
        min-height: 46px; overflow-x: auto; overflow-y: hidden;
        border-bottom: 1px solid rgba(148, 163, 184, 0.18); padding-bottom: 0.55rem;
      }
      #${MODAL_ID} .c-tab {
        flex: 0 0 auto; height: 36px; line-height: 1;
        display: inline-flex; align-items: center; justify-content: center;
        border: 1px solid rgba(148, 163, 184, 0.22);
        background: rgba(15, 23, 42, 0.75); color: #cbd5e1;
        padding: 0 0.85rem; border-radius: 9px; font-size: 0.82rem; font-weight: 700;
        cursor: pointer; white-space: nowrap;
      }
      #${MODAL_ID} .c-tab.active { color: #06120c; background: #38e58d; border-color: #38e58d; }
      #${MODAL_ID} .c-promo-strip {
        flex-shrink: 0; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem;
        background: linear-gradient(90deg, rgba(245, 158, 11, 0.14), rgba(56, 229, 141, 0.12));
        border: 1px solid rgba(245, 158, 11, 0.32); border-radius: 12px; padding: 0.7rem 0.9rem; cursor: pointer;
      }
      #${MODAL_ID} .c-section {
        background: rgba(15, 23, 42, 0.72); border: 1px solid rgba(148, 163, 184, 0.18);
        border-radius: 12px; padding: 0.95rem; margin-bottom: 0.75rem;
      }
      #${MODAL_ID} .c-section:last-child { margin-bottom: 0; }
      #${MODAL_ID} .c-sec-head { display: flex; justify-content: space-between; align-items: center; gap: 0.6rem; margin-bottom: 0.8rem; }
      #${MODAL_ID} .c-rows { display: grid; }
      #${MODAL_ID} .c-row {
        display: flex; justify-content: space-between; align-items: center; gap: 0.8rem;
        padding: 0.72rem 0; border-top: 1px solid rgba(148, 163, 184, 0.12); font-size: 0.86rem;
      }
      #${MODAL_ID} .c-row:first-child { border-top: none; padding-top: 0; }
      #${MODAL_ID} .c-row span { color: #94a3b8; }
      #${MODAL_ID} .c-badge-ok {
        background: rgba(56, 229, 141, 0.16); color: #38e58d;
        border: 1px solid rgba(56, 229, 141, 0.35);
        padding: 0.16rem 0.55rem; border-radius: 999px; font-size: 0.74rem; font-weight: 700;
      }
      #${MODAL_ID} .c-grid-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.7rem; }
      #${MODAL_ID} .c-id-card {
        display: flex; justify-content: space-between; align-items: center; gap: 0.75rem;
        background: rgba(13, 19, 29, 0.9); border: 1px solid rgba(148, 163, 184, 0.18);
        border-radius: 10px; padding: 0.7rem 0.85rem; margin-bottom: 0.55rem;
      }
      #${MODAL_ID} .c-tiers-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.65rem; margin-top: 0.5rem; }
      #${MODAL_ID} .c-tier-card {
        background: rgba(13, 19, 29, 0.9); border: 1px solid rgba(148, 163, 184, 0.18);
        border-radius: 11px; padding: 0.75rem; font-size: 0.8rem;
      }
      #${MODAL_ID} .c-tier-card.is-unlocked { border-color: rgba(56, 229, 141, 0.5); box-shadow: inset 0 0 0 1px rgba(56, 229, 141, 0.18); }
      #${MODAL_ID} .c-tier-card ul { margin: 0.45rem 0 0; padding-left: 1rem; display: grid; gap: 0.25rem; color: #cbd5e1; }
      #${MODAL_ID} .c-google-btn {
        width: 100%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.6rem;
        padding: 0.72rem 1rem;
        border-radius: 10px;
        border: 1px solid rgba(226, 232, 240, 0.28);
        background: #ffffff;
        color: #0f172a;
        font-weight: 700;
        font-size: 0.88rem;
        cursor: pointer;
        transition: transform 0.12s ease, opacity 0.15s ease;
      }
      #${MODAL_ID} .c-google-btn:hover:not(:disabled) { opacity: 0.95; transform: translateY(-1px); }
      #${MODAL_ID} .c-google-btn:disabled { opacity: 0.65; cursor: not-allowed; }
      #${MODAL_ID} .c-divider {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        color: #94a3b8;
        font-size: 0.74rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        margin: 0.2rem 0;
      }
      #${MODAL_ID} .c-divider::before,
      #${MODAL_ID} .c-divider::after {
        content: '';
        flex: 1;
        height: 1px;
        background: rgba(148, 163, 184, 0.2);
      }
    `;
    document.head.appendChild(style);
  }

  async function signInWithGoogle() {
    const sb = getSupabase();
    if (!sb) {
      toast('Supabase no está disponible');
      return;
    }

    const msgEl = document.getElementById('cAuthMsg');
    const googleBtn = document.getElementById('cGoogleAuthBtn');
    if (googleBtn) googleBtn.disabled = true;
    if (msgEl) {
      msgEl.style.color = '#94a3b8';
      msgEl.textContent = 'Redirigiendo a Google…';
    }

    try {
      const redirectTo = `${window.location.origin}${window.location.pathname}`;
      const { error } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account'
          }
        }
      });
      if (error) throw error;
    } catch (err) {
      playSound('order_rejected');
      if (googleBtn) googleBtn.disabled = false;
      if (msgEl) {
        msgEl.style.color = '#f87171';
        msgEl.textContent = err.message || 'No se pudo iniciar sesión con Google.';
      }
    }
  }

  async function syncGoogleProfileIfNeeded(user) {
    const sb = getSupabase();
    if (!sb || !user?.id) return;
    try {
      const { data: existing } = await sb
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      const fullName =
        existing?.full_name ||
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        '';

      const payload = {
        id: user.id,
        email: user.email || existing?.email || '',
        full_name: fullName,
        phone: existing?.phone || user.user_metadata?.phone || '',
        username: existing?.username || '',
        bio: existing?.bio || '',
        banner_color: existing?.banner_color || '#38e58d',
        updated_at: new Date().toISOString()
      };

      const { data } = await sb
        .from('profiles')
        .upsert(payload, { onConflict: 'id' })
        .select()
        .maybeSingle();

      window.currentProfile = data || existing || payload;
      if (typeof window.renderAccountUI === 'function') window.renderAccountUI();
    } catch {}
  }

  function bindAuthListener() {
    if (authListenerBound) return;
    const sb = getSupabase();
    if (!sb?.auth?.onAuthStateChange) return;
    authListenerBound = true;

    sb.auth.onAuthStateChange(async (event, session) => {
      const user = session?.user || null;
      window.currentUser = user;

      if (user && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        await syncGoogleProfileIfNeeded(user);
        await fetchUserOrders();
        const modal = document.getElementById(MODAL_ID);
        if (modal?.classList.contains('open')) {
          syncHeaderSummary(modal);
          if (activeTab === 'login' || activeTab === 'register' || activeTab === 'perfil') {
            renderCuentaView('perfil');
          }
        }
      } else if (!user && event === 'SIGNED_OUT') {
        window.currentProfile = null;
        if (typeof window.renderAccountUI === 'function') window.renderAccountUI();
      }
    });
  }

  function ensureModalDom() {
    injectModalStyles();
    bindAuthListener();
    let modal = document.getElementById(MODAL_ID);
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `
      <div class="cuenta-shell" role="dialog" aria-modal="true" aria-labelledby="cuentaModalTitle">
        <div class="c-topbar">
          <div class="c-user">
            <div class="c-avatar" id="cuentaAvatar">DR</div>
            <div>
              <div class="c-user-title" id="cuentaModalTitle">Mi cuenta</div>
              <div class="c-user-sub" id="cuentaModalEmail">Inicia sesión para gestionar tu cuenta</div>
            </div>
          </div>
          <div class="c-top-actions">
            <span class="c-pill mono" id="cuentaPointsPill">0 PTS</span>
            <button type="button" class="c-icon-btn" id="cuentaTopLogoutBtn" title="Cerrar sesión" aria-label="Cerrar sesión">↪</button>
            <button type="button" class="c-icon-btn" id="cuentaCloseBtn" title="Cerrar" aria-label="Cerrar">×</button>
          </div>
        </div>

        <div class="c-level-card" id="cuentaLevelCard">
          <div class="c-level-head">
            <strong id="cuentaLevelLabel">Sin nivel · 0 PTS</strong>
            <span class="mono" style="color:#94a3b8;font-size:0.76rem;" id="cuentaLevelMeta">Faltan 10 PTS para Nivel 1</span>
          </div>
          <div class="c-level-bar">
            <div class="c-level-fill" id="cuentaLevelFill" style="width:0%;"></div>
          </div>
        </div>

        <div class="c-tabs" role="tablist">
          <button type="button" class="c-tab" data-tab="perfil">Perfil</button>
          <button type="button" class="c-tab" data-tab="pagos">Pagos</button>
          <button type="button" class="c-tab" data-tab="ids">Registrar ID</button>
          <button type="button" class="c-tab" data-tab="configuracion">Configuración</button>
        </div>

        <div class="c-promo-strip" id="cuentaPromoStrip">
          <div>
            <strong style="font-size:0.86rem;display:block;">Registrar o verificar ID de jugador</strong>
            <small style="color:#cbd5e1;font-size:0.78rem;">Guarda tu UID de Free Fire, MLBB, Roblox o línea EC para recargas rápidas.</small>
          </div>
          <span class="mono" style="font-size:0.8rem;color:#38e58d;font-weight:700;">IR →</span>
        </div>

        <div id="cuentaModalBody"></div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => { if (e.target === modal) closeCuentaModal(); });
    modal.querySelector('#cuentaCloseBtn')?.addEventListener('click', closeCuentaModal);
    modal.querySelector('#cuentaPromoStrip')?.addEventListener('click', () => renderCuentaView('ids'));
    modal.querySelectorAll('.c-tab').forEach((btn) => btn.addEventListener('click', () => renderCuentaView(btn.dataset.tab)));

    modal.querySelector('#cuentaTopLogoutBtn')?.addEventListener('click', async () => {
      const sb = getSupabase();
      if (!sb || !getCurrentUser()) return;
      await sb.auth.signOut();
      window.currentUser = null;
      window.currentProfile = null;
      if (typeof window.renderAccountUI === 'function') window.renderAccountUI();
      playSound('close');
      toast('Sesión cerrada');
      renderCuentaView('login');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) closeCuentaModal();
    });

    return modal;
  }

  function getSavedCodes() {
    try {
      const arr = JSON.parse(localStorage.getItem(STORAGE_ORDERS_KEY) || '[]');
      return Array.isArray(arr) ? arr.map((c) => String(c).toUpperCase()).slice(0, 25) : [];
    } catch { return []; }
  }

  async function fetchUserOrders() {
    const sb = getSupabase();
    const user = getCurrentUser();
    const codes = getSavedCodes();

    if (!sb) {
      ordersCache = Array.isArray(window.myOrders) ? window.myOrders : [];
      return ordersCache;
    }

    const merged = new Map();
    try {
      if (user?.id) {
        const { data } = await sb.from('orders').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(25);
        (data || []).forEach((r) => merged.set(r.id ?? r.order_code, r));
      }
      if (codes.length) {
        const { data } = await sb.from('orders').select('*').in('order_code', codes).order('created_at', { ascending: false }).limit(25);
        (data || []).forEach((r) => merged.set(r.id ?? r.order_code, r));
      }
    } catch {}

    ordersCache = [...merged.values()].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    window.myOrders = ordersCache;
    return ordersCache;
  }

  async function fetchSavedIds() {
    const localIds = getLocalSavedIds();
    const sb = getSupabase();
    const user = getCurrentUser();
    if (!sb || !user?.id) return localIds;

    try {
      const { data, error } = await sb.from('player_verifications').select('player_id, game, nickname, level, likes, status').eq('user_id', user.id).limit(25);
      if (!error && Array.isArray(data) && data.length) {
        const map = new Map();
        localIds.forEach((x) => map.set(`${x.game}:${x.player_id}`, x));
        data.forEach((r) => {
          const g = r.game || 'Free Fire';
          map.set(`${g}:${r.player_id}`, { game: g, player_id: String(r.player_id), nickname: r.nickname || '', status: r.status || 'pendiente' });
        });
        return [...map.values()];
      }
    } catch {}
    return localIds;
  }

  function syncHeaderSummary(modal) {
    const user = getCurrentUser();
    const profile = getCurrentProfile();
    const orders = ordersCache.length ? ordersCache : (window.myOrders || []);
    const stats = computeLevelStats(orders);

    const fullName = profile?.full_name || user?.user_metadata?.full_name || user?.user_metadata?.name || 'Mi cuenta';
    const email = user?.email || 'Inicia sesión para gestionar tu cuenta';
    const accent = profile?.banner_color || '#38e58d';
    const initials = fullName.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'DR';

    const avatarEl = modal.querySelector('#cuentaAvatar');
    if (avatarEl) {
      avatarEl.textContent = initials;
      avatarEl.style.setProperty('--c-accent', accent);
      avatarEl.classList.remove('c-frame-bronze', 'c-frame-silver', 'c-frame-gold');
      if (stats.tier?.frameClass) avatarEl.classList.add(stats.tier.frameClass);
    }

    modal.querySelector('#cuentaModalTitle').textContent = user ? fullName : 'Mi cuenta';
    modal.querySelector('#cuentaModalEmail').textContent = email;
    modal.querySelector('#cuentaPointsPill').textContent = `${stats.pts} PTS`;

    if (stats.tier) {
      modal.querySelector('#cuentaLevelLabel').textContent = `Nivel ${stats.tier.level} · ${stats.tier.name}`;
      modal.querySelector('#cuentaLevelMeta').textContent = stats.nextTier
        ? `Faltan ${stats.ptsToNext} PTS para Nivel ${stats.nextTier.level} (${stats.acceptedCount} aceptados)`
        : `Nivel máximo · ${stats.acceptedCount} aceptados`;
    } else {
      modal.querySelector('#cuentaLevelLabel').textContent = 'Sin nivel · Bronce pendiente';
      modal.querySelector('#cuentaLevelMeta').textContent = `Faltan ${stats.ptsToNext} PTS para Nivel 1 (≤$0.75: mín. ${LOW_PRICE_MIN_PTS} PTS)`;
    }

    modal.querySelector('#cuentaLevelFill').style.width = `${stats.progress}%`;
    modal.querySelector('#cuentaTopLogoutBtn').style.display = user ? 'grid' : 'none';
  }

  function renderAuthTab(body) {
    const isRegister = authMode === 'register';
    body.innerHTML = `
      <div class="c-section">
        <button type="button" class="c-google-btn" id="cGoogleAuthBtn">
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
            <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>
            <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
            <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>
          </svg>
          <span>Continuar con Google</span>
        </button>

        <div class="c-divider">o con correo y contraseña</div>

        <div class="seg-control" style="margin-bottom:0.85rem;">
          <button type="button" class="seg-btn ${!isRegister ? 'active' : ''}" id="cAuthLoginTab">Iniciar sesión</button>
          <button type="button" class="seg-btn ${isRegister ? 'active' : ''}" id="cAuthRegTab">Crear cuenta</button>
        </div>
        <form id="cAuthForm" style="display:flex;flex-direction:column;gap:0.65rem;">
          ${isRegister ? `<div class="field"><label>Nombre completo</label><input id="cAuthName" type="text" required placeholder="Tu nombre" /></div>` : ''}
          <div class="field"><label>Correo electrónico</label><input id="cAuthEmail" type="email" required placeholder="correo@ejemplo.com" /></div>
          ${isRegister ? `<div class="field"><label>Teléfono / WhatsApp</label><input id="cAuthPhone" type="tel" placeholder="0991234567" /></div>` : ''}
          <div class="field"><label>Contraseña</label><input id="cAuthPass" type="password" required minlength="6" placeholder="Mínimo 6 caracteres" /></div>
          <button type="submit" class="btn-solid full" id="cAuthSubmit">${isRegister ? 'Crear y guardar' : 'Entrar'}</button>
          <small id="cAuthMsg" style="color:#94a3b8;min-height:1rem;"></small>
        </form>
      </div>
    `;
    body.querySelector('#cGoogleAuthBtn')?.addEventListener('click', signInWithGoogle);
    body.querySelector('#cAuthLoginTab')?.addEventListener('click', () => { authMode = 'login'; renderCuentaView('login'); });
    body.querySelector('#cAuthRegTab')?.addEventListener('click', () => { authMode = 'register'; renderCuentaView('register'); });
    body.querySelector('#cAuthForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const sb = getSupabase();
      if (!sb) return;
      const btn = body.querySelector('#cAuthSubmit');
      const msg = body.querySelector('#cAuthMsg');
      btn.disabled = true;
      msg.textContent = isRegister ? 'Creando cuenta…' : 'Verificando sesión…';
      const fullName = body.querySelector('#cAuthName')?.value.trim() || '';
      const email = body.querySelector('#cAuthEmail')?.value.trim() || '';
      const phone = body.querySelector('#cAuthPhone')?.value.trim() || '';
      const password = body.querySelector('#cAuthPass')?.value || '';
      try {
        if (isRegister) {
          const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: fullName, phone } } });
          if (error) throw error;
          if (data?.session?.user) {
            window.currentUser = data.session.user;
            await sb.from('profiles').upsert({ id: data.session.user.id, email, full_name: fullName, phone, updated_at: new Date().toISOString() }, { onConflict: 'id' });
            playSound('order_accepted'); toast('Cuenta creada'); renderCuentaView('perfil');
          } else { msg.style.color = '#38e58d'; msg.textContent = 'Revisa tu correo para confirmar la cuenta.'; }
        } else {
          const { data, error } = await sb.auth.signInWithPassword({ email, password });
          if (error) throw error;
          window.currentUser = data.user;
          playSound('order_accepted'); toast('Sesión iniciada'); renderCuentaView('perfil');
        }
      } catch (err) {
        playSound('order_rejected'); msg.style.color = '#f87171'; msg.textContent = err.message || 'Error al autenticar.';
      } finally { btn.disabled = false; }
    });
  }

  function renderPerfilTab(body) {
    const user = getCurrentUser();
    const profile = getCurrentProfile() || {};
    const stats = computeLevelStats(ordersCache.length ? ordersCache : (window.myOrders || []));
    const fullName = profile.full_name || user.user_metadata?.full_name || user.user_metadata?.name || 'Sin nombre';
    const phone = profile.phone || user.user_metadata?.phone || '—';
    const username = profile.username ? `@${profile.username}` : '—';
    const bio = profile.bio || '—';
    const currentLevelLabel = stats.tier ? `Nivel ${stats.tier.level} · ${stats.tier.name}` : 'Sin nivel (mín. 10 PTS)';

    const tiersHtml = `
      <div class="c-section">
        <div class="c-sec-head">
          <div>
            <strong style="font-size:0.96rem;display:block;">Niveles y beneficios</strong>
            <small style="color:#94a3b8;">Aceptados: $${stats.acceptedUsd.toFixed(2)} · Escudo ≤$${MAX_LOW_PRICE_USD.toFixed(2)} = mín. ${LOW_PRICE_MIN_PTS} PTS</small>
          </div>
        </div>
        <div class="c-tiers-grid">
          ${[...LEVEL_TIERS].reverse().map((t) => {
            const unlocked = stats.pts >= t.minPts;
            return `
              <div class="c-tier-card ${unlocked ? 'is-unlocked' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;">
                  <strong>Nivel ${t.level} · ${esc(t.name)}</strong>
                  <span class="mono" style="color:${unlocked ? '#38e58d' : '#94a3b8'};">${t.minPts} PTS</span>
                </div>
                <ul>${t.benefits.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    if (!editingProfile) {
      body.innerHTML = `
        <div class="c-section">
          <div class="c-sec-head">
            <div><strong style="font-size:1rem;display:block;">Mi perfil</strong><small style="color:#94a3b8;">Información de tu cuenta en Supabase</small></div>
            <button type="button" class="btn-flat" id="cEditProfileBtn">Editar</button>
          </div>
          <div class="c-rows">
            <div class="c-row"><span>Correo electrónico</span><strong>${esc(user.email || '—')}</strong></div>
            <div class="c-row"><span>Nombre completo</span><strong>${esc(fullName)}</strong></div>
            <div class="c-row"><span>Alias</span><strong class="mono">${esc(username)}</strong></div>
            <div class="c-row"><span>Nivel y marco</span><strong class="mono" style="color:#fbbf24;">${esc(currentLevelLabel)}</strong></div>
            <div class="c-row"><span>Puntos aceptados</span><strong class="mono" style="color:#38e58d;">${stats.pts} PTS</strong></div>
            <div class="c-row"><span>Estado</span><span class="c-badge-ok">Activa</span></div>
            <div class="c-row"><span>Teléfono / WhatsApp</span><strong class="mono">${esc(phone)}</strong></div>
            <div class="c-row"><span>Biografía</span><strong>${esc(bio)}</strong></div>
          </div>
        </div>
        ${tiersHtml}
      `;
      body.querySelector('#cEditProfileBtn')?.addEventListener('click', () => { editingProfile = true; renderCuentaView('perfil'); });
      return;
    }

    body.innerHTML = `
      <div class="c-section">
        <div class="c-sec-head"><strong>Editar perfil</strong><button type="button" class="btn-ghost" id="cCancelEditBtn">Cancelar</button></div>
        <form id="cProfileForm" style="display:flex;flex-direction:column;gap:0.7rem;">
          <div class="c-grid-form">
            <div class="field"><label>Nombre completo</label><input id="cNameIn" type="text" value="${esc(profile.full_name || user.user_metadata?.full_name || '')}" /></div>
            <div class="field"><label>Alias (@usuario)</label><input id="cUserIn" type="text" value="${esc(profile.username || '')}" /></div>
            <div class="field"><label>Teléfono</label><input id="cPhoneIn" type="tel" value="${esc(profile.phone || user.user_metadata?.phone || '')}" /></div>
            <div class="field"><label>Color de portada</label><input id="cColorIn" type="color" value="${esc(profile.banner_color || '#38e58d')}" style="height:40px;padding:0.15rem;" /></div>
          </div>
          <div class="field"><label>Biografía</label><input id="cBioIn" type="text" value="${esc(profile.bio || '')}" placeholder="Descripción corta" /></div>
          <button type="submit" class="btn-solid full" id="cSaveProfileBtn">Guardar cambios</button>
          <small id="cProfileMsg" style="color:#94a3b8;"></small>
        </form>
      </div>
    `;

    body.querySelector('#cCancelEditBtn')?.addEventListener('click', () => { editingProfile = false; renderCuentaView('perfil'); });
    body.querySelector('#cProfileForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const sb = getSupabase();
      if (!sb) return;
      const btn = body.querySelector('#cSaveProfileBtn');
      const msg = body.querySelector('#cProfileMsg');
      btn.disabled = true;
      const payload = {
        id: user.id, email: user.email,
        full_name: body.querySelector('#cNameIn').value.trim(),
        username: body.querySelector('#cUserIn').value.trim().replace(/^@+/, ''),
        phone: body.querySelector('#cPhoneIn').value.trim(),
        bio: body.querySelector('#cBioIn').value.trim(),
        banner_color: body.querySelector('#cColorIn').value || '#38e58d',
        updated_at: new Date().toISOString()
      };
      try {
        await sb.auth.updateUser({ data: { full_name: payload.full_name, phone: payload.phone } });
        const { data, error } = await sb.from('profiles').upsert(payload, { onConflict: 'id' }).select().single();
        if (error) throw error;
        window.currentProfile = data || payload;
        if (typeof window.renderAccountUI === 'function') window.renderAccountUI();
        editingProfile = false; playSound('order_accepted'); toast('Perfil actualizado'); renderCuentaView('perfil');
      } catch (err) {
        playSound('order_rejected'); msg.style.color = '#f87171'; msg.textContent = err.message || 'No se pudo guardar.';
      } finally { btn.disabled = false; }
    });
  }

  async function renderPagosTab(body) {
    body.innerHTML = '<div class="c-section"><p style="color:#94a3b8;">Cargando historial de pagos…</p></div>';
    const orders = await fetchUserOrders();
    const stats = computeLevelStats(orders);

    body.innerHTML = `
      <div class="c-section">
        <div class="c-sec-head">
          <div><strong style="font-size:1rem;display:block;">Pagos y pedidos</strong><small style="color:#94a3b8;">${orders.length} registrados · ${stats.pts} PTS por ${stats.acceptedCount} aceptados</small></div>
          <button type="button" class="btn-flat" id="cOpenFullPaymentsBtn">Abrir visor completo</button>
        </div>
        <div id="cOrdersList">
          ${orders.length ? orders.map((o) => {
            const st = normalizeOrderStatus(o.status);
            const orderPts = computeOrderPoints(o);
            const orderKey = String(o.id ?? o.order_code);
            const items = Array.isArray(o.items) ? o.items.map((it) => `${esc(it.productName || 'Item')} (${esc(it.planName || '')})`).join(', ') : 'Pedido';
            const missingInvoice = !st.isAccepted && st.label === 'PENDIENTE' && !hasOrderReceipt(o);
            const draft = receiptDrafts.get(orderKey);

            return `
              <div class="c-id-card" style="flex-direction:column;align-items:stretch;gap:0.55rem;" data-order-key="${esc(orderKey)}">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;">
                  <div>
                    <strong class="mono">${esc(o.order_code || o.id)}</strong>
                    <div style="font-size:0.82rem;color:#cbd5e1;">${items}</div>
                    <small style="color:#94a3b8;">${esc(o.payment_method || '—')}${st.isAccepted ? ` · +${orderPts} PTS` : ''}</small>
                  </div>
                  <div style="text-align:right;">
                    <div class="mono" style="font-weight:700;margin-bottom:0.25rem;">$${Number(o.total_usd || 0).toFixed(2)}</div>
                    <span class="st-badge ${st.cls}">${st.label}</span>
                  </div>
                </div>

                ${missingInvoice ? `
                  <div style="border-top:1px solid rgba(148,163,184,0.14);padding-top:0.55rem;display:flex;flex-direction:column;gap:0.5rem;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
                      <small style="color:#fbbf24;">Pedido pendiente sin factura/comprobante.</small>
                      <label class="btn-flat" style="cursor:pointer;margin:0;">
                        Subir factura
                        <input type="file" accept="image/*" class="c-invoice-input" data-order-key="${esc(orderKey)}" style="display:none;" />
                      </label>
                    </div>

                    ${draft ? `
                      <div style="background:#090e17;border:1px solid rgba(148,163,184,0.22);border-radius:8px;padding:0.55rem;display:flex;flex-direction:column;gap:0.45rem;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
                          <small class="mono" style="color:#cbd5e1;">Vista previa: ${esc(draft.file.name)}</small>
                          <button type="button" class="btn-ghost c-invoice-clear" data-order-key="${esc(orderKey)}">Quitar</button>
                        </div>
                        <img src="${esc(draft.previewUrl)}" alt="Vista previa de factura" style="max-height:190px;width:100%;object-fit:contain;border-radius:6px;border:1px solid rgba(148,163,184,0.18);" />
                        <button type="button" class="btn-solid c-invoice-send" data-order-key="${esc(orderKey)}">Enviar factura a Cloudinary</button>
                      </div>
                    ` : ''}
                    <small class="c-invoice-msg" data-order-key="${esc(orderKey)}" style="color:#94a3b8;"></small>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('') : '<p style="color:#94a3b8;">Aún no tienes pedidos registrados.</p>'}
        </div>
      </div>
    `;

    body.querySelector('#cOpenFullPaymentsBtn')?.addEventListener('click', () => {
      closeCuentaModal();
      document.getElementById('openPaymentsBtn')?.click();
    });

    body.querySelectorAll('.c-invoice-input').forEach((input) => {
      input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
          toast('Selecciona una imagen válida');
          return;
        }
        if (file.size > 6 * 1024 * 1024) {
          toast('La imagen supera los 6 MB');
          return;
        }
        const key = input.dataset.orderKey;
        const prev = receiptDrafts.get(key);
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        receiptDrafts.set(key, { file, previewUrl: URL.createObjectURL(file) });
        renderPagosTab(body);
      });
    });

    body.querySelectorAll('.c-invoice-clear').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.orderKey;
        const prev = receiptDrafts.get(key);
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        receiptDrafts.delete(key);
        renderPagosTab(body);
      });
    });

    body.querySelectorAll('.c-invoice-send').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.orderKey;
        const draft = receiptDrafts.get(key);
        const order = orders.find((o) => String(o.id ?? o.order_code) === String(key));
        const msgEl = body.querySelector(`.c-invoice-msg[data-order-key="${CSS.escape(key)}"]`);
        if (!draft || !order) return;

        btn.disabled = true;
        if (msgEl) {
          msgEl.style.color = '#94a3b8';
          msgEl.textContent = 'Subiendo factura a Cloudinary…';
        }

        try {
          const uploaded = await uploadReceiptToCloudinary(draft.file, order);
          const sb = getSupabase();
          if (sb && order.id != null) {
            const payload = uploaded.storage === 'cloudinary'
              ? {
                  receipt_url: uploaded.url,
                  admin_note: [order.admin_note, `EN VERIFICACIÓN · ${uploaded.url}`].filter(Boolean).join(' · '),
                  updated_at: new Date().toISOString()
                }
              : { updated_at: new Date().toISOString() };

            const { error } = await sb.from('orders').update(payload).eq('id', order.id);
            if (error && !/receipt_url/i.test(error.message)) throw error;
            if (error && /receipt_url/i.test(error.message)) {
              const nextNote = [order.admin_note, `EN VERIFICACIÓN · ${uploaded.url}`].filter(Boolean).join(' · ');
              const { error: noteErr } = await sb.from('orders').update({ admin_note: nextNote, updated_at: new Date().toISOString() }).eq('id', order.id);
              if (noteErr) throw noteErr;
            }
          }

          if (draft.previewUrl) URL.revokeObjectURL(draft.previewUrl);
          receiptDrafts.delete(key);
          playSound('order_created');
          toast('Factura enviada');
          await renderPagosTab(body);
        } catch (err) {
          playSound('order_rejected');
          if (msgEl) {
            msgEl.style.color = '#f87171';
            msgEl.textContent = err.message || 'No se pudo enviar la factura.';
          }
          btn.disabled = false;
        }
      });
    });
  }

  async function renderIdsTab(body) {
    const ids = await fetchSavedIds();
    body.innerHTML = `
      <div class="c-section">
        <div class="c-sec-head"><div><strong style="font-size:1rem;display:block;">Registrar ID de jugador</strong><small style="color:#94a3b8;">Guarda y envía tu ID a verificación</small></div></div>
        <form id="cRegisterIdForm" class="c-grid-form" style="margin-bottom:0.85rem;">
          <div class="field"><label>Juego / Servicio</label><select id="cIdGame" style="width:100%;background:#090e17;border:1px solid rgba(148,163,184,0.25);color:#eef3f9;padding:0.62rem 0.7rem;border-radius:8px;"><option value="Free Fire">Free Fire</option><option value="Mobile Legends">Mobile Legends</option><option value="Roblox">Roblox</option><option value="Blood Strike">Blood Strike</option><option value="PUBG Mobile">PUBG Mobile</option><option value="Línea EC">Línea EC (Claro/CNT/Tigo)</option></select></div>
          <div class="field"><label>ID de jugador / número</label><input id="cIdValue" type="text" required placeholder="Ej. 10105401263" /></div>
          <div class="field"><label>Apodo (opcional)</label><input id="cIdNick" type="text" placeholder="Ej. AndyEC" /></div>
          <div style="display:flex;align-items:flex-end;"><button type="submit" class="btn-solid full" id="cSaveIdBtn">Guardar y verificar</button></div>
        </form>
        <small id="cIdMsg" style="display:block;margin-bottom:0.75rem;color:#94a3b8;"></small>
        <div id="cIdsList">
          ${ids.length ? ids.map((item) => `
            <div class="c-id-card">
              <div><strong>${esc(item.game)}</strong> · <span class="mono">${esc(item.player_id)}</span>${item.nickname ? `<div style="font-size:0.78rem;color:#94a3b8;">Nick: ${esc(item.nickname)}</div>` : ''}</div>
              <div style="display:flex;align-items:center;gap:0.45rem;"><span class="c-badge-ok">${esc(item.status || 'guardado')}</span><button type="button" class="btn-ghost c-del-id" data-game="${esc(item.game)}" data-id="${esc(item.player_id)}">Quitar</button></div>
            </div>
          `).join('') : '<p style="color:#94a3b8;">No tienes IDs registrados todavía.</p>'}
        </div>
      </div>
    `;
    body.querySelector('#cRegisterIdForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const game = body.querySelector('#cIdGame').value;
      const player_id = body.querySelector('#cIdValue').value.trim();
      const nickname = body.querySelector('#cIdNick').value.trim();
      const msg = body.querySelector('#cIdMsg');
      if (!player_id) return;
      saveLocalId({ game, player_id, nickname, status: 'pendiente' });
      const sb = getSupabase(); const user = getCurrentUser();
      if (sb) { try { await sb.from('player_verifications').upsert({ player_id, game, nickname: nickname || null, user_id: user?.id || null, status: 'pendiente' }, { onConflict: 'player_id' }); } catch {} }
      playSound('order_created'); toast('ID guardado'); msg.style.color = '#38e58d'; msg.textContent = `ID ${player_id} registrado.`; renderIdsTab(body);
    });
    body.querySelectorAll('.c-del-id').forEach((btn) => btn.addEventListener('click', () => { removeLocalId(btn.dataset.game, btn.dataset.id); playSound('close'); renderIdsTab(body); }));
  }

  function renderConfigTab(body) {
    const soundOn = localStorage.getItem('mitadpay_sound_enabled_v1') !== 'false';
    body.innerHTML = `
      <div class="c-section">
        <div class="c-sec-head"><div><strong style="font-size:1rem;display:block;">Configuración</strong><small style="color:#94a3b8;">Preferencias de interfaz y sesión</small></div></div>
        <div class="c-rows">
          <div class="c-row"><div><strong>Efectos de sonido</strong><div style="font-size:0.78rem;color:#94a3b8;">Alertas al crear, aceptar o rechazar pedidos</div></div><button type="button" class="btn-flat" id="cToggleSoundBtn">${soundOn ? 'Activado' : 'Silenciado'}</button></div>
          <div class="c-row"><div><strong>Perfil público</strong><div style="font-size:0.78rem;color:#94a3b8;">Abrir vista de perfiles y comunidad</div></div><button type="button" class="btn-flat" id="cOpenProfilesBtn">Abrir</button></div>
          <div class="c-row"><div><strong>Cerrar sesión</strong><div style="font-size:0.78rem;color:#94a3b8;">Salir de tu cuenta actual en este navegador</div></div><button type="button" class="btn-flat danger" id="cConfigLogoutBtn">Salir</button></div>
        </div>
      </div>
    `;
    body.querySelector('#cToggleSoundBtn')?.addEventListener('click', () => { if (typeof window.toggleMitadPaySound === 'function') window.toggleMitadPaySound(); renderConfigTab(body); });
    body.querySelector('#cOpenProfilesBtn')?.addEventListener('click', () => { closeCuentaModal(); document.getElementById('openProfilesViewBtn')?.click(); });
    body.querySelector('#cConfigLogoutBtn')?.addEventListener('click', async () => {
      const sb = getSupabase(); if (!sb) return;
      await sb.auth.signOut(); window.currentUser = null; window.currentProfile = null;
      if (typeof window.renderAccountUI === 'function') window.renderAccountUI();
      playSound('close'); toast('Sesión cerrada'); renderCuentaView('login');
    });
  }

  async function renderCuentaView(tab = activeTab) {
    activeTab = tab;
    const modal = ensureModalDom();
    const body = modal.querySelector('#cuentaModalBody');
    const user = getCurrentUser();
    syncHeaderSummary(modal);
    modal.querySelectorAll('.c-tab').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tab));

    if (!user && (tab === 'perfil' || tab === 'login' || tab === 'register')) {
      if (tab === 'register') authMode = 'register';
      if (tab === 'login') authMode = 'login';
      renderAuthTab(body);
      return;
    }
    if (tab === 'pagos') return renderPagosTab(body);
    if (tab === 'ids') return renderIdsTab(body);
    if (tab === 'configuracion') return renderConfigTab(body);
    return renderPerfilTab(body);
  }

  function openCuentaModal(tab = 'perfil') {
    editingProfile = false;
    const modal = ensureModalDom();
    const resolvedTab = !getCurrentUser() && tab === 'perfil' ? 'login' : tab;
    renderCuentaView(resolvedTab);
    fetchUserOrders().then(() => {
      syncHeaderSummary(modal);
      if (activeTab === 'perfil' && getCurrentUser() && !editingProfile) renderPerfilTab(modal.querySelector('#cuentaModalBody'));
    });
    modal.setAttribute('aria-hidden', 'false');
    if (typeof window.openOverlay === 'function') window.openOverlay(modal);
    modal.classList.add('open');
  }

  function closeCuentaModal() {
    clearReceiptDrafts();
    const modal = document.getElementById(MODAL_ID);
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'true');
    if (typeof window.closeOverlay === 'function') window.closeOverlay(modal);
    modal.classList.remove('open');
  }

  window.addEventListener('cuenta:open', (e) => openCuentaModal(e.detail?.tab || 'perfil'));
  window.addEventListener('diamax:realtime-orders', () => {
    const modal = document.getElementById(MODAL_ID);
    if (!modal?.classList.contains('open')) return;
    fetchUserOrders().then(() => {
      syncHeaderSummary(modal);
      if (activeTab === 'pagos') renderPagosTab(modal.querySelector('#cuentaModalBody'));
      if (activeTab === 'perfil' && getCurrentUser() && !editingProfile) renderPerfilTab(modal.querySelector('#cuentaModalBody'));
    });
  });

  window.CuentaUI = {
    open: openCuentaModal,
    close: closeCuentaModal,
    render: renderCuentaView,
    signInWithGoogle
  };
})();