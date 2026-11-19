# Welding Harness Demo — Product Specification

## 1. Product Overview

### Product name

Welding Harness — Intelligent Welding Orchestration & Validation Platform

### Product positioning

A Harness layer above existing industrial welding modules.

It coordinates the complete workflow:

Workpiece Input → Perception → Recipe Selection → Planning → Simulation → Diagnosis & Recovery → Execution → Quality Evaluation → Traceability.

The platform does not replace existing perception, planning, simulation or robot-control algorithms. It manages their execution, dependencies, validation, failure handling and data traceability.

### Demo objective

Demonstrate to management how the current welding system can evolve from a collection of independently operated modules into a task-driven, traceable and recoverable intelligent workflow.

The demo must make the following capabilities visible:

- Unified task orchestration.
- Perception algorithm selection.
- Welding recipe management.
- Planning and simulation validation.
- Failure diagnosis and recovery.
- Execution history and quality traceability.

All data and robot operations are simulated.

---

## 2. Target Users

- Welding system engineers.
- Perception algorithm engineers.
- Planning and simulation engineers.
- Welding process engineers.
- Project managers and management.

---

## 3. Main Application Layout

Create a desktop-first industrial engineering console.

### Global navigation

1. Overview — 系统总览
2. Tasks — 焊接任务
3. Workflow — 流程编排
4. Diagnosis — 故障诊断
5. Traceability — 数据追溯
6. Recipes — 工艺配方

### Global header

Display:

- Product name and logo.
- Current project: Intelligent Welding System.
- System status: Demo Environment.
- Current task ID.
- User role: Engineer.

---

## 4. Page A — Overview

Display a management-friendly overview.

### KPI cards

- Total workpiece tasks.
- Completed tasks.
- Tasks requiring engineering intervention.
- Simulation pass rate.
- Average failure diagnosis time.

Use mock data.

### Main content

- Recent task list.
- Workflow execution status.
- Failure and warning list.
- Recent quality evaluation records.

Provide a prominent button:

"开始演示任务"

Clicking it opens the task workflow.

---

## 5. Page B — Task Creation

Create a new workpiece task.

### Input fields

- Workpiece ID.
- Workpiece name.
- Material.
- Material thickness.
- Welding process.
- Weld quality requirement.
- CAD model (mock asset).
- Calibration status.

### Example demo workpiece

Workpiece ID: WP-2026-001

Name: Steel Plate Assembly A

Material: Q235B

Thickness: 8 mm

Welding process: MAG

Quality requirement: ISO 5817 Level C (demo setting)

Weld seams: 3

Calibration status: Completed

The user can click "创建任务".

After creation, navigate to the task detail page.

---

## 6. Page C — Task Workflow

This is the most important page.

Display a horizontal or vertical workflow with the following stages:

1. Context Validation
2. Perception
3. Perception Validation
4. Recipe Selection
5. Path Planning
6. Simulation
7. Execution Gate
8. Execution
9. Quality Evaluation

Each stage must show:

- Status.
- Start and finish time (mock).
- Module name.
- Input and output summary.
- Validation result.
- Retry count when applicable.

Use clear statuses:

- Pending
- Running
- Passed
- Failed
- Needs Engineer
- Skipped

### Workflow interactions

Provide buttons:

- "执行下一步"
- "自动运行演示"
- "重置任务"

The automatic demo must run a deterministic scenario.

---

## 7. Perception Module

Display available perception algorithms.

Example algorithms:

- Traditional Geometry Recognition
- Point Cloud Segmentation
- Deep Learning Weld Detection

For each algorithm, display:

- Algorithm name.
- Supported weld types.
- Input sensor.
- Confidence score.
- Estimated processing time.
- Historical success rate (mock).

The selected algorithm is determined by deterministic rules based on the workpiece and seam properties.

An engineer can manually override the selected algorithm.

Display extracted weld seams:

- Seam ID.
- Weld type.
- Start and end coordinates.
- Seam length.
- Recognition confidence.
- Geometry validation status.

Important: explain why an algorithm was selected.

---

## 8. Recipe Management

Display available welding process recipes.

Example:

Recipe ID: MAG-Q235B-8MM-001

Material: Q235B

Thickness: 8 mm

Weld type: Butt Weld

Process: MAG

Display configurable mock parameters:

- Welding current.
- Welding voltage.
- Travel speed.
- Wire feed speed.
- Gas flow.
- TCP orientation constraints.

The recipe matching logic should consider:

- Material.
- Thickness.
- Weld type.
- Quality requirement.
- Equipment capability.

Display the selected recipe and the matching explanation.

An engineer can manually select another compatible recipe.

Do not imply these sample values are validated production parameters.

---

## 9. Path Planning

Display:

- Planned trajectory.
- TCP start and end pose.
- Welding direction.
- Planned travel speed.
- Estimated path duration.
- Joint reachability status.
- Collision-check status.

Provide a simplified 2D or 3D trajectory visualization.

If a full 3D robot model is too costly, use a clean top-down workpiece view with weld seams and trajectory lines.

The trajectory is mock data.

---

## 10. Simulation and Validation

Provide two deterministic scenarios.

### Scenario A — Initial simulation failure

The first simulation attempt fails.

Failure type: Collision Risk.

Affected seam: SEAM-002.

Display:

- Collision location.
- Affected trajectory segment.
- Minimum clearance (mock).
- Robot configuration (mock).
- Simulation attempt ID.
- Failure timestamp.

