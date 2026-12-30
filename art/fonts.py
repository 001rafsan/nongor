# Cuts plain font files for Blender and for painted markings from the site's own font (Mona Sans, OFL). Needs: pip install brotli skia-pathops
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as I
from fontTools.ttLib.removeOverlaps import removeOverlaps
p='../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-standard-normal.woff2'
for o,k in {'mona-bold.ttf':dict(wght=800,wdth=112),'mona-cond.ttf':dict(wght=700,wdth=75),'mona-med.ttf':dict(wght=600,wdth=100)}.items():
    f=TTFont(p);ax={a.axisTag:a.defaultValue for a in f['fvar'].axes};ax.update(k);g=I(f,ax);removeOverlaps(g);g.flavor=None;g.save('fonts/'+o)
