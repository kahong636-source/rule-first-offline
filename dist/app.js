import { STORAGE_KEY, initialState, validateState, activeStrategy, progress, updateState } from './state.js';

const $ = selector => document.querySelector(selector);
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const icons = {
  check: '<path d="m5 12 4 4L19 6"/>',
  edit: '<path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  reset: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  delete: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
  up: '<path d="m6 14 6-6 6 6"/>',
  down: '<path d="m6 10 6 6 6-6"/>',
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m8 12 3 3 5-6"/>',
  bonus: '<path d="m12 3 2.5 6 6.5.5-5 4.5 1.5 7-5.5-3.5L6.5 21 8 14 3 9.5 6.5 9z"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h.01M3 12h.01M3 18h.01"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] ?? icons.list}</svg>`;
let state;
let readBlocked = false;
let storageError = '';
let editing = false;
let dialogAction = null;
let dialogOpener = null;
let toastTimer;

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  state = saved === null ? initialState() : validateState(JSON.parse(saved));
  if (saved === null) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
} catch (error) {
  state = state ?? initialState();
  readBlocked = error instanceof SyntaxError || error.message.startsWith('Invalid');
  storageError = readBlocked
    ? '原有設定暫時無法讀取，已保留原始資料。請重新載入；本次改動暫時唔會保存。'
    : '此瀏覽器暫時無法保存資料。本次改動只會保留到關閉頁面，請檢查瀏覽器儲存設定。';
}

function storageNotice() {
  $('#storage-warning').hidden = !storageError;
  $('#storage-warning').textContent = storageError;
  $('#save-label').textContent = storageError ? '本次改動暫時未能保存' : '設定自動保存在此瀏覽器';
}

function commit(action, message) {
  state = updateState(state, action);
  if (!readBlocked) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageError = '';
    } catch {
      storageError = '此瀏覽器暫時無法保存資料。本次改動只會保留到關閉頁面，請檢查瀏覽器儲存設定。';
    }
  }
  render();
  if (message) toast(message);
}

function toast(message) {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3200);
}

function factorRow(factor, strategy, index, total) {
  const checked = strategy.checked.includes(factor.id);
  const copy = `<span class="factor-copy"><span class="factor-name">${escape(factor.label)}</span>${factor.note ? `<span class="factor-note">${escape(factor.note)}</span>` : ''}</span>`;
  if (editing) return `<div class="factor-row edit-row">
    <span class="edit-factor-mark">${icon(factor.type === 'required' ? 'shield' : 'bonus')}</span>${copy}
    <div class="factor-tools">
      <button class="icon-button" data-action="move-factor" data-id="${escape(factor.id)}" data-direction="-1" aria-label="上移 ${escape(factor.label)}" ${index === 0 ? 'disabled' : ''}>${icon('up')}</button>
      <button class="icon-button" data-action="move-factor" data-id="${escape(factor.id)}" data-direction="1" aria-label="下移 ${escape(factor.label)}" ${index === total - 1 ? 'disabled' : ''}>${icon('down')}</button>
      <button class="icon-button" data-action="edit-factor" data-id="${escape(factor.id)}" aria-label="編輯 ${escape(factor.label)}">${icon('edit')}</button>
      <button class="icon-button danger-hover" data-action="delete-factor" data-id="${escape(factor.id)}" aria-label="刪除 ${escape(factor.label)}">${icon('delete')}</button>
    </div></div>`;
  return `<label class="factor-row check-row ${checked ? 'is-checked' : ''}">
    <input type="checkbox" data-check="${escape(factor.id)}" ${checked ? 'checked' : ''}>
    <span class="checkbox-visual">${icon('check')}</span>${copy}
    <span class="factor-state" aria-hidden="true">${checked ? '已確認' : '待確認'}</span>
  </label>`;
}

