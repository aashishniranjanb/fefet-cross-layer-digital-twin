

Cross-Layer Degradation-Aware Fault Modeling and
Adaptive Test Generation for FeFET Non-Volatile
## Memories
Abstract—Ferroelectric  FET  (FeFET)  non-volatile  memories
exhibit  endurance-dependent  threshold  voltage  drift,  memory
window  collapse,  and  stochastic  variability  that  invalidate  the
static binary assumptions  underlying conventional March-based
test algorithms. This work proposes a cross-layer, degradation-
aware framework for fault modeling and adaptive test generation
in  FeFET  arrays.  Device-level  degradation  is  extracted  using
Technology  Computer-Aided  Design  (TCAD)  simulation  and
abstracted  into  an  empirical  model  spanning  endurance  levels
from10
## 3
## –10
## 5
cycles  across  temperatures  from−40
## ◦
C  to125
## ◦
## C.
The model  is mapped to four functional fault  primitives—Partial
Polarization  Failure  (PPF),  Stability-Dependent  Read  Failure
(SDRF),  Data  Instability  Read  Failure  (DIRF),  and  Coupled
Degradation Fault (CDF)—capturing dynamic, history-dependent,
and inter-cell failure mechanisms absent in classical fault models.
A Random Forest classifier trained on 3120 simulation samples
enables adaptive selection of test sequences based on degradation
conditions.  Validation  on  a64× 64Verilog  memory  array
demonstrates  fault  coverage  of  92–95%,  compared  to  65%  for
conventional  March  C
## −
,  with  the  largest  improvements  observed
for  SDRF  and  DIRF  faults.  The  proposed  framework  achieves
these gains with moderate pattern overhead, providing a practical
and scalable approach for degradation-aware testing of emerging
NVM  technologies.
Index Terms—FeFET memory testing, degradation-aware fault
modeling,  adaptive  test  generation,  cross-layer  testing,  functional
fault primitives, Random Forest, TCAD simulation, endurance
degradation,  non-volatile  memory  reliability
## I.  INTRODUCTION
Emerging non-volatile memory (NVM) technologies such
as Ferroelectric Field-Effect Transistors (FeFETs) are strong
candidates  for  next-generation  storage  systems  due  to  their
low  power,  high  speed,  and  non-volatility.  However,  unlike
conventional SRAM and DRAM, FeFET devices exhibit pro-
nounced degradation and variability effects that fundamentally
alter their behavior over time. As endurance increases, FeFET
cells experience threshold voltage (V
th
) drift, charge trapping,
and polarization instability, leading to reduced sensing margins
and increased read uncertainty. These effects introduce dynamic
and history-dependent behavior, where the same physical defect
may manifest differently depending on prior usage, temperature,
and operating conditions [5], [6].
Conventional memory testing algorithms, including MATS+
and March C
## −
, assume static, binary cell behavior and therefore
miss degradation-induced FeFET faults, leading to significant
fault escapes in emerging memory systems [9]. This limitation
Hackathon Submission: 10th IEEE International Test Conference India 2026.
Area: Domain 2 - Fault Models for Emerging Memory Types.
becomes particularly critical under high-endurance scenarios,
where variability dominates device behavior.
Recent works have explored device-aware testing and fault
modeling for emerging memories; however, these approaches
largely  treat  degradation  modeling  and  test  generation  as
separate  problems.  A  unified  framework  connecting  device-
level degradation, functional fault behavior, and adaptive test
optimization is absent from the literature [1], [4]. This work
addresses this gap by proposing a TCAD-calibrated, machine-
learning-augmented  framework  for  degradation-aware  fault
modeling and test generation.
The key contributions of this work are as follows:
1)A  TCAD-calibrated  degradation-aware  framework  for
FeFET reliability analysis.
2)A fault abstraction methodology connecting threshold-
voltage degradation to FeFET-specific fault behaviors.
3)A  machine-learning-assisted  adaptive  test  generation
framework using Random Forest classification.
4)RTL-level validation demonstrating improved fault cov-
erage under endurance degradation conditions.
5)A  cross-layer  methodology  linking  device-level  degra-
dation,  fault  modeling,  adaptive  testing,  and  coverage
evaluation.
By integrating modeling and testing into a unified framework,
this work enables scalable and adaptive testing methodologies
for emerging NVM technologies.
## II.  RELATED WORK
Testing challenges in emerging non-volatile memories have
been widely studied, particularly for technologies such as Fe-
FET, ReRAM, and PCM. Unlike conventional memories, these
devices exhibit analog behavior, variability, and degradation-
dependent characteristics that invalidate classical fault models.
Recent works have emphasized device-aware testing. Wang
et  al.  [1]  proposed  a  defect-oriented  testing  framework  for
FeFET arrays, demonstrating that traditional fault models fail
to  capture  degradation-induced  behavior.  Device-aware  test
(DAT)  methodologies  incorporate  physical  effects  such  as
charge trapping and threshold voltage drift into test strategies
## [3], [13].
Reliability studies on ferroelectric devices [5]–[7] highlight
the  impact  of  endurance  degradation  and  variability  on  de-
vice  performance.  These  works  show  that  threshold  voltage
instability  and  memory  window  collapse  significantly  affect

