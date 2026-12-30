           ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                IKONA-STYLE SERVOS: PHASED PLATES AND AN
                        ENERGY-RECOVERING DAMPER

                             Perry Kundert
           ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━


                               2026-11-10


One Ikona-style stage gives a ratio of about \(Z/d\) – 100:1 from a
101/100 pair – with many teeth in contact and little backlash.  One
orbiting pinion is out of balance and loads its ring at a single place.
Two or more /phased/ pinion plates on shared cranks fix both, provided
the plates, cranks and tooth counts are chosen together.  This note
gives the rules (each checked against the tooth geometry by
`test/plates.test.mjs'), and applies them to an energy-recovering active
suspension damper.

Table of Contents
─────────────────

1. Recommendations
2. One Stage
3. Phased Plates
.. 1. Balance
.. 2. Clocking the Teeth
.. 3. Cranks
4. Application: An Energy-Recovering Active Damper
.. 1. The Rotor Sets the Inertance
.. 2. As an Inerter (J-Damper)
.. 3. A 3D Model
.. 4. Hand-driven 3D-print demonstrator
5. Four-crank robotic joint
.. 1. Bore and bearing package
.. 2. Load sharing and reversal
.. 3. Study parts
6. Using the Code


1 Recommendations
═════════════════

  1. Stack three plates as /A-2B-A/: the outer two half-width and in
     phase, the middle full-width at 180°.  Shaking force and rocking
     couple both cancel, and the ring is loaded at two opposite zones,
     so its net radial load is zero.  The "3-layer offset plugs" are
     then crankshafts with lobes at 0°/180°/0°.
  2. Three equal plates at 120° cancel the force but leave a rocking
     couple \(\sqrt3\) times that of two plates.  If you want three
     contact zones (a thin ring stays rounder), use a mirrored stack,
     0°/120°/240°/240°/120°/0°: balanced, with identical plates.
  3. Match the crank count to the plates.  If identical plates must be
     turned at assembly, it must be a multiple of the number of phases
     (6 suits both 2 and 3); if \(N\,|\,d\) they go in alike, and any
     count will do (eg. 41/39 on five cranks).  Three is the fewest with
     no dead point.  More share the load but need tighter hole
     positions, since every extra crank is a redundant constraint.
  4. Pick tooth counts so the plates are identical parts: a tooth
     difference \(d\) divisible by the number of phases \(N\), or
     \(\gcd(Z_2,N)\,|\,d\) with the plates turned at assembly.  Prefer
     \(Z_1\) /not/ divisible by \(N\), so the plates' meshes are
     staggered.
  5. For the damper, run the pinion plates non-rotating (cranks
     journalled in the housing) and take the output from the ring.  Its
     outside diameter /is/ the band drum, at a ratio of \(Z_1/d\).
  6. Budget the inertia.  The reflected mass is \(b=J\,(N/r)^2\): at
     102:1 on an 82 mm drum, every \(10^{-6}\,\mathrm{kg\,m^2}\) at the
     motor shaft looks like 1.5 kg at the stem.  The orbiting plates
     count (\(J=M_p e^2\)), as does the rotor.  But a rotor sized to the
     peak torque adds \(b\approx\rho F^2/(2\pi L\eta^2\sigma^2)\)
     /whatever the ratio/; its length \(L\) and torque density
     \(\sigma\) decide (see The Rotor Sets the Inertance).
  7. Choose the machine for fail-safety.  A permanent-magnet machine
     with shorted windings still damps if the drive fails; a
     switched-reluctance machine does not, so it needs a passive
     fallback.


2 One Stage
═══════════

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   fixed member                  input      output  ratio               
  ──────────────────────────────────────────────────────────────────────
   ring                          eccentric  pinion  \(Z_2/d\), reversed 
   pinion spin (it only orbits)  eccentric  ring    \(Z_1/d\)           
   eccentric                     pinion     ring    \(Z_1/Z_2\)         
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  The pinion orbits at \(e\) (about \(0.99\,m\) for \(d=1\);
  README-derivation.org) at input speed.  Something must extract its
  slow spin, or stop it: parallel cranks (or pins in holes) between the
  plates and either the output flange (fixed ring) or the housing (fixed
  pinion).


3 Phased Plates
═══════════════

  <./out/plates-41-40-N3.png>
  <./out/plates-21-19-N2.png>

  /Left: 41/40, three plates at 0°/120°/240° on six cranks – identical
  parts, turned 0°/240°/120° at assembly; the teeth in contact (filled)
  form three zones.  Right: 21/19, two plates at 0°/180°, identical and
  not turned (\(d=2\))./


3.1 Balance
───────────

  Each plate of mass \(m_p\) orbiting at \(e\) and input speed
  \(\omega\) shakes with \(F=m_p e\,\omega^2\) – for 0.1 kg at \(e=1.5\)
  mm and 24,000 rpm, about 920 N.  With plates at phases \(\alpha_i\),
  relative widths \(w_i\) and axial positions \(z_i\), the residual
  force \(\big|\sum w_i e^{j\alpha_i}\big|\) and the couple \(\big|\sum
  w_i z_i e^{j\alpha_i}\big|\) (about the stack's centre of mass) are:

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   stack (phase, width)                  zones  force  couple (× \(F s\)) 
  ────────────────────────────────────────────────────────────────────────
   one plate                                 1      1                   0 
   0°, 180°                                  2      0                   1 
   0°, 120°, 240°                            3      0          \(\sqrt3\) 
   A-2B-A: 0° (1/2), 180° (1), 0° (1/2)      2      0                   0 
   0°, 120°, 240°, 240°, 120°, 0°            3      0                   0 
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  (`plateLayout().shakingForce', `.shakingCouple'; \(s\) is the plate
  spacing.)  The same phasing balances the radial tooth loads: the ring
  sees equal loads at evenly spaced zones, with no net radial force on
  its bearing.  It also balances the crank lobes and the input
  eccentric.


