#!/usr/bin/env node
// unity-sample-check.js — compile the C# samples in the Unity reference docs against a
// real editor, so a doc that shows code Unity no longer accepts is found by a compiler
// instead of by someone's bug. Driven by unity-sample-check.sh; see its header for usage.
//
// What it does, in order:
//   1. makes a scratch Unity project (manifest of the editor's bundled packages, plus any
//      --package id@version you give), and lets the editor resolve it;
//   2. pulls every ```csharp block out of the docs and wraps each one so it can compile
//      alone: tier A = already declares a type, tier B = statements (put in a method),
//      tier C = members (put in a class). A block that does not parse alone is dropped;
//   3. compiles, and reports what a compiler can say about API use.
//
// What it cannot do: a sample is a fragment. Where it uses a variable it never declares,
// calls on that variable are not checked. A sample that omits its `using` lines is
// reported as "unknown type" for you to read: the type may be missing, or only its using.
// Blocks marked with ❌ (old API on purpose), or carrying a `sample-check: skip` comment, are skipped.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');

// ---- arguments -------------------------------------------------------------------------
const args = process.argv.slice(2);
const opt = { docs: null, exe: null, work: null, keep: false, verbose: false, packages: [], root: process.cwd(), config: null };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--docs') opt.docs = args[++i];
  else if (a === '--exe') opt.exe = args[++i];
  else if (a === '--work') opt.work = args[++i];
  else if (a === '--root') opt.root = args[++i];
  else if (a === '--package') opt.packages.push(args[++i]);
  else if (a === '--config') opt.config = args[++i];
  else if (a === '--keep') opt.keep = true;
  else if (a === '--verbose') opt.verbose = true;
  else { console.error('unity-sample-check: unknown argument ' + a); process.exit(2); }
}
opt.docs = path.resolve(opt.root, opt.docs || 'docs/engine-reference/unity');
const say = (s = '') => console.log(s);

