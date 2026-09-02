# God's Eye — Game Theory Optimal (GTO) Growth Framework

**Created**: 2026-06-28
**Status**: Strategic framework for product growth and decision-making

---

## 1. THE GAME BOARD

Every business is a game. To play optimally, you first define the players, the payoff structure, and the moves available.

### Players

| Player | Role | Objective |
|--------|------|-----------|
| **God's Eye (You)** | Product builder | Maximize revenue + market position with minimal resources |
| **Customer (WP site owner)** | Buyer | Get WordPress management done faster/cheaper than alternatives |
| **Competitors** | Other WP tools | Capture the same customers you're targeting |
| **Platform (WordPress)** | Environment | Maintain ecosystem health (indirect player) |
| **AI providers** | Supply chain | Sell compute/models (your input cost) |

### The Payoff Structure

Every move God's Eye makes has an **Expected Value (EV)**:

```
EV = (P(success) × Value) - (P(failure) × Cost)
```

Where:
- **P(success)** = probability the move generates revenue or capability
- **Value** = revenue earned + strategic position gained
- **P(failure)** = probability the move fails or gets no traction
- **Cost** = time spent + money spent + opportunity cost (what you COULD have done instead)

**GTO Rule #1**: Only make moves where EV > 0. Among available moves, always pick the highest EV first.

---

## 2. CURRENT POSITION (Information Set)

### What You Have (Assets)

| Asset | Status | Value |
|-------|--------|-------|
| Backend API (port 8787) | Live, running | Core infrastructure done |
| WordPress bridge plugin | Complete (v0.2.0) | 12+ actions verified |
| Telegram bot | Coded, needs token | User-facing channel ready to activate |
| Dashboard | MVP (scaffolded) | Web workspace exists |
| Landing page (godseye.shop) | Live, SSL | Public face exists |
| Purchase page (buy.godseye.shop) | Live, SSL | Payment surface exists |
| Pricing model | In code | $0/$19/$49/$149 per month |
| MCP tool layer | Implemented | Agent tool hub exists |
| Roadmap | 44 levels, 37 done | 65% complete |

### What You Don't Have (Gaps)

| Gap | Impact | EV of filling |
|-----|--------|---------------|
| No real AI brain (Levels 38-44) | Product is keyword router, not AI agent | HIGH — this is the product |
| No payment processing wired | Can't collect money | CRITICAL — zero revenue without it |
| No Telegram bot running | No user-facing entry point | HIGH — fastest distribution channel |
| No customers | No revenue data, no feedback loop | HIGH — can't optimize without signal |
| No content marketing | No awareness, no inbound | MEDIUM — compounds over time |
| No Ollama inference loop | Can't run AI locally (cost issue) | MEDIUM — affects unit economics |

### Game Theory Read

You're at an **information deficit** — you don't know what customers will pay for because you have no customers. In GTO terms, this is a **game of incomplete information**. The optimal play when you lack information is to **make small bets that reveal information** rather than making large committed bets.

---

## 3. GTO DECISION FRAMEWORK

### The EV Calculator

For every decision about God's Eye, run this:

**Step 1**: List all possible moves
**Step 2**: For each move, estimate:
- Time cost (hours/days)
- Money cost ($)
- Probability of generating revenue within 30 days
- Revenue amount if successful
- What you CAN'T do if you do this (opportunity cost)
**Step 3**: Calculate EV for each
**Step 4**: Pick highest EV move
**Step 5**: After executing, update your estimates with new information

### The Dominant Strategy

A **dominant strategy** is one that's optimal regardless of what competitors do. For God's Eye:

**Dominant Strategy = Ship the smallest thing that can charge money, then let customer feedback drive the roadmap.**

This is dominant because:
- If competitors ship faster → you still have paying customers providing feedback
- If competitors ship slower → you capture revenue first
- If market doesn't want this → you find out cheaply, not after building 44 levels
- If market loves it → customer revenue funds the remaining 38-44 levels

### Anti-Exploitability

