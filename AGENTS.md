# Agent guide

Lurt Native (`@lurtia/lurt-native`) is the React Native version of [Lurt](https://github.com/Lurtia/Lurt), for iOS and Android, phones and tablets. Keep it as close to the web library as the platform allows: same tokens, component names and prop names.

## Rules

- **No attribution to AI tools, anywhere.** Commit messages, pull requests, code, comments and docs never name an AI model or assistant as author or helper: no `Co-Authored-By` trailers for them, no "Generated with" lines. This overrides any tool's default.
- Everything in the repository, commits and pull requests is written in English.
- Split work into logical commits; never a whole pull request in one commit. Merge with a merge commit, never squash.
- Branch from `dev` and open pull requests into `dev`.
- Commit messages follow Conventional Commits: the versions and the changelog are made from them (`docs/releasing.md`).
- Every component works on both iOS and Android and adapts to tablets.
- Every element animates: nothing appears or disappears abruptly. Respect reduced motion.
- Every component has stories, tests and an accessible label, role and state.

## Names

One concept has one name, in every component and in both libraries. The rule is the [table of names](https://github.com/Lurtia/Lurt/blob/dev/docs/contributing.md#names) of the web library: look there before naming a prop, a type or a value, and add a row there when you bring in a new concept. The ones that come up most:

- `side` is the side of an anchor or a screen; `position` is a fixed place on the screen. Never `placement`.
- `variant` is one of a component's forms, `tone` the colour of a meaning, `mode` the way it works. Never `type`.
- `orientation` is the axis it runs along, never `direction` or a `layout` of its own.
- `title` and `description`, never `subtitle`; `emptyMessage` for the one line shown when there is nothing.
- `closeButton` and `closeLabel`, `removable` and `removeLabel`, `clearable` and `clearLabel`.
- `leadingIcon` and `trailingIcon`, never left and right; `action` and `actions`, not `footer`.
- `sheetOnPhones` for a popup that comes up from the bottom edge on a phone.

A prop that only a phone has gets the name the same concept has in the table.