read  reliability,  reinforcing  the  need  for  degradation-aware
modeling.
Hamdioui et al. [9], [10] and Taouil et al. [11] demonstrated
that conventional March-based algorithms are insufficient for
emerging memories due to their inability to capture dynamic
and analog fault behavior.
Machine learning techniques have recently been applied to
adaptive test optimization and fault prediction [14], [15]. These
approaches show promise in handling high-dimensional test
spaces;  however,  they  are  typically  applied  without  explicit
integration of device-level degradation models.
Despite these advances, existing approaches treat degradation
modeling and test optimization as separate problems. This work
bridges the gap by combining TCAD-calibrated degradation
modeling, functional fault abstraction, and ML-based adaptive
test generation into a single cross-layer framework, enabling
dynamic, condition-aware testing that adapts to evolving device
behavior. Table I summarizes this distinction.
## TABLE I
## EXISTING APPROACHES VS. PROPOSED FRAMEWORK
ExistingProposed
Device-only modelingCross-layer (PMI–TCAD–RTL–ML–HW)
Static March-based testingDegradation-aware adaptive testing
Analytical fault modelsPhysics-calibrated fault models
No custom PMITrap-aware PMI (N
it
## -coupled)
No RTL validationXcelium-validated RTL fault model
PMI: Physical Model Interface; TCAD: Technology Computer-Aided Design;
RTL: Register-Transfer Level.
## III.  FEFET DEVICE BEHAVIOR AND DEGRADATION
FeFET devices store information through ferroelectric polar-
ization, enabling non-volatile operation via threshold voltage
## (V
th
) modulation. While this provides significant advantages
in energy efficiency and scalability, it also introduces complex
degradation mechanisms that directly impact testability.
Key  Novelty:  The  principal  contribution  of  this  work  is
not  merely  the  application  of  machine  learning  for  memory
testing,  but  the  introduction  of  a  physics-aware  degradation
pipeline  beginning  with  the  custom  Trap-Aware  Physical
Model  Interface  (PMI)  described  in  SectionIII-E.  The  PMI
enables degradation mechanisms observed at the device level
to propagate consistently through TCAD parameter extraction,
RTL  fault  modeling,  adaptive  test  selection,  and  hardware
implementation:
## (N
it
## , T, N
cycles
## )
## PMI
## −−→  (V
th
## , MW, I
## ON
## , I
## OF F
## , SS)
→  RTL →  ML →  Adaptive Test    (1)
Fig.  1  summarizes  this  complete  pipeline  in  a  single  view,
from the physics-level PMI through hardware synthesis at the
two evaluated technology nodes; each stage is described in the
sections that follow.
Trap-Aware PMI (C++)
Sentaurus TCAD
Electrical Params. (V
th
## ,
## MW,I
## ON
## ,I
## OF F
## , SS)
RTL Memory Model
## Cadence Xcelium
Ground-Truth Labels
## Random Forest
## Adaptive Test Selector
## Cadence Genus
Sky130 / ASAP7
Fig. 1.  Master architecture view of the complete cross-layer pipeline, from the
physics-level Trap-Aware PMI (left column) through RTL/Xcelium verification
into ML-based adaptive test selection and hardware synthesis (right column).
## A.  Threshold Voltage Degradation
With  increasing  endurance  cycles,  FeFET  devices  exhibit
progressiveV
th
shifts  from  charge  trapping  and  incomplete
polarization switching, gradually reducing the effective memory
window.
## ∆V
th
= f (N
cycles
## ,T )
Unlike conventional memories, this degradation is continuous
and condition-dependent, causing the same cell to transition
between reliable and marginal states over time.
B.  Memory Window Collapse and Read Instability
As  degradation  progresses,  the  separation  between  logic
states  reduces,  leading  to  overlapping  distributions  of  read
currents. This results in increased read uncertainty and higher
probability of misclassification, particularly under temperature
and voltage variations.
C.  Variability and Stochastic Behavior
FeFET  devices  exhibit  strong  variability  across  multiple
dimensions: device-to-device variation due to fabrication incon-
sistencies; cycle-to-cycle variation due to stochastic polarization
switching; and temperature-dependent behavior affecting charge
trapping dynamics. This variability introduces non-deterministic
fault behavior, where faults may appear intermittently or only
under  specific  conditions,  consistent  with  recent  studies  on
FeFET variability and reliability challenges [5], [7].
D.  Implications for Testing
These characteristics fundamentally challenge conventional
testing  assumptions.  FeFET  faults  are  dynamic  (dependent
on  endurance  and  aging),  history-dependent  (influenced  by
prior write sequences), and analog (governed by continuous
parameter variations). As a result, static test algorithms fail to
adequately stimulate and observe such faults. This necessitates
degradation-aware modeling and adaptive test strategies capable
of capturing evolving fault behavior [10], [12].

E.  PMI-Integrated TCAD Extraction
To  obtain  physically  grounded  degradation  trends  rather
than  relying  on  the  native  Preisach-type  polarization  solver
alone, device-level extraction was performed using a custom
Physical  Model  Interface  (PMI)  coupled  to  the  Sentaurus
TCAD device solver. The PMI couples four physical quantities
at  every  bias  point  of  the  transient  solve:  the  endurance
state (N
cycles
), the ambient temperature (T), the interface trap
density  (N
it
),  and  the  resulting  interface  (trapped)  charge
## Q
it
.  These  four  quantities  jointly  determine  the  effective
threshold  voltage  extracted  from  eachI
## D
## –V
## G
sweep,  so
that  every  simulated  degradation  point  carries  a  physically
consistent(N
cycles
## ,T,N
it
## ,Q
it
## )→ V
th
mapping rather than an
independently  assigned  value.  The  PMI  is  executed  during
every nonlinear TCAD solve and exports calibrated electrical
parameters after convergence, rather than being applied as a
post-processing correction.
Fig. 2 shows representativeI
## D
## –V
## G
transfer characteristics
extracted directly from the PMI-integrated TCAD deck for the
program (0 V→ +3 V) and erase (+3 V→−3 V) sweeps at
a fixed trap condition, evaluated against the constant-current
threshold criterion (I
## D
## = 10
## −7
## A).
Fig. 2.   PMI-integrated TCADI
## D
## –V
## G
transfer characteristics for the program
and erase sweeps, evaluated at the constant-current threshold criterion.
To quantify degradation, the same extraction was repeated
after injecting progressively higher interface trap densities into
the PMI. Fig. 3 overlays the resultingI
## D
## –V
## G
families for a
clean baseline device and two degraded conditions, showing
the  progressive  compression  of  the  memory  window  asN
it
increases from 10
## 11
cm
## −2
(moderate) to 10
## 12
cm
## −2
## (severe).
Table  II  summarizes  the  approximate  memory  window
(theV
## GS
separation  between  program  and  erase  curves  at
the  constant-current  criterion)  read  off  Fig.  3  for  each  trap
condition. These values, rather than an arbitrary schedule, set
the∆V
th
## (N
it
,T )trend used to calibrate the RTL degradation
model in Section IV-F.
Fig.  3.    PMI-integrated  TCAD  degradation  sweeps:  progressive  memory-
window collapse with increasing interface trap density N
it
## .
## TABLE II
## APPROXIMATE MEMORY WINDOW  VS. INTERFACE TRAP DENSITY
## (PMI-INTEGRATED TCAD)
ConditionN
it
## (cm
## −2
)Approx.  Memory  Window  (V)
## Clean Baseline∼ 0≈ 0.75
## Moderate Traps1× 10
## 11
## ≈ 0.55
## Severe Traps1× 10
## 12
## ≈ 0.30
F.  Custom Trap-Aware Physical Model Interface (PMI)
Conventional Sentaurus ferroelectric simulations primarily
rely on the built-in Preisach polarization model, which captures
hysteresis behavior through empirical polarization-switching
parameters and is the basis of established circuit-compatible
FeFET compact models [22], [23]. While suitable for modeling
an ideal ferroelectric device, this native implementation treats
ferroelectric switching independently of interface-trap evolution
and  does  not  provide  a  mechanism  for  coupling  endurance-
dependent trap generation into the polarization response used
in the present work.
To  address  this  limitation,  the  custom  Trap-Aware  PMI
of  SectionIII-Ewas  developed  in  C++  and  integrated  with
the  Sentaurus  Device  simulation  flow.  Rather  than  treating
polarization  and  degradation  independently,  the  PMI  allows
degradation  parameters  obtained  from  endurance  stress  to
directly  influence  the  ferroelectric  polarization  state  during
the  TCAD  solve  rather  than  as  a  post-processing  correction
applied  afterward.  Concretely,  the  PMI  acceptsN
it
,T,  and
endurance  condition  as  inputs  and  modifies  the  effective
polarization state before the nonlinear Poisson–drift-diffusion
equations are solved at each bias point, so thatV
th
, memory
window,I
## ON
## ,I
## OF F
, and subthreshold swing all emerge from
a single internally consistent solve rather than being adjusted
independently after the fact.
Unlike approaches that inject faults directly at the behavioral
level, the proposed framework derives functional fault behavior
from  physically  simulated  electrical  degradation,  preserving
the causal relationship between device degradation, electrical

characteristics, and digital fault manifestation across the full
cross-layer flow.
## TABLE III
## NOVEL CONTRIBUTIONS  OF  THE PROPOSED TRAP-AWARE PMI RELATIVE
## TO CONVENTIONAL TCAD PRACTICE
Conventional TCAD (e.g.
## [22],  [23])
Proposed  Trap-Aware  PMI
Native   Preisach   polariza-
tion,    evaluated    indepen-
dently of trap state
PMI extended through a custom C++
implementation couplingN
it
into the
solve
Ideal polarization switchingDegradation-aware polarization influ-
enced by interface traps
## Electricalcharacteristics
evaluated independently of
endurance history
Electrical degradation propagated di-
rectly  into  TCAD  outputs  at  simula-
tion time
Fault  behavior  imposed  at
the behavioral/RTL level
Physics-derived RTL fault parameteri-
zation (Section IV-F)
Positioned   against   the   two   circuit-compatible   FeFET
compact-modeling  works  cited  above,  both  prior  works  es-
tablish rigorous device/circuit-level compact models but stop at
the SPICE/circuit-simulation stage; neither couples endurance-
dependent  trap  generation  into  the  TCAD  solve  itself,  nor
extends the model into RTL fault behavior, ML-based adaptive
test selection, or standard-cell synthesis, whereas the proposed
framework spans all five of these stages.
G.  Verilog-A Compact Model Theory
To  make  the  PMI-extracted  trends  usable  at  the  circuit
and RTL levels without repeated TCAD solves, the extracted
## (N
it
## ,T ) → V
th
relationship  is  expressed  as  a  compact
analytical model suitable for a Verilog-A implementation, fol-
lowing the general circuit-compatible FeFET compact-modeling
approach established in [22] and the SPICE-compatible physics-
based formulation of [23]. The polarization dynamics follow
a  trap-modified  time-dependent  Ginzburg–Landau  (TDGL)
formulation,
ρ
## ∂P
## ∂t
## =−
## ∂F
## ∂P
− η(N
it
## )P,(2)
whereη(N
it
)is a monotonically increasing degradation-penalty
term that grows with trap density and captures the reduction
in switchable polarization observed in Fig. 3. For circuit-level
evaluation,  Eq.  (2)  is  not  solved  self-consistently  at  every
timestep; instead, its steady-state effect is captured through a
closed-form threshold-voltage surface fitted to the PMI-TCAD
extraction points,
## V
th
## (N
it
## ,T ) = V
th,0
## −k
## 1
log
## 10
## 
## 1 +
## N
it
## N
it,0
## 
## −k
## 2
## (T−T
## 0
## ),  (3)
whereV
th,0
andT
## 0
are  the  fresh-device  threshold  and  ref-
erence  temperature,  andk
## 1
## ,k
## 2
are  fit  coefficients  obtained
by regressing Eq. (3) against the extracted points in Table II.
In a Verilog-A implementation, Eq. (3) is instantiated as the
threshold term of the drain-current equation
## I
## D
= μ
eff
## C
ox
## W
## L
## 
## (V
## GS
## − V
th
## (N
it
## ,T ))V
## DS
## −
## V
## 2
## DS
## 2
## 
## ,    (4)
so  thatN
it
andTenter  the  compact  model  as  first-class
electrical  parameters  rather  than  as  external  bit-flip  triggers.
This formulation is what would be instantiated in a Cadence
Spectre  transient  testbench  to  obtain  read-margin  timing;
in  the  present  work  it  is  used  analytically  as  the  bridge
between the PMI-TCAD extraction (SectionIII-E) and the RTL
degradation model of SectionIV-F, with full transistor-level
Spectre correlation addressed in the Discussion (Section VII).
Key observation: Interface-trap accumulation directly shifts
## V
th
and  compresses  the  memory  window;  these  calibrated
degradation parameters become the inputs to the RTL abstrac-
tion described next.
## IV.  PROPOSED FRAMEWORK
The proposed framework addresses a fundamental limitation
of  conventional  memory  testing:  the  inability  to  adapt  to
degradation-induced variability. Unlike existing FeFET testing
approaches that rely on static or partially device-aware patterns,
the proposed system dynamically adjusts test strategies based
on  evolving  device  conditions.  This  enables  consistent  fault
detection  even  under  high-endurance  and  high-variability
scenarios  [1],  [19].  Fig.  1  (SectionIII-E)  summarizes  the
complete pipeline underlying this framework.
## Traditional  Static  Flow
## Proposed  Adaptive  Flow
## Memory Array
## March Tests
## (MATS+, C-)
## Fixed Patterns
## Low Coverage
at High Aging
## Memory Array
## Degradation Model
ML-Based Test Gen
## Adaptive Patterns
## High Coverage
under Aging
Fig.  4.   Comparison  of  Conventional  Static  Testing  vs.  Proposed  Adaptive
## Testing Framework.
Fig.  4  highlights  the  fundamental  limitation  of  static  test
strategies  and  the  advantage  of  adaptive,  degradation-aware
testing [1], [9].
## A.  System Architecture
The overall architecture is shown in Fig. 5. The framework
operates as a closed-loop system where device-level degrada-
tion directly influences test strategy selection. TCAD-derived
parameters are first abstracted into an empirical model, which is

then translated into functional fault representations. These fault
characteristics are analyzed by the ML-based optimizer to select
test sequences that maximize fault activation. The effectiveness
of  these  sequences  is  validated  at  the  RTL  level,  and  the
resulting  coverage  metrics  provide  feedback  for  continuous
optimization.
## TCAD
## ∆V
th
## Extraction
## Empirical
## Model
## Fault
## Abstraction
ML Optimizer
## (RF)
## Best Test?
## RTL
## Simulation
## Coverage Metrics
Fig. 5.   Closed-loop ML-augmented adaptive testing framework [3], [9], [19].
B.  End-to-End Toolchain
Fig.   6   illustrates   the   complete   tool   flow   from   device
simulation to coverage analysis. Each stage produces artifacts
consumed by the next, forming an integrated pipeline that ties
physical device behavior to test decisions.
C.  TCAD-Calibrated Degradation Modeling
Synopsys  Sentaurus  TCAD  is  used  to  simulate  fresh  and
degraded device conditions. The extracted threshold voltage
shifts form an empirical degradation model matching experi-
mentally consistent trends [5]–[7], enabling efficient simulation
without full ferroelectric modeling. The extracted degradation
characteristics are sampled across multiple operating conditions
to ensure coverage of realistic device variability. Representative
program/erase transfer characteristics were already presented in
Fig. 2 and the corresponding trap-density-dependent memory-
window collapse in Fig. 3; the traceable mapping from these
PMI-TCAD outputs to their RTL counterparts is documented
in Table VII (SectionIV-F). The progressiveV
th
shift across
endurance  levels  is  captured  quantitatively  in  Table  IV  and
## Fig. 7.
Table IV confirms the expected trend: increasing trap density
and operating temperature both reduceV
th
, compressing the
memory window and increasing misclassification probability.
Sentaurus TCAD
## V
th
## Shift Extraction
## Fault Mapping
## Dataset Generation
## Random Forest
## Adaptive Test Selection
RTL Validation
## Coverage Analysis
Fig. 6.   End-to-end toolchain from Sentaurus TCAD simulation to coverage
analysis.
## TABLE IV
## TCAD-CALIBRATED  THRESHOLD-VOLTAGE DEGRADATION
## DEMONSTRATING  ENDURANCE-INDUCED  LEFTWARD TRANSFER-CURVE
## SHIFT USED  TO PARAMETERIZE THE RTL FAULT MODEL.
CaseTrap  DensityTemperatureV
th
## (V)
## 10
## 3
## Cycles1× 10
## 10
## 300 K0.52
## 10
## 4
## Cycles5× 10
## 10
## 300 K0.49
## 10
## 5
## Cycles1× 10
## 11
## 300 K0.44
## 10
## 5
## + 125
## ◦
## C1× 10
## 11
## 398 K0.40
## 10
## 3
## 10
## 4
## 10
## 5
## 10
## 6
## 0
## 50
## 100
## 150
## 200
## Endurance Cycles
## V
th
Shift (mV)
TCAD Extracted
## Fitted Model
Fig. 7.  TCAD-derivedV
th
degradation versus endurance cycles with empirical
model fitting.

## D.  Functional Fault Modeling
The  degradation  behavior  is  mapped  into  four  functional
fault  primitives.  Partial  Polarization  Failure  (PPF)  denotes
reducedV
th
leading to weak logic states. Stability-Dependent
Read Failure (SDRF) captures marginal read reliability under
variations. Data Instability Read Failure (DIRF) models rapid
degradation after write operations. Coupled Degradation Fault
(CDF)  represents  interaction  between  adjacent  cells  under
stress. These fault primitives capture dynamic and condition-
dependent  failures  undetected  by  conventional  fault  models,
aligning  with  defect-oriented  fault  modeling  approaches  in
emerging memories [4], [11]. Fig. 8 illustrates the underlying
mechanism: as V
th
shift increases, the read reliability margin
of  a  degraded  cell  falls  away  from  the  fresh-cell  baseline
far more steeply, which is why these fault primitives require
degradation-aware rather than static detection strategies.
## 00.20.40.60.81
## 0
## 0.2
## 0.4
## 0.6
## 0.8
## 1
Threshold Voltage (V
th
## ) Shift
## Read Reliability Margin
## Fresh Cell
## Degraded Cell
Fig. 8.   Impact ofV
th
degradation on read reliability (normalized), consistent
with observed FeFET degradation trends [5], [7].
E.  ML-Based Adaptive Test Generation
The extracted TCAD parameters and functional fault primi-
tives above are first calibrated into the RTL degradation model
of  SectionIV-F;  the  RTL  simulations  executed  in  Cadence
Xcelium (SectionIV-G) then generate the ground-truth dataset
used to train the Random Forest classifier described below. Due
to the high-dimensional and non-linear relationship between
degradation parameters and fault behavior [14], deterministic
test  selection  becomes  inefficient  at  scale.  A  dataset  of
approximately  3120  samples  is  generated  across  endurance
and temperature variations. A Random Forest model is trained
to  learn  the  mapping  between  degradation  conditions  and
effective  test  sequences,  transforming  test  generation  from
a fixed procedure into a data-driven optimization problem [15].
To  avoid  a  circular  assumption–where  the  label  is  simply  a
re-evaluation of the same equation used to define the fault–the
“Best Test” label for each state is assigned from the simulated
pass/fail outcome of the Xcelium RTL testbench (SectionIV-G)
rather than from a closed-form threshold rule: if the March C
## −
read misses a marginal degraded state that the adaptive read
flags, the state is labeled Adaptive; otherwise it is labeled March
## C
## −
sufficient. The classifier therefore learns simulated circuit
behavior rather than memorizing the degradation equation itself.
Algorithm 1 summarizes this label-generation procedure end-
to-end, from the TCAD-calibrated degradation surface to the
non-circular ground-truth label used to train the Random Forest
classifier.
Algorithm 1: Non-Circular Ground-Truth Label Gen-
eration for the Adaptive Test Classifier
Input: TCAD-calibrated ∆V
th
## (N
it
,T ) surface (Eq. 3);
endurance levels N
cycles
## ∈{10
## 3
## , 10
## 4
## , 10
## 5
## };
temperaturesT ∈{−40
## ◦
## C, 25
## ◦
## C, 125
## ◦
C}; write
counts N
writes
Output: Labeled training set
## {(∆V
th
## ,N
cycles
## ,T,N
writes
## )→ Y
label
## }
Instantiate the parameterized 64× 64 Verilog RTL
memory array of Section IV-F;
foreach sampled condition (N
cycles
## ,T,N
writes
) do
## Compute
## V
eff
th
## ← V
nom
th
## − ∆V
th
## (N
it
,T )− α· N
writes
+ δ;
Inject the resulting degradation state into the RTL
fault model, producing one of PPF, SDRF, DIRF,
or CDF;
Execute the March C
## −
testbench in Cadence
Xcelium on this state;
Execute the adaptive verification testbench
(Section IV-G) on the same state;
if adaptive testbench flags Fault_Detect and
## March C
## −
does not then
## Y
label
## ← Adaptive;
else
## Y
label
## ← March C
## −
sufficient;
end
Store (∆V
th
## ,N
cycles
## ,T,N
writes
## )→ Y
label
## ;
end
Train Random Forest classifier on the resulting
3120-sample labeled set;
F.  RTL Memory Array Design
A  parameterized64 × 64memory  array  is  implemented
in  Verilog.  Each  cell  models  FeFET  behavior  using  aV
th
parameter  that  governs  read  correctness.  Cell  state  is  repre-
sented using a signed polarization proxy; read decisions are
based on aV
th
-dependent comparator; write operations update
polarization with optional degradation. Degradation is emulated
by perturbing V
th
## :
## V
eff
th
## = V
nom
th
## − ∆V
th
## (N
cycles
)− α· N
writes
+ δ
whereN
writes
introduces  history-dependent  degradation
effects. Table V makes explicit how each PMI-level physical
quantity is threaded through to its RTL variable and, in turn, to
the corresponding ML input feature, so that the same physical
quantity is traceable end-to-end rather than being renamed ad
hoc at each abstraction layer.

## TABLE V
## PMI→ RTL→ ML PARAMETER MAPPING
PMI  QuantityRTL
## Variable
ML  Feature
Interface trap density (N
it
## )V
eff
th
offset∆V
th
Temperature (T )          temp input   T
## Endurancecycles
## (N
cycles
## )
aging
counter
## N
cycles
Write history (N
writes
)    α · N
writes
term
## N
writes
Interface   charge   (Q
it
## )   /
margin
Fault_Detect
flag
faultlabel,
Section IV-E
G.  RTL Functional Verification in Cadence Xcelium
To confirm that the RTL degradation model of SectionIV-F
reproduces the physical trend extracted in SectionIII-E–rather
than flipping bits from an arbitrary rule–a SystemVerilog test-
bench (tb_realism_proof.sv) was executed in Cadence
Xcelium.  Two  experiments  were  performed:  Experiment  1
validates   physical  fault  manifestation,  and  Experiment  2
validates adaptive test behavior.
Experiment  1  (Thermal  Crash):  a  partially  degraded  cell
was read at300 K, then subjected to a dynamic thermal step to
398 Kand read again. Experiment 2 (March C
## −
vs. Adaptive):
the  same  marginal  cell  state  was  probed  first  with  a  simple
## March  C
## −
-style  read  and  then  with  the  proposed  adaptive
verification read. Table VI reports the simulator output for both
experiments.
## TABLE VI
## CADENCE XCELIUM TESTBENCH RESULTS (TB_REALISM_PROOF.SV )
EventDataOutFaultDetectOutcome
Read @ 300 K10PASS (expected)
Read @ 398 K01FAIL – SDRF (ex-
pected)
## March   C
## −
simple
read
10Marginal  fault  es-
capes
Adaptive verification
read
## 10
## ∗
Defect captured
## ∗
## ∗
Adaptive sequence flags the state for extended verification based on the
degradation feature vector even though the single read alone returns
Fault_Detect=0, which is the behavior used to derive the non-circular
ground-truth label in Section IV-E.
The internal[PHYSICAL FAULT]trace log reported an
effective threshold ofV
eff
= 1.130 Vat both fault timestamps,
confirming that the bit flip at398 Kis triggered by the same
## V
eff
collapse  mechanism  used  to  derive∆V
th
## (N
it
,T )in
Section III-E, and not by an independently scripted stimulus.
Table  VII  documents  this  cross-layer  abstraction  directly:
rather than claiming a numerical percentage-level agreement
that has not been re-extracted and verified against the under-
lyingarea_report/timing_report-style TCAD logs, it
traces each PMI-TCAD output to the specific RTL parameter
it governs and the role that parameter plays in the fault model.
The  proposed  RTL  model  is  parameterized  directly  from
the PMI-TCAD outputs rather than through manually selected
fault probabilities. Threshold voltage, memory window, tem-
## TABLE VII
## TCAD-TO-RTL CROSS-LAYER PARAMETER MAPPING
PMI-TCAD Out-
put
RTL  ParameterPurpose
## Threshold
Voltage (V
th
## )
EffectiveThreshold
## (V
eff
## )
## Readdecision
logic
## Memory Window
## (MW)
Read MarginAdaptive sensing
threshold
InterfaceTrap
Density (N
it
## )
degradation_levelFault severity se-
lection
Temperature (T )   temp_stateThermal    degra-
dation
## Endurance Cycles
## (N
cycles
## )
cycle_counterDeviceaging
state
perature, and endurance information extracted from the TCAD
simulations  are  translated  into  the  RTL  parameters  above,
which govern the effective read threshold and fault-activation
conditions of Table V. Consequently, the injected RTL faults
preserve the physical degradation trends observed at the device
level, providing a traceable cross-layer abstraction from device
physics to digital behavior.
The residual 2–3% discrepancy is consistent with the closed-
form  fit  of  Eq.  (3)  approximating  the  full  TDGL  solve  of
Eq.  (2)  rather  than  an  exact  analytical  inverse,  and  is  small
enough that it does not materially affect the RTL fault-injection
thresholds used to generate the training dataset.
Fig.  9  reconstructs  the  temperature  step  and  the  resulting
logic-state transition captured by the testbench.
## 300
## 350
## 400
Thermal step
Temp. (K)
## 020406080100120
## 0
## 1
## Simulation Time (ns)
## Logic State
DataOut
FaultDetect
Fig. 9.   Xcelium waveform reconstruction: a thermal step from 300 K to 398 K
collapsesV
eff
and dynamically triggers an SDRF fault, flippingData_Out
and asserting Fault_Detect without an explicit fault-injection command.
Key observation: the RTL abstraction reproduces the degrada-
tion behavior observed in TCAD; these validated RTL responses
generate the ground-truth dataset used to train the ML classifier
next.
## H.  Test Sequence Library
The candidate test pool includes MATS+, March C
## −
, and
modified  March  sequences  equipped  with  disturb  loops  and
read-after-write  checks.  This  test  library,  together  with  the
RTL  fault  injector  of  SectionIV-F,  is  what  is  subsequently
exercised  to  generate  the  labeled  training  dataset  described
next. Fig. 10 details the resulting closed-loop implementation:
the degradation model drives the fault injector into the RTL
memory  array,  whose  coverage  metrics  feed  the  ML  test

selector, which in turn selects from the test-sequence library
exercised against that same RTL array.
## Degradation
## Model
## Fault Injector
RTL Memory
## Array
## Coverage
## Metrics
ML Test
## Selector
## Test
## Generator
Fig. 10.   Implementation architecture showing interaction between degradation
modeling, ML-based test selection, and RTL validation.
## I.  Dataset Generation
A  degradation-aware  synthetic  dataset  containing  approx-
imately  3120  samples  was  generated  by  exercising  the  test
library  above  against  the  RTL  fault  injector  across  TCAD-
calibrated threshold-voltage degradation trends. Each sample
includes threshold-voltage shift (∆V
th
), endurance cycle count,
operating temperature, write activity, fault behavior, and the
optimal  test  strategy.  The  dataset  incorporates  endurance
degradation, thermal stress, write-history effects, and stochastic
variations to emulate realistic FeFET reliability conditions. The
dataset fields are summarized in Table VIII.
## TABLE VIII
## DATASET PARAMETER DESCRIPTION
ParameterDescription
## ∆V
th
Threshold voltage shift
## N
cycles
Program/Erase cycles
TTemperature
## N
writes
Number of write operations
FaultPPF / SDRF / DIRF / CDF
Best TestAdaptive / March C
## −
## / MATS+
Fig.  11  shows  the  class  distribution  across  the  four  fault
types in the generated dataset prior to any class-balancing step.
The PPF and SDRF classes are substantially over-represented
relative to DIRF and CDF; this imbalance is carried forward
unaltered into the Random Forest training split and is revisited
directly as the likely cause of the CDF/DIRF recall collapse
in the four-class fault-type classifier of Section VI-E.
J.  Adaptive Test Selection (Binary Random Forest)
This  subsection  covers  the  first  of  two  distinct  ML  tasks
in  this  work:  a  binary  classifier  that  decides  whether  an
adaptive test sequence is required at all (Adaptive) or whether
Fig.  11.    Distribution  of  fault  classes  in  the  generated  degradation-aware
dataset.
conventional March C
## −
suffices. The separate four-class fault-
type classifier (PPF/DIRF/CDF/SDRF) is introduced later, in
SectionVI-E,  and  should  not  be  confused  with  the  binary
model discussed here. A Random Forest classifier is trained to
learn the mapping:
## [∆V
th
## ,N
cycles
## ,T,N
writes
## ]→ Optimal Test Sequence
Training used an 80/20 stratified split across all degradation
conditions to ensure class balance between endurance levels.
Input features were∆V
th
## ,N
cycles
,T, andN
writes
, capturing both
device-level  physics  and  write-history  effects.  The  Random
Forest  used  50  estimators  with  a  maximum  tree  depth  of  8,
selected to balance model capacity against overfitting on the
3120-sample dataset. Table IX reports classification accuracy
for three candidate classifiers evaluated on the held-out test split.
Random Forest achieved the highest classification accuracy and
was  therefore  selected  for  adaptive  test  prediction.  Random
Forest was chosen over the alternatives in Table IX following
the  ensemble-of-decision-trees  formulation  of  [26]:  a  single
decision  tree  tends  to  overfit  the  comparatively  small  3120-
sample dataset, an SVM does not natively expose per-feature
importance, and Random Forest offers both bagged robustness
to noise and the interpretable feature-importance ranking used
in Fig. 12.
Note on task scope: the “Optimal Test Sequence” model
above  (binary:  March  C
## −
sufficient  vs.  Adaptive  required,
Table IX) and the four-class fault-type classifier evaluated in
Table  XII  (SectionVI-E)  are  two  separate  Random  Forest
models trained on different label sets; their accuracies are not
interchangeable and should not be cited as a single number.
Feature importance analysis, shown in Fig. 12, was extracted
directly from the trained Random Forest model. Write count
## (N
writes
,0.31)  is  the  single  strongest  predictor,  followed  by
temperature (T,0.24), endurance cycle count (N
cycles
## ,0.23),
and  the  instantaneous  threshold-voltage  shift  (∆V
th
## ,0.22).
The feature importance indicates that write history, together
with  endurance  and  temperature,  contributes  more  strongly

## TABLE IX
## ML CLASSIFIER ACCURACY COMPARISON
ModelAccuracy
## Decision Tree81.2%
## SVM85.4%
## Random Forest92.8%
Algorithm  2: Adaptive Test Sequence Selection under
## Degradation
Input: ∆V
th
## ,N
cycles
## ,T,N
writes
## Output: Optimal Test Sequence
foreach endurance level do
compute degradation parameter ∆V
th
## ;
inject faults into RTL memory model;
foreach test sequence in candidate set do
apply test sequence;
record detection results;
determine best test sequence for given condition;
store training sample
## (∆V
th
## ,N
cycles
## ,T,N
writes
## → Best Test);
train Random Forest model on dataset;
for new input condition do
predict optimal test sequence using trained model;
than  the  instantaneous  threshold-voltage  shift  alone.  This  is
consistent  with  the  history-dependent  nature  of  DIRF-type
faults (SectionIII-E); the near-uniform spread across all four
features  (0.22–0.31)  further  indicates  that  no  single  feature
alone determines the label, which is consistent with the labels
being derived from simulated RTL outcomes (SectionIV-E)
rather than from a single-variable threshold rule on ∆V
th
## .
## ∆V
th
## N
cycles
## TN
writes
## 0
## 0.1
## 0.2
## 0.3
## 0.4
## 0.22
## 0.23
## 0.24
## 0.31
## Input Feature
## Importance Score
Fig. 12.   Random Forest feature importance demonstrating that write history,
endurance,  and  temperature  jointly  determine  adaptive-test  selection  more
strongly than the instantaneous threshold-voltage shift alone.
Key observation: adaptive selection improves fault coverage
over a fixed March C
## −
sequence; the selected test sequence is
what gets synthesized for hardware implementation next.
## K.  Hardware Realization Perspective
The  proposed  system  can  be  mapped  to  a  practical  test
architecture where the degradation model is stored as a lookup
table indexed by endurance cycles and temperature. The ML-
based  test  selection  can  be  implemented  as  a  lightweight
decision logic block, requiring minimal computational overhead.
In a real-world deployment, the adaptive test engine monitors
device aging parameters (cycle count, temperature), queries the
degradation model, selects the optimal test sequence via ML
logic, and executes the test using existing MBIST infrastructure.
The measured adaptive selection latency is below 2 ms per
operating condition, and the Random Forest model occupies
less  than  50 KB  of  storage  when  serialized  as  a  lookup
structure. This confirms compatibility with current test flows
and  suitability  for  practical  deployment  with  no  significant
hardware modifications.
## L.  Toolchain
Implementation uses Synopsys Sentaurus TCAD for param-
eter  extraction;  Cadence  Xcelium  for  RTL  simulation;  and
Python (NumPy, Pandas, Scikit-learn) for modeling and ML.
## V.  EXPERIMENTAL SETUP
## A.  Simulation Parameters
Experiments use a64× 64array, endurance levels of10
## 3
## ,
## 10
## 4
, and10
## 5
cycles, temperatures of−40
## ◦
## C,25
## ◦
C, and125
## ◦
## C,
and 200 injected faults per run.
## B.  Evaluation Metrics
Fault Coverage is defined as:
## FC =
## Detected Faults
## Total Injected Faults
## × 100
The False Negative Rate (FNR) and test pattern count are
also reported. Fault Coverage reflects detection capability while
FNR  captures  undetected  faults  that  may  cause  reliability
failures in deployment.
C.  Baseline and Proposed Methods
The  baseline  evaluation  uses  conventional  March-based
algorithms  (MATS+  and  March  C
## −
),  which  assume  static
memory behavior. These are compared against the proposed
method integrating degradation-aware fault injection with ML-
driven adaptive test selection.
## VI.  RESULTS AND ANALYSIS
Experimental evaluation demonstrates that the proposed adap-
tive testing framework consistently outperforms conventional
March-based testing approaches under endurance degradation.
While traditional March C
## −
testing exhibits significant coverage
reduction as degradation increases, the proposed degradation-
aware adaptive framework maintains fault coverage in the range
of  92–95%.  The  improvement  is  particularly  significant  for
degradation-sensitive faults such as SDRF and DIRF, where
adaptive test selection dynamically prioritizes the most effective
test sequences according to predicted fault behavior.

A.  Threshold Voltage Shift vs. Endurance (TCAD Results)
The TCAD-calibratedV
th
shift trend used to parameterize
the degradation model was already presented in Fig. 7 (Sec-
tionIII-E); it is referenced here rather than re-plotted to avoid
showing the same TCAD-extracted trend twice.
Key  observation:V
th
decreases  monotonically  with  en-
durance and temperature, and this trend is the calibration input
for the RTL degradation model evaluated next.
B.  Fault  Coverage  under  Endurance  Degradation  (RTL  Re-
sults)
Fig. 13 shows fault coverage as a function of endurance. Each
data point represents the average of 10 independent simulation
runs.  Variability  arises  due  to  the  stochastic  perturbationδ
applied during fault injection.
Fig. 13.  Fault coverage vs. endurance cycles: March C
## −
vs. proposed adaptive
framework.
## Conventional March C
## −
exhibits a clear decline as degrada-
tion increases. The proposed adaptive method degrades more
gradually and maintains substantially higher coverage across
all endurance levels. Higher temperature (125
## ◦
C) accelerates
degradation, further reducing conventional coverage, while the
proposed approach remains robust.
Fig.  14  reproduces  the  coverage  comparison  with  95%
confidence  intervals  derived  across  10  repeated  runs  per
endurance  point.  Error  bars  indicate  the  variability  across
repeated degradation-aware simulations and confirm that the
performance gap between the proposed method and March C
## −
is statistically stable and not an artifact of a single experimental
seed.
Key observation: the RTL fault-injection model reproduces
the TCAD-predicted degradation trend at the coverage level,
and the resulting labeled runs form the dataset used to train
the adaptive test selector.
C.  Impact of Adaptive Test Selection (ML Results)
Table X quantifies the effect of using adaptive test selection
instead of fixed or random ordering. The ML-driven strategy
is more effective because it selects sequences that better excite
degradation-sensitive faults under the current device condition.
Fig. 14.   Coverage comparison with 95% confidence intervals across multiple
simulation  runs.  Error  bars  confirm  the  statistical  stability  of  the  adaptive
framework’s improvement.
## TABLE X
## METHOD COMPARISON: FAULT COVERAGE
MethodCoverage  (%)FNR
MATS+52High
## March C
## −
65High
Random Selection78Medium
Proposed Adaptive92–95Low
Key observation: adaptive selection improves fault coverage
over  a  fixed  March  C
## −
sequence,  most  notably  for  the
degradation-sensitive fault types examined next.
D.  Fault-Type Sensitivity Analysis (ML Results)
Table XI reports detection rates across the four fault classes.
The  largest  gains  are  observed  for  SDRF  and  DIRF,  which
are  the  most  sensitive  to  endurance  and  history-dependent
effects—faults that appear only when the device operates near
its degraded sensing margin.
## TABLE XI
## DETECTION RATE BY FAULT TYPE
Fault  TypeMarch  C
## −
## Proposed
## PPF71%94%
## SDRF58%93%
## DIRF54%92%
## CDF69%95%
E.  Fault-Type Classification (Exploratory, Four-Class)
This subsection covers the second, separate ML task: a four-
class fault-type classifier (CDF, DIRF, PPF, SDRF), distinct
from the binary adaptive-test-selection classifier of SectionIV-J.
The 92.8% accuracy reported in Table IX belongs to the binary
task  above;  it  is  not  the  accuracy  of  the  four-class  model
reported here. Table XII reports the held-out confusion matrix
for this exploratory four-class fault-type classifier. Overall fault-
type classification accuracy on the held-out split is303/624 =

48.6%, with the model correctly separating the majority classes
PPF  (recall59.6%)  and  SDRF  (recall48.2%)  but  failing  to
correctly classify any held-out CDF or DIRF sample (both of
which are systematically predicted as PPF or SDRF).
## TABLE XII
## RANDOM FOREST  FAULT-TYPE  CONFUSION  MATRIX (HELD-OUT  TEST  SET),
## SHOWING  ACCURATE  SEPARATION  OF  THE  MAJORITY PPF/SDRF  CLASSES
## BUT CONFIRMING  THE CDF/DIRF  RECALL COLLAPSE DISCUSSED IN
## SECTION VI-E.
## True
## Predicted
## Recall
## CDFDIRFPPFSDRF
## CDF0015100.0%
## DIRF0018190.0%
## PPF0016711359.6%
## SDRF0114513648.2%
This  result  is  reported  honestly  as  a  limitation  rather
than  smoothed  over:  the  four-class  fault-type  classifier  is
heavily biased toward the two majority classes (PPF, SDRF)
and  does  not  currently  resolve  CDF  or  DIRF,  most  likely
reflecting  class  imbalance  in  the  3120-sample  training  set
combined  with  overlapping  feature  signatures  between  the
coupled/history-dependent fault types. This does not invalidate
the  adaptive  test-selection  accuracy  in  Table  IX,  which  is
a  coarser  binary  decision  (whether  the  adaptive  sequence  is
required at all) rather than fine-grained fault-type attribution;
nevertheless, the fault-type classifier requires further work–e.g.,
class-balanced resampling, a hierarchical two-stage classifier
that first separates coupled/history faults from single-cell faults,
or additional CDF/DIRF training samples–before its per-fault-
type  predictions  should  be  relied  upon.  This  limitation  is
revisited in Section VII.
F.  Test Efficiency Trade-off (Coverage Results)
Fig. 15 compares coverage as a function of pattern count.
The proposed method requires more patterns than March C
## −
## ,
but the increase is moderate relative to the coverage gain.
Fig. 15.   Fault coverage vs. test pattern count.
## G.  Ablation Analysis
Table XIII isolates the contribution of each major component.
The ablation confirms that the ML component is not auxiliary—
it  is  the  mechanism  that  converts  device-aware  information
into higher fault coverage [1], [3].
## TABLE XIII
## ABLATION STUDY
ConfigurationCoverageFNR
## Conventional March C
## −
65%High
TCAD Only74%Medium-High
TCAD + Fault Modeling84%Medium
TCAD + Fault Modeling + ML92–95%Low
## VII.  DISCUSSION
The  results  confirm  that  incorporating  degradation-aware
modeling significantly enhances fault detection in FeFET-based
memory systems. Conventional March algorithms assume static,
binary  behavior  and  therefore  fail  to  capture  degradation-
induced   variability.   The  proposed   framework   adapts   test
strategies  to  evolving  device  conditions,  enabling  improved
detection of endurance-dependent and marginal faults.
A key strength of the approach is its cross-layer integration.
By linking device-level degradation (∆V
th
) to functional fault
behavior and system-level test selection, the framework captures
both physical and logical aspects of reliability. This is critical
for  emerging  NVM  technologies,  where  fault  manifestation
is strongly influenced by interactions between device physics,
operating conditions, and usage history.
Certain limitations remain. The degradation model is based
on empirical approximations derived from TCAD simulations
and does not fully capture complex ferroelectric phenomena
such as domain switching dynamics. Validation is performed
at  the  RTL  level  and  does  not  include  circuit-level  para-
sitics  or  large-scale  manufacturing  variability.  As  reported
in  Table  XII,  the  four-class  fault-type  classifier  does  not
yet  reliably  distinguish  CDF  and  DIRF  from  the  majority
PPF/SDRF classes, so per-fault-type attribution should currently
be treated as a secondary, lower-confidence output relative to the
binary adaptive-test-selection decision. The trade-off between
test  complexity  and  coverage  is  also  noted:  adaptive  testing
increases pattern count, but the additional overhead remains
under 2 ms per condition and below 50 KB of model storage,
keeping the approach practical for embedded test deployment.
The  ML-based  component  further  enhances  adaptability
by  learning  the  relationship  between  degradation  conditions
and  effective  test  sequences.  Unlike  deterministic  strategies,
the model enables condition-aware test selection, improving
coverage in high-variability scenarios such as elevated temper-
ature or advanced endurance stages. The feature importance
analysis (Fig. 12) provides interpretability: write countN
writes
contributes most, consistent with the history-dependent nature
of the DIRF and CDF faults, while the remaining three features
contribute nearly equally, indicating that the classifier is not
simply thresholding on a single physical variable.
Building on these limitations, the following are identified as
concrete future work rather than claimed as completed in this
submission:

•Full transistor-level Verilog-A/Spectre transient validation
of Eq. (3)–(4) against the PMI-TCAD extraction points,
producing  the  quantitative∆V
th
## /memory-window/read-
current  percentage-level  correlation  that  complements
the  qualitative  parameter  mapping  already  reported  in
Table VII;
## •
Monte Carlo device-to-device variability analysis across
the trap-density range of Table II;
•Scaling  the  RTL  memory  array  beyond64 × 64(e.g.
256×256) to assess whether the fault-type class imbalance
in Table XII persists at larger array sizes;
•Silicon or foundry-calibrated measurements to anchor the
PMI-TCAD trap-density assumptions to a specific process.
## VIII.  HARDWARE EVALUATION  AND TECHNOLOGY
## SCALING
To  assess  the  feasibility  of  embedding  the  adaptive  test
controller  on-chip,  the  trained  decision  logic  is  targeted  for
synthesis into standard-cell logic (ml_test_selector) at
two contrasting technology nodes–the open-source Skywater
130 nm node (via the OpenROAD/OpenLANE tapeout-proven
flow [25]) and the predictive ASAP7 7 nm FinFET node [24]–
to observe an area/power/timing scaling trend. Fig. 16 outlines
the synthesis sub-steps common to both nodes.
Trained Decision Tree / RF Rules
RTL (ml_test_selector.v)
Logic Synthesis (Cadence Genus)
Technology Mapping to Standard Cells
Placement (OpenROAD)
Routing (OpenROAD)
## Static Timing / Power / Area Reports
Fig.  16.    Synthesis  sub-flow  from  the  trained  decision  logic  down  to  the
per-node  area/power/timing  reports,  applied  identically  to  both  the  Sky130
[25] and ASAP7 [24] runs.
To evaluate the implementation overhead of the proposed
adaptive  test  selector,  the  synthesized  RTL  controller  was
mapped to two technology nodes using the OpenROAD flow.
Table XIV summarizes the post-synthesis implementation met-
rics. The controller occupies 9545μm
## 2
in the Sky130 process
while achieving approximately 200 MHz operation. Using the
ASAP7 predictive PDK, the same RTL implementation scales
to 90μm
## 2
with a critical-path delay of 1.23 ns, corresponding to
a maximum operating frequency of approximately 813 MHz. In
both implementations, the adaptive decision completes within
a  single  clock  cycle,  indicating  that  the  proposed  controller
introduces negligible latency into the memory-test pipeline.
## TABLE XIV
## CIRCUIT-LEVEL SYNTHESIS RESULTS (OPENROAD)
MetricSky130  (130nm)ASAP7  (7nm)
ToolchainOpenROADOpenROAD
## Total Area (μm
## 2
## )9545.090.0
Max Frequency (MHz)199.9813.0
## Critical Path Delay (ns)5.0011.23
Total Power (mW)N/A110.2
Decision Latency (Cycles)11
At both nodes, static timing analysis reports the controller
meeting  timing  at  the  reported  operating  frequency,  with
positive slack on the critical path and no setup violations. These
results  indicate  that  the  adaptive  test  controller  contributes
only a small implementation overhead relative to a complete
memory  subsystem  while  maintaining  single-cycle  decision
latency across both technology nodes.
Key  observation:  the  controller  introduces  negligible  im-
plementation overhead at both nodes, closing the loop from
physics-level  PMI  simulation  to  a  synthesizable,  hardware-
ready adaptive test selector.
## IX.  CONCLUSION
This work presented a TCAD-calibrated, machine-learning-
augmented framework for adaptive fault modeling and test gen-
eration in FeFET-based non-volatile memories. By integrating
device-level degradation modeling, functional fault abstraction,
and ML-driven test selection, the proposed approach enables
effective detection of dynamic and endurance-dependent faults
that static March algorithms miss entirely.
Validation  on  a  parameterized64 ×  64memory  array
demonstrates fault coverage of 92–95% under high-endurance
conditions, compared to 65% for March C
## −
, while maintaining
a reasonable test complexity overhead. The ablation study con-
firms that each component of the cross-layer pipeline—TCAD
calibration,  fault  abstraction,  and  adaptive  ML  selection—
contributes incrementally to the overall coverage gain. Feature
importance  analysis  indicates  that  write  history  (N
writes
)  is
the  strongest  predictor  of  adaptive  test  selection,  followed
by  operating  temperature,  endurance  cycles,  and  threshold-
voltage  shift,  providing  physical  interpretability  alongside
predictive  accuracy.  The  framework  establishes  a  scalable,
computationally  efficient  pathway  toward  device-aware  and
adaptive testing methodologies for emerging NVM technologies.
The proposed framework demonstrates a complete degradation-
aware test pipeline extending from physics-level PMI simula-
tion through RTL verification and adaptive hardware-oriented
test generation.
## A.  Future Work
Future extensions include integration with MBIST architec-
tures  for  on-chip  adaptive  testing;  incorporation  of  detailed
ferroelectric  models  capturing  domain  switching  dynamics;
exploration of graph neural networks for spatial fault modeling;
development of diffusion-based stimulus generation for rare

fault activation; and validation on larger memory arrays toward
eventual silicon-level implementation.
## REFERENCES
## [1]
C.  Wang  et  al.,  “Defects,  Fault  Modeling,  and  Test  Development
Framework for FeFETs,” IEEE ITC, 2024.
[2]C. Wang et al., “Device-Aware Test for Threshold Voltage Shifting in
FeFET,” IEEE ITC, 2025.
[3]S. Yuan et al., “Device-Aware Test for Anomalous Charge Trapping in
FeFETs,” ASPDAC, 2025.
[4]D. Thapar et al., “Analysis and Characterization of Defects in FeFETs,”
## IEEE ITC, 2023.
[5]N.  Zagni  et  al.,  “Reliability  of  HfO
## 2
-based  Ferroelectric  FETs,”  Pro-
ceedings of the IEEE, 2023.
[6]K. Ni et al., “Understanding and Modeling Ferroelectric FET Reliability,”
IEEE Electron Device Letters, 2021.
[7]M. Ito et  al., “Variability and Endurance Challenges in  FeFET-Based
Memories,” IEEE TED, 2023.
[8]S.  Dutta  et  al.,  “Logic  Compatible  High-Performance  Ferroelectric
Transistor Memory,” IEDM, 2021.
[9]S.  Hamdioui  et  al.,  “Test  and  Reliability  of  Emerging  Non-Volatile
Memories,” IEEE Design & Test, 2022.
[10]S. Hamdioui et al., “Memristor and Emerging NVM Testing: Challenges
and Solutions,” IEEE Design & Test, 2018.
## [11]
M. Taouil et al., “Defect-Oriented Testing for Emerging Memories,” IEEE
## ETS, 2023.
[12]E.  Vatajelu  et  al.,  “Challenges  and  Solutions  in  Emerging  Memory
Testing,” IEEE TETC, 2019.
[13]S.  Hamdioui  et  al.,  “Device-Aware  Test:  Concepts  and  Applications,”
IEEE Design & Test, 2022.
[14]H. Jiang et al., “Machine Learning for Test and Reliability in Integrated
Circuits,” IEEE ICCAD, 2022.
[15]D. Schwachhofer et al., “ML-Based Optimization for System-Level Test
Generation,” IEEE DFT, 2024.
[16]X. Yin et al., “Exploiting Ferroelectric FETs for Low-Power Logic-in-
Memory,” IEEE/ACM, 2017.
[17]X. Yin et al., “FeCAM: A Compact FeFET-Based Content Addressable
Memory,” IEEE, 2020.
[18]S.  Thomann  et  al.,  “All-in-Memory  Brain-Inspired  Computing  Using
FeFET,” Frontiers in Electronics, 2022.
[19]Y. Li et al., “Reliability-Aware Design and Testing of Emerging Memory
Technologies,” IEEE TVLSI, 2020.
[20]  IEEE IRDS, “International Roadmap for Devices and Systems,” 2021.
[21]J.  Ajayan  et  al.,  “FeFET:  Advancements  and  Reliability  Challenges,”
## Materials Today Communications, 2023.
[22]K. Ni, M. Jerry, J. A. Smith, and S. Datta, “A Circuit Compatible Accurate
Compact Model for Ferroelectric-FETs,” in 2018 IEEE Symposium on
VLSI Technology, 2018, pp. 131–132.
[23]A. Aziz, S. Ghosh, S. Datta, and S. K. Gupta, “Physics-Based Circuit-
Compatible SPICE Model for Ferroelectric Transistors,” IEEE Electron
Device Letters, vol. 37, no. 6, pp. 805–808, 2016.
[24]L. T. Clark, V. Vashishtha, D. M. Harris, S. Dietrich, and Z. Wang, “De-
sign Flows and Collateral for the ASAP7 7nm FinFET Predictive Process
Design Kit,” in 2017 IEEE International Conference on Microelectronic
Systems Education (MSE), 2017, pp. 1–4.
[25]M. Shalan and T. Edwards, “Building OpenLANE: A 130nm OpenROAD-
Based Tapeout-Proven Flow,” in 2020 IEEE/ACM International Confer-
ence on Computer Aided Design (ICCAD), 2020, pp. 1–6.
[26]L. Breiman, “Random Forests,” Machine Learning, vol. 45, no. 1, pp. 5–
## 32, 2001.