import ArrowDown from 'lucide-react-native/icons/arrow-down';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import ChevronsUpDown from 'lucide-react-native/icons/chevrons-up-down';
import { useContext, type ReactNode } from 'react';
import { View } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { stateTransition } from '../../../lib/motion';
import { useColor } from '../../../theme/use-theme';
import { TableContext, type TableCheckboxProps, type TableSort } from './table-context';

/** None, ascending, descending, none again. */
export function nextSort(sort: TableSort | null, column: string): TableSort | null {
  if (sort?.column !== column) return { column, direction: 'ascending' };
  return sort.direction === 'ascending' ? { column, direction: 'descending' } : null;
}

const arrows = { none: ChevronsUpDown, ascending: ArrowUp, descending: ArrowDown };

/** The three arrows share a spot and cross-fade. */
export function SortArrow({ direction }: { direction: keyof typeof arrows }) {
  const color = useColor(direction === 'none' ? 'text-muted' : 'text');
  return (
    <View aria-hidden className="size-3.5">
      {(Object.keys(arrows) as (keyof typeof arrows)[]).map((name) => {
        const Icon = arrows[name];
        return (
          <AnimatedView
            key={name}
            className="absolute"
            style={[{ opacity: name === direction ? 1 : 0 }, stateTransition(['opacity'])]}
          >
            <Icon size={14} color={color} />
          </AnimatedView>
        );
      })}
    </View>
  );
}

export function SelectAll({
  draw,
  disabled,
}: {
  draw: ((props: TableCheckboxProps) => ReactNode) | undefined;
  disabled: boolean;
}) {
  const { selected, setSelected, selectable, selectAllLabel } = useContext(TableContext)!.selection;
  const count = selectable.filter((key) => selected.has(key)).length;
  const checked = count > 0 && count === selectable.length;
  return draw?.({
    checked,
    indeterminate: count > 0 && !checked,
    disabled: disabled || selectable.length === 0,
    // Rows selected elsewhere, on another page, stay selected.
    onCheckedChange: (next) => {
      const all = new Set(selectable);
      setSelected(
        next ? [...new Set([...selected, ...all])] : [...selected].filter((key) => !all.has(key)),
      );
    },
    'aria-label': selectAllLabel,
  });
}
