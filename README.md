# cheminfotool

A cheminformatics playground that runs entirely in the browser. No server, no backend:
every calculation happens on your own machine, and the site is served as static files
from GitHub Pages.

**[日本語版 README](README.ja.md)** — note that the site's interface is in Japanese.

- **Draw** — draw a molecule or type a SMILES string, and get LogP, molecular weight,
  Lipinski's rule of five and QED (drug-likeness), updated as you draw.
- **Generate** — type a molecular formula (or draw a molecule to get one) and see every
  constitutional isomer that fits it.
- **Compare** — draw two molecules and get their Tanimoto similarity, across five fingerprints.

All chemistry is done by [RDKit.js](https://github.com/rdkit/rdkit-js) (WebAssembly); the
structure editor is [OpenChemLib](https://github.com/cheminfo/openchemlib-js). Both are
bundled with the site rather than loaded from a CDN.

> Values shown are estimates for exploration. Do not use them for medical or safety decisions.

## Layout

```
cheminfotool/
├── web/                 # Vite + TypeScript app (only its build output is published)
│   ├── src/
│   │   └── lib/         # Shared code: RDKit.js and editor loading, descriptors, QED, isomers
│   └── third-party/     # License texts for third-party code bundled inside dependencies
├── scripts/             # Python precomputation (not used by the site at the moment)
├── pyproject.toml       # Dev environment: uv installs Python packages and Node.js
├── env.sh               # Activates the dev environment
├── LICENSING.md         # Licensing policy (Japanese)
└── DATA_LICENSES.md     # Sources and licenses of any bundled data (Japanese)
```

## Setup

uv, Python, Node.js and all caches stay inside this folder (`.tools/` and `.venv/`).

```sh
# once: install uv into the project
python3 -m pip install --target .tools/uv uv

source env.sh   # each session: activate the dev environment
uv sync         # install Python packages and Node.js
cd web && npm install
npm run dev     # local dev server
```

## Design rules for GitHub Pages

- **No external CDNs.** The RDKit.js WebAssembly, the structure editor, fonts and icons are
  all bundled, so the site keeps working regardless of what happens to third-party hosts.
- **No server-side work.** Anything too heavy for the browser is precomputed in `scripts/`
  and shipped as JSON.
- **Base path.** Pages serves the site from `https://<user>.github.io/cheminfotool/`, so
  Vite's `base` is `/cheminfotool/`.
- **One HTML file per page.** Pages cannot rewrite URLs, so a single-page router would 404
  on direct links; the app is a Vite multi-page build instead.
- **No special headers.** Pages cannot set COOP/COEP, so builds that need SharedArrayBuffer
  are off the table.
- **Size limits.** Under 100 MB per file and 1 GB per site.
- **Deployment.** GitHub Actions builds `web/` and publishes it. Build output is never committed.

## Licensing

Dependency licenses are checked automatically, at build time and in CI, against an allowlist.

npm metadata only covers the package itself, not third-party code compiled into it — Boost,
InChI, Coordgen, Avalon, zlib and a font inside the RDKit WebAssembly, and Actelion's Java
code inside OpenChemLib. Those license texts are kept in `web/third-party/`, appended to
`THIRD_PARTY_LICENSES.txt` during the build, and served at `/licenses/`. The license check
fails when one of those packages changes version, so the contents get re-reviewed.

See [LICENSING.md](LICENSING.md) (Japanese) for the policy and the review procedure.

- Code: MIT ([LICENSE](LICENSE))
- Data: per-source licenses ([DATA_LICENSES.md](DATA_LICENSES.md))
- Policy and pre-publication checklist: [LICENSING.md](LICENSING.md)
