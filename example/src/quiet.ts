import { LogBox } from 'react-native';

// @gorhom/bottom-sheet passes dependency lists that Reanimated only reads on the
// web, and Reanimated says so on every render.
LogBox.ignoreLogs(['[Reanimated] Dependencies should only be used on the web']);
