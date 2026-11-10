           ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
             DERIVING IKONA-STYLE GEAR TEETH FROM A PATH OF
                                CONTACT

                             Perry Kundert
           ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━


                               2026-11-10


The `derived' profile (`src/derived.js') builds both tooth flanks of an
internal gear pair with a small tooth difference from one analytic
curve: a path of contact shaped as an Archimedes spiral about the pinion
centre, kept away from the line of centres.  Willis's condition fixes
the motion along that path, and each flank is the exact conjugate of it.
Everything else – tip and root radii, fillets, the root wall, the
contact ratio and the limits – follows from a handful of free shape
numbers.  This note gives the equations, where they come from, and the
function that implements each.

Table of Contents
─────────────────

1. Sources
2. Frames and the Speed Ratio
3. The Path of Contact
4. Willis Timing and the Conjugate Flanks
5. Limits
6. Tips, Sockets and Roots
7. Free and Derived Quantities
8. Verification
9. Code Map


1 Sources
═════════

  The equations are first principles, from public sources:

  Willis's condition
        the common normal at every contact point passes through the
        pitch point (R. Willis, /Principles of Mechanism/, 1841).
        Equivalently, the equation of meshing \(\mathbf n \cdot \mathbf
        v_{12} = 0\) (F. L. Litvin and A. Fuentes, /Gear Geometry and
        Applied Theory/, 2nd ed., Cambridge University Press, 2004).
  Path of contact first
        choose the path of contact, then derive both flanks as its
        conjugates (Litvin; also J. R. Colbourne and S. Berlinger, US
        6,178,840, "Gear form constructions").
  Internal pair, small tooth difference
        a smooth path of contact – "a suitable curve for this purpose is
        an Archimedean spiral" – confined to one side of the line of
        centres, so no tooth contacts as it passes through the line of
        centres, and there is no tip interference even at a tooth
        difference of one (B. A. Koriakov-Savoysky et al., US 5,505,668,
        "Gear system", priority CA 2,129,188, 1994; assigned to Ikona
        Gears Ltd.; expired).  The design checks particular to internal
        pairs are in J. R. Colbourne, "The Geometric Design of Internal
        Gear Pairs", /Gear Technology/, 1990.

  Here the spiral is taken about the pinion centre and the flanks are
  integrated in closed form up to one quadrature.  No tooth outline from
  any drawing or product is used.  Ikona is a name used by Ikona Gears;
  this project is not affiliated with them.


2 Frames and the Speed Ratio
════════════════════════════

  Ring centre \(O_1=(0,0)\), pinion centre \(O_2=(0,e)\), tooth counts
  \(Z_1\) and \(Z_2=Z_1-d\).  For the teeth to roll at the ratio
  \(Z_1:Z_2\), the pitch point \(P\) lies on the line of centres at

  \[ R_1=\frac{e\,Z_1}{d},\qquad R_2=\frac{e\,Z_2}{d},\qquad
  P=(0,R_1),\qquad P-O_2=(0,R_2). \]

  The tooth module \(m\) fixes the /reference/ radii \(r_i=Z_i m/2\) on
  which the teeth are sized; they are not the pitch radii.  We work in
  the carrier frame: \(\varphi\) is the pinion's rotation relative to
  the carrier and the ring's is \(\psi=k\varphi\), \(k=Z_2/Z_1\).  With
  the ring fixed and the carrier (eccentric) as input, the pinion spins
  at \(-d/Z_2\) of the input; with the pinion prevented from spinning,
  the ring turns at \(d/Z_1\) of it.


