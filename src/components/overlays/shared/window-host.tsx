import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { PanelHost } from '../../../lib/panel-stack';
import { PortalHost } from '../../../lib/portal';
import { ButtonGroupContext } from '../../forms/button-group/button-group-context';
import { FieldContext } from '../../forms/field/field-context';
import { WindowToasts } from '../../feedback/toast/toast-stack';

export interface WindowHostProps {
  /** Whether its toasts are the ones to see. Turn it off as the window leaves. @default true */
  open?: boolean;
  /**
   * Whether it draws the toasts, which a `Modal` would cover. Turn it off where
   * nothing covers those of the app, as around a screen. @default true
   */
  toasts?: boolean;
  children?: ReactNode;
}

/**
 * Goes around everything in a native `Modal` of your own, which covers the app:
 * the lists of `Combobox` and `TagsInput`, sheets, toasts and gestures then work
 * inside it. The dialogs and drawers of the library have it already.
 *
 * Sheets and typed lists are drawn by the host above them, so they see only the
 * contexts from there up. Around a whole screen, under the providers they need,
 * with `toasts={false}`, it is a host nearer to them.
 */
export function WindowHost({ open = true, toasts = true, children }: WindowHostProps) {
  return (
    <GestureHandlerRootView style={styles.fill}>
      {/* A window opened from inside a field or a group of buttons is not part of it. */}
      <FieldContext value={null}>
        <ButtonGroupContext value={null}>
          <PortalHost>
            <PanelHost>{children}</PanelHost>
          </PortalHost>
        </ButtonGroupContext>
      </FieldContext>
      {toasts ? <WindowToasts open={open} /> : null}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