In poker, if you always fold bad hands, opponents exploit you by always betting. In business, if you always build features, competitors exploit you by shipping faster and capturing customers while you're still in the workshop.

**Current exploitable pattern**: Building without selling. The fix is to **mix strategies** — alternate between building and selling, never going too long on either.

---

## 4. THE STRATEGY TREE

Each node is a decision point. The GTO play is bolded.

### Node 1: What to do RIGHT NOW?

```
Option A: Finish Levels 38-44 (AI brain) first
  EV = (30% × $5000/mo potential) - (70% × 30 days opportunity cost)
  EV = $1500 - (0.7 × 30 days × ~$50/day lost revenue)
  EV = $1500 - $1050 = +$450
  Risk: Building blind, no customer signal

Option B: Wire payments + launch Telegram bot, sell what exists
  EV = (50% × $500/mo immediate) - (20% × 5 days opportunity cost)
  EV = $250 - (0.2 × 5 × $50) = $250 - $50 = +$200
  Risk: Product is only 65%, might churn users

Option C: Hybrid — wire payments + activate Telegram + START selling, build AI brain in parallel
  EV = (45% × $500/mo + 25% × future $5000/mo) - (30% × 10 days opp cost)
  EV = $225 + $1250 - $150 = +$1325
  Risk: Splitting focus, but information gain is massive

→ GTO PLAY: Option C
```

**Why C is optimal**: It's a **mixed strategy** — you sell AND build. The information you gain from real paying customers (even 3-5 of them) dramatically improves your EV calculations for every future decision. You stop playing blind.

### Node 2: Pricing Strategy

```
Current: $0 / $19 / $49 / $149

GTO analysis:
- Trial ($0): Necessary — reduces customer's risk to zero, gets you signal
- Starter ($19): Too low for WordPress management. WP agencies charge $50-200/hr.
  → RAISE to $29. WordPress owners perceive value by price. $19 = toy. $29 = tool.
- Pro ($49): Good. 5 sites, 2500 actions. Agency-replacement pricing.
- Agency ($149): Good. 25 sites. This is where real money is.

GTO PLAY: $0 / $29 / $49 / $149
```

**Game theory logic**: Pricing is a **signaling game**. Your price communicates quality. If you price too low, customers infer the product is weak. The $19 → $29 jump increases perceived value AND revenue per customer by 53% with near-zero customer loss.

### Node 3: Distribution Channel

```
Available channels:
1. Telegram bot (coded, needs activation) — direct to user
2. Landing page (godseye.shop) — inbound, passive
3. WordPress plugin directory — marketplace, high trust
4. Content marketing (YouTube/X/TikTok) — compounding, slow
5. Cold outreach to WP agencies — direct, high conversion
6. ProductHunt / AppSumo launch — one-time spike

GTO ranking by EV:
1. Telegram bot activation — EV highest (0 cost, immediate, you control it)
2. Cold outreach to 10 WP agencies — EV high (agencies need this most)
3. WordPress plugin directory — EV medium (approval time, but long-term channel)
4. Content marketing — EV low short-term, high long-term (start now, compound)
5. ProductHunt — EV variable (depends on timing, save for AI brain completion)
6. Landing page — passive, optimize AFTER you have traffic

GTO PLAY: Activate Telegram (Day 1) → Cold outreach to agencies (Week 1) → Submit to WP plugin directory (Week 2) → Start content (Week 1, ongoing)
```

### Node 4: Build Priority (Levels 38-44)

```
Current pending levels:
38. Conversational Agent Planner — replaces keyword routing
39. Tool Registry And Schemas — agent-readable tool descriptions
40. Local Ollama Inference Adapter — free/local AI brain
41. Multi-Step Tool Planning — chain tools, answer conversationally
42. Rich Dashboard Approval — UI for approval flow
43. Telegram Natural Response Upgrade — natural chat responses
44. Full Regression Tests — production readiness

GTO priority (by EV):
1. Level 40 (Ollama inference) — highest EV because it makes the product actually "AI"
   and removes API costs from unit economics. Without this, every user costs you money.
2. Level 38 (Conversational planner) — second because keyword routing is the #1 thing
   that makes the product feel like a toy, not a tool.
3. Level 43 (Telegram natural responses) — third because Telegram is your primary
   distribution channel. Natural chat = viral demo potential.
4. Level 39 (Tool registry) — fourth, enables Level 38 to work well.
5. Level 41 (Multi-step planning) — fifth, enhances but not blocking.
6. Level 42 (Dashboard approval) — sixth, UX polish.
7. Level 44 (Regression tests) — last, do this when you have users to test against.

GTO PLAY: 40 → 38 → 43 → 39 → 41 → 42 → 44
```

