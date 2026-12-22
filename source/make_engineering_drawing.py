#!/usr/bin/env python3
"""Measured general-arrangement drawing for the 20 x 22 ft kitchen (two A3 landscape sheets)."""
from pathlib import Path
import html
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'work'/'engineering-drawing.html'
INK='#14181a'; MUT='#616a6d'; LINE='#aab2b2'; FILL='#eef1ee'; OAK='#d9c8ad'; PAPER='#ffffff'

def esc(s): return html.escape(str(s))
def T(x,y,s,size=18,fill=INK,weight=500,anchor='start',ls=0,family='Arial, Helvetica, sans-serif',extra=''):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-family="{family}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" letter-spacing="{ls}" {extra}>{esc(s)}</text>'
def L(x1,y1,x2,y2,c=INK,w=2,extra=''): return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{c}" stroke-width="{w}" {extra}/>'
def R(x,y,w,h,fill='none',stroke=INK,sw=2,rx=0,extra=''): return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'
def C(cx,cy,r,fill='none',stroke=INK,sw=2): return f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def P(pts,fill='none',stroke=INK,sw=2):
    return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>'
def dimh(x1,x2,y,label,size=16):
    w=len(label)*size*.54+14; cx=(x1+x2)/2
    return (L(x1,y-6,x1,y+6,INK,1.4)+L(x2,y-6,x2,y+6,INK,1.4)+L(x1,y,x2,y,INK,1.4)+
      '<path d="M %.1f %.1f l 8 -4 v 8 z M %.1f %.1f l -8 -4 v 8 z" fill="%s"/>'%(x1+8,y,x2-8,y,INK)+
      R(cx-w/2,y-size-6,w,size+6,'#ffffff','none',0)+T(cx,y-7,label,size,weight=600,anchor='middle'))
def dimv(x,y1,y2,label,size=16):
    cy=(y1+y2)/2; w=len(label)*size*.54+14
    return (L(x-6,y1,x+6,y1,INK,1.4)+L(x-6,y2,x+6,y2,INK,1.4)+L(x,y1,x,y2,INK,1.4)+
      f'<path d="M {x} {y1+8} l -4 8 h 8 z M {x} {y2-8} l -4 -8 h 8 z" fill="{INK}"/>'+
      f'<g transform="translate({x+12:.1f},{cy:.1f}) rotate(-90)">'+R(-w/2,-size-6,w,size+6,'#ffffff','none',0)+T(0,-7,label,size,weight=600,anchor='middle')+'</g>')
def badge(n,x,y,r=17,over=False):
    st='stroke-dasharray="4 3"' if over else ''
    return C(x,y,r,'#ffffff' if over else INK,INK if over else INK,2.0) + T(x,y+5,f'{n:02d}',14,'#14181a' if over else '#ffffff',700,'middle',0,'Arial')
def page_header(title,sub,sheet):
    p=[]
    p.append(T(46,42,'ARCHITECTURAL / MEASURED GENERAL ARRANGEMENT',16,MUT,700,ls=2.2))
    p.append(T(44,88,title,46,INK,700,'start',-.5,'Arial'))
    p.append(T(46,116,sub,17,MUT,500,ls=.6))
    p.append(L(46,134,1554,134,INK,1.5)); p.append(L(46,134,240,134,INK,4.2))
    # title block
    p.append(R(1168,24,386,108,INK,'none',0,0)); p.append(T(1184,50,'DRAWING K-101  /  '+sheet,15,'#ffffff',700,ls=1.7)); p.append(T(1184,78,'KITCHEN 20′-0″ × 22′-0″',22,'#ffffff',700)); p.append(T(1184,103,'JAPANDI  ·  GENERAL ARRANGEMENT  ·  UNITS: mm',12.5,'#d9c8ad',600,ls=1.1))
    p.append(T(46,1128,'CONCEPT DESIGN — NOT FOR CONSTRUCTION.  All dimensions in millimetres unless noted.  Verify all walls, openings, services and appliance clearances on site before ordering or building.',14,MUT,600))
    p.append(T(1554,1128,'K-101  ·  Rev C  ·  Dec 2026',14,MUT,700,'end'))
    return ''.join(p)


