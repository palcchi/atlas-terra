"""Local F.Cu signal routes in KiCad board coordinates (mm)."""
import pcbnew as k

# Endpoint pad centres come from the native PCB. Each intermediate point is
# an explicit bend, so the board and the preview can share the route inventory.
ROUTES = [
    ("USB_CC2", "J4.B5", "R30.1", [(127.75,138.26)]),
    ("USB_CC1", "J4.A5", "R29.1", [(124.75,139.45),(124.95,139.25),(124.95,138.02),(124.38,137.45),(123.94,137.45)]),
    ("POWER_KEY_N", "U1.8", "J15.1", [(111.68,102.075),(111.08,101.475),(107.025,101.475)]),
    ("GAUGE_SDA", "U7.8", "R41.2", [(141.26,119.9775)]),
    ("GAUGE_SDA", "R41.2", "J10.2", [(143.71,118.75)]),
    ("GAUGE_SCL", "U7.7", "J10.3", [(141.8,120.75),(142.38,121.33)]),
    ("GAUGE_ALRT", "U7.5", "J10.4", [(141.5,121.75),(143.62,123.87)]),
    ("GAUGE_CELL_TEST", "U7.2", "U7.3", []),
    ("GAUGE_CELL_TEST", "U7.2", "C49.1", [(138.65,120.75),(138,120.10),(137.42,120.10)]),
    ("POWER_KEY_N", "R61.2", "J15.1", [(112.0,95.01),(112,96.90),(111.91,96.99),(110.03,96.99),(109.88,97.14),(109.88,98.34),(109.71,98.51),(106.30,98.51),(105.40,99.41),(105.40,101.40)]),
    ("GAUGE_CELL_TEST", "U7.3", "J9.1", [(138.5,121.25),(138.1,121.65),(138.1,123.60)]),
    ("GAUGE_IO_TEST", "R41.1", "R43.1", []),
    ("GAUGE_IO_TEST", "R43.1", "J10.1", [(140.24,116.95),(140.94,116.25)]),
    ("GAUGE_IO_TEST", "R42.1", "R41.1", [(137.74,118.47),(138.18,118.03),(139.52,118.03)]),
    ("REG_ENABLE", "J8.2", "R40.1", [(116.84,115.29),(115.74,116.39)]),
    ("REG_ENABLE", "J8.2", "U6.1", [(120.04,115.29),(121.19,114.14),(121.34,114.14),(121.54,114.34),(124.76,114.34)]),
    ("CHG_ILIM", "U8.10", "R44.1", [(121.25,126.27),(121.64,126.66),(121.64,127.02),(121.75,127.13),(121.75,128.52),(120.74,129.53)]),
    ("CHG_STAT_N", "R50.2", "J12.5", [(109.76,126.45),(108.98,127.23),(108.98,132.5),(111.39,134.91)]),
    ('CHG_LOGIC_3V3', 'R49.1', 'R48.1', []),
    ('USB_DVDT', 'C38.1', 'U5.1', [(119.05, 133.03)]),
    ('CHG_LOGIC_3V3', 'R47.1', 'J12.1', [(112.25, 124.26)]),
    ('CHG_LOGIC_3V3', 'R47.1', 'R50.1', [(108.74, 123.75)]),
    ('CHG_SDA', 'J12.2', 'U8.6', [(117.0225, 127.29)]),
    ('CHG_SCL', 'U8.5', 'R47.2', [(113.76, 124.75)]),
    ('CHG_INT_N', 'U8.7', 'J12.4', [(113.3175, 132.37)]),
    ('REG_ENABLE', 'U6.1', 'U6.14', [(125.775, 114.25)]),
    ('USB_UVLO', 'R33.2', 'R34.1', []),
    ('REG_PG', 'R39.2', 'J7.3', [(125.76, 125.75), (134.25, 125.75)]),
]


def add_routes(board):
    parts = {part.GetReference(): part for part in board.GetFootprints()}
    for net, source, destination, bends in ROUTES:
        pads = []
        for endpoint in (source, destination):
            ref, pin = endpoint.split(".")
            pad = parts[ref].FindPadByNumber(pin)
            if not pad or pad.GetNetname() != "/" + net:
                raise ValueError(f"Unexpected pad or net: {endpoint}, {net}")
            pads.append(pad)
        points = [pads[0].GetPosition(), *(k.VECTOR2I(k.FromMM(x), k.FromMM(y)) for x, y in bends),
                  pads[1].GetPosition()]
        for start, end in zip(points, points[1:]):
            track = k.PCB_TRACK(board)
            track.SetLayer(k.F_Cu)
            track.SetWidth(k.FromMM(0.20))
            track.SetStart(start)
            track.SetEnd(end)
            track.SetNet(pads[0].GetNet())
            board.Add(track)