3.2 Clocking the Teeth
──────────────────────

  Parallel cranks hold every plate at the same orientation.  A plate
  whose orbit leads by \(\alpha_k=2\pi k/N\) would naturally need its
  teeth turned by \(-d\,\alpha_k/Z_2\) to roll in the ring.  In its own
  carrier frame the ring sits off its meshing phase by

  \[ \Delta\psi_k=-\frac{d\,\alpha_k+Z_2\,\beta_k}{Z_1}, \]

  where \(\beta_k\) is how far plate \(k\)'s teeth are turned relative
  to its crank holes.  It meshes only when \(\Delta\psi_k\) is a whole
  number of ring pitches:

  \[ \frac{Z_2\,\beta_k}{2\pi}+\frac{d\,k}{N}\equiv 0 \pmod 1. \]

  • If \(N\,|\,d\), identical plates mesh, assembled identically
    (\(\beta_k=0\)).
  • Otherwise, identical plates turned by \(\beta_k=2\pi qk/N\) at
    assembly work when \(N\,|\,(d+qZ_2)\) for some integer \(q\) –
    possible iff \(\gcd(Z_2,N)\,|\,d\).  The crank pattern must repeat
    every \(2\pi/N\), so the crank count \(M\) must be a multiple of
    \(N\).  For two phases and \(d=1\): \(Z_2\) odd, and the second
    plate is turned 180°.
  • Otherwise every plate is a different part, its teeth clocked
    \(\{-dk/N\}\) of a pitch.

  Whatever the clocking, plate \(k\)'s mesh runs \(\{Z_1 k/N\}\) of a
  tooth period off plate 0's.  When \(N\) does not divide \(Z_1\) the
  meshes are staggered, smoothing torque and mesh stiffness.

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   pair     \(N\)  cranks  plates                        mesh stagger 
  ────────────────────────────────────────────────────────────────────
   20/19        2       6  identical, 2nd turned 180°    none         
   20/19        2       5  2nd clocked 1/2 pitch         none         
   21/19        2     any  identical, not turned         1/2          
   101/100      3       6  identical, turned 0/240/120°  2/3, 1/3     
   31/30        3     any  clocked 0, 2/3, 1/3 pitch     1/3, 2/3     
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Getting this wrong is not subtle: identical 20/19 plates assembled the
  same way up, 180° apart, collide by about 1.8 modules.
  `test/plates.test.mjs' poses each plate directly in the ring's frame
  and checks the rule against the tooth outlines.


3.3 Cranks
──────────

  • Each crank is a journal (in the output flange, or in the housing for
    a fixed pinion) with one eccentric lobe per plate.  For one-piece
    "plugs", each lobe must enclose the journal axis (lobe radius >
    \(e\) + journal radius).
  • Cranks and plate bores turn at input speed relative to each other.
    At 10,000–25,000 rpm the bearings (and their losses) are a main
    design driver: needle bearings, or polymer plain bearings at light
    load.
  • Driving the cranks (one, or all from a sun gear, as in RV reducers)
    instead of a central eccentric frees the centre, leaving room for a
    hollow shaft.  The input force \(T_{out}/(N_{ratio}\,e)\) is then
    shared among the cranks.
  • Every crank turns through the same angle in a fixed-pinion
    stage. With separate machines on the crankshafts, stagger the
    rotor-to-stator angles to spread the available torque around the
    revolution. Each motor contributes a tangential lobe force
    \(T_j/e\); the housing journals also carry the ring reaction, with
    actual load sharing set by fit and compliance.
  • With \(M\) cranks, a central eccentric and many teeth in contact,
    the mechanism is redundant.  Hole positions and lobe eccentricities
    need matching to a fraction of the backlash, or enough compliance
    (eg. in polymer plates) to share load.


4 Application: An Energy-Recovering Active Damper
═════════════════════════════════════════════════

  Replace a shock absorber with a reversible drive.  The stem pulls one
  of two pretensioned steel bands, wrapped in opposite directions around
  a drum, so it turns the drum either way without backlash.  The drum
  turns an Ikona-style reducer backwards (as a speed increaser), driving
  a light, fast four-quadrant motor/generator.  The controller can then
  absorb energy (damping, with regeneration), add it (active
  suspension), or emulate a spring or an inerter (a "J-damper").

  With the pinion plates non-rotating, the ring is the output, and its
  outside diameter carries the bands – one bearing, no separate drum.
  For drum radius \(r\), ratio \(N\), stem speed \(v\) and force \(F\):

  \[ \omega_{motor}=\frac{N v}{r},\qquad T_{motor}=\frac{F
       r}{N\eta},\qquad b=\Big(J_{rotor}+M_p
       e^2\Big)\Big(\frac{N}{r}\Big)^2, \]

  where \(b\) is the inertance (apparent mass) seen at the stem, and
  \(M_p e^2\) is the plates' orbit.

  Example: 102/101 (\(d=1\); two phases, A-2B-A, identical plates with
  the middle one turned 180°), \(m=1.5\) mm, ratio 102:1.  The ring
  roots are at 78 mm, so the drum radius is \(r\approx 82\) mm.  The
  path contact ratio is 9.2 per flank.

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   stem             drum        motor            
  ───────────────────────────────────────────────
   0.25 m/s         3.0 rad/s   3,000 rpm        
   1 m/s            12.2 rad/s  11,900 rpm       
   2 m/s (pothole)  24.4 rad/s  23,800 rpm       
   1 kN             82 N·m      0.80 N·m (ideal) 
   3 kN             246 N·m     2.4 N·m (ideal)  
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   at the motor shaft                                          inertance at the stem 
  ───────────────────────────────────────────────────────────────────────────────────
   \(J=10^{-6}\,\mathrm{kg\,m^2}\) (small polymer rotor)       1.5 kg                
   \(J=5\times10^{-6}\)                                        7.7 kg                
   \(J=2.5\times10^{-5}\) (order of a 400 W industrial servo)  39 kg                 
   plates, 0.3 kg orbiting at \(e=1.49\) mm                    1.0 kg                
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  A car's unsprung mass per corner is a few tens of kg, so a
  conventional servo motor would dominate the ride.  The design wants a
  rotor of very low inertia that is fast and low-torque.  The ratio
  makes it fast and low-torque, but not, by itself, low in inertance
  (below).  The controller can cancel some of the residual inertance, at
  the cost of power and bandwidth.  Notes:

  Gear loads
        3 kN on an 82 mm drum is about 250 N·m.  Size the module, face
        width and material for peak loads, assuming load is shared over
        only part of the teeth geometrically in contact.  Steel or
        sintered teeth are likely; the motor can be mostly polymer.
  Speed
        20,000+ rpm in rare events.  The plates must be balanced (A-2B-A
        or mirrored), and the crank and eccentric bearings rated for it
        – or the ratio lowered and the drum enlarged.
  Fail-safe
        shorted permanent-magnet windings give velocity-proportional
        damping with no power.  A switched-reluctance machine produces
        nothing unexcited, so pair it with a passive damper or bypass.
  Stroke
        150 mm on an 82 mm drum is 0.29 rev, well within one wrap of
        each band.  Band thickness against drum radius sets the
        bending-fatigue life.


4.1 The Rotor Sets the Inertance
────────────────────────────────

  Size the rotor to the peak torque, \(T=Fr/(N\eta)\), at a torque per
  rotor volume \(\sigma\): its volume is \(V=T/\sigma\), and a solid
  rotor of length \(L\) has radius \(r_{rot}^2=V/(\pi L)\) and inertia
  \(J=\tfrac12\rho V r_{rot}^2\).  Then

  \[ b=J\Big(\frac{N}{r}\Big)^2=\frac{\rho F^2}{2\pi
  L\,\eta^2\sigma^2}. \]

  The ratio \(N\) and drum radius \(r\) cancel: they set the rotor's
  radius and speed, not the inertance it adds.  That depends on the peak
  force, squared, on the rotor's length, and on its torque density,
  squared.  Air-cooled industrial machines are rated roughly 7–30
  \(\mathrm{kN\,m/m^3}\) continuous; short peaks allow more.  For steel
  and \(\eta=0.9\):

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   peak force, \(\sigma\)  \(L=20\) mm  50 mm   100 mm  200 mm  \(L\) for 5 kg 
  ─────────────────────────────────────────────────────────────────────────────
   2 kN, 30 kN·m/m³        343 kg       137 kg  69 kg   34 kg   1.37 m         
   2 kN, 60 kN·m/m³        86 kg        34 kg   17 kg   8.6 kg  0.34 m         
   1 kN, 60 kN·m/m³        21 kg        8.6 kg  4.3 kg  2.1 kg  86 mm          
   0.5 kN, 30 kN·m/m³      21 kg        8.6 kg  4.3 kg  2.1 kg  86 mm          
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  So the machine should be long and thin, as torque-dense as possible
  (which favours permanent magnets over switched reluctance), and sized
  for the force the controller must deliver /quickly/.  A passive damper
  or bypass in parallel can take the rare peaks: it also covers the
  fail-safe case, and lets the machine be sized for the control forces.


4.2 As an Inerter (J-Damper)
────────────────────────────

  Where inertance is wanted, the same hub is an /inerter/: a
  two-terminal element whose force is proportional to the relative
  acceleration of its ends, \(F=b\,a\) (a "J-damper" in racing
  suspensions; also tuned inerter dampers for structures, and power
  take-offs tuned to the sea in wave energy).  A flywheel of inertia
  \(J\) on the high-speed shaft adds \(J(N/r)^2\):

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   pair, drum 37 mm  flywheel (steel)  \(b\)   moving parts  at 1 g          
  ───────────────────────────────────────────────────────────────────────────
   41/39, 20.5:1     none              2.4 kg  0.61 kg       23 N            
   41/39, 20.5:1     80 × 10 mm        99 kg   1.0 kg        970 N, 36 N·m   
   101/100, 101:1    60 × 10 mm        784 kg  0.87 kg       7.7 kN, 285 N·m 
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  The inertance makes the force; the machine only damps (recovering
  energy) or tunes, so a small switched-reluctance machine suffices –
  and, with no magnets, unexcited it adds neither drag nor cogging, so
  the device falls back to a pure inerter.  The limits move to the
  mechanism: the teeth and bands carry \(b\,a\) at the peak acceleration
  (the 101:1 example's 285 N·m at 1 g is far beyond its 0.6 mm teeth);
  backlash and friction distort an inerter, and the increaser's losses
  appear as parasitic damping; the stroke is limited by the band wrap.


4.3 A 3D Model
──────────────

  <./out/hub-cutaway.png>

  `hub.html' (live: <https://pjkundert.github.io/ikona-style/hub.html>)
  is an experimental 3D model of such a hub, with the sizing above built
  in.  A 41/39 pair (20.5:1; \(d=2\), so the A-2B-A plates are identical
  and assembled alike, any crank count suits, and the two phases' meshes
  are half a tooth apart) has its plates held non-rotating by five
  crankshafts journalled in the housing.  The ring is the band drum, and
  a central eccentric shaft carries the rotor of a switched-reluctance
  machine, whose stator, windings and inverter are on the housing.  It
  animates a stem input, lights the phase being excited (generating
  while damping, motoring while pushing), and reports speeds, torques,
  force capability and the inertance of each part, as a shock absorber
  or, with a flywheel, as an inerter.  `hub.html?embed' is a compact
  view for embedding in another page.  Other tooth pairs (20/19, 21/20,
  101/100), two plates instead of three, and 6/4, 8/6 or 12/8 machines
  can be chosen.  `test/hub.test.mjs' checks the model's plate poses
  against the tooth outlines, and the commutation.

  <./out/hub-bands.png>