// ---- the editor ------------------------------------------------------------------------
function projectEngineVersion() {
  try {
    const t = fs.readFileSync(path.join(opt.root, 'project.yaml'), 'utf8').split('\n');
    let inEngine = false;
    for (const l of t) {
      if (/^engine:/.test(l)) { inEngine = true; continue; }
      if (inEngine && /^[A-Za-z_]/.test(l)) inEngine = false;
      const m = inEngine && l.match(/^\s+version:\s*["']?([0-9]+\.[0-9]+[^"'\s#]*)/);
      if (m) return m[1];
    }
  } catch (e) { /* no project.yaml */ }
  return null;
}
function hubDir() {
  if (process.platform === 'darwin') return '/Applications/Unity/Hub/Editor';
  if (process.platform === 'win32') return 'C:/Program Files/Unity/Hub/Editor';
  return path.join(os.homedir(), 'Unity/Hub/Editor');
}
function editorPath(ver) {
  const h = hubDir();
  if (process.platform === 'darwin') return path.join(h, ver, 'Unity.app/Contents/MacOS/Unity');
  if (process.platform === 'win32') return path.join(h, ver, 'Editor/Unity.exe');
  return path.join(h, ver, 'Editor/Unity');
}
let exe = opt.exe;
if (!exe) {
  const want = projectEngineVersion();
  let cands = [];
  try { cands = fs.readdirSync(hubDir()).filter(v => /^6000\./.test(v)); } catch (e) { /* no hub */ }
  // want is a full editor version (6000.7.1f1), or a series (6000.7 / 6.7): take the newest match.
  const series = want ? want.replace(/^6\.(\d+).*/, '6000.$1') : null;
  const pick = want && fs.existsSync(editorPath(want)) ? want
    : cands.filter(v => !series || v.startsWith(series + '.')).sort().pop();
  if (pick) exe = editorPath(pick);
}
if (!exe || !fs.existsSync(exe)) {
  say('unity-sample-check: no Unity editor found. Pass --exe <path to the editor, not the unity CLI>.');
  process.exit(2);
}
const editorDir = process.platform === 'darwin' ? path.resolve(path.dirname(exe), '../../..') : path.resolve(path.dirname(exe), '..');
const builtinDir = process.platform === 'darwin'
  ? path.join(editorDir, 'Unity.app/Contents/Resources/PackageManager/BuiltInPackages')
  : path.join(editorDir, 'Editor/Data/Resources/PackageManager/BuiltInPackages');
const probe = spawnSync(exe, ['-version'], { encoding: 'utf8' });
const editorVersion = ((probe.stdout || '').trim().split(/\s+/)[0]) || '';
if (!/^\d+\.\d+/.test(editorVersion)) {
  say('unity-sample-check: ' + exe + ' did not answer -version. Is it the editor and not the unity CLI?');
  process.exit(2);
}

// ---- scratch project -------------------------------------------------------------------
const work = path.resolve(opt.work || fs.mkdtempSync(path.join(os.tmpdir(), 'unity-sample-check-')));
const proj = path.join(work, 'proj');
const samples = path.join(proj, 'Assets/Samples');
fs.mkdirSync(path.join(proj, 'Packages'), { recursive: true });
fs.mkdirSync(path.join(proj, 'ProjectSettings'), { recursive: true });
fs.mkdirSync(samples, { recursive: true });
fs.writeFileSync(path.join(proj, 'ProjectSettings/ProjectVersion.txt'), 'm_EditorVersion: ' + editorVersion + '\n');

// Packages the samples may use that ship with the editor. Versions are read from the
// editor itself, so the manifest matches whichever editor this runs on.
const bundled = ['com.unity.entities', 'com.unity.entities.graphics', 'com.unity.collections', 'com.unity.burst',
  'com.unity.mathematics', 'com.unity.cinemachine', 'com.unity.animation.rigging', 'com.unity.physics',
  'com.unity.inputsystem', 'com.unity.timeline', 'com.unity.ugui', 'com.unity.render-pipelines.universal'];
const deps = {};
for (const id of bundled) {
  try { deps[id] = JSON.parse(fs.readFileSync(path.join(builtinDir, id, 'package.json'), 'utf8')).version; } catch (e) { /* not bundled here */ }
}
for (const mod of ['audio', 'physics', 'physics2d', 'animation', 'director', 'ui', 'uielements', 'particlesystem',
  'ai', 'terrain', 'jsonserialize', 'unitywebrequest', 'imgui', 'assetbundle']) deps['com.unity.modules.' + mod] = '1.0.0';
for (const p of opt.packages) { const [id, v] = p.split('@'); deps[id] = v; }
fs.writeFileSync(path.join(proj, 'Packages/manifest.json'), JSON.stringify({ dependencies: deps }, null, 2));

function runEditor(logName, extra = []) {
  const log = path.join(work, logName);
  try { fs.rmSync(log); } catch (e) { /* none yet */ }
  const r = spawnSync(exe, ['-batchmode', '-quit', '-projectPath', proj, '-logFile', log, ...extra],
    { stdio: 'ignore', timeout: 900000 });
  let text = '';
  try { text = fs.readFileSync(log, 'utf8'); } catch (e) { /* no log */ }
  return { status: r.status, text };
}

say('unity-sample-check: editor ' + editorVersion + ', docs ' + path.relative(opt.root, opt.docs) + ', work ' + work);
say('resolving packages (first run is the slow one)...');
const first = runEditor('resolve.log');
if (!/Done resolving packages/.test(first.text)) {
  say('unity-sample-check: the editor did not finish resolving packages. Last lines of ' + path.join(work, 'resolve.log') + ':');
  say(first.text.trim().split('\n').slice(-8).join('\n'));
  process.exit(2);
}
const resolveErr = first.text.split('\n').filter(l => /\[Package Manager\].*(rror|ailed)|Cannot (resolve|find)/.test(l));
if (resolveErr.length) { say('unity-sample-check: package problems:\n' + resolveErr.slice(0, 6).join('\n')); process.exit(2); }

// Runtime assemblies available to reference: bundled packages plus anything resolved.
function scanAsmdefs(dir, out) {
  let ents = [];
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const e of ents) {
    if (e.name.startsWith('.') || e.name.endsWith('~') || /^(Editor|Tests?|Samples|Documentation)/.test(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) scanAsmdefs(p, out);
    else if (e.name.endsWith('.asmdef')) {
      try {
        const j = JSON.parse(fs.readFileSync(p, 'utf8'));
        const editorOnly = (j.includePlatforms || []).length === 1 && j.includePlatforms[0] === 'Editor';
        if (!editorOnly && !(j.defineConstraints || []).length) out.add(j.name);
      } catch (e2) { /* unreadable asmdef */ }
    }
  }
}
const have = new Set();
for (const id of Object.keys(deps)) scanAsmdefs(path.join(builtinDir, id), have);
scanAsmdefs(path.join(proj, 'Library/PackageCache'), have);
const wantRefs = ['Unity.InputSystem', 'Unity.Cinemachine', 'Unity.Entities', 'Unity.Entities.Hybrid', 'Unity.Collections',
  'Unity.Mathematics', 'Unity.Burst', 'Unity.Transforms', 'Unity.Physics', 'Unity.AI.Navigation', 'Unity.Timeline',
  'Unity.Animation.Rigging', 'Unity.RenderPipelines.Universal.Runtime', 'Unity.RenderPipelines.Core.Runtime',
  'Unity.TextMeshPro', 'Unity.Netcode.Runtime', 'Unity.Addressables', 'Unity.ResourceManager',
  'Unity.Networking.Transport'];
const refs = wantRefs.filter(r => have.has(r));

// ---- extract ---------------------------------------------------------------------------
const baseUsings = ['System', 'System.Collections', 'System.Collections.Generic', 'UnityEngine'];
// Extra usings per doc, by file name without .md: only what that doc's samples assume. A
// global set caused ambiguity errors (UnityEngine.UI.Button vs UIElements.Button, and so on).
const extra = {
  'dots-entities': ['Unity.Entities', 'Unity.Burst', 'Unity.Mathematics', 'Unity.Transforms', 'Unity.Collections', 'Unity.Physics', 'Unity.Physics.Systems', 'Unity.Jobs'],
  rendering: ['UnityEngine.Rendering', 'UnityEngine.Rendering.Universal', 'UnityEngine.Rendering.RenderGraphModule'],
  animation: ['UnityEngine.Playables', 'UnityEngine.Animations.Rigging', 'UnityEngine.Timeline'],
  cinemachine: ['Unity.Cinemachine'], navigation: ['UnityEngine.AI', 'Unity.AI.Navigation'], input: ['UnityEngine.InputSystem'],
  networking: ['Unity.Netcode'],
  addressables: ['UnityEngine.AddressableAssets', 'UnityEngine.ResourceManagement.AsyncOperations', 'UnityEngine.SceneManagement'],
};
if (opt.config) Object.assign(extra, JSON.parse(fs.readFileSync(opt.config, 'utf8')));
const needs = [[/Netcode|NetworkBehaviour|NetworkManager|NetworkVariable|NetworkObject|NetworkList|ServerRpc|ClientRpc/, 'Unity.Netcode.Runtime', 'com.unity.netcode.gameobjects'],
  [/Addressables|AsyncOperationHandle|AssetReference/, 'Unity.Addressables', 'com.unity.addressables'],
  [/NavMeshSurface|NavMeshLink|NavMeshModifier|Unity\.AI\.Navigation/, 'Unity.AI.Navigation', 'com.unity.ai.navigation']];
// An extra using is added only when the assembly its namespace comes from is installed; a
// namespace not listed here (UnityEngine.AI, UnityEngine.Rendering...) is part of the engine.
const nsNeeds = { 'Unity.Netcode': 'Unity.Netcode.Runtime', 'Unity.AI.Navigation': 'Unity.AI.Navigation',
  'Unity.Cinemachine': 'Unity.Cinemachine', 'Unity.Entities': 'Unity.Entities', 'Unity.Burst': 'Unity.Burst',
  'Unity.Mathematics': 'Unity.Mathematics', 'Unity.Transforms': 'Unity.Transforms', 'Unity.Collections': 'Unity.Collections',
  'Unity.Physics': 'Unity.Physics', 'Unity.Physics.Systems': 'Unity.Physics', 'UnityEngine.InputSystem': 'Unity.InputSystem',
  'UnityEngine.AddressableAssets': 'Unity.Addressables', 'UnityEngine.ResourceManagement.AsyncOperations': 'Unity.ResourceManager',
  'UnityEngine.Animations.Rigging': 'Unity.Animation.Rigging', 'UnityEngine.Timeline': 'Unity.Timeline' };

function mdFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!/^(\.|node_modules)/.test(e.name)) out.push(...mdFiles(p)); }
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out.sort();
}
const blocks = []; const skipped = { old: 0, package: [] };
for (const f of mdFiles(opt.docs)) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  const rel = path.relative(opt.docs, f), name = path.basename(f, '.md');
  const fileBlocks = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith('```csharp')) continue;
    let j = i + 1; while (j < lines.length && !lines[j].startsWith('```')) j++;
    fileBlocks.push({ rel, name, line: i + 2, body: lines.slice(i + 1, j).join('\n') });
    i = j;
  }
  const declared = new Set();
  for (const b of fileBlocks) for (const m of b.body.matchAll(/\b(?:class|struct|interface|enum|delegate)\s+(\w+)/g)) declared.add(m[1]);
  fileBlocks.forEach(b => { b.declared = declared; blocks.push(b); });
}
let n = 0;
const work2 = [];
skipped.marked = 0;
for (const b of blocks) {
  if (b.body.includes('sample-check: skip')) { skipped.marked++; continue; }
  if (b.body.includes('❌')) { skipped.old++; continue; }
  const miss = needs.find(([re, asm]) => re.test(b.body) && !have.has(asm));
  if (miss) { skipped.package.push(b.rel + ':' + b.line + ' (needs ' + miss[2] + ')'); continue; }
  b.tier = /^\s*(\[[^\]]*\]\s*)*(public |internal |static |partial |abstract |sealed |readonly |unsafe )*(class|struct|interface|enum) \w+/m.test(b.body) ? 'A' : 'B';
  b.id = 'B' + String(++n).padStart(3, '0');
  work2.push(b);
}

