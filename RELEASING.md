# Publishing a release

1. Update the version in extension/manifest.json and add a matching heading such as `## 1.3.0` with release notes in CHANGELOG.md.
2. Merge the changes to main. Push the matching tag (for example, `v1.3.0`) from that reviewed commit.
3. Check [Validate extension](https://github.com/jbbch/steam-instant-gallery/actions/workflows/validate.yml). After tests, lint and GitHub release creation, the mozilla job checks the published ZIP digest, extension ID and version. It submits that ZIP with the matching changelog section for listed distribution. Mozilla handles review and publication separately.

Ordinary branch pushes and pull requests only validate. Keep AMO_JWT_ISSUER and AMO_JWT_SECRET in GitHub Actions secrets. Only the submission step receives them. Restrict release tag creation to trusted maintainers.

## Retry or submit an existing release

In Validate extension, choose **Run workflow**, select **main** and enter the existing release tag including its v prefix. This is a live submission. It uses the published ZIP and the tagged changelog. Drafts and prereleases are rejected. An existing listed version is skipped, including one awaiting review. Check the Mozilla developer dashboard for the review outcome.

For offline tests run `node --test test.cjs test-amo.cjs`. These tests use simulated Mozilla responses and need no credentials.
