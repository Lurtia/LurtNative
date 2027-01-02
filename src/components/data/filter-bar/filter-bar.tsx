import Check from 'lucide-react-native/icons/check';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import { useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View, type ViewProps } from 'react-native';

import { choiceRole } from '../../../lib/choice-role';
import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useColor } from '../../../theme/use-theme';
import { Button } from '../../forms/button';
import { CheckboxBox } from '../../forms/checkbox/checkbox-box';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
} from '../../overlays/menu';
import { Sheet, SheetContent } from '../../overlays/sheet';
import { Text } from '../../typography/text';
import { FilterChip } from './filter-chip';

export interface FilterOption {
  value: string;
  label: string;
  /** How many rows it would leave, shown after the label. */
  count?: number;
  disabled?: boolean;
}

export interface FilterField {
  /** The key of the field in the values. */
  id: string;
  /** "Status". */
  label: string;
  options: readonly FilterOption[];
  /** Whether several options can be set at once. @default true */
  multiple?: boolean;
}

/** The options set, by field. A field with none is left out. */
export type FilterValues = Record<string, string[]>;

export interface FilterBarProps extends Omit<ViewProps, 'children'> {
  className?: string;
  fields: readonly FilterField[];
  /** The options that are set. */
  value?: FilterValues;
  /** The options set to begin with, when you do not control them. @default {} */
  defaultValue?: FilterValues;
  /**
   * Called with all the values when one changes. `field` is the one that did,
   * or nothing when all were cleared.
   */
  onValueChange?: (value: FilterValues, field?: string) => void;
  /** Keeps every filter as it is. */
  disabled?: boolean;
  /** The button that removes every filter. @default 'Clear all' */
  clearLabel?: string;
  /**
   * The name of the X of a chip, for translation.
   * @default (field) => `Remove ${field} filter`
   */
  removeLabel?: (field: string) => string;
  /**
   * What a chip says for the options set in it.
   * @default the first two labels and how many more: "Todo, Done +2"
   */
  formatValue?: (labels: string[], field: FilterField) => string;
  /** A first chip that opens a panel with every field. @default true */
  panel?: boolean;
  /** The name of that chip and of its panel. @default 'Filters' */
  panelLabel?: string;
  /** The button that closes the sheet of a phone. @default 'Done' */
  doneLabel?: string;
  /**
   * Chips go on to the next line instead of scrolling sideways.
   * @default true from 600 wide, as on a tablet
   */
  wrap?: boolean;
  ref?: Ref<ComponentRef<typeof View>>;
}

const summary = (labels: string[]) =>
  labels.length > 2 ? `${labels.slice(0, 2).join(', ')} +${labels.length - 2}` : labels.join(', ');

const swap = fade('quick', 'fast');

function Option({
  option,
  multiple,
  checked,
  onPress,
}: {
  option: FilterOption;
  multiple: boolean;
  checked: boolean;
  onPress: () => void;
}) {
  const accent = useColor('accent-text');
  const { disabled = false } = option;
  return (
    <Pressable
      accessibilityLabel={
        option.count === undefined ? option.label : `${option.label}, ${option.count}`
      }
      {...choiceRole(multiple ? 'checkbox' : 'radio', checked, disabled)}
      disabled={disabled}
      onPress={onPress}
      className="min-h-11 flex-row items-center gap-3 rounded-lg px-3 py-2 active:bg-surface-hover"
    >
      {multiple ? <CheckboxBox size="md" checked={checked} disabled={disabled} /> : null}
      <Text
        size="md"
        weight="medium"
        tone={disabled ? 'disabled' : 'default'}
        className="min-w-0 flex-1"
      >
        {option.label}
      </Text>
      {option.count === undefined ? null : (
        <Text size="xs" weight="medium" tone="muted">
          {option.count}
        </Text>
      )}
      {multiple ? null : (
        <AnimatedView
          aria-hidden
          style={[{ opacity: checked ? 1 : 0 }, stateTransition(['opacity'])]}
        >
          <Check size={18} color={accent} />
        </AnimatedView>
      )}
    </Pressable>
  );
}

