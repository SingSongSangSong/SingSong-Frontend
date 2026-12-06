import {AI_ENABLED} from '../src/constants/feature';
test('AI entry points ship enabled from 1.7.0', () => {
  expect(AI_ENABLED).toBe(true);
});
