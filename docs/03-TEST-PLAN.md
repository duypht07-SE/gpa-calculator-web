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
| UT-07 | Unit/security | Register with unique/duplicate email and phone; exercise password policy; login with correct/wrong credentials; issue a temporary password for matching/mismatched email and phone; consume it and change password | Duplicate fields and mismatched account details are rejected; temporary password works once and forces a confirmed new password; no plaintext password is stored |
| UT-08 | Unit/data | First local account after legacy anonymous data exists | State migrates to the first account key and old shared key is removed |
| AT-07 | Acceptance | Register with email and phone; try registering again with either value; enter app | Duplicate email or phone shows a field-level message; account is created and data is scoped to its ID |
| AT-08 | Acceptance | Logout, switch accounts, refresh, log in again | Session gates the app and each profile shows only its own GPA state |
| AT-09 | Acceptance | Request a temporary password with matching and mismatched email/phone, log in using it, then set a new password | Mismatch is rejected; temporary password is one-use; login forces password change and confirmation before the app opens |
| AT-10 | Acceptance/accessibility | Press Enter through login/register/reset/change-password inputs and use Vietnamese IME composition | Focus advances to the next field; final field submits; IME Enter is not intercepted |
| AT-11 | Acceptance/accessibility | Toggle password visibility; submit missing/invalid password, duplicate account data, and wrong login | Eye icon changes state; specific inline error appears and focuses the affected field |
| AT-01 | Acceptance | Add, edit and delete course | Table and overview update; deleting requests confirmation |
| AT-02 | Acceptance | Add an ungraded course and toggle GPA inclusion | Registration credits update; GPA only uses eligible graded courses |
| AT-03 | Acceptance | Enter component weights and scores | Result appears only when all inputs are valid and weights total 100% |
| AT-04 | Acceptance | Run simulation | Projection appears and course list remains unchanged |
| AT-05 | Acceptance | Download and restore JSON; try malformed JSON | Valid state restores after confirmation; malformed state leaves current data intact |
| AT-06 | Acceptance | Export CSV and use app on narrow viewport | CSV opens with Vietnamese headers; mobile page remains usable |

## Automated results

Run `npm test` (or `node --test`). Automated tests exercise account registration/login/temporary-password reset, per-user storage and migration, conversion thresholds, weighted GPA and F, empty state, semester summary, goal feasibility, component weighting, state validation, persistence, and CSV escaping.

Browser acceptance cases AT-01–AT-09 remain a release checklist because this environment has no interactive browser session. Run them on the GitHub Pages URL before announcing a public release.

## Acceptance note

Thang điểm và quy tắc đạt môn có thể khác theo trường. MVP dùng mặc định A≥8.5, B+≥8.0, B≥7.0, C+≥6.5, C≥5.5, D+≥5.0, D≥4.0; người dùng cần đối chiếu quy chế học vụ.
