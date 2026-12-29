"""Package the readable source files with stable timestamps."""
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo

root = Path(__file__).resolve().parent
src = root / 'extension'
version = json.loads((src / 'manifest.json').read_text())['version']
target = root / f'steam-instant-gallery-{version}.zip'
files = ['manifest.json', 'core.js', 'gallery.js', 'gallery.css',
         'options.html', 'options.js', 'icon.svg']
with ZipFile(target, 'w') as archive:
    for name in files + ['LICENSE']:
        info = ZipInfo(name)
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        archive.writestr(info, ((root if name == 'LICENSE' else src) / name).read_bytes())
print(target)
