export const STORAGE_KEY = 'rule-first.checklist.v1';
export const uid = () => globalThis.crypto.randomUUID();

export function initialState() {
  return {
    version: 1,
    selectedId: 'strategy-orb',
    strategies: [{
      id: 'strategy-orb', name: '5m ORB',
      factors: [
        { id: 'factor-vwap', label: 'Break VWAP', note: '', type: 'required' },
        { id: 'factor-range', label: 'Break 5 mins opening range', note: '', type: 'required' }
      ],
      checked: []
    }]
  };
}

export function validateState(value) {
  if (!value || value.version !== 1 || !Array.isArray(value.strategies)) throw new Error('Invalid saved data');
  const ids = new Set();
  for (const strategy of value.strategies) {
    if (!strategy || typeof strategy.id !== 'string' || ids.has(strategy.id) || typeof strategy.name !== 'string' || !strategy.name.trim() || !Array.isArray(strategy.factors) || !Array.isArray(strategy.checked)) throw new Error('Invalid strategy');
    ids.add(strategy.id);
    const factorIds = new Set();
    for (const factor of strategy.factors) {
      if (!factor || typeof factor.id !== 'string' || factorIds.has(factor.id) || typeof factor.label !== 'string' || !factor.label.trim() || typeof factor.note !== 'string' || !['required', 'bonus'].includes(factor.type)) throw new Error('Invalid factor');
      factorIds.add(factor.id);
    }
    if (strategy.checked.some(id => !factorIds.has(id)) || new Set(strategy.checked).size !== strategy.checked.length) throw new Error('Invalid checks');
  }
  if (value.strategies.length ? !ids.has(value.selectedId) : value.selectedId !== null) throw new Error('Invalid selection');
  return value;
}

export function activeStrategy(state) {
  return state.strategies.find(strategy => strategy.id === state.selectedId) ?? null;
}

export function progress(strategy) {
  const required = strategy.factors.filter(f => f.type === 'required');
  const bonus = strategy.factors.filter(f => f.type === 'bonus');
  const count = factors => factors.filter(f => strategy.checked.includes(f.id)).length;
  return {
    required: required.length, requiredDone: count(required),
    bonus: bonus.length, bonusDone: count(bonus),
    ready: required.length > 0 && count(required) === required.length,
    missing: required.filter(f => !strategy.checked.includes(f.id))
  };
}

export function updateState(state, action) {
  const next = JSON.parse(JSON.stringify(state));
  const current = activeStrategy(next);
  const clean = (text, limit) => String(text ?? '').trim().slice(0, limit);
  switch (action.type) {
    case 'select':
      if (next.strategies.some(s => s.id === action.id)) next.selectedId = action.id;
      break;
    case 'add-strategy': {
      const name = clean(action.name, 80);
      if (!name) throw new Error('請輸入策略名稱。');
      const strategy = { id: action.id ?? uid(), name, factors: [], checked: [] };
      next.strategies.push(strategy);
      next.selectedId = strategy.id;
      break;
    }
    case 'rename-strategy':
      if (!current) break;
      if (!clean(action.name, 80)) throw new Error('請輸入策略名稱。');
      current.name = clean(action.name, 80);
      break;
    case 'delete-strategy':
      next.strategies = next.strategies.filter(s => s.id !== next.selectedId);
      next.selectedId = next.strategies[0]?.id ?? null;
      break;
    case 'toggle':
      if (!current?.factors.some(f => f.id === action.id)) break;
      current.checked = current.checked.includes(action.id) ? current.checked.filter(id => id !== action.id) : [...current.checked, action.id];
      break;
    case 'reset':
      if (current) current.checked = [];
      break;
    case 'save-factor': {
      if (!current) break;
      const label = clean(action.label, 180);
      if (!label) throw new Error('請輸入條件名稱。');
      if (!['required', 'bonus'].includes(action.factorType)) throw new Error('請選擇條件類型。');
      const factor = { id: action.id ?? uid(), label, note: clean(action.note, 500), type: action.factorType };
      const index = current.factors.findIndex(f => f.id === factor.id);
      if (index < 0) current.factors.push(factor);
      else {
        if (JSON.stringify(current.factors[index]) !== JSON.stringify(factor)) current.checked = current.checked.filter(id => id !== factor.id);
        current.factors[index] = factor;
      }
      break;
    }
    case 'delete-factor':
      if (!current) break;
      current.factors = current.factors.filter(f => f.id !== action.id);
      current.checked = current.checked.filter(id => id !== action.id);
      break;
    case 'move-factor': {
      if (!current || ![-1, 1].includes(action.direction)) break;
      const index = current.factors.findIndex(f => f.id === action.id);
      if (index < 0) break;
      const group = current.factors.map((f, i) => ({ ...f, index: i })).filter(f => f.type === current.factors[index].type);
      const target = group[group.findIndex(f => f.id === action.id) + action.direction];
      if (target) [current.factors[index], current.factors[target.index]] = [current.factors[target.index], current.factors[index]];
      break;
    }
    default: throw new Error('Unknown action');
  }
  return validateState(next);
}
