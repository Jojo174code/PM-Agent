# Campus Events App

**Budget:** $60,000 · **Timeline:** 2027-01-11 → 2027-04-30 · **Team:** Ana, Ben, Chloe, Dev

## Project Charter

**Purpose.** Deliver a cross-platform (iOS and Android) Campus Events App, with a web dashboard for student organizations and an admin moderation queue, so that university students can discover events, RSVP, receive reminders and check in by QR code. The project runs from 2027-01-11 to 2027-04-30 within a $60,000 budget and is backed by a REST API and PostgreSQL database on AWS.

### Objectives
- Build and release one React Native (TypeScript) mobile app to the Apple App Store and Google Play by 2027-04-28, supporting iOS 16+ and Android 10+.
- Integrate university SSO so that 100% of authenticated users sign in with campus credentials, with no separate password store, by the 2027-02-12 milestone on staging.
- Deliver the organizer web dashboard so that a student organization can create, edit and cancel an event and see its RSVP list, with every new event passing through the moderation queue before it is published, by 2027-03-26.
- Implement RSVP, reminder push notifications (24 h and 1 h before the event) and QR check-in, with 95% of push notifications delivered within 60 seconds of their scheduled time in test.
- Reach at least 80% automated unit/API test coverage on backend business logic, and close all critical and high-severity defects before launch.
- Run the production system with p95 API response time under 500 ms at 500 concurrent users, verified by a load test before 2027-04-23.

### Success criteria
- Production release of the mobile app is live in both app stores by 2027-04-28, with store approval obtained.
- All 100% of Must-have user stories in the agreed backlog pass UAT with the client sponsor by 2027-04-16.
- Zero open critical or high-severity defects at launch, and no more than 5 open low/medium defects, each documented with a workaround.
- Load test shows p95 API latency < 500 ms at 500 concurrent users with an error rate < 1%.
- QR check-in works end to end in 20 of 20 scripted test attempts on a mix of at least 4 physical iOS and Android devices.
- Total spend at close is at or below $60,000, and the project finishes on or before 2027-04-30.
- Admin and organizer documentation and a handover session are delivered and signed off by 2027-04-30.

### Stakeholders
- Project Sponsor / Client: University Student Affairs office (funds the project, approves scope changes and accepts deliverables)
- Project Manager (plans, tracks, reports status, manages risks and budget)
- Ana, Backend Developer (REST API, PostgreSQL, AWS infrastructure, SSO integration)
- Ben, Mobile Developer (React Native iOS/Android app, push notifications, QR check-in)
- Chloe, Full-stack Developer (organizer web dashboard, admin moderation queue, API support)
- Dev, QA / Designer (UI design, test planning, manual and regression testing, UAT support)
- University IT / Identity team (provides SSO configuration and test accounts)
- Student organization leaders (organizer dashboard users and UAT participants)
- Students (end users of the mobile app)
- Campus moderators / administrators (operate the moderation queue)

### Milestones
- 2027-01-22 — **Kickoff and design sign-off**: Requirements and backlog baselined, UI wireframes and API contract approved by the sponsor, AWS accounts and dev environments set up, SSO test access requested.
- 2027-02-12 — **Backend foundation on staging**: PostgreSQL schema, core REST API (events, users, RSVPs), SSO login and CI/CD pipeline running on the AWS staging environment.
- 2027-03-05 — **Alpha: core user flows**: Mobile app event discovery, event detail and RSVP, plus the organizer dashboard for creating and editing events, demoed to the sponsor on staging.
- 2027-03-26 — **Feature complete**: Push reminders, QR check-in and the admin moderation queue completed and integrated; code freeze for new features and start of full regression testing.
- 2027-04-16 — **UAT complete and store submission**: UAT with student organizers and moderators finished, critical and high defects fixed, load test passed and builds submitted to the App Store and Google Play.
- 2027-04-28 — **Production launch and handover**: Production deployment on AWS, apps released in both stores, documentation delivered, handover session held and project closed.

### Budget
Total $60,000: Labor $46,000 (about 2,080 planned team hours across four team members over roughly 16 weeks, at a blended rate of about $22/h); AWS infrastructure $4,000 (staging and production environments, RDS PostgreSQL, S3, monitoring, and 2 months of post-launch hosting); Tools and licenses $3,500 (Apple Developer and Google Play accounts, push notification service, Figma, error monitoring, device testing cloud); Contingency reserve $6,500 (about 11%, held by the project manager for risks such as store rejection, SSO delays or rework).

