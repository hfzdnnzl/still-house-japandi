from pathlib import Path
import re
root=Path.cwd(); old=(root/'source/kitchen-scene.js').read_text(); tail=(root/'source/kitchen-20x22-tail.js').read_text()

def extract_func(src,name):
    m=re.search(r'(?m)^(?:export )?function '+re.escape(name)+r'\(',src)
    if not m: raise ValueError(name)
    p=src.index('(',m.start()); pd=0; q=p
    while q<len(src):
        if src[q]=='(': pd+=1
        elif src[q]==')':
            pd-=1
            if pd==0: break
        q+=1
    i=src.index('{',q); depth=0; j=i; mode=None
    while j<len(src):
        c=src[j]; n=src[j+1] if j+1<len(src) else ''
        if mode:
            if mode=='//' and c=='\n': mode=None
            elif mode=='/*' and c=='*' and n=='/': mode=None; j+=1
            elif mode in ('"',"'",'`'):
                if c=='\\': j+=1
                elif c==mode: mode=None
        else:
            if c=='/' and n=='/': mode='//'; j+=1
            elif c=='/' and n=='*': mode='/*'; j+=1
            elif c in ('"',"'",'`'): mode=c
            elif c=='{': depth+=1
            elif c=='}':
                depth-=1
                if depth==0: break
        j+=1
    return src[m.start():j+1]

imports='\n'.join(old.splitlines()[:6])+'\n'
# Old helper block: RNG through the shaker fronts, stopping before View/camera helpers.
hstart=old.index('// ---------- deterministic RNG ----------')
hend=old.index('// -----------------------------------------------------------------------------\n// View / camera helpers')
helper_block=old[hstart:hend]
# Some referenced home decor helpers use these names; keep applyView and selected helpers.
apply_view=extract_func(old,'applyView')
selected=['makeTemperatureScreen','makeBowl','makePlatter','makePlateStack','makeGlassJar','makeOilBottle','makeHerbPot','makeEucalyptusVase','makeKnife','makeSpoon','makeUtensilCrock','makeCounterStool']
helper_extra='\n\n'.join(extract_func(old,n) for n in selected)

constants=r'''
// -----------------------------------------------------------------------------
// KITCHEN 20 × 22 FT — DAPUR VIEW 2 · L-SHAPED JAPANDI KITCHEN
// 20 ft overall width × 22 ft overall depth: 10×22 main strip + 10×5 laundry wing; 270 sq ft; 12 ft ceiling. 7'-0" sink run,
// cooktop run along the right wall, 7'-0" x 2'-0" island closing the U,
// 3'-0" entry aisle on the left, 170 sq ft, 12'-0" ceiling.
// X: 0 = cooktop/right wall, W = entry/left wall.  Z: 0 = south/entry wall,
// L = north/window wall.  Y is up.  Units: metres.
// -----------------------------------------------------------------------------
const FT = 0.3048;
const IN = 0.0254;

export const DIM = {
  W: 10 * FT,
  L: 22 * FT,
  H: 12 * FT,
  WALL_T: 0.14,
  CAB_D: 24 * IN,
  CTOP_D: 25.2 * IN,
  CTOP_Y: 0.92,
  CTOP_TH: 0.04,
  BASE_TOP: 0.88,
  TOE: 0.10,
  TOP_W: 7 * FT,
  NOOK_X0: 7 * FT,
  NOOK_X1: 10 * FT,
  RUN_LOW_Z: 5 * FT,
  FRIDGE_Z0: 10 * FT,
  FRIDGE_Z1: 13 * FT,
  FRIDGE_ZC: 11.5 * FT,
  RANGE_Z0: 22 * FT - (2 * FT + 27 * IN + 30 * IN),
  RANGE_W: 30 * IN,
  ISLAND_X0: 0,
  ISLAND_X1: 7 * FT,
  ISLAND_Z0: 8 * FT,
  ISLAND_Z1: 10 * FT,
  ISLAND_BASE_Z0: 9 * FT,
  ISLAND_BASE_Z1: 10 * FT,
  ISLAND_TOP_D: 2 * FT,
  SINK_X: 3.5 * FT,
  SINK_HOLE_HALF: 33 * IN / 2,
  SINK_HOLE_Z0: 0,
  SINK_HOLE_Z1: 0,
  WIN_X0: 3.5 * FT - 2 * FT,
  WIN_X1: 3.5 * FT + 2 * FT,
  WIN_Y0: 0.92 + 1 * FT,
  WIN_Y1: 0.92 + 1 * FT + 5.8 * FT,
  DOOR_X0: 3.359,
  DOOR_X1: 4.169,
  WING_X0: 10 * FT,
  WING_X1: 20 * FT,
  WING_Z0: 17 * FT,
  ENTRY_X0: 7 * FT,
  ENTRY_X1: 10 * FT,
  ENTRY_H: 8 * FT,
  FRIDGE_X0: 7 * FT,
  FRIDGE_X1: 10 * FT,
  DOOR_H: 2.040,
  UPPER_BOTTOM: 1.48,
  UPPER_TOP: 2.50,
  UPPER_D: 0.34,
  NICHE_Y0: 0.92,
  NICHE_Y1: 1.50,
  MICRO_Y0: 1.50,
  MICRO_Y1: 1.96,
  NOOK_TOP: 12 * FT - 0.075,
};
DIM.BACK_FRONT_Z = DIM.L - DIM.CAB_D;
DIM.TOP_CTOP_FRONT_Z = DIM.L - DIM.CTOP_D;
DIM.RANGE_Z1 = DIM.RANGE_Z0 + DIM.RANGE_W;
DIM.RANGE_ZC = (DIM.RANGE_Z0 + DIM.RANGE_Z1) / 2;
DIM.SINK_HOLE_Z0 = DIM.L - DIM.CTOP_D + 0.085;
DIM.SINK_HOLE_Z1 = DIM.SINK_HOLE_Z0 + 0.43;
DIM.ISLAND_CX = (DIM.ISLAND_X0 + DIM.ISLAND_X1) / 2;
DIM.ISLAND_CZ = (DIM.ISLAND_Z0 + DIM.ISLAND_Z1) / 2;

export const COLORS = {
  plaster: 0xe2d8c9,
  ceiling: 0xeee7dc,
  oak: 0xc39b6d,
  oakLight: 0xd3b68f,
  oakDark: 0x72563a,
  cream: 0xe8e0d2,
  bronze: 0x3b322a,
  black: 0x1f211f,
  stone: 0xd7cfc0,
  paper: 0xf4ead8,
  sage: 0x7b8a70,
  sageDeep: 0x64735b,
  iron: 0x171817,
  charcoal: 0x242322,
};

'''
new='\n'.join([imports,constants,helper_block,'\n',apply_view,'\n',helper_extra,'\n',tail,'\n'])
out=root/'source/kitchen-scene-20x22.js'; out.write_text(new)
print('wrote',out.relative_to(root),len(new),'chars',len(new.splitlines()),'lines')
