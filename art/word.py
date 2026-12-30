# The one Bangla word on the English pages (language switch) as its own tiny font. Needs: pip install fonttools brotli. Run in the project folder.
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.subset import Subsetter, Options
g = instantiateVariableFont(TTFont('node_modules/@fontsource-variable/anek-bangla/files/anek-bangla-bengali-wght-normal.woff2'), {'wght': 650}); o = Options(); o.layout_features = ['*']
s = Subsetter(o); s.populate(text='বাংলা'); s.subset(g); g.flavor = 'woff2'; g.save('app/fonts/bangla-word.woff2')
