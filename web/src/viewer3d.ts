import { mountLayout } from "./lib/layout";
import { loadEditor, createEditor, type EditorHandle } from "./lib/editor";
import { t, onLocaleChange } from "./lib/i18n";
// OpenChemLib's conformer generator needs its static resources (force-field and torsion tables).
// The file ships with the package, so it is bundled instead of fetched from a CDN.
import resourcesUrl from "../node_modules/openchemlib/dist/resources.json?url";

mountLayout();

const EXAMPLES: [string, string][] = [
  ["draw.example.0", "CC(=O)Oc1ccccc1C(=O)O"],
  ["draw.example.1", "Cn1cnc2c1c(=O)n(C)c(=O)n2C"],
  ["draw.example.2", "CC(C)Cc1ccc(cc1)C(C)C(=O)O"],
  ["draw.example.4", "c1ccccc1"],
  ["viewer3d.example.cyclohexane", "C1CCCCC1"],
];
const SEED = 42;

type OCL = typeof import("openchemlib");
type ThreeDmol = typeof import("3dmol");
type Viewer = ReturnType<ThreeDmol["createViewer"]>;

const input = document.getElementById("smiles") as HTMLInputElement;
const status = document.getElementById("status")!;
const viewerCard = document.getElementById("viewer-card")!;
const viewerBox = document.getElementById("viewer")!;
const styleSelect = document.getElementById("style") as HTMLSelectElement;
const hydrogens = document.getElementById("hydrogens") as HTMLInputElement;
const nextBtn = document.getElementById("next") as HTMLButtonElement;
const downloadBtn = document.getElementById("download") as HTMLButtonElement;
const info = document.getElementById("conformer-info")!;
const examplesDiv = document.getElementById("examples")!;
const editorBox = document.getElementById("editor")!;
let editor: EditorHandle | null = null;

let ocl: OCL | null = null;
let dmol: ThreeDmol | null = null;
let viewer: Viewer | null = null;
let generator: InstanceType<OCL["ConformerGenerator"]> | null = null;
let molfile = "";
let index = 0;
let potential = 0;
let exhausted = false;
/** MMFF94s energies in kcal/mol; null when the force field cannot handle the molecule */
let energy: { before: number; after: number } | null = null;

function buildExamples() {
  examplesDiv.replaceChildren();
  for (const [key, smi] of EXAMPLES) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = t(key);
    b.addEventListener("click", () => {
      input.value = smi;
      editor?.set(smi);
      generate();
    });
    examplesDiv.append(b);
  }
}

function applyStyle() {
  if (!viewer) return;
  const sel = hydrogens.checked ? {} : { elem: "H", invert: true };
  viewer.setStyle({}, {});
  switch (styleSelect.value) {
    case "stick":
      viewer.setStyle(sel, { stick: { radius: 0.18, colorscheme: "Jmol" } });
      break;
    case "sphere":
      viewer.setStyle(sel, { sphere: { colorscheme: "Jmol" } });
      break;
    case "line":
      viewer.setStyle(sel, { line: { colorscheme: "Jmol" } });
      break;
    default:
      viewer.setStyle(sel, {
        stick: { radius: 0.14, colorscheme: "Jmol" },
        sphere: { scale: 0.28, colorscheme: "Jmol" },
      });
  }
  viewer.render();
}

function showConformer(mf: string) {
  if (!dmol) return;
  viewer ??= dmol.createViewer(viewerBox, { backgroundColor: "white" });
  viewer.removeAllModels();
  viewer.addModel(mf, "sdf");
  applyStyle();
  viewer.zoomTo();
  viewer.render();
  info.textContent = infoText();
}

function loadModules(): Promise<[OCL, ThreeDmol]> {
  return Promise.all([import("openchemlib"), import("3dmol")]).then(async ([o, d]) => {
    if (!ocl) {
      await o.Resources.registerFromUrl(resourcesUrl);
      ocl = o;
    }
    dmol = d;
    return [ocl, dmol] as [OCL, ThreeDmol];
  });
}

