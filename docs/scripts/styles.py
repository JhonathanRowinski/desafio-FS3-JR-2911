"""Typography and print styles shared by the JusCash documentation."""

from pathlib import Path
import os

from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont


NAVY = colors.HexColor('#12283F')
BLUE = colors.HexColor('#235477')
INK = colors.HexColor('#25384A')
MUTED = colors.HexColor('#536679')
LINE = colors.HexColor('#CAD5DE')
PALE = colors.HexColor('#EDF3F7')
PAPER = colors.HexColor('#F6F8FA')
WHITE = colors.white


def fonts():
    """Register embeddable system fonts, with PDF-native fonts as a fallback."""
    windows = Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Fonts'
    linux = Path('/usr/share/fonts/truetype/dejavu')
    for regular, bold, mono in (
        (windows / 'segoeui.ttf', windows / 'segoeuib.ttf', windows / 'consola.ttf'),
        (linux / 'DejaVuSans.ttf', linux / 'DejaVuSans-Bold.ttf',
         linux / 'DejaVuSansMono.ttf'),
    ):
        if all(path.is_file() for path in (regular, bold, mono)):
            for name, path in zip(('Manual', 'Manual-Bold', 'Manual-Mono'),
                                  (regular, bold, mono)):
                pdfmetrics.registerFont(TTFont(name, str(path)))
            pdfmetrics.registerFontFamily('Manual', normal='Manual', bold='Manual-Bold')
            return 'Manual', 'Manual-Bold', 'Manual-Mono'
    return 'Helvetica', 'Helvetica-Bold', 'Courier'


REGULAR, BOLD, MONO = fonts()
STYLES = {
    'body': ParagraphStyle('body', fontName=REGULAR, fontSize=10,
                           leading=14, textColor=INK, spaceAfter=7),
    'h1': ParagraphStyle('h1', fontName=BOLD, fontSize=24, leading=29,
                         textColor=NAVY, spaceBefore=5, spaceAfter=14, keepWithNext=True),
    'h2': ParagraphStyle('h2', fontName=BOLD, fontSize=15, leading=19,
                         textColor=BLUE, spaceBefore=9, spaceAfter=7, keepWithNext=True),
    'h3': ParagraphStyle('h3', fontName=BOLD, fontSize=10.5, leading=14,
                         textColor=NAVY, spaceBefore=7, spaceAfter=4, keepWithNext=True),
    'cell': ParagraphStyle('cell', fontName=REGULAR, fontSize=8.5,
                           leading=10.8, textColor=INK),
    'th': ParagraphStyle('th', fontName=BOLD, fontSize=8.3,
                         leading=10.5, textColor=WHITE),
    'code': ParagraphStyle('code', fontName=MONO, fontSize=8.2,
                           leading=11.2, textColor=NAVY),
    'caption': ParagraphStyle('caption', fontName=REGULAR, fontSize=8.5,
                              leading=11.5, textColor=MUTED, spaceBefore=5, spaceAfter=12),
    'toc1': ParagraphStyle('toc1', fontName=BOLD, fontSize=10.4, leading=13,
                           textColor=NAVY, spaceBefore=0, spaceAfter=0),
    'toc2': ParagraphStyle('toc2', fontName=REGULAR, fontSize=9.2, leading=11,
                           leftIndent=15, textColor=INK),
}
