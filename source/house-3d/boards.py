"""Publish the captured views as two readable Japandi presentation boards."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / 'work' / 'house-3d-views'
OUT = ROOT / 'deliverables'
PAPER = '#f3eee4'
INK = '#342f28'
QUIET = '#685d50'
ACCENT = '#815e45'
HAIR = '#d5cabb'
FONT_ROOT = Path('/System/Library/Fonts')


def font(size, serif=False):
    names = ('Baskerville.ttc', 'Supplemental/Georgia.ttf') if serif else ('Avenir Next.ttc', 'Supplemental/Arial.ttf')
    for n in names:
        if (FONT_ROOT / n).exists():
            return ImageFont.truetype(str(FONT_ROOT / n), size)
    return ImageFont.load_default(size=size)


def text(draw, xy, label, size, fill=INK, serif=False, anchor=None):
    draw.text(xy, label, font=font(size, serif), fill=fill, anchor=anchor)


def image(id):
    with Image.open(RAW / f'{id}.png') as loaded:
        return loaded.convert('RGB')


def rule(draw, x1, x2, y):
    draw.line((x1,y,x2,y), fill=HAIR, width=2)


def make_hero():
    W,H=2496,1778
    board=Image.new('RGB',(W,H),PAPER)
    d=ImageDraw.Draw(board)
    text(d,(86,53),'RESIDENTIAL INTERIORS  /  JAPANDI',25,ACCENT)
    text(d,(78,101),'Still House',114,serif=True)
    text(d,(W-86,81),'WHOLE-HOUSE CUTAWAY',26,QUIET,anchor='ra')
    text(d,(W-86,128),'REV C   /   91.1 m² CLEAR FLOOR AREA',23,QUIET,anchor='ra')
    rule(d,86,W-86,226)
    pane=(84,255,1798,1603)
    sample=image('overview')
    board.paste(ImageOps.fit(sample,(pane[2]-pane[0],pane[3]-pane[1]),method=Image.Resampling.LANCZOS),pane[:2])
    x=1851
    text(d,(x,333),'The material palette',50,serif=True)
    for i,(chip,label,detail) in enumerate([
        ('#b39976','01   Warm oak','Flooring, joinery and low furniture'),
        ('#ded3c0','02   Linen & soft plaster','Textiles and quiet wall finishes'),
        ('#a79b8b','03   Warm stone','Baths, utility and worktops'),
        ('#797b64','04   Olive & clay','Small accents across the rooms'),
    ]):
        y=444+i*155
        d.rounded_rectangle((x,y,x+76,y+60),radius=8,fill=chip,outline=HAIR,width=2)
        text(d,(x+97,y-6),label,29)
        text(d,(x+97,y+32),detail,22,QUIET)
        rule(d,x,W-86,y+99)
    text(d,(x,1135),'6.85 × 14.95 m',62,serif=True)
    text(d,(x,1214),'EXTERIOR FOOTPRINT',23,QUIET)
    text(d,(x,1281),'3.20 m clear per side',40,serif=True)
    text(d,(x,1341),'810 mm door openings',31,QUIET)
    rule(d,86,W-86,1643)
    text(d,(86,1679),'DESIGN CONCEPT  /  BASED ON FLOOR PLAN REV C',22,QUIET)
    text(d,(W-86,1679),'01   ·   WHOLE HOUSE',22,QUIET,anchor='ra')
    board.save(OUT / 'House_Japandi_Overview.jpg',quality=94,subsampling=0,optimize=True)


def make_gallery():
    rooms=[('kitchen','Kitchen & dining','Oak joinery  /  stone worktops  /  dining booth'),
           ('living','Living room','Low seating  /  linen and natural weave'),
           ('nw','Bedroom NW','Slatted oak  /  olive bedding  /  writing desk'),
           ('west','Bedroom W','Open timber headboard  /  clay accents'),
           ('se','Bedroom SE','Upholstered bed  /  vanity  /  ensuite access'),
           ('northBath','Bath N','Floating oak vanity  /  glazed shower'),
           ('southBath','Bath S','Warm stone  /  brass fittings  /  open shower entry'),
           ('utility','Entry & utility','Folding counter  /  laundry and shoe storage')]
    W,H=2160,3729
    board=Image.new('RGB',(W,H),PAPER); d=ImageDraw.Draw(board)
    text(d,(73,44),'STILL HOUSE   /   DESIGN CONCEPT   /   REV C',24,ACCENT)
    text(d,(68,89),'Room by room',90,serif=True)
    text(d,(W-73,134),'A JAPANDI INTERIOR STUDY',24,QUIET,anchor='ra')
    rule(d,73,W-73,200)
    for i,(id,label,detail) in enumerate(rooms):
        x=73+(i%2)*1031; y=230+(i//2)*845; w,h=983,715
        board.paste(ImageOps.fit(image(id),(w,h),method=Image.Resampling.LANCZOS),(x,y))
        text(d,(x,y+h+16),f'{i+1:02d}',24,ACCENT)
        text(d,(x+59,y+h+6),label,48,serif=True)
        text(d,(x+60,y+h+71),detail,22,QUIET)
    rule(d,73,W-73,3618)
    text(d,(73,3651),'FINISHES AND FURNISHINGS ARE ILLUSTRATIVE; VERIFY TRADE REQUIREMENTS ON SITE.',21,QUIET)
    text(d,(W-73,3651),'02   ·   INTERIORS',22,QUIET,anchor='ra')
    board.save(OUT / 'House_Japandi_Rooms.jpg',quality=92,subsampling=0,optimize=True)


make_hero()
make_gallery()
print('Published the whole-house and room-by-room presentation boards')