Also allow a second validation type:

- Joint reachability failure.
- Singular configuration warning.
- Excessive acceleration.
- TCP orientation constraint violation.

### Scenario B — Recovery simulation success

After recovery, run simulation again.

Display:

- New attempt ID.
- Updated trajectory version.
- Validation checks.
- Final simulation status: Passed.

Important: simulation success only indicates that the configured simulation checks passed. It does not guarantee actual welding quality.

---

## 11. Failure Diagnosis

This page demonstrates the core Harness intelligence.

When simulation fails, create a FailureRecord.

Each failure record must contain:

- Failure ID.
- Task ID.
- Seam ID.
- Attempt ID.
- Failure category.
- Observed symptom.
- Suspected causes.
- Evidence.
- Confirmed root cause.
- Recommended recovery actions.
- Engineer confirmation status.

Example:

Observed symptom:
Robot trajectory intersects the workpiece fixture near SEAM-002.

Suspected causes:
1. Fixture collision geometry differs from the expected model.
2. Approach pose is too close to the fixture.
3. Workpiece coordinate alignment has a small offset.

Evidence:
- Collision occurs in the approach segment.
- Welding segment itself passes geometric checks.
- Other seams pass simulation.

Recommended action:
Recalculate the local approach and retreat path for SEAM-002, then rerun trajectory validation and simulation.

The system must distinguish:

- Suspected cause.
- Engineer-confirmed root cause.

Provide buttons:

- "确认根因"
- "采用恢复建议"
- "重新仿真"

Do not claim an LLM has discovered the true root cause. In this demo, diagnosis is based on deterministic mock rules.

---

## 12. Recovery Engine

Demonstrate dependency-aware recovery.

If only the local trajectory approach segment is modified:

- Do not rerun workpiece context validation.
- Do not rerun perception.
- Do not rerun recipe selection.
- Rerun affected path planning.
- Rerun simulation.
- Keep previous attempts in history.

Show a dependency diagram explaining which stages are invalidated and which remain valid.

The engineer must confirm recovery before the next simulation.

---

## 13. Execution Gate and Robot Execution

Display an execution gate before the simulated robot execution.

Checks:

- Calibration validity.
- Planning validation.
- Simulation pass.
- Recipe approval.
- Robot safety status.
- Engineer authorization.

All checks must pass before enabling "模拟执行".

Robot execution is simulated only.

Display a progress timeline and mock execution status.

Never connect to a real robot or issue real robot commands.

---

## 14. Quality Evaluation

After simulated execution, display a mock quality report:

- Weld seam completion.
- Seam continuity.
- Geometric deviation.
- Visual inspection result.
- Quality evaluation status.

Clearly label the results as simulated evaluation data.

Explain that real production quality requires actual inspection and process validation.

---

## 15. Traceability

Create a traceability view.

For each task, connect:

Workpiece → Seam → Perception Result → Recipe Version → Planning Version → Simulation Attempt → Execution Record → Quality Record.

Support filtering by:

- Task ID.
- Seam ID.
- Failure ID.
- Algorithm version.
- Recipe version.
- Attempt ID.

Show a chronological event timeline.

Every retry must create a new attempt record instead of overwriting the previous result.

---

## 16. Data Model

Create TypeScript types for:

- WorkpieceTask
- WeldSeam
- PerceptionResult
- AlgorithmConfig
- WeldingRecipe
- PlanningResult
- SimulationResult
- ExecutionGateResult
- ExecutionRecord
- FailureRecord
- RecoveryAction
- QualityRecord
- TraceabilityEvent

Use mock JSON data stored locally.

Keep the data model independent of UI components.

---

## 17. Design Direction

Visual direction:

- Industrial engineering workstation.
- Professional B2B software.
- Dark graphite navigation/sidebar.
- Light neutral main workspace.
- Restrained use of blue, green, amber and red for statuses.
- Clear typography and strong information hierarchy.
- Dense but readable data tables.
- Timeline and workflow visualizations.
- Avoid generic SaaS dashboard aesthetics.
- Avoid excessive gradients, oversized cards and decorative animations.

The interface should look credible in a management presentation.

---

## 18. Demo Script

The complete demo should support this exact scenario:

1. Open Overview.
2. Click "开始演示任务".
3. Load WP-2026-001.
4. Show the three detected weld seams.
5. Show the selected perception algorithm and selection reason.
6. Show the matched welding recipe.
7. Generate the planned trajectory.
8. Run the first simulation.
9. Show collision failure at SEAM-002.
10. Open Failure Diagnosis.
11. Show suspected causes and evidence.
12. Confirm the root cause as an engineer.
13. Apply local recovery.
14. Rerun planning and simulation only for the affected seam.
15. Show successful simulation.
16. Pass the execution gate.
17. Run simulated execution.
18. Show quality evaluation.
19. Open Traceability and review the full task history.

The demo must be deterministic and repeatable.

---

## 19. Acceptance Criteria

The demo is complete only when:

- The application starts locally.
- All navigation works.
- The full workflow can be completed.
- Simulation failure can be reproduced.
- Diagnosis and recovery interactions work.
- Recovery does not erase previous attempts.
- Execution gate checks are visible.
- Traceability records are visible.
- Mock data is clearly labeled.
- No real robot commands are issued.
- There are no major UI or runtime errors.

Prioritize a reliable end-to-end demo over advanced features.