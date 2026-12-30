import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { View, type TextInput } from 'react-native';

import { Button } from '../button';
import type { EditorLabels } from '../editor/labels';
import { TextField } from '../text-field';
import { linkAddress } from './link-address';

/** The address of the link at the caret, asked for above the text. */
export function LinkForm({
  focused,
  href,
  labels,
  onApply,
  onRemove,
}: {
  /** Puts the caret in the address. */
  focused: boolean;
  /** The address of the link there already is, or `''`. */
  href: string;
  labels: EditorLabels;
  onApply: (href: string) => void;
  onRemove: () => void;
}) {
  const [typed, setTyped] = useState(href);
  const [invalid, setInvalid] = useState(false);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    if (focused) field.current?.focus();
  }, [focused]);
  const submit = () => {
    const address = linkAddress(typed);
    if (address) onApply(address);
    else setInvalid(true);
  };
  return (
    <View className="gap-2 px-3 pt-2 pb-1">
      <TextField
        ref={field}
        label={labels.linkAddress}
        value={typed}
        error={invalid ? labels.linkInvalid : undefined}
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={submit}
        onValueChange={(next) => {
          setTyped(next);
          setInvalid(false);
        }}
      />
      <View className="flex-row flex-wrap justify-end gap-2">
        {href ? (
          <Button variant="ghost-neutral" onPress={onRemove}>
            {labels.linkRemove}
          </Button>
        ) : null}
        <Button onPress={submit}>{labels.linkApply}</Button>
      </View>
    </View>
  );
}
