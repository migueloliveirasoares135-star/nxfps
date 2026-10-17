# NXFPS optimization assets

These are user-supplied `.bat`, `.cmd`, `.reg` and `.ps1` files preserved for a later reviewed Windows integration.

## Safety status

The executor uses `manifest.json` as an allowlist and defaults to `executionPolicy: deny-until-approved`. All 154 current assets have `approved: false`, so they cannot execute.

## Not vendored

`.lnk` shortcuts and the bundled `*.exe` tools (Autoruns, TimerResolution, DnsJumper, MSI_util) were deliberately left out. A shortcut points at an arbitrary target that the hash allowlist cannot describe, and an executable is outside the "reviewed command script" model.

Before enabling a specific asset, the implementation must:

1. Validate the manifest ID and expected SHA-256 hash;
2. Create a scoped Windows restore point or Registry backup;
3. Show the exact file, commands and administrator requirement;
4. Ask for explicit confirmation;
5. Execute only the allowlisted file;
6. Store an audit event and rollback artifact;
7. Offer restoration after the operation.

The web Preview never executes local scripts. The Tauri command intentionally returns a blocked result until the asset is reviewed and approved.
