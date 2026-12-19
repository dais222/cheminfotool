# Licensing Policy

This repository manages **code, data and third-party software** separately. When in doubt, leave it out. Check this file before adding any dependency or data.

## 1. Our code

- Code in `web/` and `scripts/` is released under the **MIT License** ([LICENSE](LICENSE)).

## 2. Third-party software (dependencies)

### Allowed licenses

MIT, BSD-2-Clause, BSD-3-Clause, Apache-2.0, ISC, 0BSD, CC0-1.0, Unlicense, Python-2.0, BlueOak-1.0.0, Zlib

### Disallowed licenses

- **GPL / AGPL / LGPL families**: they can affect the whole distribution.
- **No license stated**: the rights are unclear.
- **Non-commercial (CC BY-NC etc.) and custom licenses.**

### Main dependencies

| Library | Purpose | License | Obligation |
|---|---|---|---|
| RDKit.js (`@rdkit/rdkit`) | Property calculation and depiction (WASM) | BSD-3-Clause | Include copyright notice and license text |
| 3Dmol.js | 3D viewer | BSD-3-Clause | Include copyright notice and license text |
| mf-parser / isotopic-distribution | Mass and isotope pattern calculation | MIT | Include copyright notice and license text |
| pako (via 3Dmol.js) | Decompression | MIT AND Zlib | Include license text |
| RDKit / umap-learn / scikit-learn (Python) | Precomputation in `scripts/` only | BSD-3-Clause | Not distributed |

### Code bundled inside dependencies

npm license metadata does not list third-party code compiled into a package, so it is tracked separately. The list and full texts live in `web/third-party/` (`components.json` plus license files) and are appended to `THIRD_PARTY_LICENSES.txt` during the build.

| Component | Found in | License |
|---|---|---|
| RDKit | `RDKit_minimal.wasm` | BSD-3-Clause |
| Boost | same | BSL-1.0 |
| InChI 1.07.3 | same | MIT |
| Coordgen (Schrödinger) | same | BSD-3-Clause |
| Avalon Toolkit (Novartis) | same | BSD-3-Clause |
| zlib | same | Zlib |
| Telex font (embedded for structure drawing) | same | OFL-1.1 (allowed for fonts only) |
| QED SMARTS and parameters | `web/src/lib/qed.ts` (ported from RDKit) | BSD-3-Clause (Novartis) |
| OpenChemLib (Actelion) | `openchemlib` (ported from Java) | BSD-3-Clause |
| GLmol | `3dmol` (bundled code) | MIT (dual-licensed MIT or LGPL-3.0; we use it under MIT) |
| EDTSurf (ProteinSurface.js) | `3dmol` (bundled code; molecular-surface code, not used by this site) | Custom permissive notice (keep copyright and reference text) |

When a package listed under `checked` in `components.json` changes version, `npm run license:check` fails. Re-review it as follows, then update `checked`.

1. For WASM, run `strings node_modules/@rdkit/rdkit/dist/RDKit_minimal.wasm` and search for library names, `Copyright`, `License` and `InChI version` to find new components or changed versions.
2. **Do the same for JavaScript.** Files emitted by GWT or Emscripten store strings as numeric arrays (memory initialization data), which `grep` cannot find. Convert long runs of numbers such as `[12,34,...]` back to bytes before searching, or bundled libraries will be missed.
3. Put the upstream LICENSE of anything new in `web/third-party/` and add it to `components.json`.
4. If anything outside the allowlist (LGPL, MPL, custom licenses, etc.) turns up, do not use it.

### Automated checks

1. **Build time**: `rollup-plugin-license` writes the license text of every bundled dependency to `dist/THIRD_PARTY_LICENSES.txt`, and the build fails if a license outside the allowlist is included.
2. **CI**: GitHub Actions runs `npm run license:check` (using `license-checker-rseidelsohn`) and fails the PR on any dependency outside the allowlist, or when an installed version differs from the one in `checked` in `third-party/components.json`. After the build it also verifies that the bundled components' license texts appear in `THIRD_PARTY_LICENSES.txt`.
3. **In-app**: a Licenses page linked from the site footer displays that output as is.

## 3. Data

### Policy

- **Do not commit raw data.** Only the download scripts (`scripts/`) are kept; the download target `data/raw/` is gitignored.
- **Commit processed data only** (for example `web/public/data/*.json`). Processed data **inherits the license of its source**, independent of the MIT license on the code.
- When adding data, always record its source, license and retrieval date in [DATA_LICENSES.md](DATA_LICENSES.md).

### Permitted sources

| Source | License | Obligation when publishing processed data |
|---|---|---|
| ChEMBL | CC BY-SA 3.0 | Attribution, and **processed data is also CC BY-SA 3.0** |
| PubChem | Generally unrestricted under NCBI policy (some depositor data may be an exception) | Attribution (recommended) |
| Self-made data | MIT (same as the code) | None |

### Prohibited data

- **DrugBank** (non-commercial license, no redistribution).
- **Competition data** (Kaggle, SIGNATE, etc. usually forbid redistribution).
- **Papers, patents, and their figures or PDFs.**
- Any dataset whose source or license cannot be verified.

## 4. Other

- **Dev environment**: uv (Apache-2.0 / MIT) installs Python packages from PyPI. Node.js also comes from PyPI via `nodejs-wheel`. Anaconda's defaults channel is not used because of its terms of service.
- **No external CDNs**: the published site never loads scripts, WASM or fonts from external URLs. Everything is bundled and listed in `THIRD_PARTY_LICENSES.txt`.
- **Fonts and icons**: use system fonts. Any added icons must use an allowlisted license (for example Lucide, ISC).
- **Names and trademarks**: do not use other products' logos. Factual statements such as "built with RDKit" are fine.
- **Disclaimer**: predicted and computed properties are estimates and must not be used for medical or safety decisions. State this in the README and in the app.

> This file summarizes policy and review steps; it is not legal advice.
> For commercial use or unclear cases, consult the original license texts.
