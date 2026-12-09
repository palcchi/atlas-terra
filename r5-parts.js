// Millimetres. +Z faces the display. Custom assemblies are dimensional targets.
export const atlasParts = {
  "lcd": {"name":"LCD and bonded cover module","size":[60.7,45,2.2],"active":[59,43],"at":[0,22,4.46]},
  "battery": {"name":"Custom protected 1S pouch","size":[44,28,4.6],"at":[-5,-30.9,-2.72],"capacity":1050},
  "camera": {"name":"Custom fixed-focus CSI camera","size":[16,18,4.2],"pivot":[-17,52.1,-8.6],"local":[0,-22,-3.0],"podSize":[31.4,36.7,6.5],"podInner":[17.8,20,4.9]},
  "hinge": {"shaftDiameter":3.5,"shaftLength":36.6,"clevisOffset":17.25,"clevisWidth":2.35,"bushingOD":4.65,"bore":3.6,"flexWidth":5.4,"flexExit":[0,-7.8,2.7],"bendReserve":4},
  "keyTravel": {"freeGap":0.1,"switchPretravel":0.15,"capStop":0.35,"actuatorHeight":1.6,"powerTravel":0.3},
  "wheel": {"y":15.69,"radius":5.1,"treadWidth":3,"protrusion":1.2,"slotHeight":10.6,"slotWidth":3.6,"slotDepth":2.2},
  "carrierZ": -0.65,
  "keys": {
    "size":[65,36,1],"at":[0,-26,3.65],
    "switches":[["UP",-13.2,12.5],["DOWN",-13.2,-12.5],["LEFT",-25.7,0],["RIGHT",-0.7,0],["SHUTTER",20,9.3],["TERRA",20,-11.6]],
    "connector":[6,-13.5],"mounts":[[-27,15],[27,-15]]
  }
};
