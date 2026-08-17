# Simulator Roket Misi — Task List for AI CLI

> Feed this file to Claude Code with:
> `claude --file TASKS.md` or paste per-section into the CLI session.
> Each task is self-contained. Complete them in order within each phase.

---

## PHASE 1 — Core mission flow

### TASK 1.1 — Project scaffold

```
Create a new single-page web app project with the following structure:

rocket-simulator/
├── index.html
├── style.css
├── main.js
├── physics/
│   └── simulation.js
├── ui/
│   ├── briefing.js
│   ├── builder.js
│   ├── prelaunch.js
│   ├── launch.js
│   └── debrief.js
└── utils/
    └── export.js

Requirements:
- No build tools, no framework. Vanilla JS + HTML + CSS only.
- Dark theme by default. Color palette: background #0d0d0f, surface #16161a,
  accent #e8593c (rocket orange), text #e8e6e0, muted #888780.
- Single HTML file loads all JS as ES modules via <script type="module">.
- Responsive: works on desktop (≥1024px) and tablet (≥768px).
- Global state object: window.missionState = { phase, params, results }
```

---

### TASK 1.2 — Physics engine

```
Create physics/simulation.js that exports a runSimulation(params) function.

Input params object:
{
  thrust: number,        // Newtons
  burnTime: number,      // seconds
  dryMass: number,       // kg
  propellantMass: number,// kg
  diameter: number,      // meters
  Cd: number,            // drag coefficient (body)
  chuteArea: number,     // m² (parachute cross-section)
  CdChute: number,       // drag coefficient (chute)
  chuteDelay: number     // seconds after apogee
}

Physics model:
- 1D vertical axis only
- Euler integration, dt = 0.01s
- Air density ρ = 1.225 kg/m³ (constant)
- g = 9.81 m/s²
- Drag: F_drag = 0.5 * ρ * v² * Cd * A  where A = π*(diameter/2)²
- Propellant mass depletes linearly over burnTime
- After burnTime: thrust = 0, mass = dryMass
- Parachute deploys at t_apogee + chuteDelay
- Simulation ends when altitude <= 0 after apogee

Return object:
{
  timeData: number[],        // t values
  altitudeData: number[],    // m
  velocityData: number[],    // m/s
  accelerationData: number[], // m/s²
  events: {
    burnout: { t, alt, vel },
    apogee:  { t, alt, vel },
    chuteDeployment: { t, alt, vel },
    touchdown: { t, alt, vel }
  },
  metrics: {
    apogee: number,         // m
    maxVelocity: number,    // m/s
    landingVelocity: number,// m/s
    flightTime: number      // s
  }
}

Also export estimateApogee(params) — a fast rough estimate (< 5ms)
using the same physics but with dt = 0.1s. Used for live feedback.
```

---

### TASK 1.3 — Mission briefing screen

```
Create ui/briefing.js that renders the Mission Briefing screen.

This is the first screen the user sees. It sets the mission goal before
the user designs their rocket.

UI elements:
1. Header bar: "MISSION CONTROL" label (spaced caps), mission clock (counts up from 00:00:00)
2. Mission title input: large text input, placeholder "Name your mission"
3. Target apogee: number input (meters), default 300
4. Recovery criteria: checkbox "Successful parachute deployment required"
5. Mission brief textarea: optional notes, placeholder "Describe mission objectives..."
6. "BEGIN MISSION" button — orange accent, full width

On submit:
- Validate: mission name required, target apogee > 0
- Save to window.missionState.params.mission = { name, targetApogee, requireRecovery, brief }
- Call showPhase('builder')

Aesthetic: dark background, terminal-style monospace font for labels,
subtle scanline texture via CSS repeating-linear-gradient,
orange accent on active inputs and the CTA button.
```

---

### TASK 1.4 — Rocket builder screen

```
Create ui/builder.js that renders the Rocket Builder screen.

Layout: two-column on desktop (controls left, live preview right).

Left column — parameter inputs grouped in 3 cards:

CARD 1: Motor
- Thrust (N): range slider 10–500, step 1, default 100. Also show number input.
- Burn time (s): range slider 0.5–5, step 0.1, default 1.5
- Propellant mass (g): number input, default 50. Convert to kg for physics.

CARD 2: Airframe
- Dry mass (g): number input, default 120. Convert to kg.
- Diameter (mm): number input, default 38. Convert to m.
- Drag coefficient (Cd): range slider 0.3–0.8, step 0.01, default 0.45

CARD 3: Recovery
- Parachute diameter (cm): number input, default 30. Derive area = π*(d/2)².
- Chute Cd: range slider 0.7–1.5, step 0.05, default 1.2
- Deployment delay (s): range slider 0–3, step 0.1, default 0

Right column — live estimate panel:
- Updates within 100ms of any input change (debounced, 80ms)
- Shows: Est. apogee (m), Est. max velocity (m/s), Est. flight time (s)
- Simple altitude vs time sparkline (canvas, 200×80px) redraws on each update
- Warning badges: "High landing speed (>10 m/s)" if estimated landing velocity too fast

Bottom: "PROCEED TO PRE-LAUNCH CHECK" button.

On proceed:
- Save all params to window.missionState.params.rocket
- Call showPhase('prelaunch')
```