4.3.1 Through-bore crank drive
╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌

  <./out/hub-crank-drive.png>

  Set *Drive layout* to *crankshafts · through bore*, or open [the
  crank-driven model]. The front and rear housing openings align with
  the swept pinion bores. This layout uses a 38 mm ring-root radius to
  leave material around the crank bores, and fits zero to six motors on
  one end of the housing. The rotor-radius readout shows the effective
  radius if the can needs to shrink to clear its neighbours, the bore or
  the housing.  The centre-mounted flywheel is only available with the
  central drive.

  Change *Motor clocking* to compare aligned and staggered rotor
  sets. The model estimates signed torque from the derivative of a
  smoothed pole-overlap curve. It excites each motor's strongest phase
  for the commanded torque sign. Reversing stem velocity and switching
  between motoring and generating exercises all four quadrants. Torque
  coverage reports the fraction of a sampled rotor pitch with available
  torque in each direction. Ripple is the normalized peak-to-peak
  variation divided by the mean. At zero speed the animation leaves the
  coils off. The model omits the electrical, magnetic saturation and
  thermal limits of a real drive.

  With the 41/39 pair, a 12 mm clear bore and five staggered 6/4
  machines of rotor radius 4.5 mm and stack length 60 mm, the model
  gives full sampled coverage and about 4% ripple.  Summing the
  per-rotor TRV estimates at 30 kN·m/m³ gives a 0.57 N·m upper bound
  (246 N at the stem). The rotors add about 0.16 kg of inertance. At its
  individual TRV estimate, each motor contributes about 46 N of
  tangential force across its crank's lobes.


