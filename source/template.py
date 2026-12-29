from openpyxl import load_workbook
from copy import copy
from pathlib import Path
from datetime import date
import sys
path=Path('assets/local/labs.xlsx')
w=load_workbook(sys.argv[1] if len(sys.argv)>1 else path);s=w.active
before=list(s.values)[:57];assert s['A57'].value=='检测日期' and s['A58'].value in (None,'检测人')
for col in 'ABC':s[col+'58']._style=copy(s[col+'57']._style)
s['A58']='检测人';s['B58'].number_format='@';s['C58']='← 填写报告单中姓名一栏对应的姓名';s.merge_cells('C58:E58');s.row_dimensions[58].height=28
s['A59']='填写说明   /   每张表对应一人一次检测。请填写检测日期和检测人，姓名须与应用成员名一致。'
s['A60']='01   绿色列填结果，未检测留空。文字参考项填报告原文，如阴性、阳性、正常、±。'
s['A61']='02   请核对单位和范围。文字参考值填在 D 列，结果相同标绿，不同标红。百分数填 45，单位填 %。'
s['A62']='03   在日期行上方插行可增加项目。请勿填公式，保存为 .xlsx 后从设置中快速导入。'
for r in range(59,63):
 a=copy(s[f'A{r}'].alignment);a.wrap_text=True;s[f'A{r}'].alignment=a;s.row_dimensions[r].height=36
s.column_dimensions['A'].width=32
w.save(path);w=load_workbook(path);s=w.active;assert before==list(s.values)[:57]
s['B57']=date(2026,4,18);s['B58']='本人';s['B13']=5.3;s['B16']=469;s['B52']=0;w.save('out/lab-test.xlsx')
s['B58']='家人'
for i in range(2,57):s[f'B{i}']=s[f'D{i}'].value if s[f'D{i}'].value is not None else 0
s['B34']='阳性';s['B37']='异常';s['B41']='±';w.save('out/all-test.xlsx')
