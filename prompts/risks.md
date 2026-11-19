Assess risks for this software project.

{project}

Plan:
{plan}

Risk register so far (rule-based risks were detected by code from the schedule,
staffing and progress data; their evidence is factual):
{existing}

Tasks:
1. Write a mitigation and an owner for EACH of these risk ids: {need_ids}
   - Mitigations are concrete actions specific to this project (who does what,
     by when, or what changes in scope/staffing/schedule), 1-3 sentences.
   - For staffing problems, propose specific reallocations, hires or scope cuts.
2. {new_instruction}
   - Draw on the description, assumptions, constraints and scope: technical
     integrations, third-party dependencies, app-store review, security/privacy,
     requirements churn, environments, testing, adoption.
   - Do not repeat risks already in the register.
   - description format: cause -> risk event -> effect on the project.
   - probability and impact on a 1-5 scale; be calibrated, not alarmist.

Owner must be exactly one of: {owners}

Return one JSON object:
{{"mitigations": [{{"risk_id": ..., "mitigation": ..., "owner": ...}}],
  "new_risks": [{{"title": ..., "description": ..., "category": ..., "probability": ...,
                 "impact": ..., "mitigation": ..., "owner": ...}}]}}
