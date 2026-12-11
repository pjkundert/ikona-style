                  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                   3D-PRINTED IKONA HUB DEMONSTRATOR

                             Perry Kundert
                  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━


What the parts demonstrate
══════════════════════════

  The 61/60 gear set has a 106 mm ring outside diameter, an 18 mm clear
  bore and a 1.51 mm eccentric throw. Each of its four crankshafts uses
  separately printed cams on an M3 screw.  The cams run inside 608 skate
  bearings in the pinion plates. The end plates support the shafts on
  623 bearings, and three printed guides center and retain the ring. The
  parts print flat with their holes vertical. The dual stack has a
  tooth-clocked second pinion and opposite cam throws.


Inspect the models
══════════════════

  <file:out/print-hub-single.png>

  Open `assembly.scad' in either kit, with `parts.scad' beside
  it. Change `explode' to separate the layers, or set it to zero and use
  `View → Animate' to watch the pinions orbit and the ring turn. Open
  individual STL files in your slicer to inspect the bearing seats, cams
  and layer paths. The renders show the generated geometry. Printer fit
  and hand assembly still need a physical trial.

  <file:out/print-hub-dual.png>


Generate the kits and previews
══════════════════════════════

  ┌────
  │ make nix-print-stl                # OpenSCAD and per-part STL in out/print-{single,dual}
  │ make nix-print-render             # PNG figures in out/
  │ make nix-doc-README-print-hub     # PDF and text in docs/
  └────

  Run `make print-scad' for the editable files alone. With OpenSCAD
  already on your PATH, use `make print-stl' or `make print-render'
  directly. The PNG target uses Xvfb when no display is available on
  Linux. Set `PRINT_OUT' to use a different output directory. The guide
  uses the preview images in `out/'.

  For a fit adjustment, generate a separate kit with radial clearances
  in mm.

  ┌────
  │ nix develop .#print --command node scripts/export-hub.mjs \
  │   1 out/print-single/fit-test --seat 0.05 --cam 0.05 --relief 0.18 --stl
  └────

  These settings add 0.05 mm to the bearing-seat radius, remove 0.05 mm
  from the cam radius, and remove 0.18 mm radially from the pinion tooth
  profile.  Print flat, at 100% scale. Check a cam and a bearing seat on
  your printer before committing to the whole set.


Hardware
════════

  <file:out/print-hub-cam.png>

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Quantity  Part or hardware                               Single        Dual       
  ───────────────────────────────────────────────────────────────────────────────────
             Pinion plates                                  A             A and B    
          1  Ring                                           single width  dual width 
          2  End plate                                      same file     same file  
          3  Ring guide                                     single width  dual width 
             608 bearings, 8 × 22 × 7 mm, and printed cams  4 each        8 each     
          8  623 bearings, 3 × 10 × 4 mm                                             
     8 each  Inner and outer shaft spacers                                           
             Middle shaft spacers                                         4          
          4  M3 crank screws and locknuts                   M3 × 30 mm    M3 × 40 mm 
          6  M4 guide screws, washers and nuts              M4 × 25 mm    M4 × 35 mm 
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━


Assembly
════════

  1. Fit the 623s flush in the end plates and the 608s flush in the
     pinions. The cams should slip into the 608 inner races. Keep each
     narrow printed shaft spacer seated against its inner race. If any
     race is loose in its printed seat, adjust the seat fit before
     assembly.
  2. Start the four M3 screws through the lower end plate. On each
     shaft, stack an inner spacer, the first cam, and, for the dual
     version, a middle spacer and the second cam.  Point all first cam
     throws the same way. Their centers are displaced away from their
     screw holes. Point all second cam throws 180° from the first. Fit
     pinion A on the first set and pinion B on the second.
  3. Put the ring around the pinion stack and turn it until the teeth
     seat. Install the three guides and the top end plate. Each shaft
     has an inner spacer at both ends of the stack and an outer spacer
     between each external fastener face and the 623 inner race.
  4. Snug the M3 locknuts evenly while keeping all throws aligned. The
     axial clamp holds the cams in phase through the printed
     spacers. The six M4 screws secure both end plates to the
     guides. Turn the exposed edge of the ring by hand or turn a crank
     screw head with a hand driver. If it binds, check the clocking,
     bearing seats and printed tooth clearance before applying more
     torque. This is a hand-operated kinematics demonstrator.