/**
 * A row of filter chips, one for each field. A chip opens its options, in a
 * sheet on a phone and in a menu by the chip from 640 wide; an active one says
 * what is set and has an X. "Clear all" joins the row while anything is set.
 */
export function FilterBar({
  className,
  fields,
  value,
  defaultValue = {},
  onValueChange,
  disabled = false,
  clearLabel = 'Clear all',
  removeLabel = (field) => `Remove ${field} filter`,
  formatValue = summary,
  panel = true,
  panelLabel = 'Filters',
  doneLabel = 'Done',
  wrap,
  ...props
}: FilterBarProps) {
  const window = useWindowDimensions();
  const [values, setValues] = useControllableState<FilterValues>(value, defaultValue);
  const [open, setOpen] = useState(false);
  // What the panel shows: a field, or all of them. Kept while it closes.
  const [shown, setShown] = useState<string>();
  // The chips, by field, for the menu to open by. The first has no field.
  const chipsOf = useRef(new Map<string | undefined, ComponentRef<typeof View>>());
  const anchor = useRef<ComponentRef<typeof View>>(null);
  const keep = (field?: string) => (chip: ComponentRef<typeof View> | null) => {
    if (chip) chipsOf.current.set(field, chip);
    else chipsOf.current.delete(field);
  };
  const show = (field?: string) => {
    anchor.current = chipsOf.current.get(field) ?? null;
    setShown(field);
    setOpen(true);
  };

  const commit = (next: FilterValues, field?: string) => {
    setValues(next);
    onValueChange?.(next, field);
  };
  const set = (field: string, selected: string[]) => {
    const rest = { ...values };
    delete rest[field];
    commit(selected.length > 0 ? { ...rest, [field]: selected } : rest, field);
  };
  const active = fields.filter((field) => values[field.id]?.length).length;

  const labelsOf = ({ id, options }: FilterField) => {
    const selected = values[id] ?? [];
    const known = new Set(options.map((option) => option.value));
    // In the order of the options, so it reads the same however it was picked.
    return [
      ...options.filter((option) => selected.includes(option.value)).map((option) => option.label),
      ...selected.filter((chosen) => !known.has(chosen)),
    ];
  };

  const toggle = (field: FilterField, option: string) => {
    const selected = values[field.id] ?? [];
    set(
      field.id,
      selected.includes(option)
        ? selected.filter((chosen) => chosen !== option)
        : [...selected, option],
    );
  };

  const options = (field: FilterField) => {
    const multiple = field.multiple ?? true;
    const selected = values[field.id] ?? [];
    return field.options.map((option) => {
      const checked = selected.includes(option.value);
      return (
        <Option
          key={option.value}
          option={option}
          multiple={multiple}
          checked={checked}
          onPress={() => {
            if (!multiple) {
              set(field.id, [option.value]);
              // One choice is all there is to make.
              if (shown !== undefined) setOpen(false);
              return;
            }
            toggle(field, option.value);
          }}
        />
      );
    });
  };

  const items = (field: FilterField) => {
    const selected = values[field.id] ?? [];
    const row = ({ value: option, label, count, disabled: off }: FilterOption) => ({
      disabled: off,
      children: label,
      ...(count !== undefined && { shortcut: String(count), 'aria-label': `${label}, ${count}` }),
      value: option,
    });
    if (field.multiple ?? true) {
      return field.options.map((option) => {
        const { value: id, ...props } = row(option);
        return (
          <MenuCheckboxItem
            key={id}
            {...props}
            checked={selected.includes(id)}
            onCheckedChange={() => toggle(field, id)}
          />
        );
      });
    }
    return (
      <MenuRadioGroup
        aria-label={field.label}
        value={selected[0] ?? null}
        onValueChange={(option) => set(field.id, [option])}
      >
        {field.options.map((option) => (
          // One choice is all there is to make.
          <MenuRadioItem key={option.value} {...row(option)} closeOnClick={shown !== undefined} />
        ))}
      </MenuRadioGroup>
    );
  };

  const chips: ReactNode = (
    <>
      {panel ? (
        <FilterChip
          ref={keep()}
          aria-expanded={open && shown === undefined}
          label={panelLabel}
          {...(active > 0 && { value: String(active) })}
          icon={<SlidersHorizontal />}
          disabled={disabled}
          onPress={() => show()}
        />
      ) : null}
      {fields.map((field) => {
        const labels = labelsOf(field);
        return (
          <FilterChip
            key={field.id}
            ref={keep(field.id)}
            aria-expanded={open && shown === field.id}
            label={field.label}
            {...(labels.length > 0 && { value: formatValue(labels, field) })}
            removeLabel={removeLabel(field.label)}
            onRemove={() => set(field.id, [])}
            disabled={disabled}
            onPress={() => show(field.id)}
          />
        );
      })}
      {active > 0 && !disabled ? (
        <AnimatedView
          layout={layout('base')}
          entering={swap.entering}
          exiting={swap.exiting}
          // As high as a chip, or the row would jump as it joins.
          className="min-h-9 justify-center"
        >
          <Button variant="ghost" size="md" onPress={() => commit({})}>
            {clearLabel}
          </Button>
        </AnimatedView>
      ) : null}
    </>
  );

  const field = fields.find((other) => other.id === shown);
  const wraps = wrap ?? window.width >= 600;
  // Where a menu is one too, rather than a sheet.
  const floats = window.width >= 640;

  return (
    <View
      role="group"
      aria-label={panelLabel}
      {...props}
      className={cn('w-full min-w-0', className)}
    >
      {wraps ? (
        <View className="flex-row flex-wrap items-center gap-2">{chips}</View>
      ) : (
        // Room around the chips, or their shadows are cut off.
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          className="-mx-3 -my-3 grow-0"
          contentContainerClassName="items-center gap-2 p-3"
        >
          {chips}
        </ScrollView>
      )}
      {floats ? (
        <Menu open={open} onOpenChange={setOpen}>
          <MenuContent anchor={anchor} aria-label={field?.label ?? panelLabel}>
            {field ? (
              items(field)
            ) : (
              <>
                {fields.map((other) => (
                  <MenuGroup key={other.id} label={other.label}>
                    {items(other)}
                  </MenuGroup>
                ))}
                <MenuSeparator />
                <MenuItem disabled={active === 0} closeOnClick={false} onPress={() => commit({})}>
                  {clearLabel}
                </MenuItem>
              </>
            )}
          </MenuContent>
        </Menu>
      ) : (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            title={field?.label ?? panelLabel}
            actions={
              <>
                {shown === undefined ? (
                  <Button
                    variant="ghost"
                    size="lg"
                    disabled={active === 0}
                    onPress={() => commit({})}
                  >
                    {clearLabel}
                  </Button>
                ) : null}
                <Button size="lg" onPress={() => setOpen(false)}>
                  {doneLabel}
                </Button>
              </>
            }
          >
            {field
              ? options(field)
              : fields.map((other) => (
                  <View
                    key={other.id}
                    role={(other.multiple ?? true) ? 'group' : 'radiogroup'}
                    aria-label={other.label}
                    className="gap-1 pb-2"
                  >
                    <Text
                      accessibilityRole="header"
                      size="sm"
                      weight="semibold"
                      tone="muted"
                      className="px-3 pt-1"
                    >
                      {other.label}
                    </Text>
                    {options(other)}
                  </View>
                ))}
          </SheetContent>
        </Sheet>
      )}
    </View>
  );
}
