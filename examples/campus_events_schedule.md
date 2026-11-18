## Schedule (critical path method)

**Start:** 2027-01-11 · **Finish:** 2027-04-12 · **Duration:** 65.5 working days · **Deadline:** 2027-04-30

✅ Fits within the deadline (before resource leveling).

**Critical tasks — zero float (20), in dependency order:** 1.1.1, 2.1.1, 2.1.2, 3.1.1, 3.2.1, 3.2.2, 3.2.4, 3.2.3, 3.2.6, 5.1.2, 5.1.3, 5.1.4, 6.2.2, 6.2.3, 6.3.2, 7.2.2, 7.2.3, 7.2.4, 7.3.1, 1.3.1

| ID | Task | Days | Start | Finish | Float | Depends on |
|----|------|-----:|-------|--------|------:|------------|
| **1.1.1** | Kickoff, backlog baseline and project plan | 2.5 | 2027-01-11 | 2027-01-13 | 0 |  |
| 1.2.1 | Status reporting, risk and budget tracking | 4.5 | 2027-01-13 | 2027-01-19 | 58.5 | 1.1.1 |
| **2.1.1** | Requirements workshops, user stories and acceptance criteria | 3 | 2027-01-13 | 2027-01-18 | 0 | 1.1.1 |
| **2.1.2** | Architecture and data model (ERD) | 2 | 2027-01-18 | 2027-01-20 | 0 | 2.1.1 |
| 2.1.3 | OpenAPI contract draft | 2 | 2027-01-18 | 2027-01-20 | 12 | 2.1.1 |
| 2.2.1 | Mobile app wireframes | 3 | 2027-01-18 | 2027-01-21 | 5 | 2.1.1 |
| 2.2.2 | Dashboard and moderation queue wireframes | 3 | 2027-01-18 | 2027-01-21 | 5 | 2.1.1 |
| 6.1.1 | Test plan and test cases | 3 | 2027-01-18 | 2027-01-21 | 24.5 | 2.1.1 |
| **3.1.1** | AWS accounts, staging environment, RDS and S3 | 4.5 | 2027-01-20 | 2027-01-26 | 0 | 2.1.2 |
| 4.1.1 | React Native project setup and navigation | 3 | 2027-01-21 | 2027-01-26 | 6.5 | 2.2.1 |
| 2.2.3 | Design system and hi-fi mockups | 4.5 | 2027-01-21 | 2027-01-27 | 5 | 2.2.1, 2.2.2 |
| 3.1.2 | CI/CD pipeline | 3 | 2027-01-27 | 2027-01-29 | 4 | 3.1.1 |
| 3.1.3 | Monitoring, logging and daily backups | 2 | 2027-01-27 | 2027-01-28 | 34.5 | 3.1.1 |
| **3.2.1** | Database schema and migrations | 3 | 2027-01-27 | 2027-01-29 | 0 | 2.1.2, 3.1.1 |
| **3.2.2** | University SSO integration (OIDC/SAML) | 5.5 | 2027-01-27 | 2027-02-03 | 0 | 3.1.1 |
| 4.1.3 | API client and session state | 2.5 | 2027-01-26 | 2027-01-28 | 8 | 4.1.1, 2.1.3 |
| 2.2.4 | Design review and sponsor sign-off | 1.5 | 2027-01-28 | 2027-01-29 | 51 | 2.2.3, 2.1.3 |
| 4.1.2 | Shared UI components and theming | 4 | 2027-01-28 | 2027-02-02 | 5 | 2.2.3, 4.1.1 |
| 3.1.4 | Production environment provisioning | 2 | 2027-02-01 | 2027-02-02 | 33.5 | 3.1.2, 3.1.3 |
| **3.2.4** | Events API: CRUD, search, categories and filters | 5.5 | 2027-02-01 | 2027-02-08 | 0 | 3.2.1 |
| **3.2.3** | Users, roles and authorization | 3 | 2027-02-03 | 2027-02-08 | 0 | 3.2.1, 3.2.2 |
| 5.1.1 | Dashboard setup, SSO login and organizer role | 4.5 | 2027-02-03 | 2027-02-09 | 1.5 | 2.2.3, 3.2.2, 3.1.2 |
| 4.1.4 | SSO login flow | 4.5 | 2027-02-03 | 2027-02-09 | 9 | 4.1.3, 3.2.2 |
| 4.2.1 | Event feed, search and category filters | 5.5 | 2027-02-08 | 2027-02-15 | 1.5 | 4.1.2, 4.1.3, 3.2.4 |
| 3.2.5 | RSVP API | 3 | 2027-02-08 | 2027-02-11 | 6.5 | 3.2.4, 3.2.3 |
| **3.2.6** | Organizer API: event management, attendee lists and CSV export | 3 | 2027-02-08 | 2027-02-11 | 0 | 3.2.4, 3.2.3 |
| 3.3.1 | Device token registration and preferences API | 2 | 2027-02-08 | 2027-02-10 | 8.5 | 3.2.3 |
| 3.4.1 | Moderation workflow API | 4.5 | 2027-02-08 | 2027-02-12 | 8 | 3.2.4, 3.2.3 |
| 3.4.2 | Organizer account management API | 2 | 2027-02-08 | 2027-02-10 | 16 | 3.2.3 |
| 4.2.2 | Event detail screen | 2.5 | 2027-02-16 | 2027-02-18 | 1.5 | 4.2.1 |
| 3.3.3 | QR token generation and check-in validation API | 3 | 2027-02-11 | 2027-02-16 | 6.5 | 3.2.5 |
| **5.1.2** | Create, edit and cancel event forms | 5.5 | 2027-02-11 | 2027-02-18 | 0 | 5.1.1, 3.2.6 |
| 3.3.2 | Reminder scheduler and push dispatch (24 h and 1 h) | 5.5 | 2027-02-11 | 2027-02-18 | 8.5 | 3.3.1, 3.2.5 |
| 4.3.1 | Push notification registration and permissions | 4.5 | 2027-02-10 | 2027-02-16 | 8.5 | 4.1.4, 3.3.1 |
| 5.2.1 | Moderation queue UI: approve, reject and unpublish | 5.5 | 2027-02-15 | 2027-02-22 | 8 | 5.1.1, 3.4.1 |
| 4.2.3 | RSVP, cancel RSVP and My Events | 3 | 2027-02-18 | 2027-02-23 | 1.5 | 4.2.2, 3.2.5 |
| 3.5.1 | Unit and API tests (80% coverage) | 6.5 | 2027-02-16 | 2027-02-24 | 8.5 | 3.2.5, 3.3.3, 3.4.1 |
| 3.5.2 | OpenAPI/Swagger documentation finalization | 2 | 2027-02-16 | 2027-02-18 | 31.5 | 3.4.2, 3.3.3 |
| **5.1.3** | RSVP and check-in lists with CSV export | 4 | 2027-02-19 | 2027-02-24 | 0 | 5.1.2 |
| 4.3.2 | Notification preferences screen and reminder deep links | 2 | 2027-02-18 | 2027-02-22 | 7 | 4.3.1, 4.2.2 |
| 5.2.2 | Organizer account management UI | 3 | 2027-02-22 | 2027-02-25 | 8 | 5.2.1, 3.4.2 |
| 1.2.2 | Milestone demos and sponsor reviews | 2 | 2027-02-23 | 2027-02-25 | 32 | 4.2.3, 5.1.2 |
| 4.3.3 | QR ticket screen for RSVP check-in | 3 | 2027-02-23 | 2027-02-26 | 3 | 4.2.3, 3.3.3 |
| 6.1.2 | Smoke test automation for dashboard and mobile | 3.5 | 2027-02-23 | 2027-02-26 | 6.5 | 4.2.3, 5.1.2, 6.1.1 |
| 6.2.1 | Functional testing of alpha flows | 4.5 | 2027-02-23 | 2027-03-01 | 1.5 | 4.2.3, 5.1.2, 6.1.1 |
| 6.2.4 | Load test: scripts and execution | 3 | 2027-02-25 | 2027-03-01 | 17.5 | 3.1.4, 3.5.1, 3.3.2 |
| 7.1.2 | Operations runbook | 2 | 2027-02-18 | 2027-02-22 | 31.5 | 3.1.4, 3.5.2 |
| **5.1.4** | Organizer QR check-in function | 4.5 | 2027-02-25 | 2027-03-03 | 0 | 5.1.3, 3.3.3 |
| 6.2.6 | OWASP top 10 security review | 3.5 | 2027-02-25 | 2027-03-02 | 16 | 3.4.2, 5.2.2, 4.1.4 |
| 4.4.1 | Error states, accessibility basics and polish | 3 | 2027-02-26 | 2027-03-03 | 4 | 4.2.3, 4.3.3, 4.3.2 |
| 6.2.5 | Performance tuning and retest | 4 | 2027-03-02 | 2027-03-05 | 17.5 | 6.2.4 |
| **6.2.2** | QR check-in and push reminder device testing | 4 | 2027-03-03 | 2027-03-09 | 0 | 4.3.3, 5.1.4, 3.3.2, 4.3.2, 6.2.1 |
| 7.1.1 | Organizer and moderator user guides | 4 | 2027-03-03 | 2027-03-09 | 20.5 | 5.2.2, 4.3.3, 5.1.4 |
| 4.4.2 | Release build configuration and signing | 2.5 | 2027-03-03 | 2027-03-05 | 13 | 4.4.1 |
| **6.2.3** | Full regression on iOS and Android devices | 7 | 2027-03-09 | 2027-03-18 | 0 | 6.2.2, 5.2.2, 4.4.1, 6.1.2, 3.5.1 |
| 6.3.1 | Backend defect fixing | 4.5 | 2027-03-18 | 2027-03-24 | 4.5 | 6.2.3, 6.2.6 |
| **6.3.2** | Mobile defect fixing | 4.5 | 2027-03-18 | 2027-03-24 | 0 | 6.2.3 |
| 6.3.3 | Dashboard defect fixing | 3.5 | 2027-03-18 | 2027-03-23 | 5.5 | 6.2.3 |
| 6.3.4 | UAT preparation and support | 4 | 2027-03-18 | 2027-03-24 | 0.5 | 6.2.3 |
| 7.2.1 | Production deployment of API and dashboard | 3 | 2027-03-25 | 2027-03-29 | 4.5 | 3.1.4, 6.3.1, 6.3.3, 6.2.5 |
| **7.2.2** | Store listings and submission to App Store and Google Play | 4 | 2027-03-25 | 2027-03-30 | 0 | 4.4.2, 6.3.2, 6.3.4 |
| **7.2.3** | Store review follow-up and resubmission buffer | 3.5 | 2027-03-31 | 2027-04-05 | 0 | 7.2.2 |
| **7.2.4** | Production smoke test with client | 1.5 | 2027-04-05 | 2027-04-06 | 0 | 7.2.1, 7.2.3 |
| **7.3.1** | Handover session and recording | 2 | 2027-04-07 | 2027-04-08 | 0 | 7.1.1, 7.1.2, 7.2.4 |
| **1.3.1** | Closure report and lessons learned | 1.5 | 2027-04-09 | 2027-04-12 | 0 | 7.3.1 |

