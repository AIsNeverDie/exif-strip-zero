import { ExifRedactEngine } from '../src/ExifRedactEngine';

const REPO_URL = 'https://github.com/AIsNeverDie/exif-strip-zero';
const MAX_BYTES = 200 * 1024 * 1024;
const MIME: Record<string, string> = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const EXT: Record<string, string> = { jpeg: 'jpg', png: 'png', webp: 'webp' };

const engine = ExifRedactEngine.getInstance();
const drop = document.getElementById('drop') as HTMLDivElement;
const picker = document.getElementById('picker') as HTMLInputElement;
const list = document.getElementById('files') as HTMLUListElement;
const allBtn = document.getElementById('all') as HTMLButtonElement;

const cleaned: { url: string; name: string }[] = [];

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

async function addFile(file: File): Promise<void> {
  const row = document.createElement('li');
  const name = document.createElement('div');
  const meta = document.createElement('div');
  const actions = document.createElement('div');
  name.className = 'name';
  name.textContent = file.name;
  meta.className = 'meta';
  meta.textContent = 'Reading…';
  actions.className = 'dl';
  row.append(name, meta, actions);
  list.prepend(row);

  if (file.size > MAX_BYTES) {
    meta.textContent = 'Too large (200 MB limit)';
    meta.classList.add('bad');
    return;
  }

  try {
    const buffer = await file.arrayBuffer();
    const format = engine.detectFormat(buffer);
    if (format === 'unknown') {
      meta.textContent = 'Unsupported format';
      meta.classList.add('bad');
      return;
    }

    const audit = engine.inspectMetadata(buffer);
    const result = engine.stripMetadata(buffer);

    if (result.removedTagsCount === 0) {
      meta.textContent = 'Already clean — no metadata found';
      meta.classList.add('ok');
      return;
    }

    const flags = [
      audit.hasGps && 'GPS',
      audit.hasHardwareFingerprint && 'camera',
      audit.hasSoftwareFootprint && 'software',
    ].filter(Boolean);
    meta.textContent =
      `Removed ${result.removedTagsCount} tags` +
      (flags.length ? ` (${flags.join(', ')})` : '') +
      ` · ${formatBytes(result.bytesSaved)} saved · verified clean`;
    meta.classList.add('ok');

    const blob = new Blob([result.cleanedBuffer], { type: MIME[format] });
    const url = URL.createObjectURL(blob);
    const outName = `${file.name.replace(/\.[^.]+$/, '')}-clean.${EXT[format]}`;

    const link = document.createElement('a');
    link.href = url;
    link.download = outName;
    link.textContent = 'Save';
    actions.append(link);

    cleaned.push({ url, name: outName });
    allBtn.style.display = 'block';
  } catch (err) {
    meta.textContent = `Failed: ${(err as Error).message}`;
    meta.classList.add('bad');
  }
}

function addFiles(files: FileList | File[]): void {
  for (const file of Array.from(files)) void addFile(file);
}

drop.addEventListener('click', () => picker.click());
drop.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    picker.click();
  }
});
picker.addEventListener('change', () => {
  if (picker.files) addFiles(picker.files);
  picker.value = '';
});

for (const evt of ['dragenter', 'dragover'] as const) {
  drop.addEventListener(evt, (e) => {
    e.preventDefault();
    drop.classList.add('over');
  });
}
for (const evt of ['dragleave', 'drop'] as const) {
  drop.addEventListener(evt, (e) => {
    e.preventDefault();
    drop.classList.remove('over');
  });
}
drop.addEventListener('drop', (e) => {
  const files = (e as DragEvent).dataTransfer?.files;
  if (files) addFiles(files);
});

allBtn.addEventListener('click', () => {
  // shortcut: one gesture may trigger Chrome's multi-download prompt, per-file Save stays available
  for (const item of cleaned) {
    const link = document.createElement('a');
    link.href = item.url;
    link.download = item.name;
    link.click();
  }
});

const src = document.getElementById('src') as HTMLAnchorElement;
src.href = REPO_URL;

window.addEventListener('pagehide', () => {
  for (const item of cleaned) URL.revokeObjectURL(item.url);
});
