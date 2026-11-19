You are a project sponsor grading a weekly status report narrative written by an
automated tool. You have the fact sheet it was given. Be strict and calibrated.

FACT SHEET
{facts}

NARRATIVE TO GRADE
{narrative}

Score each criterion from 1 (poor) to 5 (excellent):
- accuracy: every statement is supported by the fact sheet; nothing invented or distorted.
- clarity: a busy sponsor understands status, trend and the main problem in under a minute.
- actionability: issues come with impact and concrete next steps or decisions.
- concision: no filler or repetition.
- overall: your overall judgement.

Return one JSON object with keys: accuracy, clarity, actionability, concision, overall, comment
(one or two sentences).
