# Subsets the bundled fonts to the characters the game uses, so the offline
# download stays small. Needs: pip install fonttools brotli
# Usage: python3 tools/subset-fonts.py <folder with the original .ttf files>
#   Fredoka[wdth,wght].ttf, Huninn-Regular.ttf, MPLUSRounded1c-Bold.ttf
# Characters missing from a subset fall back to the iPad's system fonts.
import glob, os, sys
from fontTools import subset

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = sys.argv[1]
text = ''
for pattern in ['packs/*.json', 'game.js', 'index.html']:
    for f in glob.glob(os.path.join(ROOT, pattern)):
        text += open(f, encoding='utf-8').read()
used = {ord(c) for c in text if ord(c) > 0x2E7F}
latin = set(range(0x20, 0x7F)) | set(range(0xA0, 0x100)) | {0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x2022, 0x00D7}
cjk_punct = set(range(0x3000, 0x3040)) | set(range(0xFF01, 0xFF5F))
kana = set(range(0x3040, 0x3100))
bopomofo = set(range(0x3100, 0x3130))

def run(src, out, unicodes):
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    font = subset.load_font(os.path.join(SRC, src), opts)
    s = subset.Subsetter(opts)
    s.populate(unicodes=unicodes)
    s.subset(font)
    subset.save_font(font, os.path.join(ROOT, 'fonts', out), opts)
    print(out, os.path.getsize(os.path.join(ROOT, 'fonts', out)) // 1024, 'KB')

run('Fredoka[wdth,wght].ttf', 'fredoka.woff2', latin)
run('Huninn-Regular.ttf', 'huninn.woff2', latin | cjk_punct | bopomofo | {u for u in used if not 0x3040 <= u < 0x3100})
run('MPLUSRounded1c-Bold.ttf', 'mplus-rounded.woff2', latin | cjk_punct | kana | used)
