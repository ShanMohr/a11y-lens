# Git and GitHub guide for A11Y Lens

A practical reference for maintaining this repository. Each section explains _what_ a command
does and _why_ the project works this way.

## Mental model

- **Repository:** the project and its full history. Your laptop has a _local_ copy; GitHub has
  the _remote_ copy called `origin`.
- **Commit:** a saved snapshot with a message explaining the change.
- **Branch:** a movable label pointing at a line of commits. `main` is always releasable; all
  work happens on short-lived feature branches.
- **Pull request (PR):** a request to merge a branch into `main`, where CI runs and the change
  is reviewed.

```
main      ●───●───────────●───────●──
               \         ↑ merge   \
feature         ●──●──●──┘          ●──●  (next feature)
```

## One-time setup

```bash
git config --global user.name "Shannon Mohr"
git config --global user.email "<your GitHub noreply or public email>"
git config --global init.defaultBranch main
git config --global pull.rebase true        # keep history linear when pulling

brew install gh && gh auth login            # GitHub CLI for issues, PRs and releases

git clone https://github.com/ShanMohr/a11y-lens.git
cd a11y-lens && npm install
```

## The everyday feature loop

**1. Pick an issue** (for example #17) and start from the latest `main`:

```bash
git switch main
git pull                                    # fetch and integrate GitHub's main
git switch -c feat/contrast-checker         # create and move to a new branch
```

**2. Work and commit in small steps.** Each commit should do one understandable thing:

```bash
git status                                  # what changed?
git diff                                    # see the exact changes
git add src/core/color/                     # stage specific files…
git add -p                                  # …or pick individual hunks interactively
git commit -m "feat(contrast): calculate AA and AAA results"
```

Commit message format ([Conventional Commits](https://www.conventionalcommits.org)):

| Prefix      | Use for                              |
| ----------- | ------------------------------------ |
| `feat:`     | A new user-facing capability         |
| `fix:`      | A bug fix                            |
| `docs:`     | Documentation only                   |
| `test:`     | Adding or improving tests            |
| `refactor:` | Code change with no behaviour change |
| `chore:`    | Tooling, dependencies, housekeeping  |
| `ci:`       | GitHub Actions workflows             |

**3. Check before pushing.** It's the same set of checks CI runs:

```bash
npm run check
```

**4. Push the branch and open a PR:**

```bash
git push -u origin feat/contrast-checker    # -u links the local branch to the remote one
gh pr create --fill                         # or use the "Compare & pull request" button
```

In the PR description write `Closes #17` so the issue closes automatically when the PR merges.

**5. Wait for CI**, read your own diff on GitHub's **Files changed** tab, then merge with
**Rebase and merge**. GitHub doesn't let you approve your own PR, so CI is the safety gate.

**6. Clean up:**

```bash
git switch main && git pull
git branch -d feat/contrast-checker         # delete the local branch (GitHub can delete the remote one)
```

## Keeping a branch up to date

If `main` moved on while you were working:

```bash
git fetch origin
git rebase origin/main                      # replay your commits on top of the latest main
# fix any conflicts, then:
git add <fixed files> && git rebase --continue
git push --force-with-lease                 # safe force-push: refuses if someone else pushed
```

Only force-push your _own_ feature branches, never `main`.

## Undoing things

| Situation                                                              | Command                                                    |
| ---------------------------------------------------------------------- | ---------------------------------------------------------- |
| Discard unsaved changes to a file                                      | `git restore path/to/file`                                 |
| Unstage a file (keep the changes)                                      | `git restore --staged path/to/file`                        |
| Fix the last commit's message or add a forgotten file (before pushing) | `git add file && git commit --amend`                       |
| Undo the last commit but keep its changes                              | `git reset --soft HEAD~1`                                  |
| Undo a commit that's already on `main`                                 | `git revert <sha>` (creates a new commit that reverses it) |
| Put work aside temporarily                                             | `git stash` … `git stash pop`                              |
| "I've lost a commit"                                                   | `git reflog`: Git keeps a log of where branches pointed    |

## Reading history

```bash
git log --oneline --graph --decorate -20
git log -p -- src/core/color/contrast.ts     # history of one file with diffs
git blame src/sidepanel/components/Tabs.tsx  # who changed each line, and in which commit
git show <sha>                              # one commit in full
```

## Issues, milestones and the project board

- **Issues** describe one piece of work with acceptance criteria. Use the templates.
- **Labels** say what kind of work it is (`area: contrast`, `bug`, `security`).
- **Milestones** group issues into a release (`v0.2.0 · MVP`).
- **Project board** shows status across issues: Backlog → In progress → In review → Done.

```bash
gh issue list --milestone "v0.2.0 · MVP"
gh issue view 17
gh issue create --title "…" --label "bug" --milestone "v0.2.0 · MVP"
gh pr list
gh pr checks                                # CI status of the current branch's PR
gh pr merge --rebase --delete-branch
```

## Releases and tags

A **tag** is a permanent name for a commit, like `v0.2.0`. Pushing a tag triggers the release
workflow. The full procedure is in [release-process.md](release-process.md).

```bash
git tag -a v0.2.0 -m "A11Y Lens 0.2.0"
git push origin v0.2.0
gh release view v0.2.0
```

## How this repository is protected

- `main` only changes through pull requests (branch protection).
- CI must pass before merging.
- Linear history: PRs are merged with **Rebase and merge**, so `main` reads as a clean list of
  meaningful commits.

## About AI-assisted commits

Some commits in this repository were written with Claude and carry a
`Co-Authored-By: Claude` trailer. That keeps the history honest about how the work was done.
Commits without it were written by hand.
