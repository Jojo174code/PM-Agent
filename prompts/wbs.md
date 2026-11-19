Create the Work Breakdown Structure (WBS) for this project.

{project}

Charter and scope already agreed:
{plan}

Rules:
- Return the WBS as a FLAT list of items. Each item has: id, parent_id ("" for
  top-level items, otherwise the id of its parent), name, description, and for
  leaves only: optimistic, likely, pessimistic (person-days), skill, depends_on.
  Non-leaf items use 0 for the three estimate fields. Keep each description to one short
  sentence (max ~15 words).
- Top level: 4-8 deliverable-oriented branches (e.g. "1 Project Management",
  "2 Requirements & Design", "3 Backend", ..., "N Testing & Deployment").
- IDs are hierarchical: "1", "1.1", "1.1.1". Maximum depth 3.
- Leaves are work packages of 1-10 person-days. Every leaf must have:
  - optimistic, likely, pessimistic: person-days, all > 0, optimistic <= likely <= pessimistic
  - skill: one skill from the team's skills where possible: {skills}
  - depends_on: IDs of other LEAF work packages that must finish first (may be empty).
    No cycles. Use realistic dependencies (design before build, build before test).
- Non-leaf nodes have no estimate, skill or depends_on.
- 100% rule: the WBS covers all in-scope work and nothing out of scope, including
  project management, testing, documentation and deployment.
- Total expected effort should be feasible for the team: about {capacity} person-days
  are available between {start} and {end}. Aim for ~70-85% of that.

Return one JSON object: {{"items": [ {{"id": "1", "parent_id": "", "name": ..., "optimistic": 0, "likely": 0, "pessimistic": 0}},
{{"id": "1.1", "parent_id": "1", "name": ..., "optimistic": 2, "likely": 3, "pessimistic": 5, "skill": ..., "depends_on": []}}, ... ]}}.
