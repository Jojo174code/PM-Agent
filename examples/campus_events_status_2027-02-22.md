# Weekly status report — Campus Events App (simulated)

**Status date:** 2027-02-22 · **Overall:** 🔴 RED · **Deadline:** 2027-04-30

| Metric | This report | Previous |
|---|---|---|
| % complete | 27.6% | 23.1% |
| SPI | 0.83 | 0.86 |
| Forecast finish | 2027-06-09 | 2027-06-08 |
| Slip vs baseline (working days) | +4 | +3 |
| Tasks done | 18/65 | 13/65 |
| Open risks (high) | 22 (3) | — |

## Summary

The project remains RED: 28% complete against 33% planned, with SPI 0.83 (previous report 0.86). The forecast finish is 2027-06-09, against a baseline of 2027-06-03 and a deadline of 2027-04-30, which is 27.17 working days past the deadline. Five tasks were completed this week and none are blocked, but the two API tasks owned by Ana are overdue and the critical path is slipping. The main response is a descoped MVP that fits 2027-04-30, which needs your approval this week.

## Accomplishments

- 2.2.3 Design system and hi-fi mockups (Dev) finished 2027-02-19, baseline 2027-02-16.
- 3.1.2 CI/CD pipeline (Ana) finished 2027-02-18, baseline 2027-02-11.
- 3.2.3 Users, roles and authorization (Chloe) finished 2027-02-15, baseline 2027-02-11.
- 3.3.1 Device token registration and preferences API (Chloe) finished 2027-02-19, baseline 2027-02-15.
- 4.1.4 SSO login flow (Ben) finished 2027-02-16, baseline 2027-02-11.
- 3.2.6 Organizer API (Ana) started and is 40% done, forecast finish 2027-02-23.
- Progress rose 4.5 points to 28% complete, with 18 of 65 tasks done and none blocked.

| Completed | Task | Assignee | Finished | Baseline |
|---|---|---|---|---|
| 2.2.3 | Design system and hi-fi mockups | Dev | 2027-02-19 | 2027-02-16 |
| 3.1.2 | CI/CD pipeline | Ana | 2027-02-18 | 2027-02-11 |
| 3.2.3 | Users, roles and authorization | Chloe | 2027-02-15 | 2027-02-11 |
| 3.3.1 | Device token registration and preferences API | Chloe | 2027-02-19 | 2027-02-15 |
| 4.1.4 | SSO login flow | Ben | 2027-02-16 | 2027-02-11 |

## Issues and risks

- Deadline miss: the forecast finish of 2027-06-09 is 27.17 working days after the 2027-04-30 deadline. Milestone 'Production launch and handover' targets 2027-04-28 but is forecast for 2027-06-09.
- Work is behind plan: SPI is 0.83, with 62.2 of 75.4 planned person-days earned (schedule variance -13.2 person-days). Earned value is $16,550 against the $60,000 budget.
- Overdue API work, all with Ana: 3.2.5 RSVP API (baseline finish 2027-02-19) is 0% done, and 3.2.6 Organizer API (baseline finish 2027-02-16) is 40% done. Both feed the Alpha flows, and 3.4.1 Moderation workflow API is also assigned to Ana.
- The critical path is slipping: 12 critical tasks are forecast after baseline, e.g. 1.3.1 (2027-06-09 vs 2027-06-03), 5.1.1 (2027-03-01 vs 2027-02-24) and 5.1.2 (2027-03-11 vs 2027-03-05).
- Milestones are late: Alpha target 2027-03-05, forecast 2027-03-11; Feature complete target 2027-03-26, forecast 2027-04-05; UAT complete and store submission target 2027-04-16, forecast 2027-04-21.
- University SSO configuration risk (score 16): late SAML/OIDC metadata or mismatched mobile and web configuration would block end-to-end login testing and every authenticated flow, and with it the Alpha milestone.
- Skill concentration: nobody on the team has project-management skills (open tasks 1.2.2 and 1.3.1). Only Chloe can do react work, and only Dev can do testing and ui-design work, on the critical path.
- The risk register has grown to 22 open risks, with none closed since the previous report. They include FERPA compliance, app store rejection, QR check-in reliability and requirements churn.

