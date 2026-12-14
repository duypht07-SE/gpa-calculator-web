# 03. Test Plan & Results

## Test strategy

Unit tests cover pure calculation rules in `src/js/calculator.js`. Manual acceptance checks cover DOM flows and browser persistence. Import validation is checked at the storage boundary. This static app has no network/API integration to test.

## Cases

| ID | Type | Scenario | Expected |
|---|---|---|---|
| UT-01 | Unit/boundary | Grade 10 exactly at and just below thresholds; invalid <0 or >10 | Correct conversion; out-of-range is rejected |
| UT-02 | Unit | Weighted GPA with A and F, ungraded and excluded courses | GPA 2.00; registered 8 TC, graded 6 TC, earned 3 TC |
| UT-03 | Unit/empty | No graded courses | GPA is null, no division by zero |
| UT-04 | Unit | GPA grouped by semester | Each semester has credit-weighted GPA |
| UT-05 | Unit/boundary | Target GPA possible, already achieved, unreachable, credits complete, invalid total | Correct status and required GPA |
| UT-06 | Unit | Component weights equal 100, differ from 100, invalid score | Weighted score or clear failure status |
| UT-07 | Unit/data | Load a valid personal state and malformed or absent local state | Valid data loads; malformed or absent data safely falls back to the empty state |
| UT-08 | Unit/data | Migrate prior anonymous state into an account profile (legacy utility) | Existing data is copied once and validated |
| AT-07 | Acceptance | Open the app in a fresh browser profile | GPA calculator opens immediately without registration or login |
| AT-08 | Acceptance | Add courses, refresh, close and reopen the browser | Data remains on the same browser profile |
| AT-09 | Acceptance | Export JSON on one device and restore it on another | Valid backup restores the GPA state; malformed input is rejected without replacing current data |
| AT-10 | Acceptance | Upgrade with an existing account session and previously saved GPA state | The active profile's GPA data appears in the personal app; original stored data remains available |
| AT-01 | Acceptance | Add, edit and delete course | Table and overview update; deleting requests confirmation |
| AT-02 | Acceptance | Add an ungraded course and toggle GPA inclusion | Registration credits update; GPA only uses eligible graded courses |
| AT-03 | Acceptance | Enter component weights and scores | Result appears only when all inputs are valid and weights total 100% |
| AT-04 | Acceptance | Run simulation | Projection appears and course list remains unchanged |
| AT-05 | Acceptance | Download and restore JSON; try malformed JSON | Valid state restores after confirmation; malformed state leaves current data intact |
| AT-06 | Acceptance | Export CSV and use app on narrow viewport | CSV opens with Vietnamese headers; mobile page remains usable |
| AT-11 | Acceptance | Search courses by name, semester, credits, numeric grade or letter grade; try a query with no match and clear it | Matching rows update as the query changes, accents do not affect name matching, no-match feedback appears, and clearing restores all courses |
| AT-12 | Acceptance | Combine semester, GPA inclusion and grade-status filters; reset after narrowing results | Only courses matching every selected filter remain; “Đang tính GPA” shows included courses with a grade; reset restores the complete list |
| AT-13 | Usability/acceptance | Open with no saved courses; follow the first-run prompt to add a subject, then find the list and enter a score on a phone viewport | The first action is clear, the user can save a subject without a grade, and can find/edit it without horizontal scrolling |

## Automated results

Run `npm test` (or `node --test`). Automated tests cover GPA calculations, local state validation and persistence, conversion thresholds, weighted GPA and F, semester summary, goal feasibility, component weighting, and CSV escaping.

Browser acceptance cases AT-01–AT-13 remain a release checklist because this environment has no interactive browser session. Run them on the GitHub Pages URL before announcing a public release.

## Acceptance note

Thang điểm và quy tắc đạt môn có thể khác theo trường. MVP dùng mặc định A≥8.5, B+≥8.0, B≥7.0, C+≥6.5, C≥5.5, D+≥5.0, D≥4.0; người dùng cần đối chiếu quy chế học vụ.
