           ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                 A THROUGH-BORE IKONA-STYLE ROBOT JOINT
              Four cranks, two-sided contact and a polymer
                           reducer experiment

                             Perry Kundert
           ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━


                               2026-12-30


1 Design decision
═════════════════

  Keep the four cranks mechanically coupled through all four
  pinions. Start with one driven shaft and three followers. Add motors
  for power and load sharing once the passive mechanism reverses
  cleanly. Reserve opposing motor torque for a separate experiment if
  measured free play warrants it.

  <./out/joint.png>

  /Quarter cutaway, partly exploded./ The stationary tube ties the end
  carriers together around a passage for cables or hoses. Four parallel
  shafts pass through both carriers. On each shaft, four eccentric
  sleeves have the same offset and the D-flat indexed in quarter
  turns. Each plate sees four cams in phase. The plates orbit without
  spinning and drive the common output shell.

  The 64-tooth shell advances one tooth per crank revolution, giving
  64:1.  The four 63-tooth plates put the mesh in four quadrants. Equal
  reactions cancel the net radial force and the two-lobed ovalizing
  component. A four-lobed distortion and a rocking couple across the
  stack can remain.  Shaft alignment, bearing fits and carrier
  flexibility determine how nearly the four loads match. Distributed
  drive alone cannot guarantee this.

  Build a bench reducer with replaceable wear parts first. The print
  files clear a 41 mm passage but deliberately leave room between the
  teeth.


2 Does Galaxie use Ikona teeth?
═══════════════════════════════

  The public designs describe three different ways to make many
  contacts.  There is no evidence in the sources below that either
  Galaxie uses an Ikona pinion or a simplified one-sided version of its
  profile.