function group(type, strategy, info) {
  const required = type === 'required';
  const factors = strategy.factors.filter(f => f.type === type);
  const done = required ? info.requiredDone : info.bonusDone;
  return `<section class="factor-group ${type}-group" aria-labelledby="${type}-title">
    <div class="group-heading"><div class="group-heading-left"><span class="group-icon">${icon(required ? 'shield' : 'bonus')}</span><div><h2 id="${type}-title">${required ? '必要條件' : '加分條件'}</h2><p>${required ? '每一項都要確認' : '額外確認，唔影響必要條件狀態'}</p></div></div>
      <span class="group-count ${factors.length && done === factors.length ? 'complete' : ''}"><strong>${done}</strong><span> / ${factors.length}</span></span></div>
    <div class="factor-list">${factors.length ? factors.map((f, i) => factorRow(f, strategy, i, factors.length)).join('') : `<div class="empty-group"><p>${required ? '未設定必要條件' : '未設定加分條件'}</p><span>${required ? '加入你入場前一定要確認嘅規則。' : '有額外想確認嘅條件，可以加喺呢度。'}</span></div>`}</div>
    ${(editing || !factors.length) ? `<button class="add-factor" data-action="add-factor" data-type="${type}">${icon('plus')} 新增${required ? '必要' : '加分'}條件</button>` : ''}
  </section>`;
}

function render() {
  const focused = document.activeElement;
  const focusInfo = focused?.dataset.check ? { check: focused.dataset.check } : focused?.dataset.action ? { action: focused.dataset.action, id: focused.dataset.id, direction: focused.dataset.direction } : null;
  storageNotice();
  $('#strategy-count').textContent = String(state.strategies.length).padStart(2, '0');
  $('#strategy-list').innerHTML = state.strategies.map(strategy => {
    const info = progress(strategy);
    return `<button class="strategy-button ${strategy.id === state.selectedId ? 'selected' : ''}" data-strategy="${escape(strategy.id)}" ${strategy.id === state.selectedId ? 'aria-current="true"' : ''}>
      <span class="strategy-icon">${icon('list')}</span><span class="strategy-copy"><strong>${escape(strategy.name)}</strong><span>${strategy.factors.length} 個條件</span></span>${info.ready ? `<span class="strategy-ready" aria-label="必要條件已齊">${icon('check')}</span>` : ''}</button>`;
  }).join('');
  const strategy = activeStrategy(state);
  if (!strategy) {
    $('#main').innerHTML = `<div class="empty-main"><span class="empty-main-icon">${icon('list')}</span><p class="eyebrow">YOUR TRADING RULES</p><h1>由第一個策略開始</h1><p>加低你嘅入場規則，每次交易前逐項確認。</p><button class="button button-primary" data-action="new-strategy">${icon('plus')} 新增策略</button></div>`;
    return;
  }
  const info = progress(strategy);
  const status = info.ready ? '必要條件已齊' : !info.required ? '先設定必要條件' : `尚欠 ${info.required - info.requiredDone} 個必要條件`;
  const percentage = info.required ? info.requiredDone / info.required * 100 : 0;
  $('#main').innerHTML = `<div class="main-heading">
    <div><p class="eyebrow">PRE-TRADE CHECKLIST</p><h1>${escape(strategy.name)}</h1><p class="heading-description">${editing ? '寫清楚規則，方便每次一致執行。' : '落單之前，逐項確認你嘅入場規則。'}</p></div>
    <button class="button ${editing ? 'button-primary' : 'button-secondary'} edit-toggle" data-action="toggle-edit">${icon(editing ? 'check' : 'edit')}${editing ? '完成編輯' : '編輯策略'}</button>
  </div>
  ${editing ? `<div class="edit-toolbar"><span>正在編輯策略</span><div><button class="button button-quiet" data-action="rename-strategy">改名</button><button class="button button-quiet danger-text" data-action="delete-strategy">刪除策略</button></div></div>` : ''}
  <div class="overview ${info.ready ? 'is-ready' : ''}">
    <div class="overview-top"><span class="status-tag">${icon(info.ready ? 'check' : 'shield')}${info.ready ? '已完成檢查' : !info.required ? '等待設定' : '檢查中'}</span><span class="overview-fraction"><strong>${info.requiredDone}</strong> / ${info.required}<span> 必要條件</span></span></div>
    <div class="progress-track" role="progressbar" aria-label="必要條件完成進度" aria-valuemin="0" aria-valuemax="${info.required || 1}" aria-valuenow="${info.requiredDone}"><div style="width:${percentage}%"></div></div>
  </div>
  ${group('required', strategy, info)}
  ${group('bonus', strategy, info)}
  <div class="completion-bar ${info.ready ? 'is-ready' : ''}">
    <div class="completion-copy" role="status" aria-live="polite"><span class="completion-icon">${icon(info.ready ? 'check' : 'shield')}</span><div><strong>${status}</strong><span>${info.ready ? '已完成你設定嘅必要檢查。' : !info.required ? '設定後，就可以開始逐項確認。' : `加分條件已確認 ${info.bonusDone} / ${info.bonus}`}</span></div></div>
    <button class="button button-reset" data-action="reset" ${strategy.checked.length ? '' : 'disabled'}>${icon('reset')}清空剔選</button>
  </div>
  <p class="page-footnote">剔選會保留，直到你手動清空。清空唔會刪除策略或條件。</p>`;
  if (focusInfo) {
    const candidates = [...document.querySelectorAll('[data-check], [data-action]')];
    candidates.find(el => focusInfo.check ? el.dataset.check === focusInfo.check : el.dataset.action === focusInfo.action && el.dataset.id === focusInfo.id && el.dataset.direction === focusInfo.direction)?.focus({ preventScroll: true });
  }
}

