# Third-party notices

Bagley's product concept, application code, homepage, vector identity, and protocol implementation were developed for this project. Standard cryptography, wallet interfaces, atomic transactions, and intent-based coordination have prior art; no claim of inventing those primitives is made.

| Dependency | Purpose | License/source |
| --- | --- | --- |
| React / React DOM | Interface runtime | MIT; [facebook/react](https://github.com/facebook/react) |
| TypeScript | Static checking | Apache-2.0; [microsoft/TypeScript](https://github.com/microsoft/TypeScript) |
| Vite | Build and preview | MIT; [vitejs/vite](https://github.com/vitejs/vite) |
| Vitest | Browser-logic tests | MIT; [vitest-dev/vitest](https://github.com/vitest-dev/vitest) |
| Lucide | Interface icons | ISC; [lucide-icons/lucide](https://github.com/lucide-icons/lucide) |
| DM Sans / Manrope | Locally hosted typography | SIL Open Font License; distributed through Fontsource |
| Fontsource | Font packaging | Package/font notices included in the installed packages; [fontsource/fontsource](https://github.com/fontsource/fontsource) |
| Prettier | Source formatting | MIT; [prettier/prettier](https://github.com/prettier/prettier) |
| Gno and GnoVM | Language, chain runtime, test toolchain | [gnolang/gno licensing](https://github.com/gnolang/gno/blob/v1.8.1/LICENSE.md); network interaction terms apply separately |

Gno standard-library imports execute in the native ecosystem. Test helpers are local to this workspace and are not production imports. The contract runtime's `revive` builtin is used only in tests, following its documented testing semantics. No professional audit material, external product branding, or third-party application code is represented as Bagley's own work.

Dependency versions and integrity hashes are recorded in `package-lock.json`. The original Bagley logo is an SVG drawn for this project and is included in the project license.
