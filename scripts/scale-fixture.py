"""Generate a unique synthetic text PDF; requires ReportLab like fixtures.py."""
import argparse
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

parser=argparse.ArgumentParser()
parser.add_argument("output")
parser.add_argument("--pages",type=int,default=40)
parser.add_argument("--font", type=Path, help="Turkish-capable TrueType font")
args=parser.parse_args()
font = args.font or next((p for p in map(Path, (
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
)) if p.is_file()), None)
if not font or not font.is_file():
    parser.error("Pass a Turkish-capable TrueType font with --font")
if args.pages < 1:
    parser.error("--pages must be positive")
pdfmetrics.registerFont(TTFont("Turkish", str(font)))
c=canvas.Canvas(args.output)
for page in range(1,args.pages+1):
    c.setFont("Turkish",12)
    for x,y,n in [(40,750,1),(40,500,2),(310,750,3),(310,500,4)]:
        c.drawString(x,y,f"{n}. Sayfa {page}: {page*n}+{n} kaçtır?")
        c.drawString(x,y-30,"A) 4  B) 6  C) 8  D) 12  E) 18")
    c.showPage()
c.save()
