# Allyproof sunset

The final versions of the old Allyproof listings (#164, decided in #157). Deleted again in the February cleanup (#165), together with the `sunset` entries in the `lint` script, `tsconfig.json`, `.mocharc.json` and `eslint.config.mjs`.

- `notice.txt`: the rename notice every channel shows (npm stub, npm deprecation, both READMEs, MCP Registry status).
- `npm/`: `allyproof@1.0.0`. Every invocation writes the notice to stderr and exits 1; it never forwards to `allyward`.
- `vscode/`: `aisu.allyproof@1.0.0` for the Marketplace and Open VSX. On its first activation it offers to install Allyward (if missing) and then to uninstall Allyproof. It is deliberately not an extension pack: VS Code uninstalls pack members with the pack, so uninstalling Allyproof would remove Allyward too.

```sh
npx ts-node sunset/build.ts   # out/sunset-dist/allyproof-1.0.0.tgz and out/sunset-dist/allyproof-1.0.0.vsix
```

Publishing is by hand, after the maintainer's GO: see the runbook on #164.
