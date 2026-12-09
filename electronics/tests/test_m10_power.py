import json,sys,unittest,copy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from validate_m10_power import check
DATA=json.loads((Path(__file__).resolve().parents[1]/"m10_power_tree.json").read_text())
class PowerGateTests(unittest.TestCase):
 def test_prototype_remains_blocked(self):
  r=check(DATA)
  self.assertEqual(r["status"],"BLOCKED")
  self.assertIn("ABSTRACT_USB_C_NOT_FABRICATION_READY",r["blockers"])
  self.assertIn("BATTERY_NTC_VERIFIED_MISSING",r["blockers"])
  self.assertIn("CHARGER_POWERPATH_REVIEWED_MISSING",r["blockers"])
 def test_usb_cc_orientation_requires_two_independent_pull_downs(self):
  d=copy.deepcopy(DATA);d["source_usb"]["cc2_rd_ohms"]=0
  self.assertIn("INVALID_USB_C_RD",check(d)["blockers"])
 def test_missing_camera_digital_rail_is_blocker(self):
  self.assertIn("RAIL_CAM_DVDD_UNVERIFIED",check(DATA)["blockers"])
if __name__=="__main__":unittest.main()