| Score | Risk | Owner | Mitigation |
|---:|---|---|---|
| 25 | Schedule finishes after the deadline | Project Manager | Ask the sponsor this week to approve a descoped MVP that fits 2027-04-30: defer CSV export, notification preferences and advanced search filters to a post-launch release, and drop the manual regression matrix to 2 devices per platform. Re-baseline the plan, and if the forecast is still more than 5 days late, request a sponsor decision on a launch-date move or on a limited-scope soft launch. |
| 16 | Critical-path tasks are slipping | Project Manager | Daily 15-minute stand-ups focused only on critical tasks (1.3.1, 5.1.1, 5.1.2 and others), with blockers escalated the same day to the Project Manager or sponsor. Protect critical-path owners from interruptions and shift non-critical work, such as documentation and store assets, to whoever has spare capacity. |
| 16 | University SSO configuration delays or complexity | Ana | Confirm a named IT contact and the 2027-01-22 delivery date in writing, and escalate through the sponsor if it is missed. Build a mock OIDC provider so development can continue, and request the required attributes and redirect URIs for both mobile and web in a single request. |
| 12 | No team member has 'project-management' skills | Project Manager | Assign the Project Manager explicitly to tasks 1.2.2 and 1.3.1 and keep these duties off the developers' plates. Set up a weekly 30-minute plan/risk review and a single sponsor decision log so PM work does not consume build hours. |
| 12 | Work is behind plan | Project Manager | Run a one-time root-cause review of the 0.83 SPI (estimates, blocked tasks, rework, availability) by 2027-02-26, and fix the biggest cause. Use the capacity of the team to focus on feature-complete work, defer low-value backlog items, and cap work in progress to two items per developer. |

## Decisions needed

- Approve a descoped MVP that fits 2027-04-30: defer CSV export, notification preferences and advanced search filters to a post-launch release, and reduce the manual regression matrix to 2 devices per platform. We need this decision this week to re-baseline the plan.
- Agree a must-have/nice-to-have cut list by 2027-03-05, with scope locked afterward. QR check-in, push reminders and the moderation queue are proposed as must-haves.
- If the re-baselined forecast is still more than 5 days late, decide between moving the launch date and a limited-scope soft launch.
- Help escalate the university SSO dependency: confirm a named IT contact and delivery date in writing, and escalate through you if it is missed.

## Next week

- Ana: finish 3.2.6 Organizer API (2027-02-19 to 2027-02-23), then 3.2.5 RSVP API (2027-02-23 to 2027-02-26), then start 3.4.1 Moderation workflow API (2027-02-26 to 2027-03-05).
- Ben: 4.1.2 Shared UI components and theming (2027-02-22 to 2027-02-25), then 4.2.1 Event feed, search and category filters (2027-02-26 to 2027-03-05).
- Chloe: 5.1.1 Dashboard setup, SSO login and organizer role (2027-02-22 to 2027-03-01).
- Dev: 6.1.1 Test plan and test cases (2027-02-22 to 2027-03-01).
- Ana and Ben: agree the API contract for the Alpha flows (SSO login, event feed, event detail, RSVP) this week.
- Project Manager: complete a root-cause review of the 0.83 SPI by 2027-02-26, start daily critical-task stand-ups, and re-baseline once the scope decision is made.

| Task | Assignee | Start | Finish |
|---|---|---|---|
| 3.2.6 Organizer API: event management, attendee lists and CSV export | Ana | 2027-02-19 | 2027-02-23 |
| 4.1.2 Shared UI components and theming | Ben | 2027-02-22 | 2027-02-25 |
| 5.1.1 Dashboard setup, SSO login and organizer role | Chloe | 2027-02-22 | 2027-03-01 |
| 6.1.1 Test plan and test cases | Dev | 2027-02-22 | 2027-03-01 |
| 3.2.5 RSVP API | Ana | 2027-02-23 | 2027-02-26 |
| 3.4.1 Moderation workflow API | Ana | 2027-02-26 | 2027-03-05 |
| 4.2.1 Event feed, search and category filters | Ben | 2027-02-26 | 2027-03-05 |

## Milestones

| Milestone | Target | Forecast | Status |
|---|---|---|---|
| Kickoff and design sign-off | 2027-01-22 | 2027-01-26 | done late |
| Backend foundation on staging | 2027-02-12 | 2027-02-18 | done late |
| Alpha: core user flows | 2027-03-05 | 2027-03-11 | late |
| Feature complete | 2027-03-26 | 2027-04-05 | late |
| UAT complete and store submission | 2027-04-16 | 2027-04-21 | late |
| Production launch and handover | 2027-04-28 | 2027-06-09 | late |

---
_Figures and RAG status are computed from project data. Narrative written by anthropic/claude-sonnet-5.5 from those figures and checked for unsupported numbers and dates._