```mermaid
gantt
    title Campus Events App
    dateFormat YYYY-MM-DD
    axisFormat %b %d
    excludes weekends
    section 1 Project Management
    1.1.1 Kickoff, backlog baseline and project plan :crit, t1_1_1, 2027-01-11, 2027-01-14
    1.2.1 Status reporting, risk and budget tracking :t1_2_1, 2027-01-13, 2027-01-20
    1.2.2 Milestone demos and sponsor reviews :t1_2_2, 2027-02-23, 2027-02-26
    1.3.1 Closure report and lessons learned :crit, t1_3_1, 2027-04-09, 2027-04-13
    section 2 Requirements & Design
    2.1.1 Requirements workshops, user stories and acceptance criteria :crit, t2_1_1, 2027-01-13, 2027-01-19
    2.1.2 Architecture and data model (ERD) :crit, t2_1_2, 2027-01-18, 2027-01-21
    2.1.3 OpenAPI contract draft :t2_1_3, 2027-01-18, 2027-01-21
    2.2.1 Mobile app wireframes :t2_2_1, 2027-01-18, 2027-01-22
    2.2.2 Dashboard and moderation queue wireframes :t2_2_2, 2027-01-18, 2027-01-22
    2.2.3 Design system and hi-fi mockups :t2_2_3, 2027-01-21, 2027-01-28
    2.2.4 Design review and sponsor sign-off :t2_2_4, 2027-01-28, 2027-01-30
    section 3 Backend & Infrastructure
    3.1.1 AWS accounts, staging environment, RDS and S3 :crit, t3_1_1, 2027-01-20, 2027-01-27
    3.1.2 CI/CD pipeline :t3_1_2, 2027-01-27, 2027-01-30
    3.1.3 Monitoring, logging and daily backups :t3_1_3, 2027-01-27, 2027-01-29
    3.2.1 Database schema and migrations :crit, t3_2_1, 2027-01-27, 2027-01-30
    3.2.2 University SSO integration (OIDC/SAML) :crit, t3_2_2, 2027-01-27, 2027-02-04
    3.1.4 Production environment provisioning :t3_1_4, 2027-02-01, 2027-02-03
    3.2.4 Events API  CRUD, search, categories and filters :crit, t3_2_4, 2027-02-01, 2027-02-09
    3.2.3 Users, roles and authorization :crit, t3_2_3, 2027-02-03, 2027-02-09
    3.2.5 RSVP API :t3_2_5, 2027-02-08, 2027-02-12
    3.2.6 Organizer API  event management, attendee lists and CSV export :crit, t3_2_6, 2027-02-08, 2027-02-12
    3.3.1 Device token registration and preferences API :t3_3_1, 2027-02-08, 2027-02-11
    3.4.1 Moderation workflow API :t3_4_1, 2027-02-08, 2027-02-13
    3.4.2 Organizer account management API :t3_4_2, 2027-02-08, 2027-02-11
    3.3.2 Reminder scheduler and push dispatch (24 h and 1 h) :t3_3_2, 2027-02-11, 2027-02-19
    3.3.3 QR token generation and check-in validation API :t3_3_3, 2027-02-11, 2027-02-17
    3.5.1 Unit and API tests (80% coverage) :t3_5_1, 2027-02-16, 2027-02-25
    3.5.2 OpenAPI/Swagger documentation finalization :t3_5_2, 2027-02-16, 2027-02-19
    section 4 Mobile App (iOS & Android)
    4.1.1 React Native project setup and navigation :t4_1_1, 2027-01-21, 2027-01-27
    4.1.3 API client and session state :t4_1_3, 2027-01-26, 2027-01-29
    4.1.2 Shared UI components and theming :t4_1_2, 2027-01-28, 2027-02-03
    4.1.4 SSO login flow :t4_1_4, 2027-02-03, 2027-02-10
    4.2.1 Event feed, search and category filters :t4_2_1, 2027-02-08, 2027-02-16
    4.3.1 Push notification registration and permissions :t4_3_1, 2027-02-10, 2027-02-17
    4.2.2 Event detail screen :t4_2_2, 2027-02-16, 2027-02-19
    4.2.3 RSVP, cancel RSVP and My Events :t4_2_3, 2027-02-18, 2027-02-24
    4.3.2 Notification preferences screen and reminder deep links :t4_3_2, 2027-02-18, 2027-02-23
    4.3.3 QR ticket screen for RSVP check-in :t4_3_3, 2027-02-23, 2027-02-27
    4.4.1 Error states, accessibility basics and polish :t4_4_1, 2027-02-26, 2027-03-04
    4.4.2 Release build configuration and signing :t4_4_2, 2027-03-03, 2027-03-06
    section 5 Organizer Dashboard & Moderation Queue
    5.1.1 Dashboard setup, SSO login and organizer role :t5_1_1, 2027-02-03, 2027-02-10
    5.1.2 Create, edit and cancel event forms :crit, t5_1_2, 2027-02-11, 2027-02-19
    5.2.1 Moderation queue UI  approve, reject and unpublish :t5_2_1, 2027-02-15, 2027-02-23
    5.1.3 RSVP and check-in lists with CSV export :crit, t5_1_3, 2027-02-19, 2027-02-25
    5.2.2 Organizer account management UI :t5_2_2, 2027-02-22, 2027-02-26
    5.1.4 Organizer QR check-in function :crit, t5_1_4, 2027-02-25, 2027-03-04
    section 6 Testing & Quality Assurance
    6.1.1 Test plan and test cases :t6_1_1, 2027-01-18, 2027-01-22
    6.1.2 Smoke test automation for dashboard and mobile :t6_1_2, 2027-02-23, 2027-02-27
    6.2.1 Functional testing of alpha flows :t6_2_1, 2027-02-23, 2027-03-02
    6.2.4 Load test  scripts and execution :t6_2_4, 2027-02-25, 2027-03-02
    6.2.6 OWASP top 10 security review :t6_2_6, 2027-02-25, 2027-03-03
    6.2.5 Performance tuning and retest :t6_2_5, 2027-03-02, 2027-03-06
    6.2.2 QR check-in and push reminder device testing :crit, t6_2_2, 2027-03-03, 2027-03-10
    6.2.3 Full regression on iOS and Android devices :crit, t6_2_3, 2027-03-09, 2027-03-19
    6.3.1 Backend defect fixing :t6_3_1, 2027-03-18, 2027-03-25
    6.3.2 Mobile defect fixing :crit, t6_3_2, 2027-03-18, 2027-03-25
    6.3.3 Dashboard defect fixing :t6_3_3, 2027-03-18, 2027-03-24
    6.3.4 UAT preparation and support :t6_3_4, 2027-03-18, 2027-03-25
    section 7 Deployment, Documentation & Handover
    7.1.2 Operations runbook :t7_1_2, 2027-02-18, 2027-02-23
    7.1.1 Organizer and moderator user guides :t7_1_1, 2027-03-03, 2027-03-10
    7.2.1 Production deployment of API and dashboard :t7_2_1, 2027-03-25, 2027-03-30
    7.2.2 Store listings and submission to App Store and Google Play :crit, t7_2_2, 2027-03-25, 2027-03-31
    7.2.3 Store review follow-up and resubmission buffer :crit, t7_2_3, 2027-03-31, 2027-04-06
    7.2.4 Production smoke test with client :crit, t7_2_4, 2027-04-05, 2027-04-07
    7.3.1 Handover session and recording :crit, t7_3_1, 2027-04-07, 2027-04-09
    section Milestones
    Kickoff and design sign-off :milestone, m0, 2027-01-22, 0d
    Backend foundation on staging :milestone, m1, 2027-02-12, 0d
    Alpha  core user flows :milestone, m2, 2027-03-05, 0d
    Feature complete :milestone, m3, 2027-03-26, 0d
    UAT complete and store submission :milestone, m4, 2027-04-16, 0d
    Production launch and handover :milestone, m5, 2027-04-28, 0d
```