### Assumptions
- University IT will provide SSO (SAML/OIDC) metadata, a test tenant and test accounts by 2027-01-22.
- The client sponsor and student-organization representatives are available for design reviews and UAT, with feedback returned within 3 working days.
- Team availability matches the stated hours (Ana 40 h/week, Ben 40 h/week, Chloe 30 h/week, Dev 20 h/week), with no planned leave beyond public holidays.
- A single React Native codebase can serve both iOS and Android, and Ben has no separate native-module requirements beyond camera access for QR scanning and push notifications.
- Apple and Google store review will take no more than 7 days per submission, and the client will provide the legal text (privacy policy, terms) needed for store listings.
- The app will be English-only and sized for one university, at roughly 500 concurrent users at peak.
- Moderation will be performed by client staff after training, using the admin queue we deliver.

### Constraints
- Fixed delivery window of 2027-01-11 to 2027-04-30 (80 working days) with the final launch date not movable without sponsor approval.
- Fixed budget of $60,000, including contingency, with no additional funding assumed.
- Team limited to four people with only 20 h/week of QA/design capacity and 30 h/week of full-stack capacity, so QA and design are a bottleneck.
- Authentication must use the university SSO, so the schedule depends on the university IT team's configuration and approvals.
- Backend must be a REST API with PostgreSQL hosted on AWS, and the mobile app must be built with React Native/TypeScript to match team skills.
- Apple App Store and Google Play review policies, including push notification and privacy-related requirements, apply to the release.
- Student data must be handled per university privacy policy and applicable regulations (e.g. FERPA), limiting what data can be collected and stored.

## Scope Statement

