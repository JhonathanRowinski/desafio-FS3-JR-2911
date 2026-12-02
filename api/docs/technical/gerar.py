"""Gera o PDF A4 a partir do texto, dos estilos e dos diagramas locais."""

from html import escape
import json
from math import atan2, cos, sin
from pathlib import Path
import re

from reportlab.graphics.shapes import Drawing, Line, Polygon, Rect, String
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.platypus import (
    BaseDocTemplate, Frame, KeepTogether, LongTable, PageBreak, PageTemplate,
    Paragraph, Preformatted, Spacer, Table, TableStyle,
)
from reportlab.platypus.tableofcontents import TableOfContents

from estilo import BOLD, BLUE, INK, LINE, MONO, MUTED, NAVY, PALE, PAPER
from estilo import REGULAR, STYLES, WHITE


ROOT = Path(__file__).resolve().parent
WIDTH, HEIGHT = A4
MARGIN = 50
CONTENT = WIDTH - 2 * MARGIN
FIGURE = 490
VERSION = '1.0'
DATE = '2 de dezembro de 2026'


def inline(text):
    """Preserve Markdown inline de código e ênfase ao converter para o PDF."""
    value = escape(text)
    value = re.sub(r'~([^~]+)~', r'<font name="' + MONO + r'" color="#163E5D">\1</font>', value)
    return re.sub(r'\*\*([^*]+)\*\*', r'<b>\1</b>', value)


def label(drawing, x, y, text, font=REGULAR, size=9, anchor='middle', color=INK):
    """Adicione um rótulo vetorial legível ao diagrama."""
    drawing.add(String(x, y, text, fontName=font, fontSize=size,
                       textAnchor=anchor, fillColor=color))


def arrow(drawing, points, dashed=False):
    """Trace uma seta entre dois ou mais pontos e desenhe a ponta vetorial."""
    for (x1, y1), (x2, y2) in zip(points, points[1:]):
        drawing.add(Line(x1, y1, x2, y2, strokeColor=BLUE, strokeWidth=1,
                         strokeDashArray=[3, 2] if dashed else None))
    (x1, y1), (x2, y2) = points[-2:]
    angle = atan2(y2 - y1, x2 - x1)
    tip = [x2, y2]
    for rotation in (-0.5, 0.5):
        tip.extend([x2 - 6 * cos(angle + rotation), y2 - 6 * sin(angle + rotation)])
    drawing.add(Polygon(tip, fillColor=BLUE, strokeColor=None))


def nodes(spec):
    """Renderize um grafo com posições explícitas para controlar os cruzamentos."""
    height = spec['height']
    drawing = Drawing(FIGURE, height)
    for edge in spec['edges']:
        arrow(drawing, [(x, height - y) for x, y in edge])
    for x, y, width, box_height, *lines in spec['nodes']:
        top = height - y
        drawing.add(Rect(x, top - box_height, width, box_height,
                         fillColor=PALE, strokeColor=LINE, rx=5, ry=5))
        baseline = top - box_height / 2 + (len(lines) - 1) * 6 - 3
        for index, line in enumerate(lines):
            label(drawing, x + width / 2, baseline - 12 * index, line,
                  BOLD if index == 0 else REGULAR, 8.8 if index == 0 else 8)
    for x, y, text in spec.get('labels', []):
        label(drawing, x, height - y, text, size=7.8, color=BLUE)
    return drawing


def sequence(spec):
    """Renderize participantes, linhas de vida e mensagens ordenadas."""
    lanes, steps = spec['participants'], spec['steps']
    height = 43 + 19 * len(steps)
    drawing = Drawing(FIGURE, height)
    gap = FIGURE / len(lanes)
    centers = [(i + 0.5) * gap for i in range(len(lanes))]
    for center, lane in zip(centers, lanes):
        drawing.add(Rect(center - gap / 2 + 3, height - 34, gap - 6, 31,
                         fillColor=PALE, strokeColor=LINE, rx=4, ry=4))
        for j, line in enumerate(lane):
            label(drawing, center, height - 16 - j * 11, line, BOLD, 7.6)
        drawing.add(Line(center, height - 34, center, 3, strokeColor=LINE,
                         strokeDashArray=[3, 3]))
    for i, (source, target, text, *returned) in enumerate(steps):
        y = height - 53 - i * 19
        x1, x2 = centers[source], centers[target]
        arrow(drawing, [(x1, y), (x2, y)], bool(returned and returned[0]))
        middle = (x1 + x2) / 2
        text_width = stringWidth(text, REGULAR, 8)
        drawing.add(Rect(middle - text_width / 2 - 2, y + 2, text_width + 4, 10,
                         fillColor=WHITE, strokeColor=None))
        label(drawing, middle, y + 4, text, size=8)
    return drawing


