"""Standalone A preview. Drawing coordinates are screen-space pixels."""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops, ImageFilter

ASSETS = Path(__file__).resolve().parents[1] / "assets"
W,H=432,286
PAPER='#F8F6F0'
INK='#57554E'
LINE='#938F83'
STEEL='#B6B2A7'
EDGE='#D3CEC1'
LID='#F3EFE4'
FACE='#E5E0D3'
SCREEN='#64635B'
LAMP='#D0CBA4'
RUST='#AB7056'
def smooth(t):
    t=max(0,min(1,t));return t*t*(3-2*t)
def clamp(t):return max(0,min(1,t))
def pix(pts):return [(round(x),round(y)) for x,y in pts]
def poly(d,pts,c,outline=None):
    p=pix(pts);d.polygon(p,fill=c)
    if outline:d.line(p+[p[0]],fill=outline,width=1)
def line(d,pts,c,w=1):d.line(pix(pts),fill=c,width=w)
def block(d,x,y,w,h,depth,front=FACE,top=LID,side=STEEL):
    # Front plane, oblique right face and chamfered cap.
    dx,dy=depth,-round(depth*.73)
    poly(d,[(x,y),(x+dx,y+dy),(x+w+dx,y+dy),(x+w,y)],top,INK)
    poly(d,[(x+w,y),(x+w+dx,y+dy),(x+w+dx,y+h+dy),(x+w,y+h)],side,INK)
    poly(d,[(x,y),(x+w,y),(x+w,y+h-2),(x+w-2,y+h),(x+2,y+h),(x,y+h-2)],front,INK)
    if w>10:line(d,[(x+2,y+1),(x+w-2,y+1)],'#FAF7ED')

path=[]
def segment(a,b):
    n=max(1,round(math.dist(a,b)))
    path.extend((a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n))
def arc(cx,cy,r,a,b):
    n=round(abs(a-b)*r)
    for i in range(n):
        t=a+(b-a)*i/n;path.append((cx+r*math.cos(t),cy+r*math.sin(t)))
segment((333,78),(107,78))
arc(107,96,18,-math.pi/2,-math.pi)
segment((89,96),(89,132))
arc(107,132,18,math.pi,math.pi/2)
segment((107,150),(314,150))
arc(314,168,18,-math.pi/2,0)
segment((332,168),(332,204))
arc(314,204,18,0,math.pi/2)
segment((314,222),(115,222))
path.append((115,222))
end=len(path)-1
def point(i):return path[max(0,min(end,round(i)))]
def tangent(i):
    x,y=point(i-2);a,b=point(i+2);m=math.hypot(a-x,b-y)
    return (a-x)/m,(b-y)/m
def ribbon(width,drop):
    left=[];right=[]
    for i in [*range(0,end,2),end]:
        x,y=point(i);dx,dy=tangent(i)
        left.append((x-width*dy,y+drop+width*.80*dx))
        right.append((x+width*dy,y+drop-width*.80*dx))
    return left+right[::-1]
def split_deck(d, angle):
    # Use the terminal cross section of the belt for both moving leaves.
    joint,cy=point(end)
    rear,front=round(cy-11*.80),round(cy+11*.80)
    panel=24
    hinges=((joint-2*panel,1),(joint,-1))
    for hinge,sign in hinges:
        tip=hinge+sign*panel*math.cos(angle)
        drop=panel*math.sin(angle)
        top=[(hinge,rear),(tip,rear+drop),(tip,front+drop),(hinge,front)]
        poly(d,[(hinge,front),(tip,front+drop),(tip,front+drop+9),(hinge,front+9)],STEEL,INK)
        poly(d,[(hinge,front),(tip,front+drop),(tip,front+drop+5),(hinge,front+5)],EDGE,INK)
        poly(d,top,LID if angle<.45 else FACE,INK)
        for u in (.34,.70):
            xx=hinge+sign*panel*math.cos(angle)*u
            yy=drop*u
            line(d,[(xx,rear+2+yy),(xx,front-2+yy)],'#C4C0B4')
        d.ellipse((hinge-1,front+4,hinge+1,front+6),fill=RIM_COLOR)
    if angle<.01:
        # The rail and belt use the exact same front edge through the joint.
        line(d,[(joint-2*panel,front+5),(joint+5,front+5)],LINE)

RIM_COLOR='#817E73'

