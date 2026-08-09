# LazyGearing

A gear ratio calculator for Forza Horizon. The player enters five inputs, and the app generates a full set of gearbox ratios and shift RPMs to type into the game's tuning screen. It models no real drivetrain: there is no final drive, tire size, or physical speed — speed is dimensionless, normalized to the top gear.

## Language

Canonical terms are English, matching the code. Korean UI labels are noted per term.

**Inputs** (입력):
The five values the user controls: launch ratio, top speed ratio, used gear count, high-gear density, and shift RPM. Their range constants and validation rules are owned by `src/domain/inputs.ts`.
_Avoid_: spec, plan spec

**Result** (결과):
What the calculation produces from the Inputs: the ratio list and the post-shift RPMs. The graph and the result table both render the Result.
_Avoid_: plan, gear plan

**Launch Ratio** (런치 기어비):
The first gear's ratio. The starting endpoint of the ratio series. Must be greater than or equal to the Top Speed Ratio.

**Top Speed Ratio** (탑 스피드 기어비):
The highest gear's ratio. The ending endpoint of the ratio series.

**Used Gear Count** (사용 기어 수):
How many gears the player actually uses, 3–10. The ratio series has exactly this many entries.

**High-Gear Density** (고단 밀집도):
A 0–100% control that packs the ratio steps toward the high gears. 0% gives equal ratio steps (geometric spacing), 50% gives an equal speed range per gear, 100% gives twice that high-gear concentration.

**Shift RPM** (변속 RPM):
The engine RPM at which every upshift happens.

**Ratio** (기어비):
A gear ratio, rounded to two decimal places. The rounded value is the official value — it is what the game accepts — so all downstream calculation (post-shift RPM, graph) uses the rounded value, not the raw curve value.
_Avoid_: canonical ratio (same thing; say "ratio")

**Post-Shift RPM** (변속 후 RPM):
The RPM the engine lands on right after an upshift: Shift RPM × (new ratio ÷ previous ratio), rounded to an integer. The rounded integer is the official value — the graph and the result table both use it. The first gear has none.

**Top Gear Ratio** (최고단 기어비):
The last entry of the Result's ratio series. It equals the committed Top Speed Ratio, but it belongs to the Result: the graph's speed axis is normalized by it.
_Avoid_: final ratio (suggests a real drivetrain's final drive, which the app does not model)
