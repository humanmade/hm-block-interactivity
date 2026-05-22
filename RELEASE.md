# Release Process

Same pipeline as other `hm-block-*` plugins.

1. **Push to `main`** → `build-and-release.yml` builds and commits `build/` to the `release` branch.
2. **Create a GitHub Release** (tag like `v1.0.0`, targeting `release`) → `release.yml` replaces `__VERSION__`, force-updates the tag, and attaches a ZIP.

## Steps

1. Ensure `main` is in a releasable state and CI is green.
2. Go to **GitHub → Releases → Draft a new release**.
3. Create a new tag targeting the `release` branch.
4. Publish the release.
5. Wait for `release.yml` to attach the ZIP asset.
6. Test: install the ZIP on a WP 6.5+ site. Add a group block, set a click trigger, add a child group with "Hide on interaction". Verify the child collapses/reveals on click.

## Version format

[Semantic Versioning](https://semver.org/). MAJOR for breaking changes (attribute renames, removed trigger types), MINOR for new features, PATCH for bug fixes.