2.1 Where the spiral appears
────────────────────────────

  In the [Ikona-style derivation], the designer prescribes a /path of
  contact/ about the pinion centre, \(r=a+b\theta\). The common normal
  through the pitch point determines the two conjugate flanks. Each
  tooth stays fixed in its gear. Mirrored paths on opposite sides of the
  line of centres provide contacts for the two directions of torque.

  In [WITTENSTEIN's original Galaxie], an input polygon drives
  individual teeth radially in guides. The manufacturer describes the
  /tooth flank/ itself by a logarithmic spiral, \(r=a\exp(b\theta)\),
  and describes area contact with the internal gear. These spiral
  equations describe different objects. Simply replacing one equation in
  our path generator would leave out the independent motion of every
  guided tooth.


[Ikona-style derivation]
<https://pjkundert.github.io/ikona-style/docs/README-derivation.pdf>

[WITTENSTEIN's original Galaxie]
<https://www.wittenstein-group.com/int-en/press/article/galaxie-accepted-among-scientists-as-an-independent-gearbox-type>


2.2 The closer commercial comparison
────────────────────────────────────

  The [miniature Galaxie SAG] changes the direction of motion. A disc
  with two high points advances guided crown teeth axially around the
  circumference.  Several flanks on each head engage a helically toothed
  face wheel. The resulting screw action turns the output. WITTENSTEIN
  describes many simultaneous area contacts and zero backlash over
  service life. Its description does not establish the original radial
  design's spiral law for these crown teeth.

  Two WITTENSTEIN patents make the distinction particularly clear.

  • [EP 3 982 004 B1, claim 1] shows an axially movable pin with a
    widened head carrying multiple teeth. Count the guided pins
    separately from the working flanks.
  • [EP 4 012 229 A1] describes bearing segments between the cam disc
    and pins, with curved supports, and an axially adjustable setting
    element.  The assembler can set backlash and then fix the adjustment
    relative to the housing. This offers a way to compensate for stack
    tolerances.

  These are design disclosures. They leave the production adjustment,
  individual flank forces and exact contact sequence of a purchased SAG
  unconfirmed. The useful lesson for a polymer joint is to provide a way
  to correct fit after manufacture. Axial shimming alone will not close
  the transverse gaps in our straight, constant-section teeth.


[miniature Galaxie SAG]
<https://www.wittenstein-group.com/int-en/press/article/wittenstein-presents-new-miniaturized-galaxie-gearbox>

[EP 3 982 004 B1, claim 1]
<https://patents.google.com/patent/EP3982004B1/en#claims>

[EP 4 012 229 A1] <https://patents.google.com/patent/EP4012229A1/en>


3 What happens at reversal?
═══════════════════════════

3.1 Contact and load
────────────────────

  Colbourne and Liu's [AGMA 05FTM10 finite-element study] describes
  simultaneous opposite-flank contact and the option of thinning teeth
  slightly to ease assembly. The latter leaves some backlash. In one
  five-pair example the individual load shares span about 16 to 22
  percent. That example cannot supply a load rating for our geometry.

  With exact two-sided contact, the output can react torque of either
  sign without first crossing a gap. Elastic twist under load is
  compatible with zero geometric backlash. On unloading, recoverable
  deformation brings the surfaces back together. The onset of separation
  depends on initial compression. An unloaded flank that merely touches
  can separate under even a small torque. A finite unloading threshold
  requires some initial compression or an equivalent constraint.

  A first model for contact \(i\) uses signed normal moment arm \(h_i\),
  output twist \(\theta\), local stiffness \(k_i\) and signed initial
  gap \(g_i\).

  \[ F_i=k_i\max(0,h_i\theta-g_i),\qquad T=\sum_i h_i F_i .  \]

  Positive gaps close progressively, so extra teeth /can/ join under
  load.  Negative gaps represent interference. Solve for equilibrium in
  both directions, then add plate and ring compliance. Polymer creep,
  wear and seat movement can change the gaps without a visibly bent
  tooth.


[AGMA 05FTM10 finite-element study]
<https://www.scribd.com/document/867366629/05FTM10>


3.2 What the current polygons predict
─────────────────────────────────────

  Run `node scripts/servo-througbore.mjs'. At 128 phases over one tooth
  period the unrelieved derived pair has 6 to 7 nearby teeth per flank
  (mean 6.54 on each side, radial tolerance 3.88 micrometres). This
  proximity test alone cannot establish contact pressure or exact zero
  play.

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Pinion inset per flank (mm)  Free output travel (arcmin)
  ──────────────────────────────────────────────────────────
                          0.01  1.11 to 1.14
                          0.05  5.67 to 5.69
          0.15 (print default)  17.03 to 17.08
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  The script locks one plate at each of 32 phases and rotates the ring
  in each direction to first interference using the export polygons. It
  sums the two angles. The four ideal indexed plates repeat the same
  mesh phase.  Real errors can narrow this interval by binding or widen
  it through bearing play. At a 60 mm normal arm, a 0.3 arcmin total
  window allows only about 2.6 micrometres per side. This is a scale
  estimate. Commercial lost motion includes a specified loading
  procedure.


4 A fair commercial target
══════════════════════════

  Compare the bare reducer with the [Galaxie SAG gearbox data]. The
  SAG110 is the closest match in ratio and clear bore. Keep the motor,
  encoder, brake and controller budget separate.

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Reducer                        SAG090  SAG110  Four cranks
  ────────────────────────────────────────────────────────────
   Reduction                          60      61  64
   Outside diameter (mm)              90     110  146
   Clear bore (mm)                    31      41  41.2
   Axial length (mm)                55.5    59.6  40 faces
   Mass (kg)                         1.5     2.5  unknown
   Nominal torque (Nm)                70     120  untested
   Max. acceleration torque (Nm)     150     250  untested
   Lost motion (arcmin)              0.3     0.3  untested
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  The study measures 40 mm across the carriers, excluding shaft
  extensions, retention and couplings. The modeled motors extend the
  assembly to 74 mm.  The shell occupies 33% more diameter than
  SAG110. Increasing the ring root radius from 64 to 74 mm gives about
  60 mm ideal bore at 166 mm OD.

  The SAG110 lists 0.5 arcmin hysteresis loss and 1.5 arcmin
  transmission accuracy alongside its zero-backlash claim. Its
  low-torque stiffness below 15 Nm is 30 Nm/arcmin. For example, 9 Nm at
  that slope produces 0.3 arcmin of elastic twist. Specify the load when
  quoting angular error.


[Galaxie SAG gearbox data]
<https://www.wittenstein-group.com/int-en/product/miniaturized-galaxie>

4.1 Complete powered joints
───────────────────────────

  The [SAGM110 actuator] has a 35 mm passage and weighs 4.5 kg. The
  [gearbox and actuator drawings] show how motor and feedback packaging
  consume space. Route actual connectors through the joint and measure
  the passage after adding shaft couplings, encoder and cable
  protection.

  Other comparisons for a hollow robot joint include the strain-wave
  [Harmonic Drive FHA-25C] at [100:1] (32 mm bore, 75 Nm continuous, 230
  Nm maximum) and the cycloidal [SPINEA DriveSpin DSH155 at 109:1] (40
  mm bore, 260 Nm rated, 650 Nm acceleration/braking). Compare these at
  matched speed, cooling, reversing duty and overturning load.  Their
  peak figures serve different duty limits.


[SAGM110 actuator]
<https://www.wittenstein-group.com/en-us/product/miniaturized-galaxie-actuator>

[gearbox and actuator drawings]
<https://www.wittenstein.de/download/flyer-mini-galaxie-gearbox-actuator.pdf>

[Harmonic Drive FHA-25C]
<https://www.harmonicdrive.net/_hd/content/documents1/GENERAL-catalog.pdf#page=11>

[100:1]
<https://www.harmonicdrive.net/_hd/content/documents1/FHA-C_Ratios.pdf#page=5>

[SPINEA DriveSpin DSH155 at 109:1]
<https://www.spinea.com/en/products/drivespin/hollowshaft/dsh155>


5 Can a polymer reducer reach 90 / 50 / 10?
═══════════════════════════════════════════

  Treat the proposed percentages as three acceptance tests against one
  SAG110 at the same duty. No comparable endurance data or volume quote
  has been established here.


5.1 90 percent of torque
────────────────────────

  Target 108 Nm nominal and separately 225 Nm during acceleration.
  Emergency stops require their own qualification. At 108 Nm and a 60 mm
  effective arm the total normal force is about 1800 N. Perfect sharing
  gives 450 N per 5 mm plate, or 90 N/mm of face width across its mesh.
  Test one plate at that load before crediting four-way sharing. Local
  contact stress still depends on curvature, material and alignment.

  At an assumed 85% efficiency and equal motor torque, each shaft needs
  \(108/(64\times4\times0.85)=0.496\) Nm. Across its four lobes the
  equivalent tangential force at 1.92 mm eccentricity is 259 N, rising
  to 539 N at the acceleration target. Individual bearing reactions also
  depend on radial forces, bending and assembly errors. At 30 rpm
  output, the inputs turn at 1920 rpm and 339 W leaves the
  joint. Roughly 60 W must leave as reducer heat, plus separate motor
  losses. The 28 mm motor envelopes have no verified continuous
  rating. To equal the SAG110's 48 Nm/kg at 108 Nm, the complete reducer
  must weigh at most 2.25 kg.

  The default print has only 1.48 mm of cam wall at the thin side and
  2.5 mm of plate web. A crushed D-flat or oval bearing seat could limit
  torque before the teeth do. Retain metal cams and bearing inserts for
  a first production trial. Compare ABS and nylon by sustained hot load
  and post-dwell recovery, then remeasure nylon after humidity
  conditioning.


5.2 50 percent of life
──────────────────────

  Use the same absolute load spectrum within both ratings, ambient,
  mounting and endpoint. Measure cycles to first excess lost motion,
  temperature limit, slip or structural failure. Include loaded dwells
  and restarts. Compare multiple units and report survivors at test end.
  Half of the reference median life requires a measured or documented
  reference median. A short successful demonstration cannot establish
  it.


5.3 10 percent of cost
──────────────────────

  Obtain a delivered gearbox quote \(Q\) at the same batch size. Let
  \(B\) cover everything except the 24 small bearings, including output
  supports, shafts, machining, polymer, assembly, rejected parts,
  testing and amortized tooling. The allowable average small-bearing
  price is \((0.10Q-B)/24\). For illustration only, if \(Q\) were $2,000
  and \(B\) were $140, that leaves $2.50 per bearing. Price the large
  supports first.  An actuator comparison must also include four drives
  and their wiring.  For limited service, compare cost per surviving
  cycle including the labour to change cartridges.


6 Prototype and test sequence
═════════════════════════════

6.1 Hand demonstrator
─────────────────────

  Open [the joint viewer] or run `make nix-print-servo' for
  `out/print-servo'.  Start with the standard clearance and print seat
  and D-flat coupons first. The 23 mm stack has four 5 mm plates with 1
  mm gaps. Check the ring shoulder for print support. Keep the central
  sleeve and four M3 ties clear of the moving plate bores.

  • Use sixteen 6802 bearings (15 by 24 by 5 mm) on the eccentric
    sleeves and eight 688 bearings (8 by 16 by 5 mm) at the carrier
    faces. Quote both in quantity. A 608 skate bearing has an 8 mm bore,
    leaving no room for an eccentric sleeve on the existing 8 mm shaft.
  • The two 120 by 136 by 7 mm output supports are placeholders. For a
    bench trial locate the shell in an external bearing fixture. Select
    real supports, axial retention and moment capacity before powered
    use.
  • With the shell removed, turn each shaft in turn. The plates should
    orbit smoothly and drive the others through the bearings
    alone. Record drag versus angle. Four shafts overconstrain each
    plate, so correct binding here before changing any tooth profile.


[the joint viewer]
<https://pjkundert.github.io/ikona-style/hub-print.html?servo>


6.2 Precision and endurance trials
──────────────────────────────────

  1. Use metal shafts, eccentric sleeves and a stiff reference carrier.
     Measure runout and seat migration. Compare flat-printed ABS and
     conditioned nylon plates in the same supported ring. Record grade,
     orientation, moisture, dimensions and temperature. Progress from
     generous relief to matched, finish-cut flanks. Check both
     directions through a full revolution after every change.
  2. Lock the inputs, measure shell angle independently, subtract
     fixture compliance and sweep torque slowly through zero at several
     phases.  Record free travel, loop width and slope
     separately. Repeat hot, immediately after unloading and after a day
     of recovery. Match the vendor's torque protocol before comparing
     with 0.3 arcmin.
  3. On a guarded rig, increase load from one plate to the full stack.
     Measure tooth patterns, carrier strain, ring distortion and
     temperature.  Compare [printed-gear wear tests] and [polymer gear
     temperature testing] for methods. Qualify molded parts separately
     for shrinkage and creep.
  4. Start the motors with a common speed command and shared torque.
     Opposing currents on shared shafts can load the cranks internally.
     Only if residual play dominates, simulate two independently
     clockable plate groups with equal opposing bias at rest. Measure
     any reduction in reversal error against extra heat, drag, wear and
     lost peak torque.


[printed-gear wear tests] <https://www.mdpi.com/2073-4360/14/10/2064>

[polymer gear temperature testing]
<https://www.mdpi.com/2075-1702/12/3/183>
