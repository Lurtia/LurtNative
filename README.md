# Lurt Native

The React Native version of [Lurt](https://github.com/Lurtia/Lurt), for iOS and Android, on phones and tablets. Same tokens, same component and prop names, light and dark themes, built on [Uniwind](https://uniwind.dev) (Tailwind CSS v4) and [Reanimated](https://docs.swmansion.com/react-native-reanimated/).

## Components

| Component                                                   | What it is                                                          |
| ----------------------------------------------------------- | ------------------------------------------------------------------- |
| `Text`, `Heading`                                           | The type scale of the web library                                   |
| `Button`, `IconButton`                                      | Variants, sizes, icons and a loading state                          |
| `TextField`                                                 | Label, helper text, error, loading line                             |
| `Checkbox`, `Switch`                                        | With a label and a description, and an indeterminate checkbox       |
| `Select`                                                    | One value or several, groups and search, in a list under the field  |
| `Field`                                                     | Label, description, message and validation state around any control |
| `PasswordInput`, `PasswordRequirements`, `PasswordStrength` | Reveal button, a list of rules and a strength meter                 |
| `SearchInput`, `Textarea`                                   | Clear button and loading line; a field of several lines             |
| `InputGroup`, `InputAddon` and friends                      | Prefixes, icons, buttons and a small select inside the pill         |
| `NumberInput`, `OtpInput`                                   | Stepper buttons with a rolling value; a code in circles             |
| `CheckboxGroup`, `CheckboxTile`, `RadioGroup`, `Radio`      | Lists, nested parents and tiles                                     |
| `ButtonGroup`, `Toggle`, `ToggleGroup`                      | Joined buttons and pressed states                                   |
| `Slider`                                                    | One thumb or two, a scale, swipe to set                             |
| `TagsInput`, `Combobox`                                     | Chips that are typed or picked, with a list or a bottom sheet       |
| `Calendar`, `DatePicker`, `DateRangePicker`                 | A day or a range, with month swipes                                 |
| `TimePicker`, `TimeField`                                   | A wheel, two typed boxes or a list of slots                         |
| `EditableTitle`                                             | A heading that is edited where it stands                            |
| `FileUpload`, `FileRow`, `PictureField`                     | Camera, photo library and files, with upload progress               |
| `Card`, `CardTitle`, `CardDescription`, `CardActions`       | Four looks; can be one big button                                   |
| `Badge`                                                     | Tones, variants, a status dot                                       |
| `Avatar`, `AvatarGroup`                                     | A photo or initials with a presence dot, stacked with a count       |
| `Tag`, `PersonTag`, `TagGroup`, `ChoiceChip`                | Labels to remove, people, and chips to pick                         |
| `ColorDot`, `Divider`                                       | A dot of colour, and a line with an optional label                  |
| `Accordion`, `Collapsible`                                  | Content that opens and closes                                       |
| `List`, `ListSection`, `ListItem`, `SwipeableRow`           | Rows as in the system settings, with actions behind a swipe         |
| `Table` and its parts                                       | Columns on a wide screen, cards on a phone, sorting and selection   |
| `DataTable`                                                 | Search, filters, sorting, pages and selection; cards on a phone     |
| `EventCalendar`                                             | Events by month or week, a swipe apart                              |
| `VirtualList`                                               | Thousands of rows, with what comes and goes animated                |
| `SortableList`, `SortableItem`                              | Rows reordered by dragging                                          |
| `FilterBar`, `FilterChip`                                   | Filter chips, and a panel with every field                          |
| `Carousel`, `CarouselSlide`                                 | Slides, with a peek of the next ones or as a gallery                |
| `Reactions`                                                 | Emoji with their counts, and adding one                             |
| `ScrollArea`                                                | A scrolling box with thumbs in the colours of the theme             |
| `Sheet`, `SheetTrigger`, `SheetContent`, `SheetClose`       | The web `Drawer` from the bottom edge                               |
| `Modal`, `AlertDialog`                                      | A dialog, and one that asks to confirm                              |
| `Drawer`                                                    | A panel from any edge, swiped away                                  |
| `Menu`                                                      | Actions from the bottom on phones, by the trigger on tablets        |
| `Popover`, `Picker`                                         | A small panel, and a searchable list, by any element                |
| `ActionSheet`                                               | A short list of actions with a way out                              |
| `CommandPalette`                                            | Search and run anything, full screen on phones                      |
| `Alert`, `EmptyState`                                       | A message in the screen, and what shows where there is nothing      |
| `ProgressBar`, `ProgressCircle`                             | Progress of a known length                                          |
| `Spinner`, `Skeleton`, `SkeletonContent`                    | Waiting, and the outline of what is loading                         |
| `ToastProvider`, `useToastManager`, `createToastManager`    | Toasts with tones, actions, promises and swipe to dismiss           |
| `KeyboardAwareScrollView`                                   | A form screen that keeps clear of the keyboard and the screen edges |
| `WindowHost`                                                | Toasts, sheets and typed lists inside a native `Modal` of your own  |
| `LurtProvider`                                              | Gestures, safe area, toasts and sheets in one wrapper               |
| `Tabs`, `SegmentedControl`                                  | An indicator that slides to the choice                              |
| `BottomNavigation`                                          | Destinations at the bottom, with an optional action                 |
| `Sidebar`, `SidebarLayout`                                  | A drawer on phones, a column that folds to a rail on tablets        |
| `Breadcrumbs`, `Pagination`                                 | The path to a page, and the pages of a list                         |
| `AppBar`, `AppBarLargeTitle`                                | The top bar, with a large title that hands over on scroll           |
| `FloatingActionButton`                                      | The main action of a screen, which folds its label away             |
| `Stack`, `Grid`, `Container`                                | Even gaps, columns per breakpoint and page widths                   |
| `SplitView`                                                 | A list and its detail: side by side, or one at a time               |
| `SafeArea`, `KeyboardAvoidingContainer`                     | Room for the notch, the home indicator and the keyboard             |
| `PullToRefresh`                                             | The `Spinner` over a list pulled down, announced                    |
| `SheetOnPhonesProvider`                                     | Turns selects into bottom sheets on phones                          |
| `BarChart`, `LineChart`, `ScatterChart`                     | Read by touch and by a screen reader                                |
| `EmojiPicker`                                               | Search by name, for a sheet or a screen                             |
| `ChatComposer`                                              | A message with attachments                                          |
| `CodeBlock`                                                 | Colored code, tabs, a copy button                                   |
| `Markdown`                                                  | From `@lurtia/lurt-native/markdown`                                 |
| `MarkdownEditor`                                            | Markdown as typed, with a toolbar, `/`, `@`, uploads and a preview  |
| `RichTextEditor`                                            | What you see is what you get, from `.../rich-text-editor`           |

## Install

Lurt Native needs React 19.2 or later, React Native 0.83 or later, Gesture Handler 2.30 or later and the New Architecture. It is tried with Expo SDK 55 to 58 (React Native 0.83 to 0.88) and with React Native 0.89 without Expo.

In an Expo app:

```sh
npx expo install @lurtia/lurt-native uniwind tailwindcss @gorhom/bottom-sheet \
  react-native-gesture-handler react-native-reanimated react-native-worklets \
  react-native-safe-area-context react-native-svg expo-font @expo-google-fonts/inter \
  @expo-google-fonts/jetbrains-mono
```

In an app without Expo:

```sh
npm install @lurtia/lurt-native uniwind tailwindcss @gorhom/bottom-sheet \
  react-native-gesture-handler react-native-reanimated react-native-worklets \
  react-native-safe-area-context react-native-svg
cd ios && bundle exec pod install
```

Reanimated and Worklets each support a range of React Native versions, so take the pair that matches yours from the [compatibility table](https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/). Then add the Worklets plugin, last in the list, to the Babel config:

```js
// babel.config.js
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: ['react-native-worklets/plugin'],
};
```

An Expo app needs no change there.

## Set up

**1. Metro.** Uniwind has to be the outermost wrapper. In an Expo app:

```js
// metro.config.js
const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

module.exports = withUniwindConfig(getDefaultConfig(__dirname), {
  cssEntryFile: './global.css',
});
```

Without Expo:

```js
// metro.config.js
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

const config = {};

module.exports = withUniwindConfig(mergeConfig(getDefaultConfig(__dirname), config), {
  cssEntryFile: './global.css',
});
```

**2. Styles.** The theme also tells Tailwind where the components' classes are:

```css
/* global.css */
@import 'tailwindcss';
@import 'uniwind';
@import '@lurtia/lurt-native/theme.css';
```

With TypeScript, declare the CSS import once. The `className` types come from `uniwind-types.d.ts`, which Uniwind writes when Metro first runs.

```ts
// global.d.ts
declare module '*.css';
```

**3. Fonts.** The theme asks for Inter under one family name per weight, `Inter-Regular`, `Inter-Medium` and `Inter-SemiBold`, and for `JetBrainsMono-Regular` for code. `font-normal`, `font-medium` and `font-semibold` pick the Inter faces, as `weight` on `Text` does. `font-bold` takes SemiBold, the heaviest of them, until `--font-sans-bold` in an `@theme` block names another. An Expo app loads the fonts with `useFonts`, as in the next step. Without Expo, copy the files into the app under those names and link them:

```sh
npm install -D @expo-google-fonts/inter @expo-google-fonts/jetbrains-mono
mkdir -p assets/fonts
cp node_modules/@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf assets/fonts/Inter-Regular.ttf
cp node_modules/@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf assets/fonts/Inter-Medium.ttf
cp node_modules/@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf assets/fonts/Inter-SemiBold.ttf
cp node_modules/@expo-google-fonts/jetbrains-mono/400Regular/JetBrainsMono_400Regular.ttf assets/fonts/JetBrainsMono-Regular.ttf
```

```js
// react-native.config.js
module.exports = { assets: ['./assets/fonts'] };
```

```sh
npx react-native-asset
```

**4. Provider.** `LurtProvider` goes around the app. In an Expo app:

```tsx
// App.tsx
// Each face from its own path: the root of these packages brings all of them.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { Button, LurtProvider, SafeArea, useToastManager } from '@lurtia/lurt-native';
import { useFonts } from 'expo-font';
import { View } from 'react-native';

import './global.css';

function Save() {
  const toasts = useToastManager();
  return <Button onPress={() => toasts.add({ type: 'success', title: 'Saved' })}>Save</Button>;
}

export default function App() {
  const [loaded] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-Medium': Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
    'JetBrainsMono-Regular': JetBrainsMono_400Regular,
  });
  if (!loaded) return null;

  return (
    <LurtProvider toast={{ position: 'bottom-center' }}>
      <SafeArea className="bg-bg">
        <View className="flex-1 justify-center p-4">
          <Save />
        </View>
      </SafeArea>
    </LurtProvider>
  );
}
```

Without Expo, leave out `useFonts` and the font imports: the linked fonts are there from the start.

## Testing with Jest

The components draw with native modules and ship ES modules, which Jest does not load as they are. `withLurt` adds what it takes to the app's own config: mocks of Reanimated, Worklets, Gesture Handler, the safe area and the bottom sheet, the transforms and the module paths. It needs Jest and the Testing Library:

```sh
npx expo install expo-asset jest-expo jest @testing-library/react-native test-renderer
```

Without Expo, leave out `expo-asset` and install `@react-native/jest-preset` in place of `jest-expo`.

```js
// jest.config.js
const withLurt = require('@lurtia/lurt-native/jest');

module.exports = withLurt({ preset: 'jest-expo' }); // without Expo: '@react-native/jest-preset'
```

A sheet is rendered only while it is open, and theme colours are those of the default theme.

On an iOS device, checkboxes, radio buttons, segments and the options of lists are buttons, `selected` or `checked`, as iOS has no role of their own for them. With `withLurt` they keep the `checkbox` and `radio` roles in tests, so the same queries work for both platforms. A test that drives a device, such as with Maestro or Detox, sees buttons.

A sheet, and the list of a `Combobox` or a `TagsInput`, is drawn by the provider and not where it is written, so it sees only the contexts from around `LurtProvider`. Put your own providers, such as those of a store or of translations, above it. `ClipboardProvider` and `FilePickerProvider` reach into a sheet from wherever they are. Where a context has to stay around one screen, such as the navigation of that screen, put `<WindowHost toasts={false}>` around it, under the provider: its sheets and lists then come up within that screen.

## Picking files

`FileUpload` and `PictureField` take a picker, one function for each place a file can come from, so the library needs no native module of its own. In an Expo app, install the two optional packages and pass the ready-made one:

```sh
npx expo install expo-image-picker expo-document-picker
```

```tsx
import { FilePickerProvider } from '@lurtia/lurt-native';
import { expoFilePicker } from '@lurtia/lurt-native/expo-pickers';

const picker = expoFilePicker();

<FilePickerProvider picker={picker}>{children}</FilePickerProvider>;
```

The `expo-image-picker` config plugin sets the camera and photo permission texts. Without Expo, write a `FilePicker` of your own, or add [Expo modules](https://docs.expo.dev/bare/installing-expo-modules/) to the app.

## Use

State works controlled or uncontrolled, as on the web: `value` / `defaultValue` / `onValueChange`, `checked` / `defaultChecked` / `onCheckedChange`, `open` / `defaultOpen` / `onOpenChange`. `className` is merged over the component's own classes, and `cn` does the same merge for yours.

```tsx
<Sheet>
  <SheetTrigger render={<Button />}>Share</SheetTrigger>
  <SheetContent
    title="Share project"
    actions={<SheetClose render={<Button variant="ghost" />}>Cancel</SheetClose>}
  >
    <TextField label="Email" keyboardType="email-address" />
    <Select
      label="Role"
      options={[
        { value: 'view', label: 'Can view' },
        { value: 'edit', label: 'Can edit' },
      ]}
    />
  </SheetContent>
</Sheet>
```

### Style, size and large text

The components that draw a view of their own take `className`, `style` and `ref`; `Field`, `InputAddon`, the password meters, `SheetContent`, menu items, `Picker` and `CommandPalette` take no `ref`, and providers and roots such as `Sheet` and `Modal` take none of the three. `style` and `ref` go on the outermost view, and on the text input itself where there is one to type in. A control has a minimum height rather than a fixed one, so that it can grow with the system's text size: set `min-h-*` to change it. `buttonVariants`, `iconButtonVariants` and `choiceChipVariants` give the classes of those boxes, without their text.

An icon of a row or a button takes its size and colour from the place it is in. A component of your own that keeps its own look there, such as one around a `ColorDot`, says so once with `keepsOwnLook(MyDot)`.

Text follows the system's size. Where there is no room to grow, as in `BottomNavigation`, `Sidebar`, `Pagination`, the month title of a calendar or the label of a `FloatingActionButton`, it stops at 1.2 to 1.4 times.

### Sheets on phones

A `Select` opens under its field, or above it when there is no room below. To bring the options up from the bottom edge on a phone instead, as in the web library, give it `sheetOnPhones`, or set it for the whole app and let a single one say otherwise:

```tsx
<LurtProvider sheetOnPhones>
  <Select label="Role" options={roles} />
  <Select label="Size" options={sizes} sheetOnPhones={false} />
</LurtProvider>
```

`Combobox`, `InputAddonSelect`, the date pickers and `TimeField` follow the same setting. `SheetOnPhonesProvider` does the same for one part of the app. A window of 640px or more always gets the list by the field.

### Copying and picking files

React Native has no clipboard of its own, and Lurt brings none. Give it the one your app uses:

```tsx
import * as Clipboard from 'expo-clipboard';

<ClipboardProvider writeText={Clipboard.setStringAsync}>
  <CodeBlock code="pnpm add @lurtia/lurt-native" variant="command" />
</ClipboardProvider>;
```

`ChatComposer`, `MarkdownEditor` and `RichTextEditor` take `onPickFiles`, which opens a picker and answers with a list of `PickedFile` (`uri`, `name`, `size`, `mimeType`). `expoFilePicker().files` of `@lurtia/lurt-native/expo-pickers` is one: the file browser. Without it there is no attach button. Without a clipboard writer there is no copy button.

`CodeBlock` and the code of `Markdown` are drawn in `JetBrainsMono-Regular`, one of the fonts of the set up.

### Markdown and the editors

`Markdown` and `RichTextEditor` have entry points of their own, so that an app which does not use them needs neither of their packages:

```sh
npx expo install marked                              # Markdown
npx expo install marked react-native-enriched-html@1.3   # RichTextEditor
```

```tsx
import { Markdown } from '@lurtia/lurt-native/markdown';
import { RichTextEditor } from '@lurtia/lurt-native/rich-text-editor';
```

Without Expo, use `npm install` for the same packages, with `react-native-enriched-html@~1.3.1`, and run `pod install` again.

On React Native 0.89 without Expo, version 1.3.1 of the native view does not build for Android: CMake stops with `Unable to resolve full path of PCH-header`. Turning precompiled headers off gets past it:

```groovy
// android/app/build.gradle
android {
    defaultConfig {
        externalNativeBuild {
            cmake {
                arguments "-DCMAKE_DISABLE_PRECOMPILE_HEADERS=ON"
            }
        }
    }
}
```

`RichTextEditor` draws with the native text view of [react-native-enriched-html](https://github.com/software-mansion/react-native-enriched), so it needs a build of your own: it does not run in Expo Go. Its value is Markdown, but the view holds less than Markdown can say:

- no `/` menu, and no `commands`;
- no tables: one in the value is kept as a code block;
- no rules: `---` stays as text;
- lists have one level, a quote holds lines of text only, and a code block loses its language;
- a code block, table or quote in a list comes out of it, after its item, and a numbered list starts over below it.

Use `MarkdownEditor` for documents that must come back exactly as they were written.

### Themes

Light and dark follow the system. `Uniwind.setTheme('light' | 'dark' | 'system')` changes it. To change a colour, redefine its variable after the imports, in both themes. For the accent, import `accent.css` too: the hover and pressed states, soft fills, selected rows, focus rings, accent text and the first chart colour are then mixed from `--color-accent`, so that is the one variable to set.

```css
/* global.css */
@import 'tailwindcss';
@import 'uniwind';
@import '@lurtia/lurt-native/theme.css';
@import '@lurtia/lurt-native/accent.css';

@layer theme {
  :root {
    @variant light {
      --color-accent: #6d28d9;
    }
    @variant dark {
      --color-accent: #a78bfa;
    }
  }
}
```

Text on an accent fill is `--color-on-accent`, white on light and nearly black on dark. Unlike the web library, nothing here checks contrast: set that variable, or `--color-accent-text`, where your accent does not read. Without `accent.css` every shade keeps its hand-picked value and is a variable of its own.

The status colours have no such stylesheet. To change one, redefine all of its variables, each a `--color-...`:

| Colour  | Variables                                                                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| danger  | `danger`, `on-danger`, `danger-hover`, `danger-pressed`, `danger-soft`, `danger-field`, `alert-danger`, `progress-danger`, `shadow-focus-danger` |
| success | `success`, `on-success`, `success-soft`, `alert-success`, `progress-success`                                                                     |
| warning | `warning`, `warning-soft`, `alert-warning`, `progress-warning`                                                                                   |
| info    | `info`, `info-soft`, `alert-info`                                                                                                                |

`useColor('accent')` returns a theme colour as a value, for icons, SVG and native props.

The theme is generated from the web library's tokens, so it is not edited by hand:

```sh
pnpm tokens ../Lurt
```

### Motion

Durations and curves are the web library's; what a finger can throw, a sheet or a swiped toast, moves on a spring. Every component animates what appears, changes and leaves, and respects the system's reduce motion setting. The presets are exported: `timing`, `fade`, `movement`, `layout` and `bezier`.

## Differences from the web library

- A screen has no hover, so components answer to presses. Small controls take a touch of at least 44px.
- These web components are not here: `Tooltip`, `HoverCard`, `ContextMenu`, `NavigationMenu`, `SplitButton`, `DockedDrawer`, `ResizeHandle`, `TabLinks`, `KeyboardKey`, `Link`, `SearchButton`, `SwatchPicker`, `Form`, `Dropzone`, `FileRowList`, `TimeSlot` (give a `TimePicker` its `slots`), `Presence` and `useIndicator`.
- `onValueChange`, `onCheckedChange`, `onOpenChange` and the like get the new value only: there is no `eventDetails`, so no `cancel()`. To turn a change down, control the value and leave it as it is.
- `render`, which most web components take, is only on `Text`, `Heading`, `Stack`, `Grid`, `Container`, `CollapsibleTrigger` and the triggers and close buttons of the overlays.
- `BarChart` and `LineChart` have no `categoryLabel`, `keepMounted` is only on `TabsPanel`, `Collapsible` and `CollapsiblePanel`, and `headingLevel` only on `Markdown`.
- Also missing: `pointLabel` and `seriesLabel` of `ScatterChart`, `smallStep` and `largeStep` of `NumberInput`, `dividers`, `hotkey` and `groupLabelVariant` of `CommandPalette`, `labelVariant` of `SidebarGroup` and `dividers` of `SidebarNav`.
- `DataTable` has `onRowPress` for `onRowClick`, and sorts its cards from a row of buttons rather than a menu. `EventCalendar` has `onEventPress` for `onEventClick`; it is turned by swiping, and has no keyboard movement between days.
- `onClick` is `onPress`, apart from `actionProps.onClick` of a toast, which keeps the web name.
- `Sheet` is the web `Drawer` with `side="bottom"`; `Drawer` has it too.
- `FileUpload` and `PictureField` pick from the camera, the photo library or the files instead of taking drops, and their value is a `PickedFile` (`uri`, `name`, `size`, `mimeType`) rather than a `File`.
- Forms have no `name`, `required` or `validate`: there is no `<form>` to submit.
- The field of a date or time picker is not typed into, and there are no date presets.
- `EditableTitle` saves on the done key or on leaving it; there is no Escape to put the old title back.
- The `unavailable` prop of the web components is only on the items of menus, action sheets, pickers and the command palette so far.
- `Table` turns each row into a card on a window under 640px; `layout="table"` keeps the columns, scrolled sideways. The web `NativeTable` is not here. What a screen reader says about sorting is set with `sortByLabel` and `sortStateLabels`.
- `FilterBar` opens the options of a chip in a sheet on phones; from 640 wide, in a menu by the chip.
- `Reactions` does not show who reacted in a tooltip; it reads the names to screen readers. Its own picker is a short set of emoji, and `renderPicker` takes yours.
- `VirtualList` and `Carousel` have no keyboard controls, and the thumb of a `ScrollArea` cannot be dragged.
- Toasts show over dialogs, drawers and popovers of the library. A native `Modal` of your own covers them, and sheets and the typed lists of `TagsInput` and `Combobox` too, unless `WindowHost` goes around everything in it.
- `Heading` and `IconButton` come along with `Text` and `Button`.
- `ChatComposer` sends on the send button: `sendOnEnter` is off, as a phone keyboard has no Shift+Enter.
- `EmojiPicker` is not a popover; put it in a `Sheet`.
- `Markdown` takes no `remarkPlugins` or `rehypePlugins`, and has no `<details>`. `components` replaces what it draws.
- The editors have no keyboard shortcuts and no `onSubmit`, and their suggestions are listed under the text rather than at the caret.
- In `MarkdownEditor` an edit made by a button cannot be undone with the keyboard.
- `SidebarItem` has no `render`: with a router, go there in `onPress` and call its `event.preventDefault()`. A screen has no hover, so there is no `actionVisibility` either.
- `Sidebar` keeps its own drawer in a `SidebarLayout`, which follows a finger from the edge of the screen; a `Drawer` only opens once it is asked to.
- `AppBar`, `FloatingActionButton`, `SplitView`, `SafeArea`, `KeyboardAvoidingContainer` and `PullToRefresh` are for phones and tablets and have no web counterpart.

## Known limitations

**Right to left.** The library has not been tried as a whole in a right-to-left language. On iOS a `Carousel` opens on the wrong slide. The arrows of a `Carousel` and the chevrons of list rows, menus and the command palette are not mirrored.

**Editors.**

- In `RichTextEditor`, a bold or slanted word that ends in punctuation and touches the next letter, such as `**Note:**text`, is not read back as bold or slanted: Markdown needs a space there. `Markdown` shows the marks as typed.
- In `MarkdownEditor`, keys typed within a few milliseconds of a return can get in before the list mark that was to follow. Nothing typed is lost.

**Screen readers.** On iOS the field of a `RichTextEditor` is read with its name and its text, but not as a text field: the native view hides the part that would say so.

**Keyboard.** On Android, `KeyboardAvoidingContainer` leaves part of a footer covered for about a frame while the keyboard comes up. On iOS it does not follow a keyboard that is dragged away.

**What was not tested.** The components have automated tests and were tried by hand on an iPhone and on iOS simulators and Android emulators. They were never tried on a physical Android phone, on a physical tablet, or with VoiceOver or TalkBack: roles, labels and states are set, but only tests have read them.

In development the console may warn that Reanimated dependencies should only be used on the web. The warning comes from `@gorhom/bottom-sheet` and can be ignored.

## Why Uniwind

The web library is written for Tailwind CSS v4, with its tokens as CSS variables. Uniwind runs Tailwind v4 in React Native in a stable release, so class names and tokens carry over as they are. NativeWind's stable line is still on Tailwind v3, and its Tailwind v4 release was a release candidate when this library was started.

## Dependencies

Installed with the package:

| Package                                              | Why                                               |
| ---------------------------------------------------- | ------------------------------------------------- |
| `class-variance-authority`, `clsx`, `tailwind-merge` | Variants and class merging, as in the web library |
| `lucide-react-native`                                | The icons of the web library                      |

Provided by the app:

| Package                                            | Why                                   |
| -------------------------------------------------- | ------------------------------------- |
| `uniwind`, `tailwindcss`                           | Styling                               |
| `react-native-reanimated`, `react-native-worklets` | Motion on the UI thread               |
| `react-native-gesture-handler`                     | Swipes and drags                      |
| `@gorhom/bottom-sheet`                             | `Sheet`, and `Select` as a sheet      |
| `react-native-safe-area-context`                   | Notch, home indicator and system bars |
| `react-native-svg`                                 | Icons, the spinner and the charts     |
| `marked` (optional)                                | Reads Markdown; plain JavaScript      |
| `react-native-enriched-html` (optional)            | The native view of `RichTextEditor`   |

Only for `@lurtia/lurt-native/expo-pickers`:

| Package                | Why                              |
| ---------------------- | -------------------------------- |
| `expo-image-picker`    | The camera and the photo library |
| `expo-document-picker` | The file browser                 |

## Development

Node 22.12 or later and pnpm.

```sh
pnpm install
pnpm check            # typecheck, lint, test, build, package and web Storybook
```

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), as the versions and the changelog are made from them: [releasing](docs/releasing.md).

**Example app** (`example/`), which uses the library from its source:

```sh
pnpm --filter example start      # then open it in Expo Go
pnpm --filter example ios        # native build, needs Xcode and CocoaPods
pnpm --filter example android    # native build, needs the Android SDK, NDK and CMake
```

**Storybook** on the device opens from the button in the header of the example app. In the browser, with `react-native-web`:

```sh
pnpm storybook    # http://localhost:6007
```

## License

[MIT](LICENSE)
