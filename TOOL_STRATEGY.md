# TOOL_STRATEGY.md

## Feature Usage Log

| # | Feature Used | Why This Feature | What Happened |
|---|---|---|---|
| 1 | Copilot Chat (Ask mode) | Needed a security-focused review of existing code without changing files | Produced most of `REVIEW.md`'s issue list correctly (SQL injection, missing validation); missed multi-tenancy entirely until I prompted specifically |
| 2 | Editor inline autocomplete | Fast, low-friction scaffolding for repetitive Prisma schema fields | Correctly typed fields from comment context; didn't infer index needs — added manually |
| 3 | Copilot Chat (Edit mode, multi-file) | Needed consistent layered files (repository/service/controller) generated together, following existing conventions | Good structural consistency; needed manual correction on tenant scoping and immutability guarantees |
| 4 | Copilot Chat (Ask mode, decomposition prompt) | Needed to enumerate blast radius of a change request before writing code, per tech lead's instruction | Correctly listed most affected files; missed doc files and logging/security nuance — added manually |
| 5 | Copilot Chat (role-based prompt) | Wanted spec-level architectural thinking, not generic CRUD output | Produced a strong first-draft SPEC.md structure; required correction on authorisation semantics |
| 6 | Copilot Chat (few-shot via existing file) | Wanted new controller/route files to match an already-reviewed file's exact style | High fidelity match; one security gap (ownership check) still needed manual addition |
| 7 | Copilot Chat `/tests` generation | Needed unit tests for `notification.repository.js` and `projectServiceClient.js` after discovering low coverage in `jest --coverage` output | Generated correct mock structure and assertion shape for Prisma-mocked repository tests; needed manual addition of the explicit cross-org negative test case, which the generic prompt didn't include unprompted |

## Scenario Responses

**Understanding a 600-line legacy service before wiring a new service to it:**
Use **Copilot Chat's `/explain` (Ask mode) on the whole file**, asking it to summarize
responsibilities per function/class first, then drill into specific sections. It's better
than inline suggestions here because reading/summarizing unfamiliar code is a
comprehension task, not a generation task — chat lets me ask targeted follow-up questions.

**Generating consistent request-validation middleware across 10 route handlers:**
Use **Copilot Chat Edit mode with a few-shot prompt** referencing one already-correct
handler as the pattern, applied across all 10 files in one multi-file edit. This ensures
consistency better than regenerating each file independently via inline suggestions, which
tend to drift in style file-to-file.

**Verifying a JWT implementation handles expiry/tampering correctly:**
Use **Copilot Chat (Ask mode) to review the specific function**, explicitly prompting for
"what happens on expired token, what happens on tampered signature" — then write and run
an actual Jest test to confirm the AI's claims, since Chat can misjudge runtime behavior
without executing the code.

**Enforcing lint/test-coverage gates on every commit to main with no human intervention:**
This isn't a Copilot Chat/inline task — it needs **CI enforcement** (e.g., a GitHub Actions
workflow with branch protection), not an AI code-generation feature. Copilot can help
*author* the workflow YAML, but the enforcement mechanism itself is CI/CD infrastructure.

**Reviewing a contractor's AI-generated module for security vulnerabilities pre-staging:**
Use **Copilot Chat (Ask mode) with a security-focused, role-based prompt** ("act as an
AppSec reviewer"), the same technique used in this case study's `REVIEW.md` — followed by
manual verification, since Chat reliably catches textbook issues (SQL injection) but misses
domain-specific ones (multi-tenancy) without explicit prompting.

**Ensuring Copilot follows multi-tenant isolation rules consistently across all developers/sessions:**
Use the **`.github/copilot-instructions.md` repository custom instructions file** — this is
the one feature designed specifically to persist rules across every developer's session
without needing to re-prompt each time, unlike ad-hoc chat prompts which are session-scoped.

## Limitations Encountered

1. **Situation:** Asked Copilot Chat to review the contractor's Project Service for
   security issues. **What went wrong:** It correctly flagged SQL injection but said
   nothing about missing multi-tenant isolation. **How detected:** I re-read the code
   manually with the B2B SaaS context in mind and noticed no query ever filtered by
   organisation. **Fix:** Added the multi-tenancy issue to `REVIEW.md` myself and re-prompted
   Copilot specifically about tenant isolation to confirm the fix approach. **What I'd do
   differently:** Always include the domain context ("multi-tenant B2B SaaS") explicitly in
   the very first review prompt, not as a follow-up — generic security prompts default to
   generic vulnerability classes (injection, XSS) and skip business-context-specific risks.

2. **Situation:** Asked Copilot Chat/Edit to scaffold `audit.repository.js`. **What went
   wrong:** First draft included a generic `findAll()` method with no `organisationId`
   filter — a direct violation of our own `copilot-instructions.md` rule, even though the
   file existed at generation time. **How detected:** Manual code read against the
   instructions checklist. **Fix:** Removed `findAll()`, replaced with explicitly org-scoped
   `findByEntityForOrg()`. **What I'd do differently:** Explicitly reference the specific
   rule number/section from the instructions file in the prompt itself ("per the
   multi-tenant isolation rule in copilot-instructions.md, every method must...") rather
   than assuming Copilot will apply the whole file's rules unprompted every time.

3. **Situation:** Asked Copilot Chat to do impact analysis for the `MILESTONE_REOPENED` +
   IP-address change request. **What went wrong:** It listed affected code files accurately
   but completely omitted that `SPEC.md` and the `pino` logging redact list would also need
   updating — it only reasoned about files directly touched by the schema/type change, not
   adjacent documentation or configuration. **How detected:** I cross-referenced its file
   list against every file that actually references `AuditEntry`/audit logging (including
   docs) and found the gaps myself. **Fix:** Manually added both to `IMPACT_ANALYSIS.md`.
   **What I'd do differently:** Explicitly ask Copilot to include "documentation and
   configuration files, not just source code" in the prompt scope up front.