def trackbed(d,seconds):
    for x,y in [(131,78),(277,78),(89,117),(143,150),(259,150),(332,182),(166,222),(286,222)]:
        block(d,x-4,y+5,7,20,4,'#B5B1A6','#D4D0C4','#9D998D')
    for width,drop,col in [(11,9,STEEL),(11,5,EDGE),(11,0,LID)]:
        poly(d,ribbon(width,drop),col,INK)
    # Traveling ribs and inlaid chevrons roll along the centerline, including the bends.
    # Ten full tread patterns per 13 seconds makes the loop phase continuous.
    progress=location(seconds/1.23)+23*smooth((seconds-8.52*1.23)/.53)
    phase=progress+((-(end+23))%60)*smooth((seconds-12.25)/.70)
    for n in range(-3,end//20+1):
        i=round(n*20+phase%60)
        if not 2<=i<=end-2:continue
        x,y=point(i);dx,dy=tangent(i)
        def local(f,v):return (x+dx*f-dy*v,y+dy*f+dx*v*.8)
        line(d,[local(0,-9),local(0,9)],'#ABA89B')
        line(d,[local(-1,-9),local(-1,9)],'#F8F6EE')
        if n%3==0:
            line(d,[local(3,-4),local(7,0),local(3,4)],'#AAA798',2)

def step(t,a,b):return smooth((t-a)/(b-a))
def link(d,a,b,w):
    line(d,[a,b],INK,w+2);line(d,[a,b],FACE,w)
    for x,y in (a,b):
        x,y=round(x),round(y)
        d.ellipse((x-4,y-4,x+4,y+4),fill=STEEL,outline=INK)
        d.rectangle((x-1,y-1,x+1,y+1),fill=RUST)

def press(d,t):
    x,y=236,78
    # Floor-mounted rear pedestal and cantilever over the belt.
    block(d,x-34,y-17,19,6,6,STEEL)
    block(d,x-30,y-50,12,35,6)
    poly(d,[(x-29,y-50),(x-18,y-55),(x+12,y-40),(x+12,y-29),(x+2,y-28),(x-24,y-41)],FACE,INK)
    block(d,x-10,y-40,23,12,5)
    block(d,x-4,y-46,10,5,4,RUST)
    dip=step(t,1.76,2.12)-step(t,2.21,2.56)
    h=round(19*dip)
    block(d,x-3,y-28,7,5+h,3,STEEL)
    block(d,x-8,y-23+h,17,4,4,LINE,EDGE,STEEL)

def insert(d,x,y):
    block(d,round(x)-5,round(y)-3,10,4,3,'#AD5F40','#DB9C73','#814D3A')

def arm(d,t):
    x,y=169,150
    block(d,x-41,y-19,17,5,5,STEEL)
    block(d,x-53,y-19,17,6,6,STEEL)
    block(d,x-49,y-31,11,12,4)
    lift=step(t,3.88,4.16);reach=step(t,4.10,4.53)
    down=step(t,4.50,4.81);up=step(t,4.88,5.30);back=step(t,5.30,5.95)
    px=x-33+33*reach*(1-back)
    py=y-22-11*lift+30*down-19*up
    base=(x-43,y-30);wrist=(px,py-12)
    dx,dy=wrist[0]-base[0],wrist[1]-base[1]
    dist=math.hypot(dx,dy)
    along=(dist*dist+29**2-24**2)/(2*dist)
    perp=math.sqrt(max(0,29**2-along**2))
    # Same elbow branch throughout to avoid flips above the workpiece.
    elbow=(base[0]+(along*dx+perp*dy)/dist,base[1]+(along*dy-perp*dx)/dist)
    link(d,base,elbow,7);link(d,elbow,wrist,6)
    if t<4.84 or t>=5.95:insert(d,px,py)
    if 5.65<t<5.95:insert(d,x-33,y-22)
    gap=6+round(3*(step(t,4.81,4.92)-step(t,5.77,5.95)))
    block(d,round(px)-7,round(py)-11,14,4,3,STEEL)
    for sign in (-1,1):
        line(d,[(px+sign*5,py-8),(px+sign*gap,py-5),(px+sign*gap,py),(px+sign*(gap-2),py)],INK,2)

def sealer(d,t):
    x,y=249,222
    # Both feet outside the two fixed rails. Only tools enter the product lane.
    block(d,x+11,y-23,11,6,6,STEEL)
    block(d,x+14,y-47,6,26,5)
    block(d,x-23,y+16,11,5,4,STEEL)
    block(d,x-20,y-29,5,46,4)
    poly(d,[(x-20,y-29),(x+13,y-50),(x+24,y-50),(x-9,y-29)],LID,INK)
    block(d,x-20,y-29,12,6,3)
    close=step(t,6.94,7.28)-step(t,7.42,7.65)
    for sign in (-1,1):
        link(d,(x+sign*15,y-26),(x+sign*(12-9*close),y-18+7*close),3)
    cx,cy=x+5,y-39
    d.ellipse((cx-7,cy-7,cx+7,cy+7),fill='#D7BA88',outline=INK)
    d.ellipse((cx-2,cy-2,cx+2,cy+2),fill=INK)
    tape=step(t,7.22,7.40)-step(t,7.70,7.90)
    h=round(y-20+10*tape)
    line(d,[(cx+6,cy+3),(x+7,y-23),(x+1,h)],'#BB9366',3)
    d.ellipse((x-2,h-2,x+3,h+2),fill=STEEL,outline=INK)

def package(im,x,y,t):
    d=ImageDraw.Draw(im)
    formed=step(t,1.85,2.12)
    ext=8*math.cos(formed*math.pi/2);h=8*math.sin(formed*math.pi/2)
    def face(points,color):
        poly(d,[(x+u+.39*v,y-.57*v-z) for u,v,z in points],color,'#816D58')
    face([(-9,0,0),(9,0,0),(9,13,0),(-9,13,0)],'#CFAD82')
    for edge,sign in ((13,1),(0,-1)):
        face([(-9,edge,0),(9,edge,0),(9,edge+sign*ext,h),(-9,edge+sign*ext,h)],'#CDA980')
    for side in (-1,1):
        u=9*side
        face([(u,0,0),(u,13,0),(u+side*ext,13,h),(u+side*ext,0,h)],'#BA956C')
    if t>=4.84:insert(d,x,y-3)
    tilt=formed*math.radians(65)+step(t,6.95,7.30)*math.radians(115)
    for side in (-1,1):
        u=side*(9+ext);flap=u+side*9*math.cos(tilt)
        z=h+9*math.sin(tilt)
        face([(u,0,h),(u,13,h),(flap,13,z),(flap,0,z)],'#E4C59A' if side<0 else '#DCB88B')
    tape=step(t,7.3,7.65)
    if tape:face([(-1.4,0,h),(1.4,0,h),(1.4,13*tape,h),(-1.4,13*tape,h)],'#AD8054')



def near(x,y):return min(range(end+1), key=lambda i:math.dist(path[i],(x,y)))
nodes=[near(236,78),near(169,150),near(249,222)]
stops=[(0,.78),(nodes[0],1.76),(nodes[0],2.56),(nodes[1],4.40),(nodes[1],5.13),
       (nodes[2],6.91),(nodes[2],7.60),(end,8.52)]
def location(t):
    for (a,t0),(b,t1) in zip(stops,stops[1:]):
        if t<=t1:
            f=clamp((t-t0)/(t1-t0))
            return a+(b-a)*(.45*f+.55*smooth(f))
    return end

def render(seconds):
    t=seconds/1.23
    im=Image.new('RGB',(W,H),PAPER)
    shadows=Image.new('L',(W,H));s=ImageDraw.Draw(shadows)
    for x,y in [(145,92),(269,92),(155,170),(283,169),(159,242),(280,243)]:
        s.ellipse((x-43,y-2,x+45,y+4),fill=46)
    im.paste('#AAA498',(0,0,W,H),shadows.filter(ImageFilter.GaussianBlur(3)))
    d=ImageDraw.Draw(im)
    trackbed(d,seconds)
    opening=smooth((seconds-11.22)/.62)-smooth((seconds-12.20)/.58)
    split_deck(d,opening*math.radians(83))
    if t<.18 or seconds>=12.54:
        press(d,t);arm(d,t);sealer(d,t)
        return im
    x,y=point(location(t))
    if t<.78:
        u=clamp((t-.18)/.60); y-=102*(1-u*u)
    elif t>=8.52:
        u=smooth((seconds-8.52*1.23)/.53)
        x-=23*u
        fall=clamp((seconds-11.59)/.94)
        y+=96*fall*fall
    if .54<t and seconds<11.22:
        d.ellipse((round(x)-7,222-2 if t>=8.52 else round(point(location(t))[1])-2,
                   round(x)+8,222+2 if t>=8.52 else round(point(location(t))[1])+2),fill='#C6C0B3')
    parcel=Image.new('RGBA',im.size);package(parcel,x,y,t)
    im.paste(parcel,mask=parcel.getchannel('A'))
    press(d,t);arm(d,t);sealer(d,t)
    return im

if __name__ == "__main__":
    frames = []
    paper = Image.new("RGB", (W, H), PAPER)
    for index in range(260):
        rgb = render(index / 20)
        alpha = ImageChops.difference(rgb, paper).convert("L").point(lambda value: 255 if value else 0)
        rgb.putalpha(alpha)
        frames.append(rgb)
    frames[115].save(ASSETS / "factory-still.webp", lossless=True)
    frames[0].save(ASSETS / "factory-loop.webp", save_all=True, append_images=frames[1:],
                   duration=50, loop=0, lossless=True, method=4)
