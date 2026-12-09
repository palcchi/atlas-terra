import sys
from pathlib import Path
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from check_display_m4 import Rectangle,validate_lcd
class LCDWindowTests(unittest.TestCase):
    def test_existing_42x34_window_is_not_covered(self):
        r=validate_lcd(Rectangle(31.5,39),Rectangle(27.972,32.634),Rectangle(42,34),Rectangle(62,104))
        self.assertEqual(r["status"],"WINDOW_MISMATCH")
        self.assertEqual(r["aperture_width_excess_mm"],14.028)
        self.assertEqual(r["aperture_height_excess_mm"],1.366)
        self.assertTrue(r["module_within_cabinet_front_2d"])
    def test_small_window_is_planar_only_not_approved(self):
        r=validate_lcd(Rectangle(31.5,39),Rectangle(27.972,32.634),Rectangle(27,32),Rectangle(62,104))
        self.assertEqual(r["status"],"PLANAR_ONLY_NOT_APPROVED")
    def test_no_product_claim_from_panel_fitting(self):
        r=validate_lcd(Rectangle(31.5,39),Rectangle(27.972,32.634),Rectangle(27,32),Rectangle(30,32))
        self.assertFalse(r["module_within_cabinet_front_2d"])
if __name__=="__main__":unittest.main()