function write(b) {
  const dir = path.join(samples, b.name);
  fs.mkdirSync(dir, { recursive: true });
  const bl = b.body.split('\n'); const us = []; let k = 0;
  while (k < bl.length && (!bl[k].trim() || /^\s*using [^(]*;\s*$/.test(bl[k]))) { if (bl[k].trim()) us.push(bl[k].trim()); k++; }
  const body = bl.slice(k).join('\n');
  const exUse = (extra[b.name] || []).filter(u => !nsNeeds[u] || have.has(nsNeeds[u]));
  const head = [...baseUsings, ...exUse].map(u => 'using ' + u + ';').concat(us).join('\n') + '\n';
  const ns = 'NS_' + b.name.replace(/\W/g, '_') + '_' + b.id;
  let code;
  if (b.tier === 'A') code = head + 'namespace ' + ns + ' {\n' + body + '\n}\n';
  else if (b.tier === 'C') code = head + 'namespace ' + ns + ' { public class Snip : MonoBehaviour {\n' + body + '\n} }\n';
  else code = head + 'namespace ' + ns + ' { public class Snip : MonoBehaviour { void Run() {\n' + body + '\n} } }\n';
  b.bodyStartLine = head.split('\n').length - 1 + 2; // generated line where the body starts
  b.mdFirstLine = b.line + k;                          // doc line of that same first body line
  b.file = 'Assets/Samples/' + b.name + '/' + b.id + '.cs';
  fs.writeFileSync(path.join(proj, b.file), code);
  fs.writeFileSync(path.join(dir, 'S.asmdef'), JSON.stringify({ name: 'S_' + b.name.replace(/\W/g, '_'), rootNamespace: '', references: refs, autoReferenced: false, allowUnsafeCode: true }));
}

// ---- compile, retiring blocks that cannot parse alone ----------------------------------
const SYNTAX = new Set(['CS1513', 'CS1022', 'CS1001', 'CS1519', 'CS1002', 'CS1003', 'CS1026', 'CS1031', 'CS8124', 'CS0116',
  'CS1525', 'CS1597', 'CS1004', 'CS1014', 'CS1041', 'CS0106', 'CS1520', 'CS1585', 'CS1628', 'CS1010', 'CS1056']);
function parseLog(text) {
  const out = []; const seen = new Set();
  for (const l of text.split('\n')) {
    const m = l.trim().match(/^(Assets\/Samples\/[^()]+\.cs)\((\d+),(\d+)\): error (CS\d+): (.*?)(\s*\[\/.*)?$/);
    if (!m) continue;
    const k = m[1] + m[2] + m[4] + m[5]; if (seen.has(k)) continue; seen.add(k);
    out.push({ file: m[1], line: +m[2], code: m[4], msg: m[5] });
  }
  return out;
}
let errors = [], dropped = [], last = null;
for (let round = 1; round <= 4; round++) {
  fs.rmSync(samples, { recursive: true, force: true }); fs.mkdirSync(samples, { recursive: true });
  work2.filter(b => b.tier !== 'X').forEach(write);
  say('compiling ' + work2.filter(b => b.tier !== 'X').length + ' samples (pass ' + round + ')...');
  last = runEditor('compile' + round + '.log');
  errors = parseLog(last.text);
  const byFile = new Map(work2.filter(b => b.tier !== 'X').map(b => [b.file, b]));
  const bad = new Set(errors.filter(e => SYNTAX.has(e.code)).map(e => e.file));
  if (!bad.size) break;
  for (const f of bad) {
    const b = byFile.get(f); if (!b) continue;
    if (b.tier === 'B') b.tier = 'C'; else { b.tier = 'X'; dropped.push(b); }
  }
}
// Any block still failing to parse after the last pass is dropped; the pass after it checks the rest.
const still = errors.filter(e => SYNTAX.has(e.code));
if (still.length) say('note: ' + new Set(still.map(e => e.file)).size + ' sample(s) still do not parse after 4 passes; their assemblies were not fully checked.');

// ---- report ----------------------------------------------------------------------------
const byFile = new Map(work2.map(b => [b.file, b]));
const API = new Set(['CS0117', 'CS0619', 'CS0618', 'CS0122', 'CS0234', 'CS0426', 'CS1061', 'CS1612', 'CS0308', 'CS0305', 'CS1501', 'CS1503']);
const real = [], unknown = [], other = [];
for (const e of errors) {
  const b = byFile.get(e.file); if (!b) continue;
  const mdLine = b.mdFirstLine + (e.line - b.bodyStartLine);
  const row = { where: b.rel + ':' + Math.max(mdLine, b.line), code: e.code, msg: e.msg.replace(/ \(are you missing.*$/, '') };
  const nm = (e.msg.match(/'([^']+)'/) || [])[1];
  // Source-generator output (IJobEntity) and types the docs declare in another block are
  // artefacts of compiling a fragment alone, not API errors.
  if (e.code === 'CS0426' && /InternalCompiler/.test(e.msg)) other.push(row);
  else if (e.code === 'CS0122' && b.declared.has(nm)) other.push(row);
  else if (API.has(e.code)) real.push(row);
  else if (e.code === 'CS0246') {
    const tn = (e.msg.match(/name '([^'<]+)/) || [])[1];
    (b.declared.has(tn) ? other : unknown).push(row);
  } else other.push(row);
}
const compiled = work2.filter(b => b.tier !== 'X').length;
say('');
say('=== unity sample check — editor ' + editorVersion + ' ===');
say('blocks: ' + blocks.length + ' · compiled ' + compiled + ' · not parseable alone ' + dropped.length
  + ' · old-API examples skipped ' + skipped.old + ' · marked skip ' + skipped.marked + ' · need a package ' + skipped.package.length);
if (skipped.package.length) say('  (pass --package id@version to compile those; e.g. ' + skipped.package[0] + ')');
const show = (title, rows) => {
  say(''); say(title + ': ' + rows.length);
  for (const r of rows) say('  ' + r.where + '  ' + r.code + '  ' + r.msg.slice(0, 200));
};
show('API errors (the compiler says this API use is wrong)', real);
show('Unknown type (missing using, or a type that does not exist: read each)', unknown);
say(''); say('Other compiler messages (undefined variables, fragments, duplicate names): ' + other.length
  + (opt.verbose ? '' : ' (--verbose lists them)'));
if (opt.verbose) for (const r of other) say('  ' + r.where + '  ' + r.code + '  ' + r.msg.slice(0, 160));
if (dropped.length && opt.verbose) { say(''); say('Not parseable alone:'); for (const b of dropped) say('  ' + b.rel + ':' + b.line); }
say('');
say('Observations only. A sample with an undeclared variable is only partly checked, and a');
say('compile proves the call exists, not that it behaves as the doc says.');
if (!opt.keep && !opt.work) { try { fs.rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch (e) { say('could not remove ' + work + ' (' + e.code + '); delete it yourself'); } } else say('work folder kept: ' + work);
process.exit(real.length ? 1 : 0);
