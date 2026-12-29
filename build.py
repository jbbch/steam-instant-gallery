import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
src = root / 'extension'
version = json.loads((src / 'manifest.json').read_text())['version']
target = root / f'steam-instant-gallery-{version}.zip'
with ZipFile(target, 'w', ZIP_DEFLATED) as archive:
    for name in ['manifest.json', 'gallery.js', 'options.html', 'options.js', 'icon.svg']:
        archive.write(src / name, name)
print(target)
