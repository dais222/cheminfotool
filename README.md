# cheminfotool

[![Deploy](https://github.com/dais222/cheminfotool/actions/workflows/pages.yml/badge.svg)](https://github.com/dais222/cheminfotool/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A cheminformatics playground that runs entirely in the browser. There is no backend: every calculation happens on your machine, and the site is served as static files from GitHub Pages.

**Live demo: <https://dais222.github.io/cheminfotool/>**

## Features

- **Draw**: draw a molecule or enter a SMILES string to get LogP, molecular weight, Lipinski's rule of five and QED (drug-likeness), updated as you draw.
- **Generate**: enter a molecular formula (or draw a molecule to derive one) and list every constitutional isomer that fits it.
- **Compare**: draw two molecules and get their Tanimoto similarity across five fingerprints.
- **Convert**: turn a SMILES string or MOL block into canonical SMILES, CXSMILES, InChI, InChIKey, molecular formula and MOL (V2000/V3000), with one-click copy.
- **Descriptors**: paste many SMILES (one per line) and compute the full set of RDKit descriptors in bulk, then copy or download them as CSV.
- **3D**: generate 3D conformers from a SMILES string (OpenChemLib) and rotate them in an interactive viewer (3Dmol.js). Download any conformer as a MOL file.
- **Mass**: from a molecular formula or SMILES, get monoisotopic and average mass, adduct m/z values and the isotope pattern.

The interface is available in English and Japanese.

> Values shown are estimates for exploration. Do not use them for medical or safety decisions.

## Built with

- [RDKit.js](https://github.com/rdkit/rdkit-js) (WebAssembly) for all chemistry
- [OpenChemLib](https://github.com/cheminfo/openchemlib-js) for the structure editor
- [3Dmol.js](https://github.com/3dmol/3Dmol.js) for the 3D viewer
- [mf-parser](https://github.com/cheminfo/mf-parser) and [isotopic-distribution](https://github.com/cheminfo/isotopic-distribution) for masses and isotope patterns
- [Vite](https://vite.dev/) and TypeScript for the app

Everything is bundled with the site; nothing is loaded from a CDN.

## Getting started

### Prerequisites

- Python 3 with `pip` (used once to bootstrap [uv](https://docs.astral.sh/uv/))

uv, Python, Node.js and all caches stay inside the project folder (`.tools/` and `.venv/`).

### Installation

```sh
# once: install uv into the project
python3 -m pip install --target .tools/uv uv

source env.sh   # each session: activate the dev environment
uv sync         # install Python packages and Node.js
cd web
npm install
```

### Usage

```sh
npm run dev           # start the local dev server
npm run build         # type-check and build to web/dist
npm run preview       # serve the production build locally
npm run license:check # verify dependency licenses against the allowlist
```

## Project structure

```
cheminfotool/
├── web/                 # Vite + TypeScript app (only its build output is published)
│   ├── src/lib/         # Shared code: RDKit.js and editor loading, descriptors, QED, isomers
│   └── third-party/     # License texts for third-party code bundled inside dependencies
├── scripts/             # Python precomputation (not used by the site at the moment)
├── .github/workflows/   # GitHub Pages deployment
├── pyproject.toml       # Dev environment: uv installs Python packages and Node.js
├── env.sh               # Activates the dev environment
├── LICENSING.md         # Licensing policy
└── DATA_LICENSES.md     # Sources and licenses of bundled data
```

## Deployment

GitHub Actions builds `web/` and publishes it to GitHub Pages on every push to `main`. Build output is never committed.

The site is designed around the limits of GitHub Pages:

- **No external CDNs.** The WebAssembly module, editor, fonts and icons are all bundled.
- **No server-side work.** All computation runs in the browser.
- **Base path.** The site is served from `/cheminfotool/`, so Vite's `base` is set accordingly.
- **One HTML file per page.** Pages cannot rewrite URLs, so the app is a Vite multi-page build rather than a single-page router.
- **No special headers.** Pages cannot set COOP/COEP, so builds that need `SharedArrayBuffer` are not used.
- **Size limits.** Under 100 MB per file and 1 GB per site.

## License

The code is released under the [MIT License](LICENSE).

Dependency licenses are checked against an allowlist at build time and in CI. Licenses of third-party code compiled into dependencies (for example Boost, InChI and Coordgen inside the RDKit WebAssembly) are kept in `web/third-party/`, appended to `THIRD_PARTY_LICENSES.txt` during the build, and served at `/licenses/`.

See [LICENSING.md](LICENSING.md) for the policy and review procedure, and [DATA_LICENSES.md](DATA_LICENSES.md) for data sources.
