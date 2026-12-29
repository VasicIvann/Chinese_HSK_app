# Phase 5 — public launch and search engines

| Step | State |
| --- | --- |
| Public pages without an account, English and French (vocabulary, grammar, measure words, HSK 3.0 guide) | done |
| `sitemap.xml`, `robots.txt`, canonical and hreflang links, structured data | done |
| Share images and PNG icons | done |
| Google Search Console and Bing Webmaster Tools | owner (DNS record at OVH) |
| Posts: LinkedIn, Reddit, Product Hunt | owner |

## How it works

- The pages are static. They read `frontend/content/*.json`, written from `backend/data` by
  `python backend/scripts/export_public_content.py`. Run it after any change of the content:
  `tests/test_public_content.py` fails when the export is out of date.
- Addresses are in `frontend/lib/public/routes.ts`; the sitemap uses the same list.
- Pages of the app itself (account, lessons, quizzes) send `X-Robots-Tag: noindex` (`next.config.ts`).
- Pinyin of the example sentences is built by words in `frontend/lib/public/pinyin.ts`. Readings that
  the word lists and pinyin-pro get wrong go into `EXTRA` there.
