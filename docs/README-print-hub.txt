                 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                  3D-PRINTED IKONA-STYLE DEMONSTRATOR

                             Perry Kundert
                 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━


What it shows
═════════════

  The ring gear is a tray that sits on the desk. Turn the carrier on top
  by its handle and the pinion inside orbits on its cams. Each of the
  four crank pins then spins 61 times as fast as the carrier, in the
  opposite direction, relative to it. Red pointers on the pin ends show
  the speed.  This is the 61/60 pair, which runs at 61:1 with an
  eccentric throw of 1.51 mm. Its tray is 106 mm across, and the
  assembled demonstrator stands 55 mm tall to the top of the handle.

  Explore the model at
  <https://pjkundert.github.io/ikona-style/hub-print.html>. Drag the
  explode slider to separate the parts along the axis, or cut away a
  quarter to see inside. The layout menus switch to the 41/39 or 31/30
  pair, to a second pinion at 180°, to three to six pins, or to
  cantilevered pins without the web. The fit table flags any layout that
  does not fit.

  <file:out/print-hub-single.png>


How it works
════════════

  The inner assembly is a spool that drops into the tray. The web and a
  hollow tube are printed as one part, and the carrier slides onto the
  tube's hex end and sits on its shoulder. The spool turns on two 688
  bearings on an M8 post bolted through the tray's floor: one bearing is
  in the web and one is in the tube's top end. The post matters. With a
  free carrier, the carrier, the pins, the pinion and the mesh together
  have two degrees of freedom. The carrier could then drift around a
  circle of radius e while the pins spin, instead of turning.

  Each crank pin is a 5 mm D-shaft that runs in a 625 bearing in the web
  and another in the carrier. A cam is keyed to each pin's flat. Cam A
  has its throw in line with the flat, and cam B is turned 180° from
  it. Each cam runs in a 6801 bearing in its pinion. Relative to the
  carrier, the pinion translates around a circle of radius e without
  turning, so every pin turns at the same angle. The fixed ring forces
  that orbit. One carrier turn moves the pinion back by one tooth, so
  the pins make Z1/d = 61 turns relative to the carrier.

  <file:out/print-hub-exploded.png>

  Each part rests on the one below it, so lifting the tube lifts the
  whole spool off the post.
  • The web hangs on the lower 688 by a lip over its outer race. That
    bearing's inner race sits on a spacer on the post's nut.
  • The carrier sits on the tube's shoulder and is driven by its
    hex. The upper 688 only locates the tube's top end.
  • Each cam stack rests on its web bearing's inner race.
  • Each pinion rests on its bearings' outer races by a lip, and those
    bearings' inner races sit on the cam flanges.
  • The pins hang from the carrier's bearings by their pointers.
  Lips bear only on outer races, and flanges, spacers and washers bear
  only on inner races. So no printed face rubs on another, and nothing
  that turns touches the tray.

  <file:out/print-hub-section.png>


Fit and clearances
══════════════════

  • *Teeth.* The pinions' flanks are offset inward along their normals
    by 0.15 mm, so the teeth never quite touch. Through a mesh cycle,
    the tests measure the true (Euclidean) gap to the ring at 0.15 mm,
    within 0.015 mm. This clearance lets each pin turn about ±11°
    against the teeth; 0.10 mm gives about ±7°. Radial relief, which
    only shrinks a gear toward its centre, would leave almost no
    clearance on the steep flanks of these teeth.
  • *Bearings.* Seats are 0.05 mm over the bearing's radius, and cams
    0.05 mm under the race's radius. The D-bores have 0.1 mm clearance,
    half that in the pointers.
  • *Walls.* In the 61/60 layout, each cam keeps 1.84 mm of wall around
    its pin. The pinion keeps 6.4 mm between its bearing seats and its
    bore and root. The tube is 11.2 mm bore and 15.2 mm outside, with
    0.5 mm of clearance as the pinion bores orbit around it.
  • *Other pairs.* 41/39 and 31/30 need 6802s in the pinions, and their
     six-pin layouts do not fit.


