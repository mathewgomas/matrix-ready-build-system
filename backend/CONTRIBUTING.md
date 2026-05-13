# Contributing Guide

# Contributing

## Commit History

This repository follows **Conventional Commits**.

During the initial bootstrap phase, commits related to CI, release automation,
and infrastructure setup were created and intentionally preserved for traceability.

All subsequent commits represent functional or documentation changes.

## Commit Format

Use:
- `feat(scope): description`
- `fix(scope): description`
- `docs(changelog): description`
- `chore(release): …` (automation only)

## Releases

Releases are automated via semantic-release.
Canonical release notes are published via GitHub Releases.

### Git Blame

This repository uses `.git-blame-ignore-revs` to hide bootstrap and
automation commits for clearer authorship.

Enable locally with:

```bash
git config blame.ignoreRevsFile .git-blame-ignore-revs
