// Stands in for @gorhom/bottom-sheet. Its own mock draws every sheet, open or
// not; here a sheet shows only while it is presented.
import {
  createContext,
  Fragment,
  useContext,
  useEffect,
  useImperativeHandle,
  useState,
  type ComponentType,
  type ReactNode,
  type Ref,
} from 'react';
import { Pressable, ScrollView, TextInput } from 'react-native';

const Inside = createContext<object | null>(null);

export const BottomSheetModalProvider = ({ children }: { children: ReactNode }) => children;

export function BottomSheetModal({
  ref,
  children,
  onAnimate,
  onDismiss,
  containerComponent: Container = Fragment,
}: {
  ref?: Ref<{ present: () => void; dismiss: () => void }>;
  children: ReactNode;
  onAnimate?: (from: number, to: number) => void;
  onDismiss?: () => void;
  containerComponent?: ComponentType<{ children?: ReactNode }>;
}) {
  const [shown, setShown] = useState(false);
  const dismiss = () => {
    setShown(false);
    onDismiss?.();
  };
  useImperativeHandle(ref, () => ({ present: () => setShown(true), dismiss }));
  // On its way up as soon as it is there.
  useEffect(() => {
    if (shown) onAnimate?.(-1, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);
  if (!shown) return null;
  return (
    <Container>
      <Inside value={{}}>
        {/* A swipe down or a press on the backdrop. */}
        <Pressable testID="sheet-swipe-away" onPress={dismiss} />
        {children}
      </Inside>
    </Container>
  );
}

export const BottomSheetScrollView = ScrollView;
export const BottomSheetTextInput: typeof TextInput = TextInput;
export const BottomSheetBackdrop = () => null;
export const useBottomSheetInternal = () => useContext(Inside);
