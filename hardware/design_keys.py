"""Build the Atlas low-voltage passive key board with footprints from KiCad 10."""
import heapq
import json
import math
from pathlib import Path

import pcbnew as p

ROOT = Path(__file__).resolve().parents[1]
CFG = json.loads((ROOT / "r4-parts.js").read_text().split("export const atlasParts = ",1)[1].strip().removesuffix(";"))["keys"]
LIB = Path("/usr/share/kicad/footprints")
GRID = .2
NET_NAMES = ["TERRA","SHUTTER","RIGHT","DOWN","UP","LEFT","GND"]
ORIGIN = (100,80)


def point(x,y):
    return p.VECTOR2I(p.FromMM(x),p.FromMM(y))


def xy(item):
    q=item.GetPosition()
    return p.ToMM(q.x),p.ToMM(q.y)


def add_segment(board, start, end, net, layer):
    if start==end: return
    item=p.PCB_TRACK(board)
    item.SetStart(point(*start))
    item.SetEnd(point(*end))
    item.SetWidth(p.FromMM(.25))
    item.SetLayer(layer)
    item.SetNet(net)
    board.Add(item)


def add_via(board, current, net):
    item=p.PCB_VIA(board)
    item.SetPosition(point(*current))
    item.SetWidth(p.FromMM(.65))
    item.SetDrill(p.FromMM(.3))
    item.SetViaType(p.VIATYPE_THROUGH)
    item.SetLayerPair(p.F_Cu,p.B_Cu)
    item.SetNet(net)
    board.Add(item)


def draw_edge(board,start,end):
    item=p.PCB_SHAPE(board)
    item.SetShape(p.SHAPE_T_SEGMENT)
    item.SetStart(point(*start))
    item.SetEnd(point(*end))
    item.SetWidth(p.FromMM(.05))
    item.SetLayer(p.Edge_Cuts)
    board.Add(item)


def footprint(board,category,name,ref,position,mirror=False):
    item=p.FootprintLoad(str(LIB/(category+".pretty")),name)
    item.SetFPID(p.LIB_ID(category,name))
    item.SetReference(ref)
    item.SetPosition(point(*position))
    board.Add(item)
    if mirror: item.Flip(item.GetPosition(),p.FLIP_DIRECTION_LEFT_RIGHT)
    item.Reference().SetVisible(False)
    item.Value().SetVisible(False)
    return {pad.GetNumber():pad for pad in item.Pads() if pad.GetNumber()}


def grid(point_mm):
    return tuple(round(q / GRID) for q in point_mm)


def mm(point_grid):
    return tuple(round(v*GRID,2) for v in point_grid)


def rectangle(centre,w,h):
    x,y=centre
    return {(i,j) for i in range(math.floor((x-w/2)/GRID),math.ceil((x+w/2)/GRID)+1)
        for j in range(math.floor((y-h/2)/GRID),math.ceil((y+h/2)/GRID)+1)}


def astar(start,end,blocked):
    source,target=grid(start),grid(end)
    def distance(pair):
        return abs(pair[0]-target[0])+abs(pair[1]-target[1])
    queue=[(distance(source),0,source)]
    best={source:0}
    previous={}
    board_x,board_y=ORIGIN
    while queue:
        _,cost,current=heapq.heappop(queue)
        if cost!=best[current]:continue
        if current==target:
            path=[current]
            while current!=source:
                current=previous[current]
                path.append(current)
            return path[::-1]
        for dx,dy in [(1,0),(-1,0),(0,1),(0,-1)]:
            child=(current[0]+dx,current[1]+dy)
            x,y=mm(child)
            if abs(x-board_x)>31.8 or abs(y-board_y)>17.3 or child in blocked:continue
            if cost+1>=best.get(child,float('inf')):continue
            previous[child]=current
            best[child]=cost+1
            heapq.heappush(queue,(cost+1+distance(child),cost+1,child))
    raise RuntimeError(f"No route {start} to {end}")


def simplify(path):
    return [path[0],*[b for a,b,c in zip(path,path[1:],path[2:])
        if (a[0]==b[0])!=(b[0]==c[0])],path[-1]]