[the crank-driven model]
<https://pjkundert.github.io/ikona-style/hub.html?drive=cranks&len=60>


4.4 Hand-driven 3D-print demonstrator
─────────────────────────────────────

  A printed demonstrator runs a 61/60 pair the way the hub does, seen
  from the ring. The ring is a tray on the desk, and a hand-turned
  carrier holds four crank pins, whose keyed cams carry the pinion
  through stock bearings. The pins spin at 61:1 relative to the
  carrier. See <https://pjkundert.github.io/ikona-style/hub-print.html>
  for the 3D model, exploded along its axis, and [the print guide] for
  how it works, the parts, the hardware list and assembly.


[the print guide] <file:README-print-hub.org>


5 Four-crank robotic joint
══════════════════════════

  <./out/joint.png>

  Open `hub-print.html?servo' with `make demo'. Set Explode to zero for
  the assembled geometry. Hide the shell or select a section to see how
  the D-shafts drive the pinions.  The fixed end carriers clamp a hollow
  sleeve between them with four axial M3 ties.  The shell is the slow
  output. Each shaft passes through both carriers and projects 16 mm
  beyond the motor face. The four motor envelopes are 28 mm in diameter.

  With a 64/63 pair, one shaft revolution advances the ring by 1/64
  turn. All four D-flats face the same direction at assembly. Each shaft
  takes cams A, B, C and D in that order. In the cam's own frame, rotate
  the D cut by 0, -90, -180 and -270 degrees relative to the first
  cut. This gives throws at 0, 90, 180 and 270 degrees in the assembled
  frame. Rotate the identical pinions through the same positive quarter
  turns relative to A. The tooth meshes are in step because 64 divides
  evenly by four.


