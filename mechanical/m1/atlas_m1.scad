/* Atlas Terra M1 - PROVISIONAL packaging study. Not Figma-scaled CAD.
 * All units mm. X right, Y up, Z forward. Exterior canonical model is NOT replaced.
 * Same modules power assembled and exploded displays.
 * Run: openscad -o atlas_m1_assembled.stl -D 'exploded=false' atlas_m1.scad
 *      openscad -o atlas_m1_exploded.stl -D 'exploded=true' atlas_m1.scad
 */
$fn = 48;
exploded = false;
show_envelopes = true;
camera_flip_deg = 0; // study only: 0..180; dynamic flex NOT designed
// Provisional Atlas M3 target inspired by iPod classic Late 2009 (61.8 x 103.5 x 10.5 mm).
// Atlas thickness = 15.5 mm TARGET, not validated; preserve exterior Figma silhouette.
body_w = 62; body_h = 104; body_t = 15.5;
wall = 2; midframe_t = 2.4;
lcd_w = 42; lcd_h = 34; lcd_t = 3.2;
pcb_w = 46; pcb_h = 40; pcb_t = 1.6;
battery_w = 43; battery_h = 38; battery_t = 5.0;
speaker_d = 15; speaker_t = 4;
wheel_d = 14; wheel_t = 3; wheel_axle_d = 1.8;
hinge_pin_d = 2; hinge_carrier_w = 12;
assert(body_w > pcb_w + 2*wall);
assert(body_t > wall*2 + battery_t + pcb_t);
assert(camera_flip_deg >= 0 && camera_flip_deg <= 180);

module rounded_plate(w,h,t,r=4) {
  linear_extrude(height=t,center=true)
  offset(r=r) offset(delta=-r) square([w,h],center=true);
}
module front_shell() {
  difference() {
    translate([0,0,body_t/2-wall/2]) rounded_plate(body_w,body_h,wall,6);
    // proxy glass aperture; NO sealing dimensions finalized
    translate([0,25,body_t/2]) cube([lcd_w,lcd_h,wall*3],center=true);
    for (xy=[[-15,-23],[15,-23],[15,-40]])
      translate([xy[0],xy[1],body_t/2]) cylinder(d=5,h=wall*3,center=true);
  }
}
module back_shell() {
  translate([0,0,-body_t/2+wall/2]) rounded_plate(body_w,body_h,wall,6);
}
module midframe() {
  difference() {
    rounded_plate(body_w-2*wall,body_h-2*wall,midframe_t,5);
    rounded_plate(body_w-9,body_h-9,midframe_t+1,4);
  }
  for (x=[-24,24],y=[-42,42])
    translate([x,y,0]) difference(){cylinder(d=5,h=5,center=true);cylinder(d=2.3,h=6,center=true);}
}
module screen_stack() {
  color([.18,.22,.25]) translate([0,25,5.8]) cube([lcd_w+2,lcd_h+2,1],center=true);
  color([.8,.88,.9]) translate([0,25,6.8]) cube([lcd_w,lcd_h,lcd_t],center=true);
}
module main_pcb() {
  color([.08,.32,.24]) translate([0,-14,-1.5]) cube([pcb_w,pcb_h,pcb_t],center=true);
}
module battery() {
  color([.35,.4,.46]) translate([0,9,-5]) cube([battery_w,battery_h,battery_t],center=true);
}
module speaker() {
  color([.25,.25,.3]) translate([18,-42,-5.4]) cylinder(d=speaker_d,h=speaker_t,center=true);
}
module usbc_envelope() {
  color([.4,.4,.43]) translate([0,-body_h/2+3,-1]) cube([9,7,3.2],center=true);
}
module wheel() {
  color([1,.33,.13]) translate([-body_w/2+1.1,-12,0])
    rotate([0,90,0]) difference(){cylinder(d=wheel_d,h=wheel_t,center=true);cylinder(d=wheel_axle_d+0.2,h=wheel_t+1,center=true);}
  color([.35,.35,.38]) translate([-body_w/2+1.1,-12,0]) rotate([0,90,0]) cylinder(d=wheel_axle_d,h=wheel_t+9,center=true);
}
module button_group() {
  color([.22,.22,.24]) for(p=[[-15,-23],[15,-23],[15,-40]])
    translate([p[0],p[1],body_t/2+0.7]) cylinder(d=7,h=2.6,center=true);
}
module camera_hinge() {
  translate([0,body_h/2-7,2]) {
    color([.4,.4,.42]) rotate([0,90,0]) cylinder(d=hinge_pin_d,h=hinge_carrier_w+9,center=true);
    color([.1,.1,.12]) rotate([camera_flip_deg,0,0]) translate([0,4,0]) cube([hinge_carrier_w,8,7],center=true);
    // The rigid motion is visual only; no cable routing is claimed.
  }
}
module pack(name) {
  if(name=="front") front_shell();
  if(name=="rear") back_shell();
  if(name=="midframe") midframe();
  if(name=="screen") screen_stack();
  if(name=="pcb") main_pcb();
  if(name=="battery") battery();
  if(name=="speaker") speaker();
  if(name=="usb") usbc_envelope();
  if(name=="wheel") wheel();
  if(name=="buttons") button_group();
  if(name=="hinge") camera_hinge();
}
// Same part modules and origin whether assembled or exploded.
modules=["rear","battery","speaker","pcb","midframe","screen","front","buttons","wheel","hinge","usb"];
for(i=[0:len(modules)-1]) {
  name=modules[i];
  explode_z = exploded ? (i-5)*12 : 0;
  explode_x = exploded && name=="wheel" ? -20 : 0;
  explode_y = exploded && name=="hinge" ? 15 : 0;
  if(show_envelopes || (name!="pcb" && name!="battery"))
    translate([explode_x,explode_y,explode_z]) pack(name);
}
