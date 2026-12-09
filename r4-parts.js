// Millimetres in Atlas assembly coordinates. The CAD scripts read this JSON literal.
export const atlasParts = {
  "lcd": {"name":"4D Systems 4DLCD-24-240-320-NT-NM-200-M16/S","size":[60.26,42.72,2.2],"active":[48.96,36.72],"at":[0,22,4.46]},
  "battery": {"name":"Adafruit 1578 / PKCELL LP503035","size":[36,29,4.75],"at":[-1.5,-30.5,-2.825],"capacity":500},
  "camera": {"name":"Arducam B0390 / Sony IMX219","size":[25,23.86,9],"pivot":[-17,51.4,-9.5],"local":[0,-18,-7.45],"podSize":[32,33,11.9],"podInner":[26,25,9.9]},
  "compute": {"name":"Raspberry Pi CM4, shorter connector stack","size":[40,55,5.078],"at":[1,12,-2.489]},
  "carrierZ": 0.65,
  "keys": {
    "size":[65,36,1],
    "at":[0,-26,3.65],
    "switches":[["UP",-13.2,12.5],["DOWN",-13.2,-12.5],["LEFT",-25.7,0],["RIGHT",-0.7,0],["SHUTTER",20,9.3],["TERRA",20,-11.6]],
    "connector":[6,-13.5],
    "mounts":[[-27,15],[27,-15]]
  }
};