import base64
def img64(name):
    return 'data:image/png;base64,'+base64.b64encode((ROOT/'work'/name).read_bytes()).decode('ascii')
def image(x,y,w,h,data): return f'<image x="{x}" y="{y}" width="{w}" height="{h}" href="{data}" preserveAspectRatio="none"/>'

def page1():
    W=1600;H=1130; p=[]
    imgx,imgy,imgw,imgh=70,180,819,900
    SCP=imgw/6.363636
    def PX(x): return imgx+(6.2298-x)*SCP
    def PY(z): return imgy+(6.8528-z)*SCP
    p.append(image(imgx,imgy,imgw,imgh,img64('tech-plan.png')))
    p.append(R(imgx,imgy,imgw,imgh,'none',INK,1.2))
    p.append(dimh(PX(6.096),PX(0),168,'6096 OVERALL WIDTH',14.5))
    p.append(dimv(925,PY(6.7056),PY(0),'6706 OVERALL DEPTH',14.2))
    p.append(dimv(46,PY(5.1816),PY(6.7056),'1524',12.5))
    for code,xc,zc in [('W1',1.067,6.55),('W2',5.120,6.55),('D1',3.764,6.35),('D2',2.591,.22)]:
        xx,yy=PX(xc),PY(zc)
        p.append(C(xx,yy,17,'#ffffff',INK,1.6)); p.append(T(xx,yy+5,code,12.5,INK,700,'middle'))
    p.append(T(88,1100,'ORTHOGRAPHIC TOP VIEW from the 3D design model. Styling props and ceiling are hidden for clarity; dining furniture, joinery and appliances are shown.',12.5,MUT,500))
    px,py,pw,ph=960,150,594,930
    p.append(R(px,py,pw,ph,'#ffffff',INK,1.2)); p.append(T(px+20,py+36,'DIMENSIONS — mm',20,INK,700,ls=.7))
    rows=[('Overall extent','6096 W × 6706 D'),('Main strip','3048 × 6706'),('Laundry wing','3048 × 1524'),('Ceiling height','3658'),
      ('Worktop / base height','920 / 880 AFF'),('Worktop / base depth','640 / 610'),('North run: corner · sink · DW · fridge','610 · 914 · 610 · 914'),
      ('Sink centre from E wall','1067'),('Sink cut-out','838 × 430'),('Window W1 / W2','1219 × 1768 · sill 1225'),('Window head','2993'),
      ('Laundry door D1','810 × 2040'),('Entrance D2','914 × 2438'),('Cooking bay','762 wide · C/L 5029 from S'),('Peninsula top','2134 × 610 · 920 AFF'),
      ('Oak shelves — top 1700 AFF','z 3124–4588 / 5501–6096 · 400 D'),('Microwave','595 W × 400 D · shelf 1'),('Washer (faces east)','760 W × 600 D'),
      ('Laundry shelves — west wall','250 D · top 1560 / 2020'),('Dining table (loose)','1500 × 860 · top 760')]
    yy=py+68
    for a,b in rows:
        p.append(T(px+20,yy,a,13.0,MUT,500)); p.append(T(px+pw-20,yy,b,12.8,INK,600,'end')); p.append(L(px+20,yy+8,px+pw-20,yy+8,'#d9ddda',.7)); yy+=35
    yy+=8
    p.append(T(px+20,yy+8,'READING NOTE',14,INK,700,ls=.8)); yy+=30
    for n in ['All dimensions are in millimetres and are measured from the same 3D scene as the renders.',
              'Do not scale from this sheet. Verify openings, ceiling, walls and services on site.',
              'W1 sink window · W2 laundry window · D1 shoji door · D2 open cased entrance.']:
        p.append(T(px+20,yy,n,12.2,MUT,500)); yy+=20
    p.append(page_header('KITCHEN 20 × 22 ft — MEASURED PLAN','Top orthographic view from the 3D model  ·  dimensions in mm  ·  do not scale','SHEET 1 OF 3'))
    return f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">'+''.join(p)+'</svg>'

