"""Build native latch schematic and routed 20 x 17 mm proof board from one pin map."""
import argparse
import json
from pathlib import Path
import uuid

root = Path(__file__).resolve().parent
parts = json.loads((root / "latch.json").read_text())["components"]
names = ["VIN", "PB", "ONT", "GND", "INT", "EN", "PDT", "KILL"]
namespace = uuid.UUID("5c13217a-c5a3-45a2-8cc1-b5e4a4996021")

def uid(key):
    return str(uuid.uuid5(namespace, key))

def quote(x):
    return json.dumps(x, ensure_ascii=False)

def schematic(folder):
    symbols, instances = [], []
    for i,(ref,(value,footprint,_,pins)) in enumerate(parts.items()):
        x,y=22.86+53.34*(i%4),38.1+38.1*(i//4)
        kind = "Latch_" + ref
        form = []
        def prop(name, text, xy, hidden=False):
            hide=" (hide yes)" if hidden else ""
            return f'(property "{name}" {quote(text)} (at {xy[0]:.2f} {xy[1]:.2f} 0) (effects (font (size 1 1)){hide}))'
        for n,(pin,net) in enumerate(pins.items()):
            dy=(len(pins)-1)*1.27-n*2.54
            label=names[n] if ref=="U1" else pin
            pin_type="open_collector" if ref=="U1" and pin in ("5","6") else "passive"
            form.append(f'(pin {pin_type} line (at 12.7 {dy:.2f} 180) (length 2.54) (name "{label}" (effects (font (size 1 1)))) (number "{pin}" (effects (font (size 1 1)))))')
            point=f'(at {x+12.7:.2f} {y-dy:.2f}'
            if net:
                instances.append(f'(label "{net}" {point} 0) (effects (font (size 1 1)) (justify left bottom)) (uuid "{uid(ref+pin+"net")}"))')
            else:
                instances.append(f'(no_connect {point}) (uuid "{uid(ref+pin+"nc")}"))')
        bounds=1.5+len(pins)*1.27
        extent=f'(rectangle (start -10.16 {bounds:.2f}) (end 10.16 {-bounds:.2f}) (stroke (width .254) (type default)) (fill (type background)))'
        header=(prop("Reference",ref,(0,bounds+4))+prop("Value",value,(0,bounds+2))+
                prop("Footprint",footprint,(0,0),True))
        symbols.append(f'(symbol "{kind}" (pin_names (offset 0.5)) (in_bom yes) (on_board yes) {header} (symbol "{kind}_0_1" {extent}) (symbol "{kind}_1_1" {" ".join(form)}))')
        instance_props=(prop("Reference",ref,(x,y-bounds-4))+prop("Value",value,(x,y-bounds-2))+
                        prop("Footprint",footprint,(x,y),True))
        pin_ids=" ".join(f'(pin "{pin}" (uuid "{uid(ref+pin)}"))' for pin in pins)
        instances.append(f'(symbol (lib_id "AtlasLatch:{kind}") (at {x:.2f} {y:.2f} 0) (unit 1) (in_bom yes) (on_board yes) (dnp no) (uuid "{uid(ref)}") {instance_props} {pin_ids} (instances (project "atlas_m21_latch" (path "/{uid("root")}" (reference "{ref}") (unit 1)))))')

    (folder/"atlas_m21_latch.kicad_sch").write_text(f'(kicad_sch (version 20250114) (generator "eeschema") (uuid "{uid("root")}") (paper "A4") (lib_symbols\n' +
        "\n".join(s.replace('(symbol "Latch_', '(symbol "AtlasLatch:Latch_',1) for s in symbols)+')\n'+"\n".join(instances)+')\n')
    (folder/"AtlasLatch.kicad_sym").write_text('(kicad_symbol_lib (version 20231120) (generator "kicad_symbol_editor")\n'+"\n".join(symbols)+')\n')
    (folder/"sym-lib-table").write_text('(sym_lib_table (version 7) (lib (name "AtlasLatch") (type "KiCad") (uri "${KIPRJMOD}/AtlasLatch.kicad_sym") (options "") (descr "Atlas power latch")) )\n')

def pcb(folder):
    import pcbnew as k
    board=k.BOARD()
    board.SetCopperLayerCount(4)
    p=lambda x,y:k.VECTOR2I(k.FromMM(x),k.FromMM(y))
    edge=k.PCB_SHAPE()
    edge.SetShape(k.SHAPE_T_RECT)
    edge.SetStart(p(1,1))
    edge.SetEnd(p(21,18))
    edge.SetLayer(k.Edge_Cuts)
    edge.SetWidth(k.FromMM(.05))
    board.Add(edge)
    nets={}
    by_pad={}
    for ref,(value,footprint,position,pins) in parts.items():
        lib,name=footprint.split(":")
        fp=k.FootprintLoad(str(root/"AtlasLatch.pretty") if lib=="AtlasLatch" else f"/usr/share/kicad/footprints/{lib}.pretty",name)
        if fp is None:
            raise ValueError(footprint)
        fp.SetReference(ref)
        fp.SetValue(value)
        fp.SetFPID(k.LIB_ID(lib,name))
        fp.SetPosition(p(*position))
        fp.Reference().SetVisible(False)
        board.Add(fp)
        for pad in fp.Pads():
            number=pad.GetNumber()
            net=pins[number]
            if net:
                if net not in nets:
                    nets[net]=k.NETINFO_ITEM(board,net)
                    board.Add(nets[net])
                pad.SetNet(nets[net])
            by_pad[ref+":"+number]=(pad.GetPosition(),net)

    def route(net,*points,layer=k.F_Cu):
        vertices=[by_pad[t][0] if isinstance(t,str) else p(*t) for t in points]
        for begin,end in zip(vertices,vertices[1:]):
            if begin==end:
                continue
            tr=k.PCB_TRACK(board)
            tr.SetStart(begin)
            tr.SetEnd(end)
            tr.SetLayer(layer)
            tr.SetWidth(k.FromMM(.23))
            tr.SetNet(nets[net])
            board.Add(tr)

    def via(net,at):
        v=k.PCB_VIA(board)
        v.SetPosition(p(*at))
        v.SetWidth(k.FromMM(.65))
        v.SetDrill(k.FromMM(.3))
        v.SetViaType(k.VIATYPE_THROUGH)
        v.SetLayerPair(k.F_Cu,k.B_Cu)
        v.SetNet(nets[net])
        board.Add(v)

    route("PB_N","U1:2","TP3:1")
    route("INT_N","U1:5",(12.05,10.975),(15.075,14),"TP4:1")
    route("PDT","U1:7",(13.37,9.675),"C2:1")
    route("ENABLE","U1:6","R1:1")
    route("ENABLE","U1:6",(12.72,10.325))
    route("ENABLE",(19.12,10.8),"TP5:1")
    via("ENABLE",(12.72,10.325))
    via("ENABLE",(19.12,10.8))
    route("ENABLE",(12.72,10.325),(13.845,11.45),(18.47,11.45),(19.12,10.8),layer=k.In2_Cu)
    route("KILL","U1:8",(12.55,9.025),(13.05,8.525),(13.05,7.6),"R2:1")
    route("KILL","R2:1",(13.85,5.4),(14.25,5),"TP6:1")
    route("SWITCHED_3V3_SENSE","R2:2","TP7:1")
    route("SYS_AON","TP1:1",(4.5,5.5),"C1:1",(4.7,8.3),(5.425,9.025),"U1:1")
    route("SYS_AON","TP1:1",(3,5.8))
    route("SYS_AON","R1:2",(16.65,10.3))
    via("SYS_AON",(3,5.8))
    via("SYS_AON",(16.65,10.3))
    route("SYS_AON",(3,5.8),(4.3,5.8),(6.5,3.6),(18.2,3.6),(20,5.4),(20,8.8),(19.4,9.4),(17.55,9.4),(16.65,10.3),layer=k.In1_Cu)
    for ref,at in (("U1:4",(7.4,10.975)),("C1:2",(6.7,6.65)),("C2:2",(16.9,8.75)),("TP2:1",(4.1,14))):
        route("GND",ref,at)
        via("GND",at)
    route("GND",(4.1,14),(7.4,10.975),(6.7,6.65),layer=k.B_Cu)
    route("GND",(7.4,10.975),(11.5,12.8),(14.9,12.8),(15.9,11.8),(15.9,9.75),(16.9,8.75),layer=k.B_Cu)
    k.SaveBoard(str(folder/"atlas_m21_latch.kicad_pcb"),board)

if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output",type=Path)
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    schematic(args.output)
    pcb(args.output)
    (args.output/"atlas_m21_latch.kicad_pro").write_text("{}\n")
    (args.output/"fp-lib-table").write_text('(fp_lib_table (version 7) (lib (name "AtlasLatch") (type "KiCad") (uri "${KIPRJMOD}/AtlasLatch.pretty") (options "") (descr "Atlas latch patterns")))\n')
