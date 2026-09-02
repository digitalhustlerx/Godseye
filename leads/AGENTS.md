# GODSEYE — Lead Generation System
> Source of truth for the Godseye lead-gen agents. Learn topics, update this file, keep it current.

## 📌 What Godseye Is (Sell THIS)
- **Product:** AI-powered WordPress management agent, run via Telegram (@GodseyeXbot)
- **Live URL:** https://godseye.digitalhustlerx.com
- **One-liner:** "Chat with an AI agent on Telegram that manages your WordPress site for you."
- **What it does:** content writing, updates, SEO, site health/monitoring, plugin/safety housekeeping — via plain chat, no code, no dev hire.
- **No-code pitch angle:** You don't need to learn WordPress or hire a dev. The agent handles maintenance so you can run your business.
- **Designed brand voice:** Godseye = futuristic, cutting-edge, standalone brand. Gold #C4A484 / black #0A0A0A / Georgia headings. No "AI" suffix in the name.

## 🎯 Target Avatars (ICP)
Scout for people who ARE these or are BECOMING these:
1. **Solopreneurs** — one-person businesses, side projects, wanting a web presence without a tech team
2. **Indie hackers** — building SaaS/side projects, no time for site upkeep, want to scale content/SEO cheaply
3. **New / bootstrap founders (new BSF)** — just starting, looking for cheap ways to build + run a website
4. **Website-builders-to-be** — "I want to get into website building," "how do I run a WordPress site," first blog/portfolio/store
5. **Existing WordPress owners drowning in maintenance** — updates, malware, SEO, content — who'd pay to offload it

## 🎯 Buying signals to hunt (last 30 days preferred)
- Asking on Reddit/HN/X/LinkedIn: "how do I build a website", "WordPress too hard/hacky", "AI to manage/maintain my site", "best way to keep my blog updated", "I can't do this myself"
- Complaints: Wix/SquareSpace costs too much, WordPress plugins break, "my site needs constant babysitting", "hired a dev and got ripped off"
- Who this maps to per top subreddits/subforums:
  - r/WordPress, r/Wordpresshelp, r/Blogging, r/juststart
  - r/Entrepreneur, r/smallbusiness, r/sidehustle
  - r/indiehackers, r/SideProject, r/startups
  - HN "Ask HN" threads, /new
  - X: indie hackers, solo founders, #buildinpublic

## 🧭 Scoring rubric
| Score | Meaning |
|-------|---------|
| **HOT** | Strong ICP + explicit buying signal + public link/handle to reach them (post, profile, comment) |
| **WARM** | ICP fit + softer signal ("thinking about a site") + reachable |
| **COLD** | Loose fit / no clear need / anonymous or unreachable |
| **SKIP** | Not ICP / already a customer / spam / irrecoverable |

## 📁 Where agents persist state
- `/srv/godseye-leads/` — the lead database directory
  - `leads.tsv` — ever-growing, tab-separated: `date\tsource\tscore\tavatar\thandle/url\tquote\tpitch_angle`
  - `dedup.tsv` — handles/URLs already seen (prevents re-scouting the same lead)
  - `last_run_state.json` — per-source last-run timestamp / dedup keys (angle rotation)
- Read `dedup.tsv` before adding; add new line to `leads.tsv` + mark in `dedup.tsv` only after confirming it's genuinely new AND qualified (HOT or WARM).

## 📤 Delivery rules
- Deliver to this topic: Telegram group `-1004450820767`, thread `3438` → `deliver="telegram:-1004450820767:3438"`
- Output format: for HOT/WARM leads only, each as:
  ```
  [HOT/WARM] <avatar> — <handle/url>
  Signal: <their quoted words>
  Pitch: <1-2 sentence no-code pitch tailored to them>
  Link: <full URL to their post/comment>
  ```
- Cap at ~5 leads per delivery. Lead with the single best HOT lead. No preamble/closer.
- If a lead is already being pursued (in dedup), don't repeat.
- **Stay silent if nothing new/qualified** — do not spam the topic.

## ⚙️ Tool access
- **agent-reach** (web toolset): read/search Reddit, Twitter, YouTube, HN, GitHub, Google News, etc. No API keys for most channels. PRIMARY scout tool.
- **Composio** connections (connected apps incl. twitter, instagram, linkedin, github, youtube): extra reach where API access helps. Use COMPOSIO_SEARCH_TOOLS first, then COMPOSIO_MULTI_EXECUTE_TOOL.
- **curl** free APIs: `https://www.reddit.com/r/<sub>/search.json?...`, HN Algolia `http://hn.algolia.com/api/v1/search?query=` — zero-credit fallbacks when web_extract/web_search are paywalled (Firecrawl 402).
- **money-scanner-fallback** skill: angle rotation + how to pivot to free/curl sources when Firecrawl credits run out.

## 🔁 Angle rotation (avoid same-source saturation)
Cycle across sources/subreddits between runs. Track `last_angle` in `last_run_state.json`. Don't produce the same subreddit/same quote twice.
