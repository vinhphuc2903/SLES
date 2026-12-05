import sys, zipfile
from xml.sax.saxutils import escape
from pathlib import Path
headers=['FullName','Username','Grade','Email','Classroom']
rows=[headers] if len(sys.argv)>2 and sys.argv[2]=='--empty' else [headers,['Học sinh import','e2e_imported14d','10','','E2E 10A'],['Dòng lỗi','x','99','','']]
if '--journey' in sys.argv: rows=[headers,['Journey Student','journey_student','10','','Journey 10A']]
xml='<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
for n,row in enumerate(rows,1):
    xml+=f'<row r="{n}">'+''.join(f'<c r="{chr(65+j)}{n}" t="inlineStr"><is><t>{escape(v)}</t></is></c>' for j,v in enumerate(row))+'</row>'
xml+='</sheetData></worksheet>'
source=Path(__file__).resolve().parents[2]/'src/SLES.Infrastructure/QuestionImport/Template.xlsx'
with zipfile.ZipFile(source) as original, zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED) as target:
    for item in original.infolist():
        value=original.read(item.filename)
        if item.filename=='xl/worksheets/sheet1.xml':value=xml
        elif item.filename=='xl/workbook.xml':value=value.decode().replace('name="Questions"','name="Students"')
        target.writestr(item,value)
