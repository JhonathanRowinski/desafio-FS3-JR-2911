# Regeneração do manual técnico

Execute os comandos deste diretório com Python 3.12 ou posterior. O ReportLab fica em um ambiente virtual separado da aplicação.

```sh
python -m venv CAMINHO_DO_AMBIENTE
```

Escolha um diretório para o ambiente fora do repositório. No Linux, substitua `PYTHON_DO_AMBIENTE` por `CAMINHO_DO_AMBIENTE/bin/python`. No PowerShell, use `CAMINHO_DO_AMBIENTE\Scripts\python.exe`.

```sh
PYTHON_DO_AMBIENTE -m pip install reportlab==4.4.9
PYTHON_DO_AMBIENTE -B gerar.py
```

O script gera `manual-tecnico-api.pdf` no mesmo diretório. O sumário e os marcadores são calculados na geração. Para reproduzir a aparência, use Segoe UI e Consolas no Windows. Quando disponíveis, DejaVu Sans e DejaVu Sans Mono são usadas como alternativa no Linux. As fontes padrão do PDF são usadas como último recurso.

- `manual.md` é a fonte editorial. Títulos numerados de níveis 1 e 2 entram no sumário. Use `~codigo~` para texto monoespaçado, `[codigo]` e `[/codigo]` para blocos, e `<page>` para quebras editoriais.
- `diagramas.json` contém as fontes dos nove diagramas. Referencie uma chave com `!diagram chave | legenda`. Os diagramas são desenhados em vetor no PDF.
- `estilo.py` define fontes, cores e tipografia. `gerar.py` monta as páginas A4, os diagramas e a navegação.

Para revisar a saída após editar, renderize as páginas com Poppler. Crie o diretório de revisão fora da pasta de entrega.

```sh
pdftoppm -r 120 -png manual-tecnico-api.pdf /tmp/juscash-pagina
```
