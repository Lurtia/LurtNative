# Changelog

All notable changes to Lurt Native are listed here. The version numbers follow [Semantic Versioning](https://semver.org); while the major version is 0, a minor release may change the API.

## 0.1.0 - 2026-12-30

The first release: the [Lurt](https://github.com/Lurtia/Lurt) component library for React Native, on iOS and Android, phones and tablets, built on Uniwind (Tailwind CSS v4) and Reanimated, published as `@lurtia/lurt-native`.

### Components

- **Forms:** Button, IconButton, ButtonGroup, Toggle, ToggleGroup, Field, TextField, Textarea, SearchInput, PasswordInput with PasswordStrength and PasswordRequirements, InputGroup and its addons, NumberInput, OtpInput, Select, Combobox, TagsInput, Checkbox, CheckboxGroup, CheckboxTile, Radio, RadioGroup, Switch, Slider, Calendar, DatePicker, DateRangePicker, TimePicker, TimeField, EditableTitle, FileUpload, FileRow and PictureField.
- **Overlays:** Sheet, Modal, AlertDialog, Drawer, Menu, Popover, Picker, ActionSheet and CommandPalette.
- **Navigation:** Tabs, SegmentedControl, BottomNavigation, Sidebar, Breadcrumbs, Pagination, AppBar and FloatingActionButton.
- **Layout:** Stack, Grid, Container, SplitView, SafeArea, KeyboardAvoidingContainer, KeyboardAwareScrollView and PullToRefresh.
- **Data display:** Card, Badge, Avatar, AvatarGroup, Tag, PersonTag, TagGroup, ChoiceChip, ColorDot, Divider, Accordion, Collapsible, List, SwipeableRow, SortableList, Table, VirtualList, FilterBar, Carousel, Reactions, ScrollArea, EmojiPicker, ChatComposer, CodeBlock and the charts.
- **Editors and text:** MarkdownEditor; Markdown in `@lurtia/lurt-native/markdown` and RichTextEditor in `@lurtia/lurt-native/rich-text-editor`, whose dependencies are optional peers.
- **Feedback:** Alert, Toast, ProgressBar, ProgressCircle, Spinner, Skeleton and EmptyState.
- **Typography:** Text and Heading.

### Helpers

- `LurtProvider`, with gestures, safe area, toasts and sheets in one wrapper, and `WindowHost` for a native `Modal` of the app.
- `createToastManager` and `useToastManager` for toasts, `cn` and `useColor` for styling, and the motion presets.
- `FilePickerProvider` and `ClipboardProvider`, and a ready picker for Expo in `@lurtia/lurt-native/expo-pickers`.

### Styles

- `@lurtia/lurt-native/theme.css`: the tokens of the web library, light and dark, with reduced motion respected.

What differs from the web library and what is not yet covered: [the README](https://github.com/Lurtia/LurtNative#differences-from-the-web-library).
