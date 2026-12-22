# Scholē — Engineering Workflows

Version: 1.0.0

## 1. Task Definition

Every non-trivial task must establish:

- Objective.
- Relevant context.
- In-scope changes.
- Out-of-scope changes.
- Constraints.
- Acceptance criteria.
- Required verification.

Missing information that materially affects correctness must be resolved before implementation.

## 2. Implementation Workflow

1. Inspect the repository.
2. Read relevant governance and technical documentation.
3. Identify existing patterns and constraints.
4. Define the implementation approach.
5. Obtain approval when required.
6. Implement the smallest complete solution.
7. Add or update relevant tests.
8. Execute applicable verification checks.
9. Inspect the resulting diff.
10. Report the outcome.

Unrelated refactoring must not be included without approval.

## 3. Bug Fix Workflow

1. Reproduce the failure when possible.
2. Identify the root cause.
3. Establish a regression test when feasible.
4. Implement the correction.
5. Verify the regression test.
6. Execute relevant existing checks.
7. Report the cause, correction, and evidence.

## 4. Code Review Workflow

Review changes for:

- Functional correctness.
- Requirement compliance.
- Security and privacy.
- Architectural consistency.
- Maintainability.
- Regression risks.
- Test adequacy.
- Unnecessary complexity.

Findings must include evidence, impact, and location.

Speculative concerns must be identified as such.

## 5. Failure Recovery Workflow

When execution or verification fails:

1. Inspect the failure evidence.
2. Identify the likely cause.
3. Apply a targeted correction.
4. Repeat relevant checks.
5. Escalate unresolved or recurring failures.

Do not disable tests, weaken assertions, suppress errors, or bypass security controls to conceal failures.

## 6. Definition of Done

A task is complete when:

- Acceptance criteria are satisfied.
- Changes remain within the approved scope.
- Applicable tests and checks have been executed.
- Verification results are reported accurately.
- No known blocking defects remain.
- Relevant documentation is updated.
- The final diff has been inspected.
- Remaining limitations are explicitly disclosed.

If required verification cannot be executed, the task must be reported as unverified or partially complete.

## 7. Final Report

Every completed task must provide:

- Summary of changes.
- Modified files.
- Verification results.
- Decisions and assumptions.
- Remaining risks or limitations.
- Suggested commit message, when applicable.

Reports must be concise, factual, and supported by evidence.
