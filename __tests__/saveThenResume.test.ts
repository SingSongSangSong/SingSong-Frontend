import {saveThenResume} from '../src/hooks/searchFlow';

it('resumes only after save resolves', async () => {
  const order: string[] = [];
  let done!: () => void;
  const p = saveThenResume(
    () => new Promise<void>(r => (done = r)).then(() => {order.push("saved");}),
    () => order.push('resume'),
  );
  await Promise.resolve();
  expect(order).toEqual([]);
  done();
  await p;
  expect(order).toEqual(['saved', 'resume']);
});

it('resumes after a failed save too', async () => {
  const resume = jest.fn();
  await saveThenResume(() => Promise.resolve(false), resume);
  expect(resume).toHaveBeenCalledTimes(1);
});
