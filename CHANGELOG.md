# Changelog

All notable changes to Lurt Native are listed here. The version numbers follow [Semantic Versioning](https://semver.org); while the major version is 0, a minor release may change the API.

## Unreleased

One concept now has one name, the same as in the web library. The old names are gone, with no aliases: TypeScript reports every place to change, except the words inside `data` of a toast.

### ⚠ Changes to check when updating

**Props**

| Component | Before | After |
|---|---|---|
| MenuContent, PopoverContent, Picker | `placement` | `side` |
| FloatingActionButton | `placement` | `position` |
| Alert | `dismiss` | `closeButton` |
| Alert | `dismissLabel` (default `'Dismiss'`) | `closeLabel` (default `'Close'`) |
| Alert | `message` | `description` |
| Toast `data` | `close` | `closeButton` |
| Modal, Carousel, CodeBlock, EmptyState, ToggleGroup, InputAddon, PaginationItem | `type` | `variant` |
| TimePicker, TimeField | `type` | `mode` |
| MenuItem, ActionSheetItem | `variant` (`default`, `danger`) | `tone` (`neutral`, `danger`) |
| EmptyState | `size` | `density` |
| Stack | `direction` | `orientation` |
| ButtonGroup, Field | `layout` | `orientation` |
| Divider | `variant="vertical"` | `orientation="vertical"` |
| Field | `state` | `status` |
| AlertDialogContent | `pending` | `loading` |
| TimeField | `popup="sheet"`, `popup="popover"` | `sheetOnPhones`, `sheetOnPhones={false}` |
| Button, IconButton, InputAddonButton, InputAddonIconButton | `leftIcon`, `rightIcon` | `leadingIcon`, `trailingIcon` |
| BarChart, LineChart, ScatterChart | `emptyLabel` | `emptyMessage` |
| `series` of BarChart, LineChart, ScatterChart | `name` | `label` |
| `labels` of EmojiPicker, and `labels.picker` of Reactions | `empty` | `emptyMessage` |
| Pagination | `getPageLabel` | `pageLabel` |
| DatePicker, DateRangePicker | `formatOptions` | `format` |
| DrawerContent, SheetContent | `footer` | `actions` |
| AppBar, AppBarLargeTitle, SidebarHeader | `subtitle` | `description` |
| SidebarAccount | `email` | `description` |

**Values**

| Component | Before | After |
|---|---|---|
| Card `variant` | `outlined` | `outline` |
| Table, DataTable `variant` | `tiled`, `simple` | `tiles`, `plain` |

**Types**

| Before | After |
|---|---|
| `OverlayPlacement` | `OverlaySide` |
| `ModalType` | `ModalVariant` |
| `CarouselType` | `CarouselVariant` |
| `CodeBlockType` | `CodeBlockVariant` |
| `EmptyStateType`, `EmptyStateSize` | `EmptyStateVariant`, `EmptyStateDensity` |
| `ToggleGroupType` | `ToggleGroupVariant` |
| `TimePickerType` | `TimePickerMode` |
| `MenuItemVariant` | `MenuItemTone` |
| `FieldLayout`, `FieldState` | `FieldOrientation`, `FieldStatus` |

## [0.2.0](https://github.com/Lurtia/LurtNative/compare/v0.1.1...v0.2.0) (2027-01-02)


### Features

* **data-table:** add DataTable with search, filters, sorting, pages and selection ([76045c1](https://github.com/Lurtia/LurtNative/commit/76045c15f234b03b8156d45d9e668ce375615d74))
* **event-calendar:** add EventCalendar with month and week views ([6d03ac3](https://github.com/Lurtia/LurtNative/commit/6d03ac3d190f53ab58060c1b65a7fa8d60f50474))


### Bug Fixes

* **a11y:** bring reactions, pagination and task boxes to 44pt ([2fd9f8a](https://github.com/Lurtia/LurtNative/commit/2fd9f8ab465e8f34457d64877d6f4f3334da4101))
* **a11y:** offer the actions of a swipeable row that is not pressed ([2edf148](https://github.com/Lurtia/LurtNative/commit/2edf148fb1351c206973a751391a9389e75ddc33))
* **a11y:** say errors and the calendar's month on iOS ([3308b3d](https://github.com/Lurtia/LurtNative/commit/3308b3d24b88d0d495e4dad2a3d35593a5478495))
* **a11y:** show choices as buttons on iOS ([d14f61c](https://github.com/Lurtia/LurtNative/commit/d14f61c8f916705937f8e53750dcea88cdd76195))
* **breadcrumbs:** do not say the current page is dimmed ([9e0f90e](https://github.com/Lurtia/LurtNative/commit/9e0f90e173e1f2d809b82ddffb2dc89558973cd0))
* **carousel:** follow a screen reader's scroll, and space dots 24pt apart ([dba4c60](https://github.com/Lurtia/LurtNative/commit/dba4c60477836f70017f169923d4e4bd0e012a22))
* **combobox:** tell of a picked name after the render, and search anew over it ([459b467](https://github.com/Lurtia/LurtNative/commit/459b46799024e417b9c38e7693bb53dbfb2776af))
* **command-palette:** focus the field again when reopened on its way out ([f89b17f](https://github.com/Lurtia/LurtNative/commit/f89b17fa705a2982612672c82511a0ca73dc07c0))
* **event-calendar:** fade the old period out before the next one comes in ([7080b23](https://github.com/Lurtia/LurtNative/commit/7080b23949a3315be18b2a4f8e96482316172ac6))
* **event-calendar:** keep the gap while the day list closes and wrap long titles in the week grid ([b5c71de](https://github.com/Lurtia/LurtNative/commit/b5c71de7c1ee0186af012bd934fd9fa1ee9b4b39))
* export the types that props are made of, ToastTone among them ([0849f0c](https://github.com/Lurtia/LurtNative/commit/0849f0c51571af4a5b91d02f4efc32bf24f19a25))
* **file-upload:** animate in a button a row gets later ([e548c6e](https://github.com/Lurtia/LurtNative/commit/e548c6e75c0d26ba8275a4346964c05f431ae7ac))
* **icon:** let an app keep the look of its own leading components ([96f9877](https://github.com/Lurtia/LurtNative/commit/96f9877bc79d7fbfcbbe8d125ca4367fa4958565))
* **overlays:** follow the window again once a popup has closed ([b6699c1](https://github.com/Lurtia/LurtNative/commit/b6699c18daa251ca294db72cff5c3e6aad3f11b7))
* **overlays:** keep an open popup a sheet or not while the window turns ([bf5ff9a](https://github.com/Lurtia/LurtNative/commit/bf5ff9a75d1de3351e426d2f82496b6faec32f60))
* **pagination:** keep still under reduced motion as the size changes ([c43c9b6](https://github.com/Lurtia/LurtNative/commit/c43c9b60bcee9f877b84f3a913751c8d16e831a6))
* **popup:** close a typed list with the escape gesture ([dd79b93](https://github.com/Lurtia/LurtNative/commit/dd79b930fc3047d86f57a287818830d0930df210))
* **pull-to-refresh:** give TalkBack a button that refreshes ([c811058](https://github.com/Lurtia/LurtNative/commit/c81105856db288ece474c0aa302cd0ba7527cd68))
* **sheet:** ease in and out what changes in an open sheet ([ea3a9c8](https://github.com/Lurtia/LurtNative/commit/ea3a9c89bf4daabab9516f62425a039a70e0bba2))
* **sheet:** keep the gaps between the parts of a sheet ([5c41d63](https://github.com/Lurtia/LurtNative/commit/5c41d63082687fefe4c2d3916a338312559a4a2e))
* **sidebar:** leave the drawer closed after a window was wide ([5b6cd16](https://github.com/Lurtia/LurtNative/commit/5b6cd166d24571c85f9b01f8d49102065e851338))
* **sortable-list:** say the text of an item, not its key ([8f1f59f](https://github.com/Lurtia/LurtNative/commit/8f1f59f7786d3e3796d4e746aa4d84ac2dddb05a))
* **tag:** give the X of a tag a 44pt target ([cb9d5ed](https://github.com/Lurtia/LurtNative/commit/cb9d5ed27ff3ba2d4b4f10747596cbcc0336f8b9))
* **tags-input:** offer suggestions as buttons, not unchecked checkboxes ([79632f1](https://github.com/Lurtia/LurtNative/commit/79632f19b0c7e8f2fd9d341950a54a2060ae884b))
* **time-field:** take sheetOnPhones as the other fields do ([a550d55](https://github.com/Lurtia/LurtNative/commit/a550d55b0c3667e56d017d915fa0dba3ea2e2ee2))
* **toast:** wait for a screen reader where a toast can be acted on ([09114a3](https://github.com/Lurtia/LurtNative/commit/09114a371385c794691ce2a420f7fe5ced3ec3f8))

## [0.1.1](https://github.com/Lurtia/LurtNative/compare/v0.1.0...v0.1.1) (2026-12-31)


### Features

* **date-picker:** clear the value with the clearable prop ([35cfd10](https://github.com/Lurtia/LurtNative/commit/35cfd103fc3851a1dd62db5fc60a8d64f677df54))
* export buttonVariants, iconButtonVariants and choiceChipVariants ([c35d263](https://github.com/Lurtia/LurtNative/commit/c35d263b4bd7873e0f3fa33a98e845ff73fe2026))
* **file-upload:** let a row write its sizes and progress ([f209c85](https://github.com/Lurtia/LurtNative/commit/f209c85a393d91fe0f24d798f0a9d1925d717800))
* **forms:** take style and ref on every field, as on the web ([8e790c5](https://github.com/Lurtia/LurtNative/commit/8e790c541c5e3817747707a2bf5c0e019f29c3bb))
* **jest:** add withLurt, a Jest config for apps that use Lurt Native ([88b4fb0](https://github.com/Lurtia/LurtNative/commit/88b4fb0142f4fcf0f5fc21d83362c8169b4a9978))
* **picker:** leave out the search field with searchable ([5c7bd5d](https://github.com/Lurtia/LurtNative/commit/5c7bd5d5a34c6cb2d9cf26695d10e859906313b1))


### Bug Fixes

* **a11y:** fit long page numbers and sidebar badges at large text sizes ([62bb6ff](https://github.com/Lurtia/LurtNative/commit/62bb6ff2825ebc06a1b506667ad8f0849c7c969d))
* **a11y:** keep labels whole when the system text size is large ([e15d366](https://github.com/Lurtia/LurtNative/commit/e15d3666e5e8b98d2340a07408fdf4ae4c188ec1))
* **a11y:** make tabs and bottom navigation items buttons on iOS ([93ad38a](https://github.com/Lurtia/LurtNative/commit/93ad38a6490c2680fa955491849060a7b0306dcb))
* **alert-dialog:** end the spinner when the dialog stays open after confirming ([04ddb31](https://github.com/Lurtia/LurtNative/commit/04ddb31bbbb055912281e59d953dcba4cdde8543))
* **avatar:** drop the previous picture when the new one fails to load ([bf0fad2](https://github.com/Lurtia/LurtNative/commit/bf0fad21470a79965b40069dcdf5816232fa6395))
* **avatar:** keep its own look in a place for an icon ([6636d8c](https://github.com/Lurtia/LurtNative/commit/6636d8c4d6b4bc24be9dd9ecd5eaba39bbd92971))
* **carousel:** keep slide contents mounted across a slide change in peek ([b1028d3](https://github.com/Lurtia/LurtNative/commit/b1028d3b6dedfb53984d4e7061fd03adb6e7f759))
* **chart:** draw repeated labels and series, and fix two scatter cases ([1f71119](https://github.com/Lurtia/LurtNative/commit/1f71119024a243ca0618bee0c022e2968eb7881a))
* **chat-composer:** guard the file picker and clear a sent draft ([180e98a](https://github.com/Lurtia/LurtNative/commit/180e98a90685618a7e521537609370f5060d6442))
* **checkbox-group:** hand a style callback the hovered state as well ([8cde685](https://github.com/Lurtia/LurtNative/commit/8cde685d79ba265a29fb54be5b9ebea25900ad4c))
* **checkbox-group:** leave disabled boxes alone under the parent ([faf6464](https://github.com/Lurtia/LurtNative/commit/faf6464d816e234b8064c7c4608d9da8f8d949de))
* **combobox:** give the typed lists an edge in the dark theme ([5468ace](https://github.com/Lurtia/LurtNative/commit/5468acef1b9e54b344ee9e6cebe99b918441002f))
* **combobox:** let a screen reader remove chips of the field of a sheet ([35f787b](https://github.com/Lurtia/LurtNative/commit/35f787b3287a71dc6018d8141863bce89b0c2d73))
* count the navigation bar in the height of the Android keyboard ([cd2868c](https://github.com/Lurtia/LurtNative/commit/cd2868c5e5ec954cd89ce087918ed1c945926f22))
* **date-picker:** take an invalid date for none, and do not stack months ([61f31ae](https://github.com/Lurtia/LurtNative/commit/61f31ae050f9dd8cd9a3bb450284efd14e541bfc))
* **deps:** accept lucide-react-native from 1.70.0 ([07fe1e0](https://github.com/Lurtia/LurtNative/commit/07fe1e010c4701872b5fbd79589c37203f69494f))
* **deps:** accept Node 22.11, as the React Native template does ([31e33bb](https://github.com/Lurtia/LurtNative/commit/31e33bbbb08978e895292c9332c19765a3fe4643))
* **deps:** build Checkbox and Switch on Pressable ([94a9cd1](https://github.com/Lurtia/LurtNative/commit/94a9cd1dfa46328379230ce62bb000a932099c50))
* **deps:** install on Expo SDK 55 to 57 ([f9ffb72](https://github.com/Lurtia/LurtNative/commit/f9ffb72860b392acb3be74572369d286bfa8a312))
* draw text beside an element instead of crashing ([df2ec9e](https://github.com/Lurtia/LurtNative/commit/df2ec9ee4ea8bdd172925dc24beebbc28a2cf12d))
* **drawer:** come back when closing is refused, and give the panel its props ([d1c1321](https://github.com/Lurtia/LurtNative/commit/d1c13216b832f6460d0e809eaac8067a4176a099))
* **editors:** end uploading on unmount and reveal reopened lists ([42d2b2d](https://github.com/Lurtia/LurtNative/commit/42d2b2de2bac7d1f43a9dc5055ca0ee7228e8497))
* **forms:** give fields that open a list a button trait on iOS ([2ad6885](https://github.com/Lurtia/LurtNative/commit/2ad6885c3446c00c2ba917e37fef01fa983ad046))
* **forms:** keep the screen while typing on Android held sideways ([9b20afd](https://github.com/Lurtia/LurtNative/commit/9b20afd6f38cf6fc625370c6d35e5855dfaf5998))
* give the tag X and reaction pills their touch target ([3bb8d77](https://github.com/Lurtia/LurtNative/commit/3bb8d77eda1789a81d2bfb61abfd06f24ffbaf7f))
* **grid:** keep a style a Pressable takes as a function ([20b40f2](https://github.com/Lurtia/LurtNative/commit/20b40f236325d1a8b380ee385d48a21b697e01ab))
* **jest:** render with the Reanimated mock of Expo SDK 55 ([2d01f5b](https://github.com/Lurtia/LurtNative/commit/2d01f5bf6a81a36b7ec70c32fa83557a8bbc6dee))
* **keyboard-aware-scroll-view:** add the insets to the content padding ([6fd8b16](https://github.com/Lurtia/LurtNative/commit/6fd8b16efe06e3436a3d017c07914cadce915de5))
* **markdown-editor:** drop an edit the parent refused ([a7169dc](https://github.com/Lurtia/LurtNative/commit/a7169dcf1f5a8c382da569bdd48210feb677b87f))
* **markdown:** try a new image after one failed in the same place ([4736b8f](https://github.com/Lurtia/LurtNative/commit/4736b8f8502029df93793c25a632e0f108ee4396))
* **navigation:** draw labels put together from text and values ([dd45af5](https://github.com/Lurtia/LurtNative/commit/dd45af56338de9d2190832b2c1e863f8cfecc064))
* **number-input:** follow the value a parent answers a change with ([baaddab](https://github.com/Lurtia/LurtNative/commit/baaddabfaf8142b436d1882a81fd5b94ab22d3cb))
* **overlays:** give what floats an edge in the dark theme ([ed82dd7](https://github.com/Lurtia/LurtNative/commit/ed82dd737f77f87945d62e36c5ea74ba54d8e987))
* **pagination:** stay on the last page once the current one is gone ([15f2686](https://github.com/Lurtia/LurtNative/commit/15f2686b268a563c814d235e94a4e40223c78f41))
* **picker:** report a choice once the sheet is gone ([fec4630](https://github.com/Lurtia/LurtNative/commit/fec4630c582a61528e398955d0a7f43e03a30cc3))
* **picture-field:** fade the picture in once it has loaded ([44cfd67](https://github.com/Lurtia/LurtNative/commit/44cfd67078e97a4df8ef8522bdc017ad20b5aeb4))
* **popup:** move and resize popovers instead of jumping ([7bb81bf](https://github.com/Lurtia/LurtNative/commit/7bb81bf1e1bbf260fbb7d858336aab3316fe5f26))
* **popup:** open a typed list clear of a keyboard on its way ([b9a8dcf](https://github.com/Lurtia/LurtNative/commit/b9a8dcf7b6daef2aba3ce8f1ee7cfa9e19d4b225))
* **reactions:** make the pills taller to press than they are drawn ([1ef3efa](https://github.com/Lurtia/LurtNative/commit/1ef3efa0bd23c334de5c992649acc2697f7fee7c))
* **rich-text-editor:** close the link form before going back to the text ([902c61d](https://github.com/Lurtia/LurtNative/commit/902c61d29ac81525e24b97a8a65d4e89afc7682f))
* **rich-text-editor:** keep the lines of a code block in a list ([42f8080](https://github.com/Lurtia/LurtNative/commit/42f80803df78ebc1d1c07761d952076bd8e54b96))
* **rich-text-editor:** name the field and read its text to a screen reader ([c24029f](https://github.com/Lurtia/LurtNative/commit/c24029f23586c94efed6ee18430a594d761a3358))
* **rich-text-editor:** put files where the writer is ([b6b34e5](https://github.com/Lurtia/LurtNative/commit/b6b34e5e945d5d61066ca450043c9001d21c441f))
* **select:** take a filtered-out row away before the rest move up ([cf72799](https://github.com/Lurtia/LurtNative/commit/cf7279999d0fac3634a9bfcb6028d8e4bb13c8e0))
* **sheet:** close a bottom panel under reduce motion ([548d2ae](https://github.com/Lurtia/LurtNative/commit/548d2aeef2091a9cacc363add35c2a7752f51009))
* **sheet:** fade in and out under reduced motion ([93afdee](https://github.com/Lurtia/LurtNative/commit/93afdee3dc2e84091fd1b8fad9ea33b5cb5a5ec0))
* **sheet:** fit the sheet and the keyboard again after a rotation ([5cd8feb](https://github.com/Lurtia/LurtNative/commit/5cd8feb073dac3577425321fbe77ac252647a157))
* **sheet:** keep a screen reader on the sheet on top on Android ([8b64e07](https://github.com/Lurtia/LurtNative/commit/8b64e075be55c5223bdc16eefa6aa8dd6c27b775))
* **sheet:** keep up with content that grows while the sheet is open ([4e9e429](https://github.com/Lurtia/LurtNative/commit/4e9e42988f77f3f286925fcc8c027a298ab849b6))
* **sheet:** pass no dependencies to reactions, which Reanimated warns about on a device ([a1439b8](https://github.com/Lurtia/LurtNative/commit/a1439b894c60f3ee5a7679fe5443442fa51ce840))
* **sheet:** see the app's providers from inside a sheet ([07b1172](https://github.com/Lurtia/LurtNative/commit/07b1172aa5ede69b428821a74601437729c5d404))
* **sheet:** stay above a keyboard Android leaves up after a rotation ([2202fde](https://github.com/Lurtia/LurtNative/commit/2202fdea3dd1ba1bc6e5170ef6fc6556323b6582))
* **sheet:** stay in sight after a rotation with the keyboard up ([33b34fd](https://github.com/Lurtia/LurtNative/commit/33b34fd6c90fbd67607cf8eea1d202cb5610be31))
* **sheet:** take no press on the way out ([94ef2c7](https://github.com/Lurtia/LurtNative/commit/94ef2c7fe4e5407a534dea9d3777a6d9febf531d))
* **slider:** part stacked thumbs the way the finger drags ([c3665dd](https://github.com/Lurtia/LurtNative/commit/c3665ddec7550e3c2fb645dcdc9c2fd929e8d6a2))
* **sortable-list:** bring back an item restored while leaving, watch frames only during a drag ([51592cd](https://github.com/Lurtia/LurtNative/commit/51592cdda64a352ce1648295e16e32df297c8d57))
* **swipeable-row:** run actions once, keep the row's own ones and close other rows ([c19c171](https://github.com/Lurtia/LurtNative/commit/c19c17144406f7387f291fc5f1bb6cf31bad2603))
* **table:** select every row, keep cells on resize and translate the sort buttons ([7d7a3c4](https://github.com/Lurtia/LurtNative/commit/7d7a3c4e846f850654ca966254805e000400ffd2))
* **tabs:** select the first tab when the tabs arrive later ([1ae2413](https://github.com/Lurtia/LurtNative/commit/1ae24131929249b035253e54f2960d93023df590))
* take style and ref on every component that draws a view ([d84a590](https://github.com/Lurtia/LurtNative/commit/d84a5904ed4051382158a1d9fb0657cdef7beeca))
* **theme:** make font-bold and font-semibold pick the Inter face ([c514e81](https://github.com/Lurtia/LurtNative/commit/c514e81a4067505b601d9b7d159e9f725658b08a))
* **theme:** recolour every shade of the accent from --color-accent ([aaf68c5](https://github.com/Lurtia/LurtNative/commit/aaf68c51bd534f7d8790941e10844c78bc9ede78))
* **time-picker:** keep typed times inside the limits ([6719da3](https://github.com/Lurtia/LurtNative/commit/6719da3ae83669217d709756da40abb9d66345ac))
* **time-picker:** start a box afresh when its digits arrived with the focus ([8f6a119](https://github.com/Lurtia/LurtNative/commit/8f6a1198d6cd4d0f53a4470ff708245bfc415e34))
* **toast:** keep old and new words apart, and let a leaving toast finish ([d873ace](https://github.com/Lurtia/LurtNative/commit/d873aceca1bb2520e052fbb5319804e085b2025b))
* **types:** export types under moduleResolution nodenext ([71ca1b0](https://github.com/Lurtia/LurtNative/commit/71ca1b01912c1841c03b3531b6dbb19316c22fd3))
* **types:** take ref on feedback views and className on menu items ([94316a7](https://github.com/Lurtia/LurtNative/commit/94316a7b6f74d7b02e2b6a9079f6d65634c96b6c))
* **virtual-list:** fade over long jumps and new orders ([ecc1302](https://github.com/Lurtia/LurtNative/commit/ecc13028e5435e50eccdb2d71a93e9f2babc53a9))
* **virtual-list:** keep the list when a page is added, and let the header scroll ([33d9167](https://github.com/Lurtia/LurtNative/commit/33d91672080d782119507c77928c86ad12ece9be))


### Performance Improvements

* **icons:** import each icon from its own file ([0d7ca4a](https://github.com/Lurtia/LurtNative/commit/0d7ca4af60a1f00a015640d558151942db715ab6))
* **select:** draw only the options of a long list that are near ([6ea43b2](https://github.com/Lurtia/LurtNative/commit/6ea43b2d641b36841a591038bd64f8923c2bbfca))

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
