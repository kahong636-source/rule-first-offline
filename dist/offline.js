const $ = selector => document.querySelector(selector);
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let registration;
let ready = false;
let updating = false;
let refreshing = false;
let installTimeout;

function showState(kind, message) {
  ready = kind === 'ready';
  const badge = $('#offline-badge');
  badge.className = `offline-badge ${ready ? 'ready' : kind === 'error' ? 'error' : ''}`;
  badge.textContent = ready ? (navigator.onLine ? '離線可用' : '離線使用中') : kind === 'error' ? '離線版本未就緒' : '正在下載離線版本…';
  $('#offline-title').textContent = ready
    ? (standalone() ? '已保存在此裝置，電腦熄機都可以用' : '下一步：加入主畫面，再從新 icon 開啟')
    : kind === 'error' ? '請保持連線，再下載一次' : '正在準備首次離線使用';
  $('#offline-message').textContent = message ?? (standalone()
    ? '策略同剔選只保存在此裝置。'
    : '新 icon 第一次開啟仍要連線，等顯示「離線可用」後，先設定策略。');
  $('#offline-retry').hidden = kind !== 'error';
  $('#install-card').classList.toggle('compact', standalone() && ready);
  if (ready) clearTimeout(installTimeout);
}

function send(worker, type) {
  return new Promise((resolve, reject) => {
    if (!worker) { reject(new Error('No active worker')); return; }
    const channel = new MessageChannel();
    const timer = setTimeout(() => { channel.port1.close(); reject(new Error('Worker response timed out')); }, 6000);
    channel.port1.onmessage = event => {
      clearTimeout(timer);
      channel.port1.close();
      event.data?.error ? reject(new Error(event.data.error)) : resolve(event.data);
    };
    worker.postMessage({ type }, [channel.port2]);
  });
}

async function checkOffline() {
  try {
    $('#apply-update').hidden = !registration?.waiting;
    const worker = navigator.serviceWorker.controller ?? registration?.active;
    const result = await send(worker, 'OFFLINE_STATUS');
    if (result?.ready && navigator.serviceWorker.controller) {
      showState('ready');
    } else if (result?.ready) {
      showState('pending', '檔案已下載，正在啟用離線版本…');
    } else {
      showState('error', '部分離線檔案未齊。請連接 Internet，再按「重新下載」。');
    }
  } catch {
    if (!ready) showState('error', '未能確認離線檔案。請連接 Internet，再按「重新下載」。');
  }
}

function watch(reg) {
  registration = reg;
  const waiting = () => {
    $('#apply-update').hidden = !registration.waiting;
    if (registration.waiting) $('#offline-message').textContent = '新版本已下載。你可以自行按「更新版本」，目前策略及剔選會保留。';
  };
  const installing = () => {
    const worker = reg.installing;
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') { waiting(); if (!navigator.serviceWorker.controller) checkOffline(); }
      if (worker.state === 'activated') { waiting(); checkOffline(); }
      if (worker.state === 'redundant' && !ready) showState('error', '下載未完成。請確認連線，再按「重新下載」。');
    });
  };
  reg.addEventListener('updatefound', installing);
  installing();
  waiting();
}

async function start() {
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    showState('error', '請用 iPad Safari 開啟 HTTPS 網址安裝。直接從「檔案」開 HTML，無法啟用呢個離線版本。');
    $('#offline-retry').hidden = true;
    return;
  }
  try {
    const scope = new URL('./', import.meta.url).href;
    const existing = await navigator.serviceWorker.getRegistration(scope);
    if (existing) {
      watch(existing);
      if (existing.active) await checkOffline();
      existing.update().catch(() => {});
    } else {
      showState('pending', '首次開啟請保持連線，所有必要檔案完成下載後會顯示「離線可用」。');
      watch(await navigator.serviceWorker.register(new URL('./sw.js', import.meta.url), { scope, updateViaCache: 'none' }));
    }
    if (!ready) installTimeout = setTimeout(() => {
      if (!ready) showState('error', '離線準備仍未完成。請確認連線，再按「重新下載」。');
    }, 20000);
  } catch {
    showState('error', '首次下載需要 Internet 連線。連線後按「重新下載」。');
  }
}

$('#install-help').addEventListener('click', () => {
  $('#install-steps').open = !$('#install-steps').open;
});
$('#offline-retry').addEventListener('click', async () => {
  $('#offline-retry').disabled = true;
  showState('pending', '正在重新檢查及下載離線檔案…');
  try {
    if (registration?.active) {
      await registration.update().catch(() => {});
      if (!registration.installing && !registration.waiting) await send(registration.active, 'REPAIR_OFFLINE');
      await checkOffline();
    } else {
      await start();
    }
    navigator.storage?.persist?.().catch(() => {});
  } catch {
    showState('error', '下載未完成，原有策略仍然保留。請確認連線後再試。');
  } finally { $('#offline-retry').disabled = false; }
});
$('#apply-update').addEventListener('click', () => {
  if (!registration?.waiting) return;
  updating = true;
  $('#apply-update').disabled = true;
  registration.waiting.postMessage({ type: 'ACTIVATE_UPDATE' });
});
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('controllerchange', () => {
  if (updating && !refreshing) { refreshing = true; location.reload(); return; }
  checkOffline();
});
window.addEventListener('online', () => {
  if (ready) showState('ready');
  registration?.update().catch(() => {});
});
window.addEventListener('offline', () => {
  if (ready) showState('ready');
  else showState('error', '離線檔案未下載完成，請先連接 Internet。');
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && registration?.active) checkOffline();
});
start();