def make():
    board=p.BOARD()
    settings=board.GetDesignSettings()
    settings.SetBoardThickness(p.FromMM(1))
    nets={}
    for name in NET_NAMES:
        net=p.NETINFO_ITEM(board,name)
        board.Add(net)
        nets[name]=net
    ox,oy=ORIGIN
    w,h,_=CFG["size"]
    corners=[(ox-w/2,oy-h/2),(ox+w/2,oy-h/2),(ox+w/2,oy+h/2),(ox-w/2,oy+h/2)]
    for a,b in zip(corners,corners[1:]+corners[:1]): draw_edge(board,a,b)

    holes=[]
    for i,(x,y) in enumerate(CFG["mounts"],1):
        pos=(ox+x,oy-y)
        footprint(board,"MountingHole","MountingHole_2.2mm_M2",f"H{i}",pos)
        holes.append(pos)
    cx,cy=CFG["connector"]
    j=footprint(board,"Connector_JST","JST_SH_BM07B-SRSS-TB_1x07-1MP_P1.00mm_Vertical",
        "J1",(ox+cx,oy-cy),True)

    keepout={name:set() for name in NET_NAMES}
    sources={}
    for i,name in enumerate(NET_NAMES,1):
        pad=j[str(i)]
        pad.SetNet(nets[name])
        if name!="GND":
            x,y=xy(pad)
            via=mm(grid((x,y+1.65)))
            add_via(board,via,nets[name])
            add_segment(board,(x,y),via,nets[name],p.B_Cu)
            exit_point = (via[0], 91.0)
            add_segment(board,via,exit_point,nets[name],p.F_Cu)
            sources[name]=exit_point
            keepout[name]|=rectangle(via,1.05,1.05)
            keepout[name]|=rectangle((via[0],(via[1]+exit_point[1]-.9)/2),.62,via[1]-exit_point[1]+.9)

    targets={}
    for i,(name,x,y) in enumerate(CFG["switches"],1):
        switch=footprint(board,"Button_Switch_SMD","SW_SPST_B3U-1000P",f"SW{i}",(ox+x,oy-y))
        ground,signal=switch["1"],switch["2"]
        ground.SetNet(nets["GND"])
        signal.SetNet(nets[name])
        targets[name]=xy(signal)
        keepout[name]|=rectangle(xy(signal),1.72,2.52)
        gx,gy=xy(ground)
        via=mm(grid((gx,gy+1.8)))
        add_via(board,via,nets["GND"])
        add_segment(board,(gx,gy),via,nets["GND"],p.F_Cu)
        keepout["GND"]|=rectangle((gx,gy+.78),1.8,4.32)

    keepout["GND"]|=set().union(*(rectangle(pos,3.25,3.25) for pos in holes))
    crossings=set()
    for name in reversed(NET_NAMES[:-1]):
        blocked=crossings|set().union(*(cells for other,cells in keepout.items() if other!=name))
        path=astar(sources[name],targets[name],blocked)
        route=[sources[name],*map(mm,simplify(path)),targets[name]]
        for a,b in zip(route,route[1:]): add_segment(board,a,b,nets[name],p.F_Cu)
        for x,y in path:
            for dx in range(-2,3):
                for dy in range(-2,3): crossings.add((x+dx,y+dy))

    zone=p.ZONE(board)
    zone.SetLayer(p.B_Cu)
    zone.SetNet(nets["GND"])
    zone.SetLocalClearance(p.FromMM(.24))
    zone.SetPadConnection(p.ZONE_CONNECTION_FULL)
    zone.SetMinThickness(p.FromMM(.25))
    outline=zone.Outline()
    outline.NewOutline()
    for x,y in [(ox-32,oy-17.5),(ox+32,oy-17.5),(ox+32,oy+17.5),(ox-32,oy+17.5)]:
        outline.Append(p.FromMM(x),p.FromMM(y))
    board.Add(zone)
    board.BuildConnectivity()
    p.ZONE_FILLER(board).Fill(board.Zones())
    p.SaveBoard(str(ROOT/"hardware/atlas-r4-keys.kicad_pcb"),board)
    def local(v):
        return [round(p.ToMM(v.x)-ox,4),round(oy-p.ToMM(v.y),4)]
    tracks, vias=[], []
    for t in board.GetTracks():
        if isinstance(t,p.PCB_VIA):
            vias.append(local(t.GetPosition()))
        else:
            side=1 if t.GetLayer()==p.F_Cu else -1
            tracks.append([side,*local(t.GetStart()),*local(t.GetEnd())])
    (ROOT/"keys-layout.js").write_text("// Generated from the R4 KiCad key board.\n"
        + "export const keysLayout = "+json.dumps(dict(tracks=tracks,vias=vias),separators=(",",":"))+";\n")


if __name__=="__main__":
    make()
