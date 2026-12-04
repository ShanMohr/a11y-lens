# Release process

A11Y Lens uses [Semantic Versioning](https://semver.org): `MAJOR.MINOR.PATCH`.

- **Patch** (`0.2.1`): bug fixes only.
- **Minor** (`0.3.0`): new features, backwards compatible. Each milestone is a minor release.
- **Major** (`1.0.0`): the first stable public release, then breaking changes.

While the version is below `1.0.0`, releases are marked as pre-releases on GitHub.

## Steps

1. **Make sure `main` is green** on the [Actions tab](https://github.com/ShanMohr/a11y-lens/actions).
2. **Create a release branch** and bump the version:
   ```bash
   git switch main && git pull
   git switch -c release/v0.2.0
   npm version 0.2.0 --no-git-tag-version   # updates package.json and package-lock.json
   ```
   The manifest version is read from `package.json` automatically.
3. **Update `CHANGELOG.md`:** rename `## [Unreleased]` to `## [0.2.0] - YYYY-MM-DD`, add a new
   empty `## [Unreleased]` above it, and update the comparison links at the bottom.
4. **Commit, push and open a pull request:**
   ```bash
   git commit -am "chore(release): v0.2.0"
   git push -u origin release/v0.2.0
   gh pr create --fill
   ```
5. **Merge** once CI passes.
6. **Tag the merged commit and push the tag:**
   ```bash
   git switch main && git pull
   git tag -a v0.2.0 -m "A11Y Lens 0.2.0"
   git push origin v0.2.0
   ```
7. The **Release** workflow checks that the tag matches `package.json`, runs the full check,
   builds `a11y-lens-0.2.0.zip`, and publishes a GitHub Release with notes taken from the
   changelog section.
8. **Close the milestone** on GitHub.

## If something goes wrong

- **Tag pushed by mistake (before the release is published):**
  `git push --delete origin v0.2.0 && git tag -d v0.2.0`
- **A released build has a bug:** don't move or reuse a published tag. Fix it on `main` and
  release a patch version (`0.2.1`).
