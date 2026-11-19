## Schedule (critical path method)

**Start:** 2027-01-11 · **Finish:** 2027-06-03 · **Duration:** 103.67 working days · **Deadline:** 2027-04-30

⚠️ **Overruns the deadline by 23.67 working days.**

**Critical tasks — zero float (17), in dependency order:** 1.1.1, 2.1.1, 2.2.1, 2.2.2, 2.2.3, 5.1.1, 5.1.2, 5.1.3, 5.2.1, 5.1.4, 6.2.2, 6.2.3, 6.3.4, 7.1.1, 7.2.4, 7.3.1, 1.3.1

| ID | Task | Effort (d) | Assignee | Start | Finish | Float | Depends on |
|----|------|-----------:|----------|-------|--------|------:|------------|
| **1.1.1** | Kickoff, backlog baseline and project plan | 2.5 | Ana | 2027-01-11 | 2027-01-13 | 0 |  |
| **2.1.1** | Requirements workshops, user stories and acceptance criteria | 3 | Ben | 2027-01-13 | 2027-01-18 | 0 | 1.1.1 |
| 1.2.1 | Status reporting, risk and budget tracking | 4.5 | Ben | 2027-01-18 | 2027-01-22 | 7.5 | 1.1.1 |
| 2.1.2 | Architecture and data model (ERD) | 2 | Ana | 2027-01-18 | 2027-01-20 | 0.5 | 2.1.1 |
| 2.1.3 | OpenAPI contract draft | 2 | Chloe | 2027-01-18 | 2027-01-21 | 4.33333 | 2.1.1 |
| **2.2.1** | Mobile app wireframes | 3 | Dev | 2027-01-18 | 2027-01-26 | 0 | 2.1.1 |
| 3.1.1 | AWS accounts, staging environment, RDS and S3 | 4.5 | Ana | 2027-01-20 | 2027-01-26 | 0.5 | 2.1.2 |
| **2.2.2** | Dashboard and moderation queue wireframes | 3 | Dev | 2027-01-26 | 2027-02-03 | 0 | 2.1.1 |
| 4.1.1 | React Native project setup and navigation | 3 | Ben | 2027-01-26 | 2027-01-29 | 6 | 2.2.1 |
| 3.2.1 | Database schema and migrations | 3 | Ana | 2027-01-27 | 2027-01-29 | 3 | 2.1.2, 3.1.1 |
| 3.2.2 | University SSO integration (OIDC/SAML) | 5.5 | Chloe | 2027-01-27 | 2027-02-05 | 0.5 | 3.1.1 |
| **2.2.3** | Design system and hi-fi mockups | 4.5 | Dev | 2027-02-03 | 2027-02-16 | 0 | 2.2.1, 2.2.2 |
| 4.1.3 | API client and session state | 2.5 | Ben | 2027-01-29 | 2027-02-02 | 6 | 4.1.1, 2.1.3 |
| 3.2.4 | Events API: CRUD, search, categories and filters | 5.5 | Ana | 2027-02-01 | 2027-02-08 | 3 | 3.2.1 |
| 3.2.3 | Users, roles and authorization | 3 | Chloe | 2027-02-05 | 2027-02-11 | 0.5 | 3.2.1, 3.2.2 |
| 6.1.1 | Test plan and test cases | 3 | Dev | 2027-02-16 | 2027-02-24 | 7 | 2.1.1 |
| 4.1.4 | SSO login flow | 4.5 | Ben | 2027-02-05 | 2027-02-11 | 3.66667 | 4.1.3, 3.2.2 |
| 3.1.2 | CI/CD pipeline | 3 | Ana | 2027-02-08 | 2027-02-11 | 3 | 3.1.1 |
| 3.3.1 | Device token registration and preferences API | 2 | Chloe | 2027-02-11 | 2027-02-15 | 0.5 | 3.2.3 |
| 2.2.4 | Design review and sponsor sign-off | 1.5 | Dev | 2027-02-24 | 2027-03-01 | 7 | 2.2.3, 2.1.3 |
| 4.1.2 | Shared UI components and theming | 4 | Ben | 2027-02-16 | 2027-02-22 | 1 | 2.2.3, 4.1.1 |
| 3.2.6 | Organizer API: event management, attendee lists and CSV export | 3 | Ana | 2027-02-11 | 2027-02-16 | 6 | 3.2.4, 3.2.3 |
| **5.1.1** | Dashboard setup, SSO login and organizer role | 4.5 | Chloe | 2027-02-16 | 2027-02-24 | 0 | 2.2.3, 3.2.2, 3.1.2 |
| 4.2.1 | Event feed, search and category filters | 5.5 | Ben | 2027-02-22 | 2027-03-01 | 1 | 4.1.2, 4.1.3, 3.2.4 |
| 3.2.5 | RSVP API | 3 | Ana | 2027-02-16 | 2027-02-19 | 10 | 3.2.4, 3.2.3 |
| **5.1.2** | Create, edit and cancel event forms | 5.5 | Chloe | 2027-02-24 | 2027-03-05 | 0 | 5.1.1, 3.2.6 |
| 4.2.2 | Event detail screen | 2.5 | Ben | 2027-03-02 | 2027-03-04 | 1 | 4.2.1 |
| 3.4.1 | Moderation workflow API | 4.5 | Ana | 2027-02-19 | 2027-02-25 | 11.1667 | 3.2.4, 3.2.3 |
| **5.1.3** | RSVP and check-in lists with CSV export | 4 | Chloe | 2027-03-05 | 2027-03-15 | 0 | 5.1.2 |
| 4.2.3 | RSVP, cancel RSVP and My Events | 3 | Ben | 2027-03-04 | 2027-03-09 | 1 | 4.2.2, 3.2.5 |
| 3.3.3 | QR token generation and check-in validation API | 3 | Ana | 2027-02-26 | 2027-03-02 | 11.5 | 3.2.5 |
| **5.2.1** | Moderation queue UI: approve, reject and unpublish | 5.5 | Chloe | 2027-03-15 | 2027-03-24 | 0 | 5.1.1, 3.4.1 |
| 4.3.1 | Push notification registration and permissions | 4.5 | Ben | 2027-03-09 | 2027-03-15 | 7.5 | 4.1.4, 3.3.1 |
| 6.2.1 | Functional testing of alpha flows | 4.5 | Dev | 2027-03-09 | 2027-03-22 | 1 | 4.2.3, 5.1.2, 6.1.1 |
| 3.3.2 | Reminder scheduler and push dispatch (24 h and 1 h) | 5.5 | Ana | 2027-03-03 | 2027-03-10 | 11.5 | 3.3.1, 3.2.5 |
| **5.1.4** | Organizer QR check-in function | 4.5 | Chloe | 2027-03-24 | 2027-04-01 | 0 | 5.1.3, 3.3.3 |
| 4.3.3 | QR ticket screen for RSVP check-in | 3 | Ben | 2027-03-16 | 2027-03-18 | 7.5 | 4.2.3, 3.3.3 |
| 6.1.2 | Smoke test automation for dashboard and mobile | 3.5 | Dev | 2027-03-22 | 2027-03-31 | 1 | 4.2.3, 5.1.2, 6.1.1 |
| 3.5.1 | Unit and API tests (80% coverage) | 6.5 | Ana | 2027-03-10 | 2027-03-18 | 11.5 | 3.2.5, 3.3.3, 3.4.1 |
| 4.3.2 | Notification preferences screen and reminder deep links | 2 | Ben | 2027-03-19 | 2027-03-22 | 7.5 | 4.3.1, 4.2.2 |
| 3.4.2 | Organizer account management API | 2 | Ana | 2027-03-19 | 2027-03-22 | 11.5 | 3.2.3 |
| 4.4.1 | Error states, accessibility basics and polish | 3 | Ben | 2027-03-23 | 2027-03-25 | 12.5 | 4.2.3, 4.3.3, 4.3.2 |
| **6.2.2** | QR check-in and push reminder device testing | 4 | Dev | 2027-04-01 | 2027-04-13 | 0 | 4.3.3, 5.1.4, 3.3.2, 4.3.2, 6.2.1 |
| 3.1.3 | Monitoring, logging and daily backups | 2 | Ana | 2027-03-23 | 2027-03-24 | 21.5 | 3.1.1 |
| 5.2.2 | Organizer account management UI | 3 | Chloe | 2027-04-01 | 2027-04-07 | 4 | 5.2.1, 3.4.2 |
| 4.4.2 | Release build configuration and signing | 2.5 | Ben | 2027-03-26 | 2027-03-30 | 26 | 4.4.1 |
| 3.1.4 | Production environment provisioning | 2 | Ana | 2027-03-25 | 2027-03-26 | 21.5 | 3.1.2, 3.1.3 |
| 3.5.2 | OpenAPI/Swagger documentation finalization | 2 | Chloe | 2027-04-07 | 2027-04-12 | 21.8333 | 3.4.2, 3.3.3 |
| **6.2.3** | Full regression on iOS and Android devices | 7 | Dev | 2027-04-13 | 2027-05-03 | 0 | 6.2.2, 5.2.2, 4.4.1, 6.1.2, 3.5.1 |
| 1.2.2 | Milestone demos and sponsor reviews | 2 | Ben | 2027-03-30 | 2027-04-01 | 26 | 4.2.3, 5.1.2 |
| 6.2.4 | Load test: scripts and execution | 3 | Ana | 2027-03-29 | 2027-03-31 | 21.5 | 3.1.4, 3.5.1, 3.3.2 |
| 6.3.3 | Dashboard defect fixing | 3.5 | Chloe | 2027-05-03 | 2027-05-10 | 8.33333 | 6.2.3 |
| **6.3.4** | UAT preparation and support | 4 | Dev | 2027-05-03 | 2027-05-13 | 0 | 6.2.3 |
| 6.3.2 | Mobile defect fixing | 4.5 | Ben | 2027-05-03 | 2027-05-07 | 4 | 6.2.3 |
| 6.2.5 | Performance tuning and retest | 4 | Ana | 2027-04-01 | 2027-04-06 | 21.5 | 6.2.4 |
| **7.1.1** | Organizer and moderator user guides | 4 | Dev | 2027-05-13 | 2027-05-25 | 0 | 5.2.2, 4.3.3, 5.1.4 |
| 7.2.2 | Store listings and submission to App Store and Google Play | 4 | Ben | 2027-05-13 | 2027-05-19 | 0.5 | 4.4.2, 6.3.2, 6.3.4 |
| 6.2.6 | OWASP top 10 security review | 3.5 | Ana | 2027-04-07 | 2027-04-12 | 21 | 3.4.2, 5.2.2, 4.1.4 |
| 7.2.3 | Store review follow-up and resubmission buffer | 3.5 | Ben | 2027-05-19 | 2027-05-24 | 0.5 | 7.2.2 |
| 7.1.2 | Operations runbook | 2 | Ana | 2027-04-13 | 2027-04-14 | 21 | 3.1.4, 3.5.2 |
| 6.3.1 | Backend defect fixing | 4.5 | Ana | 2027-05-03 | 2027-05-07 | 8.5 | 6.2.3, 6.2.6 |
| 7.2.1 | Production deployment of API and dashboard | 3 | Ana | 2027-05-10 | 2027-05-13 | 8.33333 | 3.1.4, 6.3.1, 6.3.3, 6.2.5 |
| **7.2.4** | Production smoke test with client | 1.5 | Dev | 2027-05-25 | 2027-05-28 | 0 | 7.2.1, 7.2.3 |
| **7.3.1** | Handover session and recording | 2 | Chloe | 2027-05-28 | 2027-06-02 | 0 | 7.1.1, 7.1.2, 7.2.4 |
| **1.3.1** | Closure report and lessons learned | 1.5 | Ben | 2027-06-02 | 2027-06-03 | 0 | 7.3.1 |

