"""Compact board In1 ground plane and short top-side decoupler returns, in mm."""
import pcbnew as k

# Centre offsets start at the grounded pad, away from the component body.
RETURNS = {
    'C23': (0, -1), 'C24': (0.85, 0), 'C25': (0.85, 0),
    'C3': (1.35, 0), 'C2': (0, -1), 'C49': (-0.4, 0.95),
    'C52': (0, -1.15), 'C55': (0, 1.15), 'C34': (0, -0.85),
}


def add_ground_return(board):
    top, = [zone for zone in board.Zones() if zone.GetNetname() == '/GND'
            and zone.GetLayer() == k.F_Cu]
    plane = k.ZONE(board)
    plane.SetLayer(k.In1_Cu)
    plane.SetNet(top.GetNet())
    plane.SetLocalClearance(top.GetLocalClearance())
    plane.SetMinThickness(top.GetMinThickness())
    plane.SetPadConnection(k.ZONE_CONNECTION_FULL)
    plane.SetZoneName('Ground reference')
    plane.Outline().Append(top.Outline())
    board.Add(plane)
    for ref, (dx, dy) in RETURNS.items():
        pad, = [p for p in board.FindFootprintByReference(ref).Pads()
                if p.GetNetname() == '/GND']
        start = pad.GetPosition()
        end = start + k.VECTOR2I(k.FromMM(dx), k.FromMM(dy))
        track = k.PCB_TRACK(board)
        track.SetStart(start)
        track.SetEnd(end)
        track.SetLayer(k.F_Cu)
        track.SetWidth(k.FromMM(0.25))
        track.SetNet(pad.GetNet())
        board.Add(track)
        via = k.PCB_VIA(board)
        via.SetPosition(end)
        via.SetWidth(k.FromMM(0.60))
        via.SetDrill(k.FromMM(0.30))
        via.SetNet(pad.GetNet())
        board.Add(via)


def update_layout(manifest, board):
    manifest["routed_tracks"] = sum(type(item) == k.PCB_TRACK for item in board.GetTracks())
    manifest["vias"] = sum(isinstance(item, k.PCB_VIA) for item in board.GetTracks())
    manifest["copper_zones"] = [
        dict(net=z.GetNetname().lstrip("/"), layer=z.GetLayerName(),
             type="filled copper pour", clearance_mm=k.ToMM(z.GetLocalClearance()))
        for z in sorted(board.Zones(), key=lambda zone: zone.GetLayer())
    ]
    manifest["warnings"] = [w for w in manifest["warnings"] if "one filled F.Cu" not in w]
    manifest["warnings"].append("In1.Cu ground plane with nine local returns. System power, impedance and full routing remain open.")
