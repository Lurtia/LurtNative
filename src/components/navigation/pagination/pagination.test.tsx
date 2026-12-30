import { fireEvent, render, screen } from '@testing-library/react-native';

import { Pagination } from './pagination';
import { paginationRange } from './pagination-range';

const page = (number: number) => screen.getByRole('button', { name: `Page ${number}` });
const arrow = (name: string) => screen.getByRole('button', { name });

test('keeps as many slots wherever the page is', () => {
  expect(paginationRange(1, 20)).toEqual([1, 2, 3, 4, 5, 'end-gap', 20]);
  expect(paginationRange(10, 20)).toEqual([1, 'start-gap', 9, 10, 11, 'end-gap', 20]);
  expect(paginationRange(20, 20)).toEqual([1, 'start-gap', 16, 17, 18, 19, 20]);
  expect(paginationRange(2, 3)).toEqual([1, 2, 3]);
});

test('moves by a number and by the arrows', async () => {
  const onPageChange = jest.fn();
  await render(<Pagination count={20} onPageChange={onPageChange} />);
  expect(page(1)).toBeSelected();
  expect(arrow('Previous page')).toBeDisabled();

  await fireEvent.press(page(3));
  expect(page(3)).toBeSelected();
  await fireEvent.press(arrow('Next page'));
  expect(page(4)).toBeSelected();
  expect(onPageChange).toHaveBeenLastCalledWith(4);
});

test('follows its caller and stays within its count', async () => {
  const view = await render(<Pagination count={5} page={99} />);
  expect(page(5)).toBeSelected();
  expect(arrow('Next page')).toBeDisabled();

  await view.rerender(<Pagination count={5} page={2} />);
  expect(page(2)).toBeSelected();
});

test('can be turned off', async () => {
  const onPageChange = jest.fn();
  await render(<Pagination count={5} defaultPage={2} disabled onPageChange={onPageChange} />);
  await fireEvent.press(page(3));
  expect(onPageChange).not.toHaveBeenCalled();
  expect(arrow('Next page')).toBeDisabled();
});

test('stays on the last page once the pages it was on are gone', async () => {
  const onPageChange = jest.fn();
  const view = await render(<Pagination count={20} defaultPage={15} onPageChange={onPageChange} />);
  const current = (page: number) => screen.getByRole('button', { name: `Page ${page}` });

  // None at all while the pages load: nothing is given up.
  await view.rerender(<Pagination count={0} defaultPage={15} onPageChange={onPageChange} />);
  await view.rerender(<Pagination count={20} defaultPage={15} onPageChange={onPageChange} />);
  expect(current(15)).toBeSelected();
  expect(onPageChange).not.toHaveBeenCalled();

  await view.rerender(<Pagination count={4} defaultPage={15} onPageChange={onPageChange} />);
  expect(onPageChange).toHaveBeenCalledWith(4);
  await view.rerender(<Pagination count={20} defaultPage={15} onPageChange={onPageChange} />);
  expect(current(4)).toBeSelected();
});
