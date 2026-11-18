Create the project charter and scope statement for this project.

{project}

Requirements:
- objectives: 3-6, each specific and measurable.
- success_criteria: measurable (numbers, dates, or pass/fail tests).
- stakeholders: roles, including the team members listed and the sponsor/client.
- milestones: 4-7, each with a target_date between {start} and {end} inclusive,
  in chronological order; the last one is delivery/launch on or before {end}.
- budget_summary: how the {budget} budget is split (e.g. labor, infrastructure,
  tools, contingency), with amounts that add up to the total.
- assumptions and constraints: concrete, drawn from the description, team and timeline.
- scope.in_scope / out_of_scope: concrete features and work; out_of_scope must name
  plausible things the client might assume are included but are not.
- scope.deliverables: tangible artifacts (code, docs, deployed services).
- scope.acceptance_criteria: how the client will verify the deliverables.

Return one JSON object: {{"charter": {{...}}, "scope": {{...}}}}.
