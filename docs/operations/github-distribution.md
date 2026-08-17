---
status: proposed
owner: sdk
last_verified: 2026-08-17
related_issues: []
supersedes: null
---

# GitHub distribution

GitHub hosts the source repository; it is not an npm registry by itself. The package supports two GitHub-based installation modes.

## Tagged repository dependency

Create a repository, push the package, and create a tag:

```bash
git init
git add .
git commit -m "Initial @bony/manage-kit SDK"
git branch -M main
git remote add origin git@github.com:YOUR_ORG/bony-manage-kit.git
git push -u origin main
git tag v0.1.0
git push origin v0.1.0
```

Install the tag in a source app:

```bash
pnpm add github:YOUR_ORG/bony-manage-kit#v0.1.0
```

The repository does not need to track `dist/`; the package `prepare` script builds it for Git dependency installation. Consumers need access to the package’s development dependencies during this build, so the GitHub Release tarball is preferable when installs must use only the packaged artifact.

## GitHub Release tarball

Build and package the SDK:

```bash
pnpm build
pnpm pack --pack-destination /tmp
```

Upload `bony-manage-kit-0.1.0.tgz` to the matching GitHub Release and install the asset URL:

```bash
pnpm add https://github.com/YOUR_ORG/bony-manage-kit/releases/download/v0.1.0/bony-manage-kit-0.1.0.tgz
```

Create a new version by updating `package.json`, rebuilding, creating a new tag, and uploading a new release artifact. Do not make application dependencies point at `main` for production.

Private repositories require SSH credentials or a GitHub token in each consuming developer environment and CI runner. Store those credentials in the CI secret manager, not in the repository.
