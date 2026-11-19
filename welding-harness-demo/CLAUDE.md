# CLAUDE.md

## Project

Build a polished interactive web demo named **Welding Harness**.

It is a prototype of an orchestration, validation, diagnosis and traceability platform for an intelligent industrial welding system.

The goal is to demonstrate how a Harness layer coordinates existing industrial capabilities, including perception, process recipe selection, path planning, simulation, execution and quality evaluation.

This is a management-facing product demo, not a production robot-control system.

## Product principles

1. The Harness orchestrates existing modules; it does not replace their algorithms.
2. Keep perception, planning, simulation, robot execution and quality evaluation as independent capabilities.
3. Make task states, execution attempts, validation results and failure records visible.
4. Separate symptoms, suspected causes and confirmed root causes.
5. A simulation failure must create a traceable failure record.
6. Recovery must identify which downstream stages need to be rerun.
7. Never imply that an LLM can directly control a real robot.
8. All robot execution in this demo must be simulated.

## Technical requirements

- Use React + TypeScript + Vite.
- Use Tailwind CSS for styling.
- Use a clean component-based architecture.
- Use local mock data and deterministic simulation logic.
- Do not require a backend, database, robot, ROS connection or external API.
- The project must run locally with a simple npm command.
- Use clear TypeScript types for tasks, weld seams, recipes, planning results, simulation results, failures and quality records.
- Keep business logic separate from UI components.

## UI requirements

- Industrial software / engineering workstation visual style.
- Professional, restrained, high-information-density layout.
- Use a consistent design system, typography, spacing and status colors.
- Desktop-first responsive design.
- The UI should look like a real industrial software product, not a generic admin dashboard.
- Use Chinese as the primary interface language.
- Use English technical terms in parentheses when useful.

## Interaction requirements

- All primary buttons must work.
- Use deterministic mock scenarios so the demo behaves consistently.
- Provide a one-click demo scenario that runs through the complete workflow.
- Provide a simulation failure scenario and a recovery scenario.
- Display state transitions and execution history.
- Do not use fake buttons or decorative controls that do nothing.

## Safety and honesty

- Do not connect to or send commands to real robots.
- Clearly label mock data and simulated results.
- Do not claim that simulated welding quality is equivalent to real weld quality.
- Do not present suspected failure causes as confirmed root causes.

## Development workflow

1. Read DEMO_SPEC.md before implementation.
2. First propose the page structure, component architecture and data model.
3. Implement the MVP in small, verifiable steps.
4. Run the project and fix build/runtime errors.
5. Verify the complete demo workflow manually.
6. Update README.md with installation and demo instructions.

Prioritize a coherent, reliable end-to-end demo over excessive features.


## Documentation Rules

- Keep docs/ synchronized with the actual implementation.
- Update relevant documents when architecture, data models,
  workflows or UI interactions change.
- Do not silently change established architecture decisions.
- Record important decisions and unresolved questions.
- Before implementing a new feature, read relevant documents.