function openDialog(title, body, onSubmit, options = {}) {
  dialogOpener = document.activeElement;
  $('#dialog-title').textContent = title;
  $('#dialog-body').innerHTML = body;
  $('#dialog-error').hidden = true;
  $('#editor-form').reset();
  $('#submit-dialog').textContent = options.label ?? '儲存';
  $('#submit-dialog').className = `button ${options.danger ? 'button-danger' : 'button-primary'}`;
  dialogAction = onSubmit;
  $('#editor-dialog').showModal();
  (options.danger ? $('#cancel-dialog') : $('#dialog-body').querySelector('input, textarea') ?? $('#submit-dialog')).focus();
}

function strategyDialog(rename = false) {
  const strategy = activeStrategy(state);
  openDialog(rename ? '修改策略名稱' : '新增策略', `<label class="field-label" for="strategy-name">策略名稱</label><input id="strategy-name" name="name" type="text" placeholder="例如：5m ORB" maxlength="80" value="${rename ? escape(strategy.name) : ''}" required autocomplete="off"><p class="field-help">用一個你一眼就認得嘅名稱。</p>`, data => {
    commit({ type: rename ? 'rename-strategy' : 'add-strategy', name: data.get('name') }, rename ? '策略名稱已更新' : '策略已新增，可以加入條件');
    if (!rename) { editing = true; render(); }
  }, { label: rename ? '儲存名稱' : '新增策略' });
}

