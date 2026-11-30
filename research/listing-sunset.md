# Sunsetting the `allyproof` listings

Research for #154 (map #150). Question: what each channel allows for retiring the old `allyproof` listings after the rename, so that they are marked deprecated with a pointer to the new name, the final `allyproof` npm version only prints a rename notice, and the listings are removed after a short transition (planned end of February 2027).

Researched 2026-11-30. Nothing was deprecated, unpublished or published while researching.

## Summary

| Channel | Deprecate with pointer | Final stub version | Remove |
| --- | --- | --- | --- |
| npm `allyproof` | `npm deprecate allyproof "<msg>"` (self-service, instant) | Yes: publish a notice-only version as `latest`, then deprecate | **Not allowed today**: 888 downloads last week, the limit is under 300. Re-check at the end of February |
| VS Code Marketplace `aisu.allyproof` | Ask in [vscode-discussions#1](https://github.com/microsoft/vscode-discussions/discussions/1); VS Code shows the replacement and a Migrate button | Yes: auto-update delivers it; `extensionPack: ["aisu.<new>"]` makes VS Code install the new extension | Unpublish (reversible, UI only) or Remove (`vsce unpublish aisu.allyproof`, irreversible, name reserved forever) |
| Open VSX `aisu.allyproof` | PR to `EclipseFdn/publish-extensions` `extension-control/extensions.json` (`deprecated` with `extension` replacement) | Yes, same as the Marketplace | Self-service: web UI or `ovsx unpublish aisu.allyproof` |
| MCP Registry `io.github.NotAisu/allyproof` | `mcp-publisher status --status deprecated --all-versions --message "…"` | Not needed (do not publish the stub there) | `--status deleted --all-versions`: hidden, never purged |
| Claude Code plugin, Cursor plugin, skills | No listing exists yet (#113 open): nothing to retire | n/a | Change `name` in place; copies on users' disks are not updated |

## What publishes where today

`.github/workflows/release.yml` runs on a `v*` tag (an odd minor is a pre-release). After `npm run verify` it builds one VSIX and the CLI tarball (`npm run package:npm`, `scripts/npm-package.ts`, which sets `name`, `bin: { allyproof: 'cli.mjs' }` and `mcpName: 'io.github.NotAisu/allyproof'`). The `publish` job, behind the `release` environment, then:

1. VS Code Marketplace: `vsce publish --oidc --skip-duplicate --packagePath allyproof.vsix`.
2. Open VSX: `ovsx publish --trusted-publishing` (or the one-time `OVSX_FIRST_PUBLISH_TOKEN`).
3. npm: `npm publish allyproof-cli.tgz --provenance` via trusted publishing, tag `latest` (or `next` for a pre-release).
4. MCP Registry: `mcp-publisher` v1.8.16, `login github-oidc`, `publish` of `server.json` (`io.github.NotAisu/allyproof`, npm package `allyproof`).
5. GitHub release with the VSIX, the tarball and the SBOM.

The Claude Code plugin (`.claude-plugin/plugin.json` + `.mcp.json`), the Cursor plugin (`.cursor-plugin/plugin.json`) and `skills/` are not published by any workflow; they are files in the repository. Both plugin configs pin `npx -y allyproof@0.4.0 mcp`.

Consequences for the sunset:

- After the rename the workflow publishes only the new names. The old listings need one-off steps outside the workflow (manual, or a separate one-off workflow).
- The trusted publishers for `allyproof` on npmjs.com and Open VSX, and the Marketplace OIDC setup, are tied to this repository and workflow. After the GitHub repository is renamed the OIDC claims name the new repository, so a stub published from CI needs those settings updated first; publishing the stubs by hand with the maintainer's own credentials avoids that.
- The stub must not go through the full release job: it would also try to publish to the MCP Registry, where the stub has no place.

## npm

**Deprecate.** `npm deprecate <package-spec> <message>`; a bare package name deprecates every version, a range deprecates matching versions, an empty message `""` undeprecates ([npm-deprecate](https://docs.npmjs.com/cli/v11/commands/npm-deprecate), [Deprecating packages](https://docs.npmjs.com/deprecating-and-undeprecating-packages-or-package-versions)). Deprecating the whole package shows the message on the package page, removes it from npm search results and prints it on every install; the package stays installable. npm recommends deprecation over unpublishing.

```sh
npm deprecate allyproof "allyproof is now <new>: npx <new> (https://github.com/NotAisu/<new>)"
```

The command changes only versions that exist when it runs, so publish the stub first and deprecate afterwards (then the stub is deprecated too and carries the warning).

**Does a deprecated package still run with npx?** Yes. Checked with npm 10.9.8: `npx --yes uuid@3.4.0` prints `npm warn deprecated uuid@3.4.0: …` on stderr and then runs the binary. `npx allyproof` resolves the `latest` dist-tag, which npm-pick-manifest selects directly; its preference for non-deprecated versions only applies when choosing within a range ([npm-pick-manifest README](https://github.com/npm/npm-pick-manifest#readme)). So once the stub is `latest`, `npx allyproof` runs the stub even when every version is deprecated. Pinned specs keep running the pinned version: the shipped plugin configs use `allyproof@0.4.0`, which keeps starting the real 0.4.0 MCP server with only a stderr warning.

**Notice-only final version.** Nothing in the npm docs forbids it; it is an ordinary publish. Suggested shape (version `1.0.0` so it sorts above every 0.x and any `^0` range does not pick it up):

- `package.json`: `name: allyproof`, `bin: { "allyproof": "cli.mjs" }`, no `mcpName`, no dependencies, a README that only says where the tool moved.
- `cli.mjs`: write the rename notice to **stderr** and `process.exit(1)`. A non-zero exit makes CI jobs and MCP clients (`allyproof mcp`) fail visibly instead of silently passing with no check; stderr keeps the MCP stdio channel clean. `--version` can print `1.0.0` plus the notice and also exit 1.
- Move the other dist-tag: `next` currently points to `0.1.3`, so `npx allyproof@next` would still run the old tool. Either `npm publish --tag next` for the stub too, or `npm dist-tag rm allyproof next`.

**Unpublish policy** ([npm Unpublish Policy](https://docs.npmjs.com/policies/unpublish)). Within 72 hours of publishing: allowed if no other public package depends on it. After 72 hours, all of: no dependents in the public registry, **under 300 downloads in the last week**, a single owner/maintainer. A version number can never be reused; after unpublishing all versions the name is blocked for 24 hours, then anyone can claim it.

Does `allyproof` qualify? Checked 2026-11-30:

| Condition | State | Met |
| --- | --- | --- |
| Older than 72 h, so the three conditions below apply | first version `0.0.0-stage` on 2026-11-22; only `0.4.0` (2026-11-29 21:57 UTC) is still inside its 72 h window | yes (by February every version is) |
| No dependents | registry search `dependencies:allyproof`: 0 results | yes |
| Under 300 downloads last week | `https://api.npmjs.org/downloads/point/last-week/allyproof`: **888** (2026-11-23 to 2026-11-29) | **no** |
| Single owner | `npm view allyproof maintainers`: `notaisu` only | yes |

So unpublishing is **not allowed today**. It becomes possible once weekly downloads drop below 300, which a deprecated stub makes likely but does not guarantee (mirrors and CI caches keep downloading). Re-check the download API in late February. If it still does not qualify, the deprecated stub stays as the final state, which is also what npm recommends. Note that a full unpublish frees the name for anyone after 24 hours; a permanent deprecated stub keeps it parked.

## VS Code Marketplace

**Deprecate with a replacement** ([Publishing Extensions, Deprecating extensions](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#deprecating-extensions)). No CLI or self-service: comment in [microsoft/vscode-discussions#1 "Deprecated extensions"](https://github.com/microsoft/vscode-discussions/discussions/1) with the extension ID, the replacement ID and a reason. The thread gives no template or processing time; a self-service Marketplace feature is announced but not launched. Microsoft records it in the extensions control manifest (`https://main.vscode-cdn.net/extensions/marketplace.json`, key `deprecated`), whose schema in VS Code source is `{ disallowInstall?, extension?: { id, displayName }, settings?, additionalInfo? }` ([extensionGalleryService.ts](https://github.com/microsoft/vscode/blob/main/src/vs/platform/extensionManagement/common/extensionGalleryService.ts)). A rename entry in the live manifest looks like:

```json
"aisu.allyproof": {
  "disallowInstall": true,
  "extension": { "id": "aisu.<new>", "displayName": "<New>" },
  "additionalInfo": "Allyproof was renamed to <New>."
}
```

Effect: in VS Code the extension shows struck through with a warning and, with a replacement, a **Migrate** button. VS Code does not uninstall or migrate it automatically. The docs say deprecation is not yet rendered on the Marketplace website, so the stub's README and display name have to carry the notice there. (The automatic `autoMigrate` path in VS Code source comes from the `migrateToPreRelease` key, not from `deprecated`.)

**Unpublish vs Remove** ([Publishing Extensions, Unpublishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#unpublishing-extensions)):

- **Unpublish** (management page → More Actions → Unpublish): no longer downloadable from the Marketplace or VS Code, statistics kept, reversible. No CLI command.
- **Remove**: `vsce unpublish aisu.allyproof` or More Actions → Remove. Irreversible, deletes statistics, the name stays reserved and cannot be reused, even by the publisher.
- Single versions can be deleted in the UI (Reports → Manage), never the latest version.

The docs recommend Unpublish over Remove. Users who have it installed keep it either way; they just get no more updates.

**Final stub version.** Users with auto-update on (the default) get the stub like any update. A stub can bring the new extension along: when VS Code installs an extension from the gallery, update included, it also installs `extensionDependencies` not yet installed and `extensionPack` members that are new compared with the installed version (`getAllDepsAndPackExtensions` in [abstractExtensionManagementService.ts](https://github.com/microsoft/vscode/blob/main/src/vs/platform/extensionManagement/common/abstractExtensionManagementService.ts)). The manifest reference describes packs as "a set of extensions that will be installed together" ([Extension manifest](https://code.visualstudio.com/api/references/extension-manifest)). Prefer `extensionPack: ["aisu.<new>"]` over `extensionDependencies`: pack members stay independently manageable, while a dependency would block uninstalling the new extension while the stub is installed. The stub contributes nothing else and can show a one-time notification on activation ("Allyproof is now <New>; you can uninstall Allyproof"). Because of the hard cut (#150: new settings namespace, commands and ids) the stub and the new extension do not collide.

Order: publish the new extension, then the stub (with `extensionPack`), then request deprecation with `disallowInstall`, then Unpublish at the end of February.

## Open VSX

**Deprecate** ([Managing Extensions, Deprecating an extension](https://github.com/EclipseFdn/open-vsx.org/wiki/Managing-Extensions#deprecating-an-extension); [Eclipse blog](https://blogs.eclipse.org/node/7937)): open a pull request to [`EclipseFdn/publish-extensions`](https://github.com/EclipseFdn/publish-extensions) adding the extension under `deprecated` in `extension-control/extensions.json`. Optional replacement and optional "not downloadable". A nightly job applies it, so it shows the day after the merge. The file uses the same schema as Microsoft's; there are rename precedents, e.g.

```json
"nguyentruong354.live-serve": {
  "disallowInstall": true,
  "extension": { "id": "nguyentruong354.live-serve-rs", "displayName": "live-serve-rs: Go Live without Node" },
  "additionalInfo": "The extension was renamed to nguyentruong354.live-serve-rs, ..."
}
```

The registry API exposes the result as `deprecated`, `replacement` and `downloadable` (`curl -fsS https://open-vsx.org/api/aisu/allyproof` currently shows `"deprecated": false, "downloadable": true`).

**Remove** ([Deleting Extensions](https://github.com/eclipse-openvsx/openvsx/wiki/Deleting-Extensions); [Managing Extensions](https://github.com/EclipseFdn/open-vsx.org/wiki/Managing-Extensions)): self-service for the namespace owner. Web UI (Settings → Extensions → trash icon, or on the extension page) or `ovsx unpublish aisu.allyproof` with a personal access token (`--versions` for single versions, `--force` for non-interactive use; needs registry ≥ 1.2.0, open-vsx.org runs v1.4.0). Deletion is permanent and keeps the version numbers reserved; deleting all versions removes metadata and statistics. It is refused while another extension depends on it via `extensionDependencies`/`extensionPack`. The wiki recommends deprecating for a while before deleting.

**Stub:** same as the Marketplace. VSCodium and Cursor install from Open VSX; that their forks keep VS Code's pack-install behaviour is likely but not verified here.

## MCP Registry

`mcp-publisher status` exists since before the pinned v1.8.16 (latest v1.8.21) ([CLI reference](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/cli/commands.md), [status.go](https://github.com/modelcontextprotocol/registry/blob/main/cmd/publisher/commands/status.go)):

```sh
mcp-publisher login github            # interactive, as NotAisu (github-oidc works only inside Actions)
mcp-publisher status --status deprecated --all-versions --yes \
  --message "Renamed to io.github.NotAisu/<new>" io.github.NotAisu/allyproof
# end of February:
mcp-publisher status --status deleted --all-versions --yes \
  --message "Renamed to io.github.NotAisu/<new>" io.github.NotAisu/allyproof
```

- `active`: listed; `deprecated`: still listed with the warning message; `deleted`: hidden from default listings, still retrievable with `include_deleted=true`. `statusMessage` max 500 characters, not allowed for `active`. Needs `publish` or `edit` permission on the namespace ([Official registry API](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/api/official-registry-api.md)).
- Nothing is ever purged: "Server metadata is never permanently removed from the registry" ([FAQ](https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/faq.mdx)). A deprecated version can stay `isLatest`; clients have to check the status.
- **New name = new server entry.** The server's identity is `name` in `server.json`; published versions are immutable, and the npm package's `mcpName` must equal that name ([Package types, ownership verification](https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/package-types.mdx)). So the new package publishes `io.github.NotAisu/<new>` as a new entry; the `io.github.NotAisu` namespace is the GitHub user, so the repository rename does not affect it. There is no "replaced by" field; the pointer goes in the status message.
- Do not publish the npm stub to the registry: the stub has no `mcpName` and no MCP server.

Aggregators that mirror the registry (Smithery, Glama, VS Code MCP search) were not researched; they read the status from the registry API.

## Claude Code plugin, Cursor plugin, skills

- **Claude Code.** A plugin is identified by `name@marketplace`; renaming breaks existing installs unless the marketplace's `marketplace.json` has a `renames` map (`"allyproof": "<new>"`), and there is no deprecation state; removal is a `null` rename plus optional `forceRemoveDeletedPlugins` ([Host and maintain a marketplace, Rename or remove a plugin](https://code.claude.com/docs/en/plugins/host-marketplace.md#rename-or-remove-a-plugin); [Publish and distribute](https://code.claude.com/docs/en/plugins/publish.md)). This repository has no `marketplace.json` and the plugin is not in Anthropic's directory (#113 is open), so it is loaded only from a clone or a copied folder. Renaming it is just changing `name` in `.claude-plugin/plugin.json`; if a marketplace is added under the new name, a `renames` entry is only useful if users already installed from that marketplace.
- **Cursor.** Marketplace plugins are git repositories submitted via `cursor.com/marketplace/publish` and manually reviewed; the docs say nothing about renaming or removing a listed plugin ([Cursor plugins](https://cursor.com/docs/plugins)). `allyproof` is not submitted (#113), so there is nothing to retire; change `name` in `.cursor-plugin/plugin.json` and the rule file name.
- **Skills.** `skills/allyproof` and `skills/allyproof-browser-audit` are files users copy (or that the plugins bundle). Renaming the folders and the `name` front matter is the whole change; copies already on users' disks stay as they are and keep calling the pinned `allyproof@0.4.0`. GitHub redirects the old repository URL after the rename, so links and `git clone` keep working.

## Suggested sequence

1. Release day (new name live everywhere): publish the npm stub `allyproof@1.0.0` (stderr notice, exit 1), move or drop the `next` tag, then `npm deprecate allyproof "…"`.
2. Publish the VSIX stub `aisu.allyproof@1.0.0` (README notice, `extensionPack: ["aisu.<new>"]`, one-time notification) to the Marketplace and Open VSX.
3. Request deprecation: comment in vscode-discussions#1; PR to `EclipseFdn/publish-extensions`.
4. `mcp-publisher status --status deprecated --all-versions` for `io.github.NotAisu/allyproof`.
5. End of February 2027: Marketplace Unpublish (UI), `ovsx unpublish aisu.allyproof`, `mcp-publisher status --status deleted --all-versions`; npm unpublish only if the policy allows it then, otherwise the deprecated stub stays.