5.1 Bore and bearing package
────────────────────────────

  The 146 mm shell example has a 41.99 mm nominal passage, a 6 mm sleeve
  wall and 0.5 mm radial running clearance at the closest point of each
  orbit. Four 8 mm shafts run in eight 688 bearings. Sixteen 6802
  bearings carry the cams.  The maximum bore radius for the circular
  seats and equal web constraints is

  \[ r_{clear} = r_{root,pinion} - 2(r_{seat}+w) - e - g - t. \]

  Here \(w\) is the minimum web on both sides of the bearing seat, \(e\)
  the throw, \(g\) the running gap, and \(t\) the sleeve wall. The model
  reserves additional material for any inward tooth offset. Adjust the
  ring root radius and web in the viewer to compare envelopes. At a 2.5
  mm web the nominal passage increases to 59.64 mm for a 166 mm shell.


5.2 Load sharing and reversal
─────────────────────────────

  Each shaft drives all four plates. The four mesh zones travel together
  around the ring, separated by 90 degrees. Equal forces in one
  transverse plane cancel the net lateral force and the first ovalizing
  harmonic. Four-lobed distortion can remain. The axial separation of
  the plates leaves a rocking couple even with equal load. A 25 percent
  torque share per zone is a design target.  Shaft torque commands alone
  cannot enforce it. Check the split with four instrumented mesh
  reactions and measure shell deflection at several angles.

  Zero flank clearance represents the ideal conjugate profiles. To
  assess lost motion, lock the input shafts, reverse a measured output
  torque, and record the output angle through zero load. Bearing play,
  keyed fits, elastic twist and flank clearance all matter. Opposed
  preload needs a separate compliance and thermal study before assigning
  a backlash or torque rating.