def entity_relationship(spec):
    """Renderize caixas de entidades, campos físicos e cardinalidades."""
    drawing = Drawing(FIGURE, 247)
    top = 242
    for x, width, title, fields in spec['entities']:
        height = 27 + len(fields) * 15
        drawing.add(Rect(x, top-height, width, height,
                         fillColor=PAPER, strokeColor=LINE))
        drawing.add(Rect(x, top-23, width, 23, fillColor=NAVY, strokeColor=None))
        label(drawing, x + 8, top - 16, title, BOLD, 9, 'start', WHITE)
        for index, (name, pg_type) in enumerate(fields):
            y = top - 37 - index * 15
            label(drawing, x + 7, y, name, MONO, 7.3, 'start')
            label(drawing, x + width - 6, y, pg_type, MONO, 7.1, 'end', MUTED)
    drawing.add(Line(148, 195, 173, 195, strokeColor=BLUE, strokeWidth=1.1))
    label(drawing, 158, 201, '1', BOLD, 7.5, color=BLUE)
    label(drawing, 160, 183, '0..N', BOLD, 7.5, color=BLUE)
    label(drawing, 8, 23, 'PK = chave primária   FK = chave estrangeira   UQ = único',
          REGULAR, 8, 'start', MUTED)
    label(drawing, 8, 10, '? = aceita NULL. Campo sem ? é obrigatório no banco.',
          REGULAR, 8, 'start', MUTED)
    return drawing


def table(rows):
    """Monte uma tabela paginável com colunas ponderadas e cabeçalho repetido."""
    count = len(rows[0])
    weights = {
        2: (0.31, 0.69), 3: (0.25, 0.23, 0.52),
        4: (0.28, 0.14, 0.14, 0.44), 5: (0.21, 0.15, 0.18, 0.15, 0.31),
    }[count]
    if any(len(row) != count for row in rows):
        raise ValueError('Tabela com número irregular de colunas')
    data = [[Paragraph(inline(cell), STYLES['th' if i == 0 else 'cell'])
             for cell in row] for i, row in enumerate(rows)]
    result = LongTable(data, colWidths=[CONTENT * value for value in weights],
                       repeatRows=1, hAlign='LEFT', spaceBefore=3, spaceAfter=8)
    result.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), NAVY),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [WHITE, PAPER]),
        ('LINEBELOW', (0, 0), (-1, 0), 0.6, BLUE),
        ('LINEBELOW', (0, -1), (-1, -1), 0.65, LINE),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    return result


def code_block(lines):
    """Preserve a indentação e quebre linhas longas na largura disponível."""
    text = '\n'.join(lines)
    style = STYLES['code']
    widest = max((stringWidth(line, MONO, style.fontSize) for line in lines), default=0)
    size = style.fontSize if widest <= CONTENT - 23 else style.fontSize * (CONTENT - 23) / widest
    if size < 7.1:
        raise ValueError('Linha de código longa demais; quebre em um ponto sintático.')
    code = Preformatted(text, style.clone('code-fit', fontSize=size))
    box = Table([[code]], colWidths=[CONTENT], hAlign='LEFT', spaceAfter=10)
    box.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), PAPER),
        ('BOX', (0, 0), (-1, -1), 0.55, LINE),
        ('LEFTPADDING', (0, 0), (-1, -1), 11),
        ('RIGHTPADDING', (0, 0), (-1, -1), 11),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    return box


class Manual(BaseDocTemplate):
    """Registre títulos, marcadores e destinos da navegação interna."""

    def __init__(self, output):
        super().__init__(str(output), pagesize=A4, title='JusCash Comunicações | Manual Técnico da API',
                         author='', subject='Documentação técnica da API para o case JusCash')
        frame = Frame(MARGIN, 48, CONTENT, HEIGHT - 100, leftPadding=0,
                      rightPadding=0, topPadding=0, bottomPadding=0)
        self.addPageTemplates(PageTemplate(id='manual', frames=[frame], onPage=page_furniture))

    def afterFlowable(self, flowable):
        if not isinstance(flowable, Paragraph) or flowable.style.name not in ('h1', 'h2'):
            return
        text = flowable.getPlainText()
        if not re.match(r'^\d', text):
            return
        level = 0 if flowable.style.name == 'h1' else 1
        key = 'sec-' + re.match(r'^[\d.]+', text).group().rstrip('.')
        self.canv.bookmarkHorizontalAbsolute(key, self.frame._y + flowable.height)
        self.canv.addOutlineEntry(text, key, level=level, closed=level == 0)
        self.notify('TOCEntry', (level, text, self.page, key))