---

### TASK 1.5 — Pre-launch check screen

```
Create ui/prelaunch.js that renders the Pre-Launch Check screen.

This screen summarizes all configured parameters in a checklist format.
It creates narrative tension before the launch — the user must confirm
everything before they can proceed.

Layout:
1. Section header: "PRE-LAUNCH CHECKLIST" in terminal style
2. Two-column parameter summary table:
   - Motor: thrust, burn time, propellant mass
   - Airframe: dry mass, diameter, Cd
   - Recovery: chute diameter, Cd, deploy delay
   - Mission: name, target apogee
3. GO/NO-GO status row per section:
   - GO (green) if all values in range / non-zero
   - NO-GO (red) if any critical value is 0 or out of range
   - Rules: thrust > 0, burnTime > 0, dryMass > 0, chuteDiameter > 0
4. Checklist items (manually checkable by user):
   - [ ] Motor installed and secured
   - [ ] Recovery system packed
   - [ ] Launch site cleared
   - [ ] Weather conditions nominal
5. "INITIATE LAUNCH SEQUENCE" button — disabled if any GO/NO-GO is NO-GO.
   Button turns bright orange and pulses when all checks pass.

On launch:
- Call showPhase('launch')
```

---

### TASK 1.6 — Launch simulation screen

```
Create ui/launch.js that renders the Launch & Flight Simulation screen.

Layout: two-column.
Left: rocket animation canvas (300×500px)
Right: three stacked real-time charts (altitude, velocity, acceleration)

LAUNCH SEQUENCE:
1. 3-second countdown (3... 2... 1... LAUNCH) with sound-effect substitute
   (orange flash on screen)
2. Run runSimulation(params) from physics/simulation.js — store full result
3. Animate the playback at 60fps, time-compressed so full flight = 8–12 seconds
   of animation regardless of actual flight time

ROCKET ANIMATION (left canvas):
- Simple rocket silhouette (triangle nose + cylinder body + fins) drawn with Canvas API
- Moves upward proportional to current altitude in simulation
- Exhaust flame visible during powered phase (orange animated trail)
- Parachute deploys as a small semicircle above rocket at chuteDeployment event
- Rocket drifts down slowly after chute deploy

CHARTS (right column, Chart.js via CDN):
- All three charts share the same x-axis (time)
- A vertical "playhead" line moves across all three charts in sync with animation
- Phase labels appear as vertical annotations at each event:
  BURNOUT | APOGEE | CHUTE | TOUCHDOWN
- Chart colors: altitude = orange (#e8593c), velocity = blue (#378add), accel = teal (#1d9e75)

PHASE LABEL BAR (below charts):
- Text banner that changes as playhead passes each event:
  "POWERED ASCENT" → "COAST" → "DESCENT" → "TOUCHDOWN"

On simulation complete:
- Store results in window.missionState.results
- Show "VIEW MISSION DEBRIEF" button
```

---

### TASK 1.7 — Mission debrief screen

```
Create ui/debrief.js that renders the Mission Debrief screen.

This is the post-flight analysis screen shown after touchdown.

Layout:

ROW 1 — Metric cards (4 cards in a row):
- Apogee: {value} m
- Max velocity: {value} m/s
- Landing velocity: {value} m/s
- Flight time: {value} s

ROW 2 — Mission status panel:
- Target was: {targetApogee} m
- Achieved: {actualApogee} m
- Result: MISSION SUCCESS (green) or MISSION FAILED (red)
- Recovery: SUCCESSFUL (green) / NOT DEPLOYED (red) based on chuteDeployment event
- If failed: show delta "You were {X}m short of target"

ROW 3 — Full flight charts:
- Render all three charts (altitude, velocity, acceleration) as static full-width charts
- Use Chart.js, same color scheme as launch screen
- Add event annotations (vertical lines at burnout, apogee, chute, touchdown)

ROW 4 — Action buttons:
- "ITERATE DESIGN" — goes back to builder with current params preloaded (showPhase('builder'))
- "NEW MISSION" — resets all state, goes to briefing (showPhase('briefing'))

Each metric card should animate counting up from 0 to final value over 1.5s when screen loads.
```

---

## PHASE 2 — Advanced analytics

### TASK 2.1 — Monte Carlo simulation

```
Add Monte Carlo simulation capability to physics/simulation.js.

Export a new function: runMonteCarlo(params, n = 500)

This runs n simulations with randomized parameter variation:
- thrust: ±5% normal distribution
- Cd: ±10% normal distribution  
- propellantMass: ±3% normal distribution
- chuteDelay: ±0.2s normal distribution

Return:
{
  apogeeDistribution: number[],   // n apogee values
  mean: number,
  stdDev: number,
  p10: number,   // 10th percentile
  p50: number,   // median
  p90: number,   // 90th percentile
  successRate: number  // % of runs that hit target apogee ± 10%
}

Add a "Run Monte Carlo (500 sims)" button to the debrief screen.
When clicked:
- Show loading spinner ("Running 500 simulations...")
- Run in a Web Worker to avoid blocking UI (create workers/montecarlo.worker.js)
- Display results as a histogram using Chart.js (30 bins)
- Overlay vertical lines for p10, p50, p90
- Show success probability as a large percentage badge
```