3 The Path of Contact
═════════════════════

  An Archimedes spiral about the pinion centre, mirrored on both sides
  of top dead centre (\(s=\pm1\)):

  \[ C_s(\theta)=O_2+\rho(\theta)\,(s\sin\theta,\ \cos\theta),\qquad
       \rho(\theta)=a+b\theta, \qquad \theta\in[\theta_1,\theta_2]. \]

  The window is set by the tangential slip \(\tau=e\sin\theta\) of a
  pinion tooth across its ring socket, \(\theta_i=\arcsin(\tau_i m/e)\),
  so it is symmetric by construction.  The two spiral coefficients
  follow from the tooth proportions,

  \[ a=r_2+h\,m-b\,\theta_1,\qquad b=\frac{-w\,m}{\theta_2-\theta_1}, \]

  with \(h\) the pinion tip height above \(r_2\) and \(w\) the working
  depth (both free, in modules).  So \(a\) and \(b\) are fixed by
  \(R_2\) (through \(e\), \(Z\), \(d\)), \(m\), and two shape numbers.
  (`derivePath')


4 Willis Timing and the Conjugate Flanks
════════════════════════════════════════

  The common normal at a contact point passes through \(P\): \(\mathbf
  n=(C-P)/|C-P|\).  With the pinion at \(\omega_2\) and the ring at
  \(k\omega_2\), the relative velocity at \(C\) is \(\omega_2
  J[(C-O_2)-kC]\), and \(\mathbf n\cdot\mathbf v_{12}=0\) fixes the
  motion along the path.  For the spiral this reduces to

  \[ \frac{d\varphi}{d\theta}=-s\left[1+b\left(\frac{1}{R_2\sin\theta}
  -\frac{\cos\theta}{\rho(\theta)\sin\theta}\right)\right], \]

  integrated by the trapezoid rule.  The conjugate flanks follow by
  unwinding each gear's rotation:

  \[
       p(\theta)=\mathrm{Rot}(-\varphi)\,(C-O_2)\quad\text{(pinion)},\qquad
       q(\theta)=\mathrm{Rot}(-k\varphi)\,C\quad\text{(ring)}. \]

  In polar form the pinion flank is especially simple – its radius is
  the path radius:

  \[ r_p(\theta)=\rho(\theta)=a+b\theta,\qquad
       \alpha_p(\theta)=\tfrac{\pi}{2}+s\,b\,F(\theta)+c_0, \qquad
       F(\theta)=\frac{\ln\tan(\theta/2)}{R_2}-\int\frac{\cos
       t}{(a+bt)\sin t}\,dt. \]

  The constant \(c_0\) sets the tooth thickness \(t\) (a fraction of the
  pitch) at mid-flank.  (`derivePath', `computeDerivedPair')


