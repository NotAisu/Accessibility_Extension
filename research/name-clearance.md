# Name clearance: Allyward and alternatives (#151)

Research for #151 under the map #150. Checked on 2026-11-30. Not legal advice: this is a clearance screen against the must criteria in #150, not a trademark opinion.

## Answer

Two of the 16 names pass every must criterion that could be checked: **Allyward** and **Focusward**. Allyward ranks first: no product, repo, package or trade mark uses the name. Its one soft risk is that, like AllyProof, it starts with "Ally" in the same field. Tabward is otherwise clean, but it fails the strict "no live product in developer tools" criterion: a small TabWard MCP server and Chrome extension exist on GitHub. Every other candidate fails at least one must criterion, most often because a live accessibility or developer tool already uses the name.

**Recommendation: Allyward**, with **Focusward** as the fallback. The fallback becomes the pick if the maintainer wants no shared "Ally" element with AllyProof (see [Risks](#risks-for-the-top-three)).

## Must criteria (from #150 Notes)

- **Reg**: free on npm, VS Code Marketplace, Open VSX and MCP Registry.
- **TM**: no registered or pending mark in Nice classes 9/42 at DPMA, EUIPO, WIPO or USPTO (identical or confusingly similar).
- **Live**: no live product with the name in accessibility or developer tools.
- **Find**: searching the name finds us, meaning the name is not already owned in search.

Nice to have: a free `.dev` or `.com` domain.

## Ranked table

✅ pass · ❌ fail · ⚠️ passes with a caveat. TM covers USPTO and the DPMA register (DE + EU + IR marks); EUIPO and WIPO could not be queried directly (see [What could not be verified](#what-could-not-be-verified)).

| # | Name | Reg | TM | Live | Find | .dev | .com | Verdict |
|---|------|-----|----|------|------|------|------|---------|
| 1 | **Allyward** | ✅ | ⚠️ "Ally" prefix | ✅ | ✅ no exact-match results; engines suggest the surname Aylward | free | taken (parked at Hover since 2020) | **Recommended** |
| 2 | **Focusward** | ✅ | ✅ | ⚠️ macOS website blocker on GitHub (productivity, not a11y/dev) | ✅ no exact-match results | free | taken (registered 2026-09) | **Fallback** |
| 3 | Tabward | ✅ | ✅ | ❌ (strict) GitHub `NePavel221/TabWard`: MCP server + Chrome extension, 0 stars; `markshomelab/Tabward`: Chrome tab-focus extension | ✅ no exact-match results; engines suggest "tabular" | free | taken (registered 2025-03) | Fails Live (strict) |
| 4 | Ariaward | ✅ | ✅ | ✅ | ❌ results are the ARIA Music Awards | free | taken | Fails Find |
| 5 | Unbarred | ✅ | ✅ | ✅ | ❌ common English word; 20k+ GitHub code hits, many accounts | taken | taken | Fails Find; no domain |
| – | Reachward | ✅ | ✅ | ❌ PyPI/GitHub "agent credential and MCP permission inventory" | – | free | taken (on hold) | Fails Live |
| – | Kerbcut | ✅ | ✅ | ❌ kerbcut.com "AI-Driven Accessibility Intelligence Platform"; GitHub EAA scanner `afkzonagroup/kerbcut` | – | free | taken | Fails Live |
| – | Ariawise | ✅ | ✅ | ❌ ariawise.com: Bulgarian website accessibility checker "AriaWise" | – | free | taken (2026-07) | Fails Live |
| – | Perceivo | ✅ | ✅ | ❌ Perceivo Cloud AI orchestration SDK (`perceivo` on PyPI) | – | free | taken | Fails Live |
| – | Openward | ✅ | ✅ | ❌ `useopenward/openward` rate-limiting proxy; `openward` org: AI CRM | – | free | taken | Fails Live |
| – | Tabwise | ✅ | ✅ | ❌ TabWise Chrome and Firefox extensions, Product Hunt listing | – | free | taken | Fails Live |
| – | Inclusa | ✅ | ⚠️ INCLUSA marks in classes 5/44/45 (USPTO), 2 deleted IR marks (DPMA) | ❌ "Includa" website accessibility scanner (confusingly similar) | – | free | taken | Fails Live |
| – | Keyward | ❌ MCP Registry hit; 133 Open VSX results | – | – | – | taken | taken | Fails Reg |
| – | Seeward | ✅ | ✅ | not checked | ❌ 72 GitHub repos | taken | taken | Fails Find |
| – | Curbcut | ❌ npm `curbcut` taken | – | – | – | – | taken | Fails Reg |
| – | Plainsight | ❌ npm taken; MCP `pro.plainsight/mcp` | – | – | – | – | taken | Fails Reg |

Ranking among the top three is by the must criteria first, then by findability and by how well the name fits the product:

- **Allyward**: "ally" + "-ward" (towards, guarding) reads as "towards accessibility". It keeps the continuity the maintainer wants and has zero indexed uses.
- **Focusward**: fits focus order and focus visible. It is longer, and a small macOS app already uses it, but that app is not an accessibility or developer tool.
- **Tabward**: the Tab key is how keyboard users move through a page, so the name fits keyboard accessibility. The web search index has no page using it. But two hobby repos use the name, one of them an MCP server, which is our own channel.

## Evidence per candidate (top three)

### Allyward

- npm: `npm view allyward` → E404 ([registry](https://registry.npmjs.org/allyward)).
- VS Code Marketplace: `extensionquery` search for "allyward" → 0 results, and `aisu.allyward` → 0. As a control, the same query for "allyproof" returns `Aisu.allyproof`.
- Open VSX: [search](https://open-vsx.org/api/-/search?query=allyward) → `totalSize: 0`; [namespace](https://open-vsx.org/api/allyward) → 404.
- MCP Registry: [search](https://registry.modelcontextprotocol.io/v0.1/servers?search=allyward) → no servers. As a control, the same search for "allyproof" returns `io.github.NotAisu/allyproof`.
- GitHub: `NotAisu/allyward` is free, and no repository has the name in its name. The **user account `allyward` exists** (created 2018, 0 public repos), so a GitHub org called `allyward` is not available. This does not block the repo rename or the MCP name `io.github.NotAisu/allyward`.
- PyPI: `allyward` 404.
- USPTO ([tmsearch](https://tmsearch.uspto.gov/)): `allyward`, `ally*ward`, `aly*ward`, `allyware` → 0. `allward` → 1 dead mark (classes 9/35/36/38/41/42), and `aylward` → live marks only in classes 7/40/45.
- DPMA register ([smartsearch](https://register.dpma.de/DPMAregister/smartsearch?queryString=allyward), which covers DE national, EU and IR marks): `allyward`, `allyward*`, `ally?ward`, `allward`, `aylward` → 0. As a control, `tabnine` returns EM 018288794 TABNINE.
- Live products: none found by web search, GitHub, or a Chrome Web Store/Product Hunt search through the search engine. The nearest is Allyable AllyDev, a different name.
- Domains: `allyward.dev` RDAP 404 (free). `allyward.com` is registered (2020-11-16, Hover, parked).
- Web search for "allyward": no page uses the word. The engine offers Aylward, Alward and Allard surnames instead. We could own the exact term, but people who misspell it land on the surnames.

### Tabward

- npm E404; Marketplace 0 for both search and `aisu.tabward`; Open VSX 0 and namespace 404; MCP Registry 0 (the TabWard MCP server is not listed there); PyPI 404; `NotAisu/tabward` free; no GitHub user `tabward`.
- Live products: [NePavel221/TabWard](https://github.com/NePavel221/TabWard), a "Local-first MCP server and Chrome extension for safe AI access to authenticated, agent-owned tabs" (created 2026-08, 0 stars). [markshomelab/Tabward](https://github.com/markshomelab/Tabward), a Chrome extension that focuses new tabs (0 stars). Both are small, but the first is a developer tool on the MCP channel, so Tabward fails the strict Live criterion.
- USPTO `tabward`, `tab*ward` → 0. DPMA `tabward` → 0.
- Domains: `.dev` free; `.com` registered 2025-03-20 (GoDaddy DNS, no site served).
- Web search for "tabward": no page uses the word, and the engine falls back to "tabular". We could own the term.

### Focusward

- npm 404; Marketplace 0; Open VSX 0; MCP Registry 0; PyPI 404. The GitHub user `focusward` exists. The repo [CanA15/Focusward](https://github.com/CanA15/Focusward) is "a local, free website blocker for macOS": a live product with the name, but a productivity app rather than an accessibility or developer tool.
- USPTO and DPMA `focusward` → 0.
- Domains: `.dev` free; `.com` registered 2026-09-22.
- Web search: no exact-match results; the engine shows "focus (computing)" and Focus Forward.

## Evidence for failing candidates

- **Kerbcut**: [kerbcut.com](https://kerbcut.com) has the title "Kerbcut - AI-Driven Accessibility Intelligence Platform". [afkzonagroup/kerbcut](https://github.com/afkzonagroup/kerbcut) is a "European Accessibility Act scanner: WCAG 2.1 / EN 301 549 checks", pushed 2026-11-29. Fails Live.
- **Ariawise**: [ariawise.com](https://ariawise.com) has the title "Достъпност на сайта – проверка и поправки – AriaWise" ("site accessibility: check and fixes"), a live accessibility checker. Fails Live.
- **Reachward**: [PyPI reachward](https://pypi.org/project/reachward/) and [Dragon-Lady/reachward](https://github.com/Dragon-Lady/reachward) are a "Local, offline agent credential and MCP permission inventory". It is a developer tool next to MCP. Fails Live.
- **Perceivo**: [ConceptBuilderAI/perceivo](https://github.com/ConceptBuilderAI/perceivo) is a Python SDK for Perceivo Cloud (perceivo.ai), and `perceivo-client` is on PyPI. Search results are also crowded with Percevio Labs, Perciv AI and Perceive AI. Fails Live.
- **Openward**: [useopenward/openward](https://github.com/useopenward/openward) is a self-hosted API rate-limiting proxy, and the [openward](https://github.com/openward) org is an AI-native CRM. Fails Live.
- **Tabwise**: TabWise on the [Chrome Web Store](https://chromewebstore.google.com/detail/tabwise/eidpapnjkfikecioapdklppjbfjehcbj) and [Firefox add-ons](https://addons.mozilla.org/firefox/addon/tabwise/), plus a [Product Hunt](https://www.producthunt.com/products/tabwise) listing. These are browser developer/productivity tools. Fails Live.
- **Inclusa**: the near-identical "Includa" is a free website accessibility scanner, found by web search. The GitHub user `inclusa` has 93 repos. USPTO has live INCLUSA marks in classes 44/45, outside 9/42, and DPMA has 2 deleted IR marks. Fails Live on confusing similarity.
- **Ariaward**: passes Reg/TM/Live, but a search for the name returns only the ARIA Music Awards. The name also leans on the W3C ARIA term. Fails Find.
- **Unbarred**: passes Reg/TM/Live, but it is a dictionary word with 20k+ GitHub code hits and many accounts, and both `.dev` and `.com` are taken. Fails Find.
- **Keyward**: one MCP Registry hit, PyPI taken, 133 Open VSX search results. Fails Reg.
- **Seeward**: 72 GitHub repos with the name, both domains taken. Fails Find.
- **Curbcut, Plainsight**: npm names taken (`curbcut@0.6.0`, `plainsight@0.3.1`); Plainsight also has an MCP server `pro.plainsight/mcp`. Fails Reg.

## Risks for the top three

- **Allyward and the "Ally" element.**
  - Neither USPTO nor the DPMA register (DE/EU/IR) has any mark for ALLYPROOF, so AllyProof has no registered mark that Allyward could be confusingly similar to.
  - "ALLY" on its own is heavily registered in classes 9/42 at USPTO, by Ally Financial, Robert Bosch, ChampionX, Twenty Billion Neurons and others, together with dozens of "X ALLY" marks such as LEARNING ALLY and DIGITAL ALLY.
  - In accessibility specifically, Anthology Ally (formerly Blackboard Ally, marketed with ™) is a WCAG checker for course content, and Allyable sells accessibility tools.
  - Because the "ally" element is so widely used, and in accessibility it reads as a pun on "a11y", it is weak as a distinguishing element. That keeps the confusion risk of a coined compound like "Allyward" low.
  - The practical risk is perception, not law. The AllyProof founder, or users, may see "Ally…" in the same niche as still close. If that matters, choose Focusward.
- **Focusward**: shares its exact name with a small macOS website blocker ([CanA15/Focusward](https://github.com/CanA15/Focusward), pushed 2026-10). It is outside accessibility and developer tools, so it is low risk, but the name is not unique on GitHub. Someone registered `focusward.com` in 2026-09.
- **Tabward**: no trade mark conflict, but the TabWard MCP server makes it a second MCP tool with the same name. Use it only if the maintainer reads "live product" as "maintained, with users".

## What could not be verified

- **EUIPO eSearch** (euipo.europa.eu): the connection failed from this machine (curl status 000). EUIPO was not queried directly. EU trade marks were checked through the DPMA register instead, which holds EM marks (the TABNINE control returned EM 018288794).
- **TMview** (tmdn.org): every API and page request returned "Request Rejected" (WAF). Not checked.
- **WIPO Global Brand Database** (branddb.wipo.int): the server answers with an AltCha CAPTCHA and the API returns 403. WIPO was not queried directly. IR marks protected in DE/EU were checked through the DPMA register instead; IR marks designating only other countries are not covered.
- **USPTO**: queried through the public tmsearch backend, by exact and wildcard word mark. Similarity was screened with hand-picked spelling variants, not by a professional phonetic search.
- **Chrome Web Store / Product Hunt**: neither can be read directly (the Chrome Web Store serves no results without JS, and Product Hunt returns 403). Both were searched through the web search engine instead, which did find the TabWise listings, so it does pick up such listings.
- **Pending applications**: USPTO results include live (pending + registered) marks. The DPMA register includes pending applications. Applications filed in the last few weeks may not be published yet in any office.

## Method

- Registries: `npm view <name>`; Marketplace `POST https://marketplace.visualstudio.com/_apis/public/gallery/extensionquery` with filterType 10 (search text) and 7 (exact `aisu.<name>`); Open VSX `/api/-/search?query=` and `/api/<name>`; MCP Registry `/v0.1/servers?search=`; GitHub REST (`users/<name>`, `repos/NotAisu/<name>`, `search/repositories`, `search/code`); PyPI JSON API.
- Trademarks: USPTO `POST https://tmsearch.uspto.gov/prod-stage-v1-0-0/tmsearch` on the word mark; DPMA `GET https://register.dpma.de/DPMAregister/smartsearch?queryString=<name>` (mark hits for DE/EM/IR) with result lists from `marke/erweitert`.
- Domains: RDAP, with `rdap.verisign.com` for `.com` and `pubapi.registry.google` for `.dev` (404 = not registered).
- Findability and live products: a web search for the exact name, plus a fetch of each registered `.com` site.
