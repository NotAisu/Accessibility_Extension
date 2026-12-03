# Allyproof sunset

The final versions of the old Allyproof listings (#164, decided in #157). Deleted again in the February cleanup (#165), together with the `sunset` entries in the `lint` script, `tsconfig.json` and `.mocharc.json`.

- `notice.txt`: the rename notice every channel shows (npm stub, npm deprecation, both READMEs, MCP Registry status).
- `npm/`: `allyproof@1.0.0`. Every invocation writes the notice to stderr and exits 1; it never forwards to `allyward`.
- `vscode/`: `aisu.allyproof@1.0.0` for the Marketplace and Open VSX. `extensionPack: ["aisu.allyward"]` installs Allyward on update; on activation it says once that Allyproof can be uninstalled.

```sh
npx ts-node sunset/build.ts   # out/sunset/allyproof-1.0.0.tgz and out/sunset/allyproof-1.0.0.vsix
```

Publishing is by hand, after the maintainer's GO: see the runbook on #164.