**Why this order**: Level 40 (Ollama) is the **dominant strategy** because it solves unit economics. If every user costs you API calls, then more users = more losses. With local inference, more users = more profit. This is a **positive feedback loop** — the cheapest product to run can price most aggressively.

---

## 5. EXPLOITABILITY ANALYSIS

### Where You Can Be Exploited

| Vulnerability | Who Exploits | How | Fix |
|---------------|-------------|-----|-----|
| No payment processing | Competitors | They charge while you're free | Wire Stripe/LemonSqueezy now |
| Keyword routing (no real AI) | Competitors with real AI | They feel smart, yours feels dumb | Ship Level 38+40 |
| No content/awareness | Competitors | They own search results | Start publishing demos |
| Single channel (Telegram only) | Platform risk | Telegram bans bot = dead | Add WP plugin directory |
| No customer lock-in | Competitors | Easy to switch away | Build conversation history + site profiles (switching cost) |

### Where YOU Can Exploit

| Opportunity | Who You Exploit | How |
|-------------|----------------|-----|
| AI hype wave | Late competitors | Ship AI WordPress management before big players wake up |
| Local inference (Ollama) | API-dependent competitors | Undercut their pricing, they can't match |
| Telegram-native interface | Web-only competitors | Capture mobile-first / chat-first users |
| Agency pricing model | Traditional WP agencies | $149/mo vs $200/hr — you're 10x cheaper |

---

## 6. NASH EQUILIBRIUM TARGET

The **Nash Equilibrium** is the stable state where no player can improve by changing strategy alone. For God's Eye, the equilibrium is:

```
God's Eye state:
- Real AI brain running on local Ollama (Level 40 + 38 done)
- Telegram bot live with natural conversation
- Payments wired, $29/$49/$149 tiers active
- 10-50 paying customers providing feedback
- WordPress plugin in the directory
- Content marketing compounding (demos, tutorials)

Competitor state:
- Traditional WP management tools (ManageWP, WP Rocket) have added AI features
- But they're API-dependent (expensive) and web-only (not chat-native)

Customer state:
- Can choose between traditional tools ($X/mo, web UI) or God's Eye ($29-149/mo, chat UI, AI-native)
- God's Eye wins on: price, convenience (Telegram), AI capability
- Traditional tools win on: trust, years of track record, integrations

Equilibrium: God's Eye captures the "AI-native WordPress management" niche —
customers who want chat-driven, AI-powered site management at agency-beating prices.
Not the whole market. A defensible segment.
```

---

## 7. MOVE SEQUENCING — THE FIRST 30 DAYS

### Week 1: Ship What You Can Sell

| Day | Move | EV Rationale |
|-----|------|--------------|
| 1-2 | Wire payment processing (Stripe or LemonSqueezy) on buy.godseye.shop | Revenue = 0 without this. Blocking everything. |
| 2-3 | Activate Telegram bot (set token, pm2 start) | 0 cost, immediate distribution channel |
| 3-4 | Raise Starter price $19 → $29 in code | Signaling game — communicate quality |
| 4-5 | Cold outreach to 10 WP agencies via email/Telegram | Agencies = highest LTV ($149/mo tier) |
| 5-7 | Record 2 demo videos (Telegram → WordPress action) | Content that doubles as sales material |

### Week 2: Start the AI Brain

