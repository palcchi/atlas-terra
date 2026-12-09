import unittest,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from validate_m5 import evaluate
class M5Tests(unittest.TestCase):
    def data(self):
        return {"revision":"test","enclosure_target_mm":{"width":62,"height":104,"depth":15.5,"wall_each_face":2},
                "critical_requirements":{"lcd":{"exact_supplier_part":None,"verified_total_z_mm":None,"verified_3d_placement":False}},
                "gates":{"measured_flex_dynamic_bend_radius_mm":None,"battery_peak_current_measured_ma":None,
                         "complete_schematic_passed_erc":False,"routed_board_passed_drc":False}}
    def test_missing_data_blocks(self):
        r=evaluate(self.data())
        self.assertEqual(r["interior_depth_budget_mm"],11.5)
        self.assertIn("MISSING_Z_STACK:lcd",r["blockers"])
        self.assertEqual(r["readiness"],"BLOCKED")
    def test_complete_evidence_still_requires_physical_validation(self):
        d=self.data()
        d["critical_requirements"]["lcd"]={"exact_supplier_part":"test","verified_total_z_mm":4,"verified_3d_placement":True}
        d["gates"]={key:True for key in d["gates"]}
        self.assertEqual(evaluate(d)["readiness"],"REQUIRES_PHYSICAL_VALIDATION")
    def test_invalid_depth(self):
        d=self.data();d["enclosure_target_mm"]["depth"]=3
        self.assertIn("NO_INTERIOR_DEPTH",evaluate(d)["blockers"])
if __name__=="__main__":unittest.main()
