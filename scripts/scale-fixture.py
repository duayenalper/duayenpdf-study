"""Generate a unique synthetic text PDF; requires ReportLab like fixtures.py."""
import argparse
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

parser=argparse.ArgumentParser()
parser.add_argument("output")
parser.add_argument("--pages",type=int,default=40)
args=parser.parse_args()
pdfmetrics.registerFont(TTFont("Turkish","/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
c=canvas.Canvas(args.output)
for page in range(1,args.pages+1):
    c.setFont("Turkish",12)
    for x,y,n in [(40,750,1),(40,500,2),(310,750,3),(310,500,4)]:
        c.drawString(x,y,f"{n}. Sayfa {page}: {page*n}+{n} kaçtır?")
        c.drawString(x,y-30,"A) 4  B) 6  C) 8  D) 12  E) 18")
    c.showPage()
c.save()
