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