def page2():
    W=1600;H=1130;p=[]
    imgx,imgy,imgw,imgh=60,225,1200,720
    p.append(image(imgx,imgy,imgw,imgh,img64('tech-east.png'))); p.append(R(imgx,imgy,imgw,imgh,'none',INK,1.2))
    zc=3.3528; hw=2.20*1500/900
    def EZx(z): return imgx+imgw*(.5+(zc-z)/(2*hw))
    def EZy(y): return imgy+imgh*(.5-(y-1.85)/4.4)
    p.append(dimh(EZx(0),EZx(6.7056),imgy+imgh+30,'6706 OVERALL LENGTH',15))
    p.append(dimv(38,EZy(3.658),EZy(0),'3658',13.5))
    p.append(T(imgx,190,'A — EAST / COOKTOP WALL ELEVATION',24,INK,700,ls=.7))
    p.append(T(imgx,210,'Actual orthographic elevation from the 3D model · full 22′-0″ wall · mm dimensions',12.5,MUT,500,ls=.3))
    px=1288;py=150;pw=266;ph=930
    p.append(R(px,py,pw,ph,'#ffffff',INK,1.2)); p.append(T(px+16,py+32,'LEVELS AFF',16,INK,700,ls=.7))
    rows=[('Ceiling','3658'),('Hood / shelf top','1700'),('Window head','2993'),('Window sill','1225'),('Worktop','920'),('Base top','880'),('Toe-kick','100'),('FFL','0')]
    yy=py+62
    for a,b in rows: p.append(T(px+16,yy,a,12.2,MUT,500)); p.append(T(px+pw-16,yy,b,12.5,INK,700,'end')); yy+=26
    yy+=12; p.append(T(px+16,yy,'COOKTOP WALL',16,INK,700,ls=.7)); yy+=26
    for n in ['Range z 4648–5410','Hood C/L z 5029','Shelf 1 z 3124–4588','Shelf 2 z 5501–6096','Microwave C/L z 4038','Counter z 3048–6096']:
        p.append(T(px+16,yy,n,11.8,INK,600)); yy+=23
    yy+=12; p.append(T(px+16,yy,'NOTES',15,INK,700,ls=.7)); yy+=24
    for n in ['1. Hood underside and both oak shelves align at 1700 AFF.','2. 24″ microwave (595 W × 400 D) sits on shelf 1.','3. No upper cabinet above fridge.','4. Model views; verify site. Not for construction.']:
        p.append(T(px+16,yy,n,10.6,MUT,500)); yy+=17
    p.append(T(imgx,1020,'East wall elevation taken directly from the 3D scene (ceiling, pendants and near-side dining/island furniture hidden for clarity).',12.5,MUT,500))
    p.append(page_header('KITCHEN 20 × 22 ft — ELEVATION A','East / cooktop wall  ·  orthographic from 3D model  ·  dimensions mm  ·  verify on site','SHEET 2 OF 3'))
    return f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">'+''.join(p)+'</svg>'

