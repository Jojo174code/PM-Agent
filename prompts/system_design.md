Design the high-level system architecture of the software this project will build.
This is the architecture of the product the team is delivering, as a solution
architect would draw it for the kickoff.

{project}

Scope:
{scope}

Work breakdown structure:
{wbs}

Requirements:
- components: 6-12 boxes (at most 16), each one deployable piece or third-party
  dependency. Choose kind from: {kinds}.
  - Include every user-facing client (web, mobile, admin) the description implies.
  - Include the data stores, background jobs and third-party services the features
    need (e.g. payments, authentication, email/push notifications, maps, analytics).
    Only add what the scope actually requires; do not pad.
  - tech: a concrete technology choice that fits the team's skills where possible.
  - responsibility: one short sentence.
  - wbs_ids: the WBS item ids (from the list above) whose work builds this component;
    empty for third-party services.
  - id: short snake_case, unique.
- connections: directed edges from the component that initiates the call or sends
  the data to the one that receives it. label says what flows, in 2-5 words
  (e.g. "REST /events", "SQL", "push notification", "RSVP event"). Every component
  must have at least one connection. At most one connection per ordered pair.
- summary: 2-3 sentences describing the architecture and its main data flow.

Return one JSON object: {{"summary": "...", "components": [...], "connections": [...]}}.
