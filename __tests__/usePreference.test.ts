import {decideShouldAsk} from '../src/hooks/usePreference';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));
jest.mock('react-native-permissions', () => ({}));
jest.mock('../src/api/axiosIns', () => ({__esModule: true, default: {}}));

const unanswered = {vocalRange: null, preferEasy: null, tags: [], answered: false};

test('TestPreferenceGateServerMissing: query error never asks', () => {
  expect(decideShouldAsk({loggedIn: true, status: 'error', data: undefined})).toBe(false);
});

test('TestPreferenceGateLoggedOut: never asks', () => {
  expect(decideShouldAsk({loggedIn: false, status: 'success', data: unanswered})).toBe(false);
});

test('asks when success and not answered', () => {
  expect(decideShouldAsk({loggedIn: true, status: 'success', data: unanswered})).toBe(true);
});

test('does not ask when answered', () => {
  expect(decideShouldAsk({loggedIn: true, status: 'success', data: {...unanswered, answered: true}})).toBe(false);
});