5 Limits
════════

  Undercut
        \(d\beta/d\theta\) (the bracket above) changes sign where
        \(\rho(\theta)=R_2\cos\theta\); past it the flank folds back, so
        the window ends at \(\theta_U-0.02\).
  Bottom dead centre
        the pinion tip's farthest point from \(O_1\), \(r_{t2}-e\), must
        pass under the ring tip: \(e \ge r_{t2}-r_{t1}+cm\).  Reported
        as `limits.bdcClearance'.
  Contact ratio
        per flank, the pinion rotation spent on the path over the pitch,
        \(\varepsilon=|\varphi(\theta_2)-\varphi(\theta_1)|\,Z_2/2\pi\).
  Half pitch
        each flank must stay inside half a tooth pitch, or the tooth is
        too thick or too thin.


6 Tips, Sockets and Roots
═════════════════════════

  Flank extension
        each exact flank continues past its own end of contact by
        \((\mu+r_c)\,m\): the pinion past \(\theta_1\),
        \(\rho(\theta_1-\Delta_1)=\rho(\theta_1)+(\mu+r_c)m\); the ring
        past \(\theta_2\),
        \(|C(\theta_2+\Delta_2)|=|C(\theta_2)|-(\mu+r_c)m\).
  Tip fillet
        each tip corner becomes the circle of radius \(r_c m\)
        (`tipRadius') tangent to the flank and the tip circle, so it
        starts at least \(\mu m\) (`tipMargin') beyond the last contact
        point: the working flank stays exact.
  Socket relief
        the root circles sit \(s\,m\) (`socketRelief') below the mating
        tip's deepest reach, at top dead centre: \(r_{f1}=r_{t2}+e+sm\),
        \(r_{f2}=r_{t1}-e-sm\).
  Root wall
        below the lowest contact point a tangent transition (an arc, or
        a G1 cubic) turns the flank into a straight radial wall – no
        undercut, no lean – that meets the root circle with a tangent
        fillet equal to the mating tip radius.  The wall starts where
        the mating tip's swept envelope \(\epsilon(r)\) is at least
        \(c_w m\) (`wallClearance') away:
        \(\min_{r}\big(\epsilon(r)-\alpha_W\big)\,r \ge c_w m\).


7 Free and Derived Quantities
═════════════════════════════

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Inputs      \(Z_1\), \(d\) (hence \(Z_2\)), \(m\), \(e\)                                                                                                                      
   Free shape  slip window \((\tau_1,\tau_2)\), tip height \(h\), working depth \(w\), thickness \(t\), tip radius \(r_c\), margin \(\mu\), relief \(s\), wall clearance \(c_w\) 
   Derived     \(R_1,R_2\); path \(a,b,\theta_i\); timing \(\varphi(\theta)\); both flanks; tip and root radii; \(\varepsilon\); limits                                          
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Defaults (`DERIVED_DEFAULTS', in modules): \(\tau=(0.41,0.87)\),
  \(h=0.30\), \(w=1.14\), \(t=0.5\), \(r_c=0.12\), \(\mu=0.02\),
  \(s=0.08\), \(c_w=0.02\).  The default offset puts a pinion tooth's
  mid-contact pose \((\rho_0,\tau_0)=(0.256,0.640)\,m\), relative to its
  socket, on the path:

  \[ e=\sqrt{(d/2+\rho_0)^2+\tau_0^2}\;m \qquad (0.99\,m,\ 1.41\,m,\
  1.87\,m,\ 2.35\,m\ \text{for}\ d=1..4). \]

  The solver `constraints()' returns consistent values and the valid
  range of each.


8 Verification
══════════════

  `npm test'
        zero interference for \(d=1..4\) at \(Z_1=30,60,80\); contiguous
        contact groups on opposite flanks either side of the (unloaded)
        centre tooth; no corners; no undercut; root-wall clearance;
        multi-plate clocking (README-servo.org).
  `make verify'
        a full pinion revolution for 10/9, 20/19, 30/28, 40/39 and
        80/78, with and without backlash: maximum penetration below
        \(10^{-5}\,m\), meshing residual \(\approx 0\)
        (`out/verify.txt').
  `make data'
        exact polygon intersection (`scripts/exact-overlap.py'), outline
        continuity and root clearance (`data/').

  Teeth per flank within \(0.002\,m\) (mean of the two sides) and the
  path contact ratio:

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   \(d\)  \(Z_1=30\)  \(Z_1=60\)  \(Z_1=80\)  path \(\varepsilon\), \(Z_1=60\)  window, \(Z_1=60\) 
  ─────────────────────────────────────────────────────────────────────────────────────────────────
       1         3.5         6.0         8.5                              5.49  24.5°..57.2°       
       2         2.0         4.5         5.5                              3.56  16.9°..38.1°       
       3         2.0         3.0         4.5                              2.52  12.7°..27.7°       
       4         1.5         2.5         3.5                              1.98  10.1°..21.8°       
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  <./out/derived-80-78-0.png>

  /80/78 at the default offset: pinion teeth in contact, coloured by
  flank, either side of top dead centre./


9 Code Map
══════════

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Equation / step                                          Function                                           
  ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
   pitch radii, spiral \(a,b\), window                      `derivePath' (`src/derived.js')                    
   \(d\varphi/d\theta\), flanks \(p,q\)                     `derivePath', `computeDerivedPair'                 
   tips, sockets, root wall                                 `computeDerivedPair' (`roundTip', `rootBlend')     
   offset \(e(d)\)                                          `poseRuleEccentricity', `POSE'                     
   valid ranges                                             `constraints' (`src/constraints.js')               
   contact detection                                        `contactsAt', `measurePath' (`src/contact.js')     
   interference, \(\mathbf n\cdot\mathbf v_{12}\) residual  `interferenceCheck' (`src/interference.js')        
   phased plates                                            `plateLayout', `plateRingOffset' (`src/plates.js') 
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
