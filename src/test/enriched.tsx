// `react-native-enriched-html` draws a native view, which Jest has not got: its
// place is taken by a view with the same props and a handle that records calls.
import { useImperativeHandle, type Ref } from 'react';
import { View } from 'react-native';

export const enriched = {
  focus: jest.fn(),
  blur: jest.fn(),
  setValue: jest.fn(),
  setLink: jest.fn(),
  setSelection: jest.fn(),
  setImage: jest.fn(),
  setMention: jest.fn(),
  startMention: jest.fn(),
  toggleH2: jest.fn(),
  toggleBold: jest.fn(),
  toggleItalic: jest.fn(),
  toggleStrikeThrough: jest.fn(),
  toggleInlineCode: jest.fn(),
  toggleCodeBlock: jest.fn(),
  toggleBlockQuote: jest.fn(),
  toggleUnorderedList: jest.fn(),
  toggleOrderedList: jest.fn(),
  toggleCheckboxList: jest.fn(),
};

export function EnrichedTextInput({ ref, ...props }: { ref?: Ref<typeof enriched> }) {
  useImperativeHandle(ref, () => enriched);
  return <View {...props} testID="rich-text" />;
}
