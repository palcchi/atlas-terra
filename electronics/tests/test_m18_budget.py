import unittest,json,sys,copy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from validate_m18_budget import estimate
D=json.loads((Path(__file__).resolve().parents[1]/"m18_power_scenarios.json").read_text())
class BudgetTests(unittest.TestCase):
    def test_modes(self):
        r=estimate(D)
        self.assertFalse(r["scenarios"]["simultaneous_peak"]["source_modes"]["500"]["supports_assumed_load"])
        self.assertTrue(r["scenarios"]["idle"]["source_modes"]["500"]["supports_assumed_load"])
        self.assertEqual(r["scenarios"]["simultaneous_peak"]["rail_w"],4.95)
        self.assertTrue(r["status"].startswith("BLOCKED"))
    def test_bad_efficiency(self):
        d=copy.deepcopy(D);d["system_conversion_efficiency"]=0
        with self.assertRaises(ValueError):estimate(d)
if __name__=="__main__":unittest.main()