```mermaid
gantt
    title Campus Events App
    dateFormat YYYY-MM-DD
    axisFormat %b %d
    excludes weekends
    section 1 Project Management
    1.1.1 Kickoff, backlog baseline and project plan (Ana) :crit, t1_1_1, 2027-01-11, 2027-01-14
    1.2.1 Status reporting, risk and budget tracking (Ben) :t1_2_1, 2027-01-18, 2027-01-23
    1.2.2 Milestone demos and sponsor reviews (Ben) :t1_2_2, 2027-03-30, 2027-04-02
    1.3.1 Closure report and lessons learned (Ben) :crit, t1_3_1, 2027-06-02, 2027-06-04
    section 2 Requirements & Design
    2.1.1 Requirements workshops, user stories and acceptance criteria (Ben) :crit, t2_1_1, 2027-01-13, 2027-01-19
    2.1.2 Architecture and data model (ERD) (Ana) :t2_1_2, 2027-01-18, 2027-01-21
    2.1.3 OpenAPI contract draft (Chloe) :t2_1_3, 2027-01-18, 2027-01-22
    2.2.1 Mobile app wireframes (Dev) :crit, t2_2_1, 2027-01-18, 2027-01-27
    2.2.2 Dashboard and moderation queue wireframes (Dev) :crit, t2_2_2, 2027-01-26, 2027-02-04
    2.2.3 Design system and hi-fi mockups (Dev) :crit, t2_2_3, 2027-02-03, 2027-02-17
    2.2.4 Design review and sponsor sign-off (Dev) :t2_2_4, 2027-02-24, 2027-03-02
    section 3 Backend & Infrastructure
    3.1.1 AWS accounts, staging environment, RDS and S3 (Ana) :t3_1_1, 2027-01-20, 2027-01-27
    3.2.1 Database schema and migrations (Ana) :t3_2_1, 2027-01-27, 2027-01-30
    3.2.2 University SSO integration (OIDC/SAML) (Chloe) :t3_2_2, 2027-01-27, 2027-02-06
    3.2.4 Events API  CRUD, search, categories and filters (Ana) :t3_2_4, 2027-02-01, 2027-02-09
    3.2.3 Users, roles and authorization (Chloe) :t3_2_3, 2027-02-05, 2027-02-12
    3.1.2 CI/CD pipeline (Ana) :t3_1_2, 2027-02-08, 2027-02-12
    3.2.6 Organizer API  event management, attendee lists and CSV export (Ana) :t3_2_6, 2027-02-11, 2027-02-17
    3.3.1 Device token registration and preferences API (Chloe) :t3_3_1, 2027-02-11, 2027-02-16
    3.2.5 RSVP API (Ana) :t3_2_5, 2027-02-16, 2027-02-20
    3.4.1 Moderation workflow API (Ana) :t3_4_1, 2027-02-19, 2027-02-26
    3.3.3 QR token generation and check-in validation API (Ana) :t3_3_3, 2027-02-26, 2027-03-03
    3.3.2 Reminder scheduler and push dispatch (24 h and 1 h) (Ana) :t3_3_2, 2027-03-03, 2027-03-11
    3.5.1 Unit and API tests (80% coverage) (Ana) :t3_5_1, 2027-03-10, 2027-03-19
    3.4.2 Organizer account management API (Ana) :t3_4_2, 2027-03-19, 2027-03-23
    3.1.3 Monitoring, logging and daily backups (Ana) :t3_1_3, 2027-03-23, 2027-03-25
    3.1.4 Production environment provisioning (Ana) :t3_1_4, 2027-03-25, 2027-03-27
    3.5.2 OpenAPI/Swagger documentation finalization (Chloe) :t3_5_2, 2027-04-07, 2027-04-13
    section 4 Mobile App (iOS & Android)
    4.1.1 React Native project setup and navigation (Ben) :t4_1_1, 2027-01-26, 2027-01-30
    4.1.3 API client and session state (Ben) :t4_1_3, 2027-01-29, 2027-02-03
    4.1.4 SSO login flow (Ben) :t4_1_4, 2027-02-05, 2027-02-12
    4.1.2 Shared UI components and theming (Ben) :t4_1_2, 2027-02-16, 2027-02-23
    4.2.1 Event feed, search and category filters (Ben) :t4_2_1, 2027-02-22, 2027-03-02
    4.2.2 Event detail screen (Ben) :t4_2_2, 2027-03-02, 2027-03-05
    4.2.3 RSVP, cancel RSVP and My Events (Ben) :t4_2_3, 2027-03-04, 2027-03-10
    4.3.1 Push notification registration and permissions (Ben) :t4_3_1, 2027-03-09, 2027-03-16
    4.3.3 QR ticket screen for RSVP check-in (Ben) :t4_3_3, 2027-03-16, 2027-03-19
    4.3.2 Notification preferences screen and reminder deep links (Ben) :t4_3_2, 2027-03-19, 2027-03-23
    4.4.1 Error states, accessibility basics and polish (Ben) :t4_4_1, 2027-03-23, 2027-03-26
    4.4.2 Release build configuration and signing (Ben) :t4_4_2, 2027-03-26, 2027-03-31
    section 5 Organizer Dashboard & Moderation Queue
    5.1.1 Dashboard setup, SSO login and organizer role (Chloe) :crit, t5_1_1, 2027-02-16, 2027-02-25
    5.1.2 Create, edit and cancel event forms (Chloe) :crit, t5_1_2, 2027-02-24, 2027-03-06
    5.1.3 RSVP and check-in lists with CSV export (Chloe) :crit, t5_1_3, 2027-03-05, 2027-03-16
    5.2.1 Moderation queue UI  approve, reject and unpublish (Chloe) :crit, t5_2_1, 2027-03-15, 2027-03-25
    5.1.4 Organizer QR check-in function (Chloe) :crit, t5_1_4, 2027-03-24, 2027-04-02
    5.2.2 Organizer account management UI (Chloe) :t5_2_2, 2027-04-01, 2027-04-08
    section 6 Testing & Quality Assurance
    6.1.1 Test plan and test cases (Dev) :t6_1_1, 2027-02-16, 2027-02-25
    6.2.1 Functional testing of alpha flows (Dev) :t6_2_1, 2027-03-09, 2027-03-23
    6.1.2 Smoke test automation for dashboard and mobile (Dev) :t6_1_2, 2027-03-22, 2027-04-01
    6.2.4 Load test  scripts and execution (Ana) :t6_2_4, 2027-03-29, 2027-04-01
    6.2.2 QR check-in and push reminder device testing (Dev) :crit, t6_2_2, 2027-04-01, 2027-04-14
    6.2.5 Performance tuning and retest (Ana) :t6_2_5, 2027-04-01, 2027-04-07
    6.2.6 OWASP top 10 security review (Ana) :t6_2_6, 2027-04-07, 2027-04-13
    6.2.3 Full regression on iOS and Android devices (Dev) :crit, t6_2_3, 2027-04-13, 2027-05-04
    6.3.1 Backend defect fixing (Ana) :t6_3_1, 2027-05-03, 2027-05-08
    6.3.2 Mobile defect fixing (Ben) :t6_3_2, 2027-05-03, 2027-05-08
    6.3.3 Dashboard defect fixing (Chloe) :t6_3_3, 2027-05-03, 2027-05-11
    6.3.4 UAT preparation and support (Dev) :crit, t6_3_4, 2027-05-03, 2027-05-14
    section 7 Deployment, Documentation & Handover
    7.1.2 Operations runbook (Ana) :t7_1_2, 2027-04-13, 2027-04-15
    7.2.1 Production deployment of API and dashboard (Ana) :t7_2_1, 2027-05-10, 2027-05-14
    7.1.1 Organizer and moderator user guides (Dev) :crit, t7_1_1, 2027-05-13, 2027-05-26
    7.2.2 Store listings and submission to App Store and Google Play (Ben) :t7_2_2, 2027-05-13, 2027-05-20
    7.2.3 Store review follow-up and resubmission buffer (Ben) :t7_2_3, 2027-05-19, 2027-05-25
    7.2.4 Production smoke test with client (Dev) :crit, t7_2_4, 2027-05-25, 2027-05-29
    7.3.1 Handover session and recording (Chloe) :crit, t7_3_1, 2027-05-28, 2027-06-03
    section Milestones
    Kickoff and design sign-off :milestone, m0, 2027-01-22, 0d
    Backend foundation on staging :milestone, m1, 2027-02-12, 0d
    Alpha  core user flows :milestone, m2, 2027-03-05, 0d
    Feature complete :milestone, m3, 2027-03-26, 0d
    UAT complete and store submission :milestone, m4, 2027-04-16, 0d
    Production launch and handover :milestone, m5, 2027-04-28, 0d
```
