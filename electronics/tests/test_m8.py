import copy,json,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from validate_m8 import evaluate
DATA=json.loads((Path(__file__).resolve().parents[1]/"m8_pinplan.json").read_text())
class GPIOAudit(unittest.TestCase):
 def test_current_plan_has_no_hidden_collisions_but_is_blocked(self):
  r=evaluate(DATA)
  self.assertEqual(r["allocation_errors"],[])
  self.assertEqual(r["readiness"],"BLOCKED_FOR_FABRICATION")
  self.assertIn("AUDIO_MIC_PIN_MISSING",r["release_blockers"])
  self.assertIn("POWER_WAKE_PIN_MISSING",r["release_blockers"])
  self.assertEqual(r["spare_gpio"],[])
 def test_duplicate_pin_belonging_to_different_nets_is_rejected(self):
  d=copy.deepcopy(DATA)
  next(x for x in d["pin_roles"] if x["subsystem"]=="AUDIO" and x["signal"]=="I2S_DOUT")["gpio"]=11
  self.assertTrue(any(x.startswith("PIN_COLLISION") for x in evaluate(d)["allocation_errors"]))
 def test_oct_psram_pin_is_rejected(self):
  d=copy.deepcopy(DATA)
  next(x for x in d["pin_roles"] if x["subsystem"]=="AUDIO" and x["signal"]=="I2S_DOUT")["gpio"]=33
  self.assertTrue(any(x.startswith("RESERVED_GPIO") for x in evaluate(d)["allocation_errors"]))
 def test_missing_sensor_data_pin_is_rejected(self):
  d=copy.deepcopy(DATA)
  d["pin_roles"]=[x for x in d["pin_roles"] if not(x["subsystem"]=="CAMERA" and x["signal"]=="D7")]
  self.assertIn("MISSING_SIGNAL:CAMERA/D7",evaluate(d)["allocation_errors"])
 def test_invalid_shared_i2c_member_is_rejected(self):
  d=copy.deepcopy(DATA)
  d["pin_roles"].append({"subsystem":"WHEEL","signal":"SWITCH","gpio":6,"net":"I2C_SDA"})
  self.assertIn("INVALID_SHARED_NET_MEMBERS:I2C_SDA",evaluate(d)["allocation_errors"])
if __name__=="__main__":unittest.main()
