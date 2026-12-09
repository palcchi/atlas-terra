import unittest,sys,json,copy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from validate_m11b_power import evaluate
PLAN=json.loads((Path(__file__).resolve().parents[1]/"m11b_load_budget.json").read_text())
class LoadTests(unittest.TestCase):
 def test_peak_exceeds_500ma_but_does_not_make_hardware_claim(self):
  r=evaluate(PLAN)
  self.assertGreater(r["load_cases"]["peak"]["estimated_5v_input_ma"],500)
  self.assertFalse(r["source_modes"]["USB500"]["peak_feasible_under_sum_of_assumed_loads"])
  self.assertIn("ASSUMED_SIMULTANEOUS_PEAK_EXCEEDS_USB500",r["blockers"])
  self.assertTrue(r["status"].startswith("BLOCKED"))
 def test_underpowered_assumption_fails_conservatively(self):
  p=copy.deepcopy(PLAN);p["regulator_efficiency_assumed"]=0
  with self.assertRaises(ValueError):evaluate(p)
 def test_larger_source_does_not_approve_battery(self):
  p=copy.deepcopy(PLAN);p["usb_input_5v_current_modes_ma"]["USB500"]=2000
  r=evaluate(p)
  self.assertEqual(r["status"],"BLOCKED_FOR_CHARGER_REGULATOR_AND_BATTERY_SIZING")
if __name__=="__main__":unittest.main()
