# AppAssets

## Branching and releases

- Work cleanly on feature branches and merge into `main` once reviewed, linted, and built.
- `main` holds released code and production deployment targets.

## Testing local changes in another app repo

Run the CLI directly from source (no build step needed under Bun):

```bash
APPASSETS_CONFIG=$PWD/appassets/appassets.config.ts bun <appassets-repo>/src/cli.ts <cmd>
```

If Studio (`studio/`) changed, run `bun run build:studio` first. For pre-publish package verification, run `bun run build && bun pm pack` (or `npm pack`) in the AppAssets repo, then test the packed tarball cleanly in a temporary prefix without legacy binaries.

## Bundled assets

When adding an asset to `assets/` (fonts, bezel art, 3D mockups, images), record its attribution: list it with source, copyright, and license in `assets/ATTRIBUTION.md`, and for fonts also add the copyright notice to `assets/fonts/OFL.txt`. Check that the file is covered by the `files` field in `package.json` so it ships with the package.

## References

- App Store screenshot specifications (required sizes per device, formats, limits):
  https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/