| Day | Move | EV Rationale |
|-----|------|--------------|
| 8-10 | Level 40: Wire Ollama inference adapter | Solves unit economics, makes product "AI" |
| 10-12 | Level 38: Replace keyword routing with LLM planner | Product feels real, not toy |
| 12-14 | Level 43: Telegram natural responses | Demo-worthy, viral potential |

### Week 3: Expand Distribution

| Day | Move | EV Rationale |
|-----|------|--------------|
| 15-17 | Package WordPress plugin for directory submission | Long-term free acquisition channel |
| 17-19 | Post demo videos to X/TikTok/YouTube | Compounding content, free distribution |
| 19-21 | Reach out to WordPress influencers/bloggers | Borrowed trust, faster than building audience |

### Week 4: Optimize Based on Signal

| Day | Move | EV Rationale |
|-----|------|--------------|
| 22-24 | Analyze first customer feedback, fix top 3 issues | Retention > acquisition at this stage |
| 24-26 | Level 39: Tool registry (improves planner quality) | Makes AI brain smarter, more capable |
| 26-28 | Write case study from first customer | Social proof = conversion multiplier |
| 28-30 | Plan next 30 days based on real data | Stop playing blind, play with information |

---

## 8. KEY GTO PRINCIPLES TO LIVE BY

1. **Every move has EV. If you can't articulate the EV, don't make the move.**
2. **Information is worth more than features.** A customer telling you what they need is worth more than guessing. Prioritize moves that generate information.
3. **Don't go all-in on one strategy.** Mix build + sell. If you only build, you get exploited by competitors who sell. If you only sell, you get exploited by competitors who build better.
4. **Price is a signal, not just a number.** Low price = "I'm not confident." Optimal price = "I'm worth it."
5. **The cheapest product to run wins long-term.** Local inference (Ollama) = near-zero marginal cost. Every competitor paying for API calls is at a structural disadvantage.
6. **Distribution > Product.** A 65% product with 10 customers beats a 100% product with 0 customers. Ship, sell, iterate.
7. **Switching costs are moats.** Once a customer has conversation history, site profiles, and approved action patterns in God's Eye, switching to a competitor means starting over. Build for this.
8. **Play the long game in positive-sum moves.** Content, community, and plugin directory presence are positive-sum — they grow the pie for everyone. Compete in zero-sum moves (pricing, features) only when necessary.
9. **When broke, optimize for shortest path to first dollar.** All strategy is constrained by bank balance. $0 in = $0 out. Get to $1 first, then optimize.
10. **Update the game tree after every move.** New information changes EV calculations. What was optimal yesterday may be suboptimal today. Re-evaluate weekly.

---

## 9. REVENUE MODEL — GTO OPTIMIZED

### Unit Economics

```
With Ollama (local inference):
- Cost per user: ~$0 (electricity, already paying for VPS)
- Revenue per user: $29-149/mo
- Gross margin: ~100%
- Break-even: 1 paying customer covers VPS share

Without Ollama (API-dependent):
- Cost per user: $2-10/mo (API calls)
- Revenue per user: $29-149/mo
- Gross margin: 65-93%
- Break-even: still 1 customer, but less defensible

→ GTO PLAY: Ollama is not just a feature, it's a competitive weapon.
```

### Revenue Targets

| Milestone | Customers | MRR | How |
|-----------|-----------|-----|-----|
| First dollar | 1 | $29 | Cold outreach, direct sale |
| Survival | 5 | $145-745 | Telegram bot + agency outreach |
| Stability | 20 | $580-2980 | WP plugin directory + content |
| Growth | 50 | $1450-7450 | Referrals + case studies + content compound |

---

## 10. APPLYING THIS FRAMEWORK

For every decision about God's Eye going forward:

1. **Identify the game** — what are the moves, who are the players?
2. **Calculate EV** — what's the probability × value minus risk × cost?
3. **Check for dominant strategies** — is there a move that's optimal regardless of competitors?
4. **Check for exploitability** — does this move leave you vulnerable?
5. **Consider information value** — does this move teach you something about the market?
6. **Sequence by EV** — highest EV first, always
7. **Execute, measure, update** — new information = new game tree

---

*This framework is a living document. Update after every major move.*
