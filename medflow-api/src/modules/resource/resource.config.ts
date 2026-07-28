import fs from 'fs';
import path from 'path';

const p = path.join(__dirname, '..', '..', 'config', 'resourcePolicy.json');
let policy: any = {};
function load() {
  try {
    if (fs.existsSync(p)) policy = JSON.parse(fs.readFileSync(p,'utf8'));
    else policy = {};
  } catch (e) { console.error('Failed to load resource policy', e); policy = {}; }
}
load();
export function getResourcePolicy() { return policy; }
export function reloadResourcePolicy() { load(); return policy; }
export function saveResourcePolicy(newPolicy: any) { fs.writeFileSync(p, JSON.stringify(newPolicy, null, 2), 'utf8'); load(); return policy; }
