import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, validateState, activeStrategy, progress, updateState } from '../dist/state.js';

test('bonus conditions never satisfy missing required conditions', () => {
  let state = initialState();
  state = updateState(state, { type: 'save-factor', id: 'bonus-test', label: 'My bonus', note: '', factorType: 'bonus' });
  state = updateState(state, { type: 'toggle', id: 'bonus-test' });
  assert.equal(progress(activeStrategy(state)).ready, false);
  for (const id of ['factor-vwap', 'factor-range']) state = updateState(state, { type: 'toggle', id });
  state = updateState(state, { type: 'toggle', id: 'bonus-test' });
  assert.equal(progress(activeStrategy(state)).ready, true);
  assert.equal(progress(activeStrategy(state)).bonusDone, 0);
  state = updateState(state, { type: 'toggle', id: 'factor-vwap' });
  assert.equal(progress(activeStrategy(state)).ready, false);
});

test('zero required conditions is not a completed checklist', () => {
  let state = updateState(initialState(), { type: 'add-strategy', id: 'new', name: 'New strategy' });
  assert.equal(progress(activeStrategy(state)).ready, false);
  state = updateState(state, { type: 'save-factor', id: 'bonus', label: 'Bonus only', note: '', factorType: 'bonus' });
  state = updateState(state, { type: 'toggle', id: 'bonus' });
  assert.equal(progress(activeStrategy(state)).ready, false);
});

test('reset is scoped to current strategy and preserves all definitions', () => {
  let state = updateState(initialState(), { type: 'toggle', id: 'factor-vwap' });
  state = updateState(state, { type: 'add-strategy', id: 'second', name: 'Second' });
  state = updateState(state, { type: 'save-factor', id: 'second-factor', label: 'Confirm', note: 'Definition', factorType: 'required' });
  state = updateState(state, { type: 'toggle', id: 'second-factor' });
  const before = JSON.parse(JSON.stringify(state));
  state = updateState(state, { type: 'reset' });
  assert.deepEqual(state.strategies[0], before.strategies[0]);
  assert.deepEqual(state.strategies[1].factors, before.strategies[1].factors);
  assert.equal(state.strategies[1].name, 'Second');
  assert.deepEqual(state.strategies[1].checked, []);
  state = updateState(state, { type: 'select', id: 'strategy-orb' });
  assert.deepEqual(activeStrategy(state).checked, ['factor-vwap']);
});

test('saving and restoring preserves strategy settings and current checks without history', () => {
  let state = updateState(initialState(), { type: 'rename-strategy', name: '我的 <策略> & VWAP' });
  state = updateState(state, { type: 'toggle', id: 'factor-vwap' });
  const restored = validateState(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(restored, state);
  assert.deepEqual(Object.keys(restored).sort(), ['selectedId', 'strategies', 'version']);
});

test('editing a condition invalidates only that condition and ignores unchanged saves', () => {
  let state = initialState();
  for (const id of ['factor-vwap', 'factor-range']) state = updateState(state, { type: 'toggle', id });
  state = updateState(state, { type: 'save-factor', id: 'factor-vwap', label: 'Break VWAP', note: '', factorType: 'required' });
  assert.equal(activeStrategy(state).checked.length, 2);
  state = updateState(state, { type: 'save-factor', id: 'factor-vwap', label: 'Break VWAP', note: 'My exact definition', factorType: 'bonus' });
  assert.deepEqual(activeStrategy(state).checked, ['factor-range']);
  assert.equal(progress(activeStrategy(state)).required, 1);
});

test('factor order changes within a group, and deletion removes obsolete checks', () => {
  let state = updateState(initialState(), { type: 'move-factor', id: 'factor-range', direction: -1 });
  assert.equal(activeStrategy(state).factors[0].id, 'factor-range');
  state = updateState(state, { type: 'toggle', id: 'factor-range' });
  state = updateState(state, { type: 'delete-factor', id: 'factor-range' });
  assert.deepEqual(activeStrategy(state).checked, []);
  state = updateState(state, { type: 'delete-strategy' });
  assert.equal(activeStrategy(state), null);
  assert.deepEqual(validateState(JSON.parse(JSON.stringify(state))).strategies, []);
});

test('invalid saved data is rejected, not silently replaced', () => {
  assert.throws(() => validateState({ version: 2, strategies: [] }));
  const state = initialState();
  state.strategies[0].checked = ['nonexistent'];
  assert.throws(() => validateState(state));
  assert.throws(() => updateState(initialState(), { type: 'add-strategy', name: '   ' }));
});
