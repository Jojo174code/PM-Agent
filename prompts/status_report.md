Write this week's status report narrative for the project sponsor.

FACT SHEET (computed from project data; this is your only source):
{facts}

Rules:
- Use ONLY the facts above. Every number, date and task id you write must
  appear in the fact sheet exactly (you may round percentages to whole numbers).
  Do not compute new numbers (no differences, sums or day counts that are not
  listed). If you want to say something is late, quote the listed dates.
- Write dates in YYYY-MM-DD format.
- Be direct and specific: name tasks, people and dates. No filler.
- The overall status is already decided (see RAG); explain why, do not change it.
- executive_summary: 3-5 sentences: status, progress vs plan, forecast vs
  deadline, the biggest issue and what is being done about it.
- accomplishments: what was completed or meaningfully advanced since the previous report.
- issues: the most important problems and risks, each with its impact.
- decisions_needed: only real decisions for the sponsor (e.g. scope cut, extra
  staff, deadline move) implied by the facts; empty list if none.
- next_steps: the key work planned for the next 5 working days, with owners.

Return one JSON object with keys: executive_summary, accomplishments, issues,
decisions_needed, next_steps.