async function generate() {
  const smiles = input.value.trim();
  if (!smiles) {
    status.textContent = t("viewer3d.prompt");
    viewerCard.hidden = true;
    return;
  }
  status.textContent = t("viewer3d.working");
  viewerCard.hidden = false;
  let modules: [OCL, ThreeDmol];
  try {
    modules = await loadModules();
  } catch (e) {
    status.textContent = t("draw.load_fail", { msg: e instanceof Error ? e.message : String(e) });
    return;
  }
  // let the browser paint the "working" message before the (synchronous) generation starts
  await new Promise((r) => setTimeout(r, 20));
  const [{ Molecule, ConformerGenerator }] = modules;
  let mol;
  try {
    mol = Molecule.fromSmiles(smiles);
  } catch {
    status.textContent = t("draw.invalid");
    viewerCard.hidden = true;
    return;
  }
  generator = new ConformerGenerator(SEED);
  if (!generator.initializeConformers(mol)) {
    status.textContent = t("viewer3d.fail");
    viewerCard.hidden = true;
    return;
  }
  potential = generator.getPotentialConformerCount();
  index = 0;
  exhausted = false;
  if (!next()) {
    status.textContent = t("viewer3d.fail");
    viewerCard.hidden = true;
    return;
  }
  status.textContent = "";
}

/** Relax the conformer with MMFF94s in place. Returns null if the force field does not support it. */
function optimize(conf: InstanceType<OCL["Molecule"]>): { before: number; after: number } | null {
  if (!ocl) return null;
  try {
    const ff = new ocl.ForceFieldMMFF94(conf, ocl.ForceFieldMMFF94.MMFF94S);
    const before = ff.getTotalEnergy();
    if (ff.minimise() !== 0) return null;
    return { before, after: ff.getTotalEnergy() };
  } catch {
    return null; // e.g. atom types MMFF94 does not know (metals)
  }
}

function infoText(): string {
  const base = t("viewer3d.info", { index, potential });
  return energy
    ? `${base} ${t("viewer3d.energy", { after: energy.after.toFixed(2), before: energy.before.toFixed(2) })}`
    : `${base} ${t("viewer3d.no_ff")}`;
}

/** Generate the next conformer and show it. Returns false when none is left. */
function next(): boolean {
  if (!generator) return false;
  const conf = generator.getNextConformerAsMolecule();
  if (!conf) {
    exhausted = true;
    nextBtn.disabled = true;
    return false;
  }
  index += 1;
  energy = optimize(conf);
  molfile = conf.toMolfile();
  nextBtn.disabled = false;
  showConformer(molfile);
  return true;
}

nextBtn.addEventListener("click", () => {
  if (!next() && exhausted) info.textContent = t("viewer3d.no_more", { index });
});
downloadBtn.addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([molfile], { type: "chemical/x-mdl-molfile" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "conformer.mol";
  a.click();
  URL.revokeObjectURL(url);
});
styleSelect.addEventListener("change", applyStyle);
hydrogens.addEventListener("change", applyStyle);
window.addEventListener("resize", () => viewer?.resize());

let timer: number | undefined;
function scheduleGenerate() {
  clearTimeout(timer);
  timer = window.setTimeout(generate, 500);
}
input.addEventListener("input", () => {
  editor?.set(input.value);
  scheduleGenerate();
});
onLocaleChange(() => {
  buildExamples();
  if (!viewerCard.hidden && viewer) info.textContent = infoText();
});

buildExamples();
const fromHash = decodeURIComponent(location.hash.slice(1));
input.value = fromHash || EXAMPLES[0][1];
generate();

loadEditor()
  .then(() => {
    editor = createEditor({
      container: editorBox,
      height: "300px",
      onChange: (smiles) => {
        input.value = smiles;
        scheduleGenerate();
      },
    });
    editor.set(input.value);
  })
  .catch((e) => {
    editorBox.textContent = t("generate.editor.load_fail", {
      msg: e instanceof Error ? e.message : String(e),
    });
  });
