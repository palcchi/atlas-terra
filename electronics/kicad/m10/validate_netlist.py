#!/usr/bin/env python3
"""Validate actual KiCad-exported M10 netlist pins, not hand-authored intentions."""
import json,re,sys
from pathlib import Path
TOKEN=re.compile(r'\(|\)|"(?:\\.|[^"\\])*"|[^\s()]+')
def parse(source):
 toks=iter(TOKEN.findall(source))
 def item(t):
  if t!="(":return t[1:-1] if t.startswith('"') else t
  out=[]
  while True:
   v=next(toks)
   if v==")":return out
   out.append(item(v))
 return item(next(toks))
def elements(parent,name):
 return [v for v in parent if isinstance(v,list) and v and v[0]==name]
def graph(root):
 if root[0]!="export":raise ValueError("expected KiCad netlist")
 nets=elements(root,"nets")
 if len(nets)!=1:raise ValueError("expected exactly one net list")
 relationships={}
 for net in elements(nets[0],"net"):
  nodes=[]
  for node in elements(net,"node"):
   refs=elements(node,"ref");pins=elements(node,"pin")
   if len(refs)!=1 or len(pins)!=1:raise ValueError("missing ref/pin")
   nodes.append((refs[0][1],pins[0][1]))
  for node in nodes:
   if node in relationships:raise ValueError("pin duplicated across nets: "+str(node))
   relationships[node]=frozenset(nodes)
 return relationships
def audit(g):
 goals=[
  {("J1","2"),("R1","1")},
  {("J1","3"),("R2","1")},
  {("J1","4"),("R1","2"),("R2","2")}
 ]
 errors=[]
 for goal in goals:
  for node in goal:
   if node not in g:errors.append("MISSING_NET_NODE:"+str(node))
   elif not goal.issubset(g[node]):errors.append("INCOMPLETE_NET:"+str(node))
  for node in goal:
   if node in g and (g[node]-goal):
    errors.append("UNEXPECTED_CONNECTION:"+str(node)+":"+str(sorted(g[node]-goal)))
 if ("J1","1") not in g:errors.append("MISSING_VBUS_PIN")
 elif len(g[("J1","1")])!=1:errors.append("VBUS_UNPROTECTED_NET_CONNECTED_TO_SOMETHING")
 if ("J1","2") in g and ("J1","3") in g and g[("J1","2")]==g[("J1","3")]:
  errors.append("CC1_CC2_SHORTED")
 return sorted(set(errors))
if __name__=="__main__":
 src=Path(sys.argv[1]).read_text()
 g=graph(parse(src))
 errors=audit(g)
 print(json.dumps({"status":"PASS_DRAFT_CC_CONNECTIONS" if not errors else "INVALID_DRAFT_CC_CONNECTIONS",
 "errors":errors,"verified_nodes":len(g),
 "warning":"No actual USB-C receptacle, ESD protection, fuse, charger, or battery supply circuit."},indent=2))
 raise SystemExit(bool(errors))
