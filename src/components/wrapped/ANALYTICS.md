# Wrapped analytics

Every Wrapped event goes to PostHog as `wrapped_<name>` through `src/lib/wrapped-track.ts`. Each one
carries `wrapped_year`. Once a page knows them, every later event in that browser also carries
`wrapped_lang` (en, pt) and `wrapped_me` (the login the visitor typed as their own).

PostHog also records, with no code of ours: `$pageview`, session replays, heatmaps, dead clicks, web
vitals and exceptions. UTM parameters land on the person as `$initial_utm_*`.

## Share links

Every link that leaves a share carries `?ref=<login>&utm_source=<place>&utm_medium=share&utm_campaign=wrapped`.
`place` is `native` (the phone's share sheet), `copy`, or the network (`x`, `linkedin`, `whatsapp`, `reddit`,
`threads`, `bluesky`). The proxy also stores `ref` in a cookie, so a sign-up is credited to the sharer.
`landing_viewed`, `opened` and `vs_viewed` carry `from_share`, `shared_by`, `share_source` and `referrer_host`.

## Events

| Event | When | Key properties |
|---|---|---|
| `landing_viewed` | `/wrapped` opens | `lang`, `devs_unwrapped`, `has_me`, arrival |
| `search_submitted` | a username is sent | `where` (hero, live_wall, famous, not_found), `login` |
| `search_invalid` | the username isn't valid | `where` |
| `famous_group_picked` | a famous-devs tab | `group` |
| `famous_opened` | a famous dev's cards open | `other`, `position`, `group` |
| `famous_compare_clicked` | "Compare with" a famous dev | `login`, `other` |
| `famous_unwrap_first` | unwraps theirs to compare with a famous dev | `login`, `other` |
| `livewall_face_clicked` | a face on the live wall | `other`, `has_me`, `live` |
| `livewall_compare_submitted` | unwraps theirs to compare with a face | `login`, `other` |
| `vs_submitted` | head-to-head form sent | `where` (landing, vs_page), `ok`, `error`, `a`, `b`, `a_is_me` |
| `lang_switched` | EN/PT switch | `from`, `to` |
| `home_card_clicked` | the Wrapped banner on the city home | |
| `not_found_viewed` | an unknown username | arrival |
| `opened` | a Wrapped is ready to play | `login`, `self`, `contributions`, `story_count`, `load_ms`, `extras`, `has_lot`, `deep_link`, `vs`, arrival |
| `story_viewed` | a story starts | `story`, `index`, `total`, `self` |
| `story_left` | a story is left | `story`, `index`, `seconds`, `dir` (next, back), `how` (tap, swipe, key, wheel, button, replay) |
| `story_fast_forwarded` | a tap finishes a story's animation | `story`, `index` |
| `story_failed` | a story throws | `story`, `error` |
| `letter_viewed` | the founder's letter | `seconds_total` |
| `finale_viewed` | the end page | `seconds_total` |
| `exited` | the tab closes or the visitor navigates away | `story`, `index`, `furthest`, `reached_letter`, `reached_finale`, `seconds_on_page`, `seconds_total` |
| `replay_clicked` | "Watch again" | |
| `back_to_landing_clicked` | "Back to Wrapped" on the end page | |
| `compare_clicked` | "Compare with @x" on the end page | `other` |
| `sound_toggled` | sound on/off | `on`, `story` |
| `share_opened` | the card carousel opens | `from` (story, story_button, finale, vs), `story`, `cards` |
| `share_closed` | the carousel is closed without leaving | `from`, `story` |
| `card_shared` | a card leaves | card fields, `method` (native or download on phones; x, copy_image from the desktop buttons), `result` (sent, cancelled, error, copied, saved) |
| `card_saved` | Save pressed | card fields |
| `share_target_clicked` | a network in the desktop sheet | card fields, `target` |
| `link_copied` | "Copy link" | card fields |
| `vs_viewed` | a head-to-head page | `a`, `b`, arrival |

Card fields: `card`, `card_index`, `cards`, `format` (story, post), `accent`, `from`, `story`.

## What to read

- Funnel: `landing_viewed` → `search_submitted` → `opened` → `finale_viewed` → `card_shared`.
- Drop-off: `story_viewed` by `index`, or `exited` by `story`.
- Virality: `opened` and `landing_viewed` with `from_share = true`, by `shared_by` and `share_source`;
  shares per opener (`card_shared` / `opened`).
- Which cards and stories get shared: `card_shared` by `card`, `story`, `format`.
- Load: `opened.load_ms`, and `extras = missing` (the extras timed out).