function factorDialog(type, id) {
  const factor = activeStrategy(state)?.factors.find(f => f.id === id);
  const factorType = factor?.type ?? type;
  openDialog(factor ? '編輯條件' : '新增條件', `
    <label class="field-label" for="factor-label">條件名稱</label><input id="factor-label" name="label" type="text" maxlength="180" placeholder="例如：Break VWAP" value="${escape(factor?.label ?? '')}" required autocomplete="off">
    <fieldset class="type-field"><legend class="field-label">條件類型</legend><div class="type-options">
      <label><input type="radio" name="type" value="required" ${factorType === 'required' ? 'checked' : ''}><span><strong>必要</strong><small>必須全部符合</small></span></label>
      <label><input type="radio" name="type" value="bonus" ${factorType === 'bonus' ? 'checked' : ''}><span><strong>加分</strong><small>額外確認項目</small></span></label>
    </div></fieldset>
    <label class="field-label" for="factor-note">判定說明 <span>（選填）</span></label><textarea id="factor-note" name="note" rows="3" maxlength="500" placeholder="寫低你點樣判斷呢個條件已經符合。">${escape(factor?.note ?? '')}</textarea>
    ${factor ? '<p class="field-help">修改條件後，呢一項需要重新剔選確認。</p>' : ''}`, data => commit({ type: 'save-factor', ...(factor ? { id: factor.id } : {}), label: data.get('label'), note: data.get('note'), factorType: data.get('type') }, factor ? '條件已儲存' : '條件已新增'), { label: factor ? '儲存條件' : '新增條件' });
}

$('#new-strategy').addEventListener('click', () => strategyDialog());
$('#strategy-list').addEventListener('click', event => {
  const button = event.target.closest('[data-strategy]');
  if (!button) return;
  editing = false;
  commit({ type: 'select', id: button.dataset.strategy });
  [...$('#strategy-list').querySelectorAll('[data-strategy]')].find(el => el.dataset.strategy === button.dataset.strategy)?.focus({ preventScroll: true });
});
$('#main').addEventListener('change', event => {
  if (event.target.matches('[data-check]')) commit({ type: 'toggle', id: event.target.dataset.check });
});
$('#main').addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action, id, type, direction } = button.dataset;
  if (action === 'new-strategy') strategyDialog();
  if (action === 'toggle-edit') { editing = !editing; render(); }
  if (action === 'rename-strategy') strategyDialog(true);
  if (action === 'add-factor') factorDialog(type);
  if (action === 'edit-factor') factorDialog(null, id);
  if (action === 'move-factor') commit({ type: action, id, direction: Number(direction) });
  if (action === 'reset') commit({ type: 'reset' }, '剔選已清空，策略設定已保留');
  if (action === 'delete-factor') {
    const factor = activeStrategy(state).factors.find(f => f.id === id);
    openDialog('刪除呢個條件？', `<p class="confirm-copy">「${escape(factor.label)}」會從呢個策略移除。</p>`, () => commit({ type: 'delete-factor', id }, '條件已刪除'), { label: '刪除條件', danger: true });
  }
  if (action === 'delete-strategy') {
    const strategy = activeStrategy(state);
    openDialog('刪除呢個策略？', `<p class="confirm-copy">「${escape(strategy.name)}」同入面所有條件都會刪除，無法復原。</p>`, () => { editing = false; commit({ type: 'delete-strategy' }, '策略已刪除'); }, { label: '刪除策略', danger: true });
  }
});
$('#editor-form').addEventListener('submit', event => {
  event.preventDefault();
  try {
    dialogAction?.(new FormData(event.target));
    $('#editor-dialog').close();
  } catch (error) {
    $('#dialog-error').textContent = error.message;
    $('#dialog-error').hidden = false;
  }
});
$('#close-dialog').addEventListener('click', () => $('#editor-dialog').close());
$('#cancel-dialog').addEventListener('click', () => $('#editor-dialog').close());
$('#editor-dialog').addEventListener('close', () => {
  dialogAction = null;
  if (dialogOpener?.isConnected) dialogOpener.focus({ preventScroll: true });
  else ($('#main').querySelector('.edit-toggle') ?? $('#new-strategy')).focus({ preventScroll: true });
});
window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY || !event.newValue) return;
  // Never replace an in-progress edit with another tab's data mid-form.
  if ($('#editor-dialog').open) return;
  try { state = validateState(JSON.parse(event.newValue)); render(); } catch { /* Keep the currently valid state. */ }
});
render();