### In scope
- React Native mobile app for iOS and Android: SSO login, event feed with search and category filters, event detail, RSVP and cancel RSVP, and 'My Events' list
- Push notification reminders (24 h and 1 h before RSVP'd events) and notification preferences, using the platform push services
- QR check-in: a unique QR code per RSVP for the student, and an organizer-side scan or check-in function in the web dashboard to mark attendance
- Web dashboard for student organizations: SSO login, organizer role, create/edit/cancel events, view RSVP and check-in lists, and CSV export of attendees
- Admin moderation queue: review, approve, reject (with reason) and unpublish events, and manage organizer accounts
- REST API and PostgreSQL database on AWS (staging and production environments), with CI/CD pipeline, basic monitoring and automated daily backups
- Testing: unit and API tests, manual regression on iOS and Android devices, load test, UAT support, and a basic security review (OWASP top 10 checklist)
- UI/UX design for the mobile app and dashboard in Figma, with documentation and one handover session for client staff
- App Store and Google Play submission support, including store listing assets from provided content

### Out of scope
- Native Swift/Kotlin development or tablet-optimized and web (browser) versions of the student app
- In-app ticketing, payments, paid event registration or refunds
- Chat, social feed, comments, friend/follow features or photo sharing
- Integration with external calendars (Google/Outlook) and campus systems other than SSO, such as student information systems or existing event calendars; no bulk migration of historical events
- Multi-language support or localization; English only
- Email or SMS notifications; only push notifications are included
- Advanced analytics, reporting dashboards or recommendation engines beyond the CSV export
- Third-party penetration testing or accessibility certification (WCAG audit); only basic accessibility best practices are applied
- Ongoing support, hosting costs after the 2 months included in the budget, content moderation staffing, marketing, and user training beyond the handover session
- Support for operating systems older than iOS 16 or Android 10

### Deliverables
- Source code repositories for the mobile app, web dashboard and REST API, with CI/CD configuration
- Mobile app builds published to the Apple App Store and Google Play
- Deployed organizer web dashboard and admin moderation queue on production
- Deployed REST API and PostgreSQL database on AWS (staging and production), with infrastructure documented
- Figma designs and approved wireframes for all screens
- OpenAPI/Swagger documentation of the REST API
- Test plan, test results report, load test report and UAT sign-off record
- User guides for organizers and moderators, plus an operations/runbook for deployment, backup and restore
- Handover session (recorded) and final project closure report

### Acceptance criteria
- Each Must-have user story is demonstrated on the staging environment and passes the client's UAT script, with sign-off from the sponsor.
- A student can sign in with campus SSO credentials, RSVP to an event and receive reminder push notifications at the configured times on both an iPhone and an Android device.
- A QR code generated for an RSVP is successfully scanned and recorded as a check-in in 20 of 20 scripted attempts; a duplicate scan is rejected.
- An event created by an organizer is not visible to students until a moderator approves it, and rejected events show the reason to the organizer.
- The API load test reports p95 response time under 500 ms at 500 concurrent users with an error rate below 1%.
- No open critical or high-severity defects; remaining defects are listed and accepted by the sponsor.
- Automated backend tests pass in CI with at least 80% coverage on business logic, and the OWASP checklist review shows no unresolved high-risk findings.
- Both apps are approved and available in their respective app stores, and the production deployment is verified by a smoke test run with the client.
- All listed documentation is delivered and reviewed, and the handover session is completed.

## Work Breakdown Structure

65 work packages · 217 person-days expected · 260 available (83% load)

- **1 Project Management**
  - **1.1 Initiation & Planning**
    - **1.1.1** Kickoff, backlog baseline and project plan — 2.2 d [project-management]
  - **1.2 Monitoring & Control**
    - **1.2.1** Status reporting, risk and budget tracking — 4.2 d [project-management, after 1.1.1]
    - **1.2.2** Milestone demos and sponsor reviews — 2.0 d [project-management, after 4.2.3, 5.1.2]
  - **1.3 Closure**
    - **1.3.1** Closure report and lessons learned — 1.2 d [project-management, after 7.3.1]
- **2 Requirements & Design**
  - **2.1 Requirements & Architecture**
    - **2.1.1** Requirements workshops, user stories and acceptance criteria — 3.0 d [project-management, after 1.1.1]
    - **2.1.2** Architecture and data model (ERD) — 2.0 d [postgresql, after 2.1.1]
    - **2.1.3** OpenAPI contract draft — 2.0 d [python, after 2.1.1]
  - **2.2 UI/UX Design**
    - **2.2.1** Mobile app wireframes — 3.0 d [ui-design, after 2.1.1]
    - **2.2.2** Dashboard and moderation queue wireframes — 3.0 d [ui-design, after 2.1.1]
    - **2.2.3** Design system and hi-fi mockups — 4.2 d [ui-design, after 2.2.1, 2.2.2]
    - **2.2.4** Design review and sponsor sign-off — 1.2 d [ui-design, after 2.2.3, 2.1.3]
- **3 Backend & Infrastructure**
  - **3.1 AWS Infrastructure & DevOps**
    - **3.1.1** AWS accounts, staging environment, RDS and S3 — 4.2 d [aws, after 2.1.2]
    - **3.1.2** CI/CD pipeline — 3.0 d [aws, after 3.1.1]
    - **3.1.3** Monitoring, logging and daily backups — 2.0 d [aws, after 3.1.1]
    - **3.1.4** Production environment provisioning — 2.0 d [aws, after 3.1.2, 3.1.3]
  - **3.2 Core REST API**
    - **3.2.1** Database schema and migrations — 3.0 d [postgresql, after 2.1.2, 3.1.1]
    - **3.2.2** University SSO integration (OIDC/SAML) — 5.3 d [python, after 3.1.1]
    - **3.2.3** Users, roles and authorization — 3.0 d [python, after 3.2.1, 3.2.2]
    - **3.2.4** Events API: CRUD, search, categories and filters — 5.3 d [python, after 3.2.1]
    - **3.2.5** RSVP API — 3.0 d [python, after 3.2.4, 3.2.3]
    - **3.2.6** Organizer API: event management, attendee lists and CSV export — 3.0 d [python, after 3.2.4, 3.2.3]
  - **3.3 Notifications & Check-in Backend**
    - **3.3.1** Device token registration and preferences API — 2.0 d [python, after 3.2.3]
    - **3.3.2** Reminder scheduler and push dispatch (24 h and 1 h) — 5.3 d [python, after 3.3.1, 3.2.5]
    - **3.3.3** QR token generation and check-in validation API — 3.0 d [python, after 3.2.5]
  - **3.4 Moderation Backend**
    - **3.4.1** Moderation workflow API — 4.2 d [python, after 3.2.4, 3.2.3]
    - **3.4.2** Organizer account management API — 2.0 d [python, after 3.2.3]
  - **3.5 Backend Quality & Docs**
    - **3.5.1** Unit and API tests (80% coverage) — 6.3 d [python, after 3.2.5, 3.3.3, 3.4.1]
    - **3.5.2** OpenAPI/Swagger documentation finalization — 1.8 d [python, after 3.4.2, 3.3.3]
- **4 Mobile App (iOS & Android)**
  - **4.1 App Foundation**
    - **4.1.1** React Native project setup and navigation — 3.0 d [react-native, after 2.2.1]
    - **4.1.2** Shared UI components and theming — 4.0 d [react-native, after 2.2.3, 4.1.1]
    - **4.1.3** API client and session state — 2.2 d [typescript, after 4.1.1, 2.1.3]
    - **4.1.4** SSO login flow — 4.3 d [react-native, after 4.1.3, 3.2.2]
  - **4.2 Core Student Features**
    - **4.2.1** Event feed, search and category filters — 5.2 d [react-native, after 4.1.2, 4.1.3, 3.2.4]
    - **4.2.2** Event detail screen — 2.2 d [react-native, after 4.2.1]
    - **4.2.3** RSVP, cancel RSVP and My Events — 3.0 d [react-native, after 4.2.2, 3.2.5]
  - **4.3 Notifications & QR Ticket**
    - **4.3.1** Push notification registration and permissions — 4.2 d [react-native, after 4.1.4, 3.3.1]
    - **4.3.2** Notification preferences screen and reminder deep links — 2.0 d [react-native, after 4.3.1, 4.2.2]
    - **4.3.3** QR ticket screen for RSVP check-in — 3.0 d [react-native, after 4.2.3, 3.3.3]
  - **4.4 Hardening & Release Build**
    - **4.4.1** Error states, accessibility basics and polish — 3.0 d [react-native, after 4.2.3, 4.3.3, 4.3.2]
    - **4.4.2** Release build configuration and signing — 2.3 d [react-native, after 4.4.1]
- **5 Organizer Dashboard & Moderation Queue**
  - **5.1 Organizer Dashboard**
    - **5.1.1** Dashboard setup, SSO login and organizer role — 4.2 d [react, after 2.2.3, 3.2.2, 3.1.2]
    - **5.1.2** Create, edit and cancel event forms — 5.2 d [react, after 5.1.1, 3.2.6]
    - **5.1.3** RSVP and check-in lists with CSV export — 4.0 d [react, after 5.1.2]
    - **5.1.4** Organizer QR check-in function — 4.2 d [react, after 5.1.3, 3.3.3]
  - **5.2 Admin Moderation Queue**
    - **5.2.1** Moderation queue UI: approve, reject and unpublish — 5.2 d [react, after 5.1.1, 3.4.1]
    - **5.2.2** Organizer account management UI — 3.0 d [react, after 5.2.1, 3.4.2]
- **6 Testing & Quality Assurance**
  - **6.1 Test Planning & Automation**
    - **6.1.1** Test plan and test cases — 3.0 d [testing, after 2.1.1]
    - **6.1.2** Smoke test automation for dashboard and mobile — 3.2 d [testing, after 4.2.3, 5.1.2, 6.1.1]
  - **6.2 System Testing**
    - **6.2.1** Functional testing of alpha flows — 4.2 d [testing, after 4.2.3, 5.1.2, 6.1.1]
    - **6.2.2** QR check-in and push reminder device testing — 4.0 d [testing, after 4.3.3, 5.1.4, 3.3.2, 4.3.2, 6.2.1]
    - **6.2.3** Full regression on iOS and Android devices — 7.0 d [testing, after 6.2.2, 5.2.2, 4.4.1, 6.1.2, 3.5.1]
    - **6.2.4** Load test: scripts and execution — 3.0 d [python, after 3.1.4, 3.5.1, 3.3.2]
    - **6.2.5** Performance tuning and retest — 4.0 d [postgresql, after 6.2.4]
    - **6.2.6** OWASP top 10 security review — 3.2 d [python, after 3.4.2, 5.2.2, 4.1.4]
  - **6.3 Defect Fixing & UAT**
    - **6.3.1** Backend defect fixing — 4.2 d [python, after 6.2.3, 6.2.6]
    - **6.3.2** Mobile defect fixing — 4.2 d [react-native, after 6.2.3]
    - **6.3.3** Dashboard defect fixing — 3.2 d [react, after 6.2.3]
    - **6.3.4** UAT preparation and support — 4.0 d [testing, after 6.2.3]
- **7 Deployment, Documentation & Handover**
  - **7.1 Documentation**
    - **7.1.1** Organizer and moderator user guides — 4.0 d [ui-design, after 5.2.2, 4.3.3, 5.1.4]
    - **7.1.2** Operations runbook — 2.0 d [aws, after 3.1.4, 3.5.2]
  - **7.2 Release**
    - **7.2.1** Production deployment of API and dashboard — 3.0 d [aws, after 3.1.4, 6.3.1, 6.3.3, 6.2.5]
    - **7.2.2** Store listings and submission to App Store and Google Play — 4.0 d [react-native, after 4.4.2, 6.3.2, 6.3.4]
    - **7.2.3** Store review follow-up and resubmission buffer — 3.2 d [react-native, after 7.2.2]
    - **7.2.4** Production smoke test with client — 1.2 d [testing, after 7.2.1, 7.2.3]
  - **7.3 Handover**
    - **7.3.1** Handover session and recording — 2.0 d [react, after 7.1.1, 7.1.2, 7.2.4]