5.3 Study parts
───────────────

  `make nix-print-servo' generates `out/print-servo/assembly.scad', a
  bill of materials and individual STL files. The print example allows
  0.15 mm normal tooth relief and 0.05 mm radial seat and cam allowance,
  giving a 41.19 mm passage. Use `node scripts/export-hub.mjs servo
  out/print-servo --radius 64 --webmm 2.5' to change the geometry. The
  ring file is named `tray.stl'.  The annular output supports and motors
  are space reservations. Shaft and bearing retention, axial spacers,
  fastener ends, motor couplings and mounting details still need design
  before powered operation.


6 Using the Code
════════════════

  ┌────
  │ import { plateLayout } from './src/index.js';
  │ plateLayout({ ringTeeth: 101, pinionTeeth: 100, plates: 3, cranks: 6 });
  │ // { identical: { q: 2, rotateDeg: [0, 240, 120] }, meshStagger: [0, 0.667, 0.333],
  │ //   shakingForce: 0, shakingCouple: 1.732, ... }
  │ plateLayout({ ringTeeth: 102, pinionTeeth: 101, plates: 2, phase: [0, 1, 0], widths: [1, 2, 1] });
  │ // A-2B-A: { identical: { rotateDeg: [0, 180, 0] }, shakingForce: 0, shakingCouple: 0, ... }
  │ 
  │ import { hubLayout, hubSizing } from './src/hub.js';     // the damper hub of hub.html (experimental)
  │ hubSizing(hubLayout(), { rotorRadius: 14, stackLength: 20 }, { Fpeak: 2000 });
  │ // { ratio: 20.5, rpmPerMs: 5291, Treq: 4.01, Tcap: 0.37, Fcap: 184, bTotal: 2.4, bSized: 343, ... }
  └────

  `node scripts/render-plates.mjs 41/40 3 6' draws a layout
  (`out/plates-41-40-N3.png').