---

### TASK 2.2 — Design comparison mode

```
Add design comparison mode to the debrief screen.

Add a "SAVE & COMPARE" button in the debrief screen.
When clicked:
- Save current simulation result to localStorage as a named design snapshot:
  Key: "design_{timestamp}", Value: { params, results, missionName }

Add a "COMPARE DESIGNS" view accessible from debrief:
- Load all saved design snapshots from localStorage
- Render a comparison table: each design is a column, each metric is a row
  (apogee, max velocity, landing velocity, flight time)
- Render overlay chart: altitude vs time for all saved designs on one chart
  (each design gets a distinct color, max 5 designs)
- Highlight the best-performing design per metric with a subtle green background
- Add "Clear all saved designs" button
```

---

## PHASE 3 — Design library

### TASK 3.1 — Save and load designs

```
Add save/load functionality for rocket configurations.

In the builder screen, add a toolbar above the parameter cards:
- "Save design" button: opens a small inline form to name the design,
  then saves { name, params, timestamp } to localStorage as "rocket_{name}"
- "Load design" button: opens a dropdown listing all saved designs by name;
  selecting one preloads all params into the builder inputs
- "Reset to defaults" button: resets all inputs to their default values

Also add a Design Library panel accessible from the main nav:
- Lists all saved designs as cards: name, saved date, estimated apogee (from quick sim)
- Each card has: "Load into builder" and "Delete" actions
- Cards are sorted by estimated apogee descending
```

---

## PHASE 4 — Export

### TASK 4.1 — Export graphics

```
Add export functionality in utils/export.js.

Export function: exportCharts()
- Takes all three Chart.js chart instances (altitude, velocity, acceleration)
- Renders each to a canvas and exports as PNG
- Downloads as "mission_{name}_charts.png" (all three stacked in one image, 1200×900px)
- Use canvas.toBlob() + URL.createObjectURL() for download

Add "Export charts (PNG)" button to debrief screen.
```

---

### TASK 4.2 — Export CSV summary

```
Add CSV export in utils/export.js.

Export function: exportCSV(results, params, missionName)
- Generates two-section CSV:

  Section 1: Mission parameters
  Parameter,Value,Unit
  Thrust,{val},N
  Burn time,{val},s
  ... (all params)

  Section 2: Flight metrics
  Metric,Value,Unit
  Apogee,{val},m
  Max velocity,{val},m/s
  Landing velocity,{val},m/s
  Flight time,{val},s

  Section 3: Time-series data
  Time (s),Altitude (m),Velocity (m/s),Acceleration (m/s²)
  0.00,0.00,...
  ... (every 0.1s interval)

Download as "mission_{name}_data.csv"

Add "Export CSV" button to debrief screen.
```

---

### TASK 4.3 — Export technical report PDF

```
Add PDF report export in utils/export.js using the browser's print API.

Export function: exportPDF(missionState)
- Creates a hidden <div id="pdf-report"> with print-specific CSS
- Content layout (A4, portrait):

  Page 1:
  - Header: "MISSION TECHNICAL REPORT" + mission name + date
  - Parameter table (all rocket params, 2-column layout)
  - Mission target vs result summary box
  - Status badge: MISSION SUCCESS / MISSION FAILED

  Page 2:
  - Three flight charts (altitude, velocity, acceleration)
  - Event annotations table: event name, time, altitude, velocity

- Trigger window.print() with @media print CSS that hides everything except #pdf-report
- Instruct user to "Save as PDF" in print dialog

Add "Export technical report (PDF)" button to debrief screen.
Note in the UI: "Select 'Save as PDF' in the print dialog"
```

---

## Final integration task

### TASK 5.1 — Wire everything together

```
In main.js, implement the showPhase(phase) function that:
1. Hides all phase containers
2. Shows the target phase container
3. Calls the phase's render function with current missionState
4. Updates a progress indicator in the header (breadcrumb or step dots):
   Briefing → Builder → Pre-Launch → Launch → Debrief

Also implement:
- Page title updates per phase (document.title = "Mission Control | {phase}")
- Back navigation: browser back button should go to previous phase
  (use history.pushState per phase transition)
- Keyboard shortcut: Escape from any phase goes back one step
  (except from Briefing — Escape does nothing there)

Run a final integration test:
- Complete a full mission cycle from Briefing to Debrief
- Verify Monte Carlo runs without blocking UI
- Verify all export functions produce downloadable files
- Verify design save/load persists across page refresh
```

---

## Notes for AI CLI

- Complete tasks in order. Each task depends on the previous.
- Do not add external dependencies beyond Chart.js (CDN) and Web Workers (native).
- All monetary or unit values displayed to user must be rounded (toFixed(1) or toFixed(2)).
- After each task, run a quick sanity check: open index.html in browser and verify the new screen renders without console errors.
- If a task is ambiguous, default to the simpler implementation and add a TODO comment.