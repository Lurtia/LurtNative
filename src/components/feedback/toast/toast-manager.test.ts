import { createToastManager } from './toast-manager';

test('adds the newest first and updates the one with the same id', () => {
  const manager = createToastManager();
  manager.add({ id: 'a', title: 'A' });
  manager.add({ id: 'b', title: 'B' });
  manager.add({ id: 'a', title: 'A again' });

  expect(manager.getToasts().map((toast) => toast.title)).toEqual(['B', 'A again']);
});

test('runs onClose at once and onRemove after the exit', () => {
  jest.useFakeTimers();
  const onClose = jest.fn();
  const onRemove = jest.fn();
  const manager = createToastManager();
  const id = manager.add({ title: 'Saved', onClose, onRemove });

  manager.close(id);

  expect(manager.getToasts()).toEqual([]);
  expect(onClose).toHaveBeenCalled();
  expect(onRemove).not.toHaveBeenCalled();
  jest.runAllTimers();
  expect(onRemove).toHaveBeenCalled();
  jest.useRealTimers();
});

test('turns a loading toast into the outcome of its promise', async () => {
  const manager = createToastManager();

  const saved = manager.promise(Promise.resolve('report'), {
    loading: 'Saving',
    success: (name) => `Saved ${name}`,
    error: 'Failed',
  });
  expect(manager.getToasts()[0]).toMatchObject({ type: 'loading', description: 'Saving' });

  await saved;
  expect(manager.getToasts()[0]).toMatchObject({ type: 'success', description: 'Saved report' });
});

test('shows the failure of a promise and passes it on', async () => {
  const manager = createToastManager();
  const failure = new Error('offline');

  const saved = manager.promise(Promise.reject(failure), {
    loading: 'Saving',
    success: 'Saved',
    error: { title: 'Failed' },
  });

  await expect(saved).rejects.toBe(failure);
  expect(manager.getToasts()[0]).toMatchObject({ type: 'error', title: 'Failed' });
});
