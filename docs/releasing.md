# Releasing

Lurt Native is published to npm as `@lurtia/lurt-native`, from `main`. Versions and the changelog come from the commit messages, which follow [Conventional Commits](https://www.conventionalcommits.org). Its version numbers are its own: they do not follow those of the web library.

## Each release

1. Merge `dev` into `main` with a merge commit.
2. Open the release pull request with [release-please](https://github.com/googleapis/release-please), signed in to `gh`:

   ```sh
   npx release-please@17 release-pr --repo-url=Lurtia/LurtNative --target-branch=main --token="$(gh auth token)"
   ```

   It sets the next version in `package.json` and `.release-please-manifest.json` and adds its `CHANGELOG.md` entry. Only `feat`, `fix` and breaking changes call for a release. Running it again updates the pull request, and undoes edits made to it.

3. Check the changelog, and edit it on the pull request's branch if it needs it. The GitHub release takes its text from the description of the pull request, so edit that too, but keep its heading, the lines around it and the label `autorelease: pending`: the workflow finds the version by them.
4. When CI passes, merge the release pull request with a merge commit. The [release workflow](../.github/workflows/release.yml) tags the version, creates the GitHub release and publishes to npm.
5. Merge `main` back into `dev`, so that `dev` has the new version and changelog.

While the version is below 1.0.0, a breaking change raises the minor version, as a feature does.

If publishing fails, fix the cause and use **Re-run failed jobs** on that run: the tag and release already exist.

## Once: the first release

The workflow does nothing until `@lurtia/lurt-native` is on npm, because npm can only be set up to trust it for a package that exists. So 0.1.0 is published by hand, after `dev` is merged into `main` with a merge commit.

1. Check the date of 0.1.0 in `CHANGELOG.md`, then tag `main`:

   ```sh
   git switch main
   git pull
   git tag v0.1.0
   git push origin v0.1.0
   ```

2. Publish from the tag. The account needs two-factor authentication and the right to publish in the `@lurtia` organisation.

   ```sh
   git switch --detach v0.1.0
   pnpm install --frozen-lockfile
   npm login
   npm publish   # type-checks, tests, builds and checks the package first
   ```

3. Create the GitHub release, which release-please counts the next version from:

   ```sh
   gh release create v0.1.0 --title v0.1.0 --notes "The first release. See CHANGELOG.md."
   ```

## Branch protection

The ruleset of `main` and `dev` should require a pull request and these checks of the [CI workflow](../.github/workflows/ci.yml), so that nothing red can be merged and published: `check`, `bundle`, `consumer (55)` and `consumer (58)`. A change to the matrix of `consumer` changes the names.

The workflows name each action by the commit of a release, with its version in a comment: a tag can be moved. Move both when updating one.

## Why not automatically

The organisation does not allow GitHub Actions to create pull requests, so the workflow leaves opening the release pull request to a maintainer. If **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests** is ever turned on, remove `skip-github-pull-request` from the workflow: it then opens and updates the pull request on every push to `main`. CI on it would wait for **Approve workflows to run**.

## Once: npm trusted publishing

Do this when the first release pull request after 0.1.0 is open, not before: npm drops a trusted publisher that has not published successfully within 2 days.

On npmjs.com, open [the settings of the package](https://www.npmjs.com/package/@lurtia/lurt-native/access), find **Trusted publisher**, choose **GitHub Actions** and enter:

| Field                | Value                                               |
| -------------------- | --------------------------------------------------- |
| Organization or user | `Lurtia`                                            |
| Repository           | `LurtNative`                                        |
| Workflow filename    | `release.yml`                                       |
| Environment name     | leave empty                                         |
| Allowed actions      | turn on **npm publish** (new publishers only stage) |

npm does not check these when you save them: a mistake shows only when publishing. Then merge the release pull request.

After the first release published this way, set **Settings → Publishing access** to **Require two-factor authentication and disallow tokens**.

No token is stored anywhere.

## Provenance

The repository is public, so npm attaches a [provenance statement](https://docs.npmjs.com/generating-provenance-statements) to every release the workflow publishes, with nothing to set up. It ties the package to the commit and the workflow run that built it, and needs `repository.url` in `package.json` to name this repository. 0.1.0, published by hand, has none. Do not set `provenance` in `publishConfig`: publishing by hand would then fail, since provenance can only be made in CI.