Generate the parts
══════════════════

  ┌────
  │ make nix-print-stl                # OpenSCAD, STL and a parts list in out/print-{single,dual}/
  │ make print-render                 # the figures in out/ (headless Chrome: CHROME=...)
  │ make nix-doc-README-print-hub     # this guide as PDF and text in docs/
  └────

  Each kit directory holds:
  • `parts.scad', with one module per part in its assembled position;
  • `assembly.scad', which animates under `View → Animate' and takes an
    `explode' setting;
  • `PART.scad' and `PART.stl' for each printed part, already turned
    onto its bed face;
  • `bom.txt', the parts list.

  Run `make print-scad' for the OpenSCAD files alone. Set `PRINT_OUT' to
  write elsewhere.  Other layouts and clearances come from the script
  itself, for example:

  ┌────
  │ nix develop .#print --command node scripts/export-hub.mjs \
  │   1 out/print-single/fit-test --teeth 0.10 --seat 0.05 --cam 0.05 --stl
  │ node scripts/export-hub.mjs 2 out/print-41-39 --pair 41/39 --cranks 5 --cantilever
  └────

  `--teeth' sets the tooth clearance, `--seat' the extra radius of each
  bearing seat, and `--cam' how far each cam is undersized. All three
  are in mm.


Printing
════════

  No part needs supports. The exported files are already oriented: the
  pinions and pointers print upside down, and everything else prints as
  assembled. The tube's shoulder steps out at 45°, and the web's centre
  lip steps in over its bearing. Use 0.2 mm layers or finer for the
  teeth, and at least three perimeters around the bearing seats. Before
  printing the whole set, print one cam and one pinion and check their
  bearing seats and cam fit on your printer.


Hardware
════════

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Quantity  Part                                      Single      Dual       
  ────────────────────────────────────────────────────────────────────────────
          1  Tray, post spacer, web and tube, carrier  printed     printed    
             Pinions                                   A           A and B    
             Cams, one per pin on each pinion          4 A         4 A, 4 B   
     4 each  Low and top pin spacers                   printed     printed    
             Middle pin spacers                                    4          
     4 each  Pin washers and pointers                  printed     printed    
          2  688 bearings, 8 × 16 × 5 mm                                      
          8  625 bearings, 5 × 16 × 5 mm                                      
             6801 bearings, 12 × 21 × 5 mm             4           8          
          1  M8 hex bolt and nut                       M8 × 45 mm  M8 × 50 mm 
          4  5 mm D-shaft crank pins                   28.4 mm     36.9 mm    
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  With the pins cantilevered (`--cantilever'), each pin runs in two 625s
  in the carrier, and a 5 mm shaft collar under its cams replaces the
  web's bearing.


Assembly
════════

  1. Drop the bolt into the tray from below, with its head in the hex
     pocket. Thread the nut down onto the floor and tighten it. Then
     slide the post spacer onto the post, down onto the nut.
  2. Press the bearings into their seats:
     • a 688 into the underside of the web and the other into the tube's
       top end;
     • a 625 into each of the web's pin seats and the carrier's pin
       seats;
     • a 6801 into each of the pinion's seats.
     Each bearing should seat against its lip.
  3. Stand the web on the bench and push a pin down into each web
     bearing until it is flush with the bearing's underside. On each pin
     stack:
     • the low spacer, then cam A;
     • lower pinion A over the four cams;
     • for the dual kit, a middle spacer and cam B on each pin, then
       pinion B;
     • the top spacer.
     Turn each pin as you go so that its cam slides into the bearing
     above it.
  4. Lower the carrier over the tube's hex until it sits on the
     shoulder, guiding each pin into its carrier bearing. Fit a pin
     washer on each pin. Glue a pointer on each pin, keyed to the flat
     and flush with the pin's end.
  5. Lower the spool over the post and into the tray. Turn the carrier
     slightly until the pinion's teeth find the ring's, and let the
     lower 688 come to rest on the post spacer. Turn the carrier by its
     handle. If anything binds, check the cam phasing and the bearing
     seats before applying more force.

  This is a hand-turned kinematics demonstrator. Printed teeth cannot
  carry the loads of the damper hub in README-servo.org, and the model's
  fits have not yet been checked by printing it.