def page3():
    W=1600;H=1130;p=[]
    imgx,imgy,imgw,imgh=60,225,1200,640
    p.append(image(imgx,imgy,imgw,imgh,img64('tech-north.png'))); p.append(R(imgx,imgy,imgw,imgh,'none',INK,1.2))
    def NX(x): return imgx+imgw*(.5+(3.048-x)/(2*3.65625))
    def NY(y): return imgy+imgh*(.5-(y-1.85)/3.9)
    for code,xc,yy in [('W1',1.067,2.9),('W2',5.12,2.9),('D1',3.764,1.35)]:
        xx,yy2=NX(xc),NY(yy); p.append(C(xx,yy2,18,'#ffffff',INK,1.8)); p.append(T(xx,yy2+5,code,13,INK,700,'middle'))
    p.append(dimh(NX(6.096),NX(0),imgy+imgh+30,'6096 OVERALL WIDTH',15))
    p.append(dimv(34,NY(3.658),NY(0),'3658',13.5))
    p.append(T(imgx,190,'B — NORTH WALL ELEVATION  (KITCHEN + LAUNDRY WING)',24,INK,700,ls=.6))
    p.append(T(imgx,210,'Actual orthographic elevation from the 3D model · doors and windows tagged · dimensions mm',12.5,MUT,500,ls=.3))
    px=1288;py=150;pw=266;ph=930
    p.append(R(px,py,pw,ph,'#ffffff',INK,1.2)); p.append(T(px+16,py+32,'OPENINGS',16,INK,700,ls=.7))
    rows=[('W1','sink window'),('W2','laundry window'),('D1','laundry door'),('D2','south entrance')]
    yy=py+60
    for a,b in rows: p.append(T(px+16,yy,a,12.5,INK,700)); p.append(T(px+52,yy,b,11.5,MUT,500)); yy+=23
    p.append(T(px+16,yy+8,'SCHEDULE',15,INK,700,ls=.7)); yy+=36
    for n in ['W1 / W2 — 1219 W × 1768 H','sill 1225 · head 2993 · white frame','D1 — 810 × 2040 shoji door','D2 — 914 × 2438 cased opening']:
        p.append(T(px+16,yy,n,11.3,INK,600)); yy+=21
    yy+=16; p.append(T(px+16,yy,'WINDOWS',15,INK,700,ls=.7)); yy+=24
    for n in ['Both windows: white frame, 2 small top','transom panes above 2 tall panes,','dark glass; window sill shelf removed.']:
        p.append(T(px+16,yy,n,10.8,MUT,500)); yy+=17
    yy+=14; p.append(T(px+16,yy,'LEVELS AFF',15,INK,700,ls=.7)); yy+=24
    for n in ['Ceiling 3658','Window head 2993','Sill 1225','Worktop 920','FFL 0']:
        p.append(T(px+16,yy,n,11.5,INK,600)); yy+=20
    yy+=14; p.append(T(px+16,yy,'NOTES',15,INK,700,ls=.7)); yy+=23
    for n in ['No upper cabinet above fridge.','Shoji door D1 is closed in the view.','Model-based drawing; verify on site.']:
        p.append(T(px+16,yy,n,10.2,MUT,500)); yy+=16
    p.append(T(imgx,1020,'North wall elevation taken directly from the 3D scene (range, hood, wall shelves, small appliances and near-side furniture hidden for clarity).',12.5,MUT,500))
    p.append(page_header('KITCHEN 20 × 22 ft — ELEVATION B','North wall  ·  kitchen sink run + laundry wing  ·  orthographic from 3D model  ·  mm','SHEET 3 OF 3'))
    return f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">'+''.join(p)+'</svg>'

html_out=f'''<!doctype html><html><head><meta charset="utf-8"><title>Kitchen 20 × 22 ft — Measured Drawing</title>
<style>@page{{size:420mm 297mm;margin:0}}*{{box-sizing:border-box}}body{{margin:0;background:#fff}} .sheet{{width:1600px;height:1130px;page-break-after:always;background:#fff;overflow:hidden}} .sheet:last-child{{page-break-after:auto}} svg{{display:block;width:100%;height:100%}}</style></head><body>
<div class="sheet">{page1()}</div><div class="sheet">{page2()}</div><div class="sheet">{page3()}</div></body></html>'''
OUT.write_text(html_out,encoding='utf-8')
print('Wrote',OUT,len(html_out))
