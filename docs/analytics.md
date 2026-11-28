# Site analytics

Production uses Google Analytics 4 stream `G-1FQ468YY1J`. The tag is enabled for
`vikramkangotra.com` and `vikram-kangotra.github.io` only. Preview and local
development do not send events.

## Stream settings before deploying

1. In Google Analytics, go to **Admin → Data streams → Web** and open the
   stream matching `G-1FQ468YY1J`. Use the custom domain as its website URL.
2. Under **Enhanced measurement → Page views → Show advanced settings**, turn
   off **Page changes based on browser history events**. The app sends these
   page views itself. The tag already disables its automatic initial page view.
3. Turn off **Site search** in Enhanced measurement. The site's own search
   events send a result count, not the search text. Other Enhanced measurement
   events are managed in GA4 and are independent of this code.
4. After the production deployment, visit the custom domain and click through
   a few pages with **Reports → Realtime** open. In DebugView, confirm that each
   visited route produces one `page_view`, while filters and anchors produce none.

See [Google’s manual page view guidance](https://developers.google.com/analytics/devguides/collection/ga4/views).

## What the site measures

- **Navigation** — `page_view` on initial load, path changes, and browser
  back/forward restores. Same-page filters and anchors do not create views.
  Page locations omit search/filter/editor details. Only restricted UTM
  campaign labels are kept on the landing view. External referrers are
  reduced to their origin. Unmatched routes are reported as `/404`.
- **Writing** — `writing_search` when submitting a search in the archive or via Enter in quick search,
  `writing_search_select` when a result is chosen, `article_bookmark` when
  saving or removing a bookmark, and `article_engaged` once per article
  visit after 15 visible seconds and 75% scroll progress. Engagement is a
  proxy, not proof the entire article was read.
- **Projects and contact** — `project_source_click` and `contact_click`.
  Contact events represent an intent to email, not a sent message.
- **Course** — `course_entry_click` on the primary start/resume link,
  `course_checkpoint_result` when checking a submission, and
  `playground_run_result` after an emulator attempt. No learner code,
  project contents, workspace IDs, or diagnostic text is included.
- **Follow the Signal** — `signal_start` with cold/warm path and whether it
  started as the homepage intro or someone activated the trace, and
  `signal_result` with outcome. Completed, dismissed, route change, reduced
  motion, and renderer fallback are separate outcomes. `signal_hint_shown`
  belongs to the older in-page teaser.

For breakdowns in Explorations, register only the event-scoped dimensions you
need, such as `site_section`, `content_id`, `placement`, `result`,
`path_type`, `discovery`, or `workspace_kind`. These custom parameters appear in the
events before any reporting dimensions are registered.

## Local test

Run `npm run test:analytics`. The test records calls to an in-memory adapter.
Browser verification should likewise intercept or stub Google requests, so
test traffic never reaches production GA4.
