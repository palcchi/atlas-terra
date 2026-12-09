import copy, json, sys, unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from validate_m9 import evaluate
PLAN=json.loads((Path(__file__).resolve().parents[1]/"m9_pinplan.json").read_text())
class PinPlanTest(unittest.TestCase):
 def test_audio_and_power_freed_by_companion(self):
  x=evaluate(PLAN)
  self.assertEqual(x["errors"],[])
  self.assertEqual(x["status"],"LOGICAL_MAP_ONLY_BLOCKED_FOR_FABRICATION")
  self.assertEqual(x["unallocated_safe_gpio"],[])
  self.assertEqual(x["unique_assigned_gpio"],x["safe_gpio_budget"])
 def test_missing_mic_detected(self):
  p=copy.deepcopy(PLAN)
  p["pin_roles"]=[r for r in p["pin_roles"] if r["signal"]!="I2S_DIN"]
  self.assertIn("MISSING:AUDIO/I2S_DIN",evaluate(p)["errors"])
 def test_conflicting_pin_detected(self):
  p=copy.deepcopy(PLAN)
  next(x for x in p["pin_roles"] if x["signal"]=="PMIC_STATUS")["gpio"]=11
  self.assertIn("PIN_COLLISION:11",evaluate(p)["errors"])
 def test_strapping_pin_rejected(self):
  p=copy.deepcopy(PLAN)
  next(x for x in p["pin_roles"] if x["signal"]=="PMIC_STATUS")["gpio"]=0
  self.assertIn("INVALID_GPIO:0",evaluate(p)["errors"])
 def test_unauthorized_sharing_rejected(self):
  p=copy.deepcopy(PLAN)
  p["pin_roles"].append({"subsystem":"POWER","signal":"PWR_EXTRA","gpio":6,"net":"I2C_SDA"})
  self.assertIn("INVALID_SHARED_NET:I2C_SDA",evaluate(p)["errors"])
if __name__=="__main__":unittest.main()