def page_furniture(canvas, document):
    """Desenhe a capa e os elementos de navegação das páginas internas."""
    canvas.saveState()
    if document.page == 1:
        canvas.setFillColor(PALE)
        canvas.roundRect(MARGIN, 192, CONTENT, 108, 7, fill=1, stroke=0)
        canvas.setFillColor(BLUE)
        canvas.rect(MARGIN, 192, 4, 108, fill=1, stroke=0)
        canvas.setFont(BOLD, 10)
        canvas.drawString(MARGIN + 19, 273, 'STACK DA API')
        canvas.setFont(REGULAR, 12)
        canvas.setFillColor(NAVY)
        canvas.drawString(MARGIN + 19, 247, 'Node.js 24  /  NestJS 11  /  TypeScript 5')
        canvas.drawString(MARGIN + 19, 223, 'PostgreSQL 17  /  Prisma ORM 6  /  Docker Compose')
        canvas.setFillColor(BLUE)
        canvas.setFont(BOLD, 10)
        canvas.drawString(MARGIN, 734, 'CASE TÉCNICO FULL STACK  /  DOCUMENTAÇÃO DE ENTREGA')
        canvas.setFillColor(NAVY)
        canvas.setFont(BOLD, 45)
        canvas.drawString(MARGIN, 642, 'JusCash')
        canvas.drawString(MARGIN, 586, 'Comunicações')
        canvas.setFont(REGULAR, 25)
        canvas.drawString(MARGIN, 526, 'Manual Técnico da API')
        canvas.setFont(REGULAR, 11)
        canvas.setFillColor(MUTED)
        canvas.drawString(MARGIN, 479, 'Arquitetura, contratos HTTP, persistência e operação local')
        canvas.setStrokeColor(LINE)
        canvas.line(MARGIN, 129, WIDTH-MARGIN, 129)
        canvas.setFont(BOLD, 10)
        canvas.drawString(MARGIN, 104, 'VERSÃO ' + VERSION)
        canvas.setFont(REGULAR, 10)
        canvas.drawRightString(WIDTH-MARGIN, 104, DATE)
    else:
        canvas.setStrokeColor(LINE)
        canvas.line(MARGIN, HEIGHT-41, WIDTH-MARGIN, HEIGHT-41)
        canvas.line(MARGIN, 39, WIDTH-MARGIN, 39)
        canvas.setFillColor(MUTED)
        canvas.setFont(BOLD, 8)
        canvas.drawString(MARGIN, HEIGHT-31, 'JUSCASH COMUNICAÇÕES')
        canvas.setFont(REGULAR, 8)
        canvas.drawRightString(WIDTH-MARGIN, HEIGHT-31, 'MANUAL TÉCNICO DA API')
        canvas.drawString(MARGIN, 25, 'JusCash Comunicações  /  Manual Técnico da API  /  v' + VERSION)
        canvas.drawRightString(WIDTH-MARGIN, 25, str(document.page))
    canvas.restoreState()


def body(text, diagrams):
    """Converta a fonte editorial em elementos pagináveis do ReportLab."""
    lines, i, figure_number = text.splitlines(), 0, 0
    output = []
    builders = {'nodes': nodes, 'sequence': sequence, 'er': entity_relationship}
    while i < len(lines):
        line = lines[i]
        i += 1
        if not line.strip():
            continue
        if line == '<page>':
            output.append(PageBreak())
        elif line.startswith('[') and line.endswith(']'):
            if line != '[codigo]':
                raise ValueError(f'Marcador desconhecido: {line}')
            start = i
            while i < len(lines) and lines[i] != '[/codigo]':
                i += 1
            if i == len(lines):
                raise ValueError('Bloco de código sem fechamento')
            output.append(code_block(lines[start:i]))
            i += 1
        elif line.startswith('#'):
            marks, heading = line.split(' ', 1)
            output.append(Paragraph(inline(heading), STYLES[f'h{len(marks)}']))
        elif line.startswith('|'):
            rows = [[cell.strip() for cell in line.strip('|').split(' | ')]]
            while i < len(lines) and lines[i].startswith('|'):
                rows.append([cell.strip() for cell in lines[i].strip('|').split(' | ')])
                i += 1
            output.append(table(rows))
        elif line.startswith('!diagram '):
            key, caption = line[9:].split(' | ', 1)
            figure_number += 1
            spec = diagrams[key]
            drawing = builders[spec['kind']](spec)
            drawing.hAlign = 'CENTER'
            output.append(KeepTogether([drawing, Paragraph(
                f'Figura {figure_number}. {inline(caption)}', STYLES['caption'])]))
        else:
            output.append(Paragraph(inline(line), STYLES['body']))
    return output


def main():
    """Leia as fontes locais e gere o PDF com sumário e marcadores."""
    toc = TableOfContents(levelStyles=[STYLES['toc1'], STYLES['toc2']],
                          dotsMinLevel=0, tableStyle=TableStyle([
                              ('TOPPADDING', (0, 0), (-1, -1), 1.8),
                              ('BOTTOMPADDING', (0, 0), (-1, -1), 1.8),
                          ]))
    diagrams = json.loads((ROOT / 'diagramas.json').read_text(encoding='utf-8'))
    source = (ROOT / 'manual.md').read_text(encoding='utf-8')
    story = [Spacer(1, 1), PageBreak(),
             Paragraph('Sumário', STYLES['h1']), toc, PageBreak()]
    story.extend(body(source, diagrams))
    output = ROOT / 'manual-tecnico-api.pdf'
    Manual(output).multiBuild(story)
    print(output)


if __name__ == '__main__':
    main()
