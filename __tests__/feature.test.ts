import {AI_ENABLED} from '../src/constants/feature';
test('AI entry points ship disabled in 1.6.0', () => {
  expect(AI_ENABLED).toBe(false);
});
