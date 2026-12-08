# Security Summary

**Reviewed Files**: 11
**Issues Resolved**: 7

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Patient Privacy & AI Data Minimization | `server.ts` / `src/utils/phiGuard.ts` | 68 / 38 | User-entered clinical notes, shorthand Rx text, and chat prompts were forwarded to Gemini API routes without server-side scrubbing for patient identifiers (names, DOBs, SSNs, phone numbers, emails, or chart IDs). | High | Fixed | Created `src/utils/phiGuard.ts` (`detectPhiTypes` and `redactPhiText`) and applied `sanitizeTextInput`, `sanitizeCapturedItems`, and `sanitizeAnswerItems` across all Gemini API endpoints plus live client-side Zero-PHI warning/scrub buttons. |
| Unrestricted Image Upload Validation | `server.ts` / `src/components/ClinicalPartnerWorkspace.tsx` | 717 / 694 | Multimodal image analysis accepted arbitrary `imageMimeType` values and unvalidated base64 payloads without strict MIME allowlisting or upload size bounds. | High | Fixed | Enforced a strict MIME allowlist (`image/png`, `image/jpeg`, `image/webp`, `image/gif`), base64 character validation, and a 5 MB size cap on both the browser uploader and `/api/gemini/partner-analyze` (`400`/`413` responses). |
| Missing Request Rate Limiting & Security Headers | `server.ts` | 31 | Express left `X-Powered-By` enabled, lacked defensive HTTP headers, and placed no per-client request rate limit on `/api/gemini/*` endpoints. | Medium | Fixed | Disabled `x-powered-by`, added iframe-compatible headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`), and added a 40 requests/minute sliding-window rate limiter returning HTTP `429`. |
| Doctor Admin Default PIN Hint Exposure | `src/components/DoctorPinModal.tsx` | 97 | The modal unconditionally displayed the `Default PIN: 1234` hint even after a practice updated its custom 4-digit Doctor PIN, and left stale PIN state when dismissed. | Medium | Fixed | Restricted the default PIN hint to render only when `expectedPin === '1234'`, and added `handleClose` to wipe `pin` and `error` state on dismissal. |
| Shared-Operatory Draft Leakage on User Lock | `src/App.tsx` | 480 | Clicking `Switch User` locked the clinic gate without clearing an active `Dr. Queue` edit draft (`editingQueueItemId`, `queueEditDraft`) or pending confirmation flags. | Medium | Fixed | Updated `onLockClinic` to reset `isDoctorAdmin`, `editingQueueItemId`, `queueEditDraft`, and `bottomQueueConfirm` immediately upon locking. |
| Clinical Guardrail Copy-Lock on Advisory Warnings | `src/utils/noteGenerator.ts` | 1059 | `evaluateGuardrails` set `passed: issues.length === 0`, causing non-blocking clinical advisories (hypertension repeat-BP advisory `>=160/100`, cardiac epinephrine threshold warnings) to block note copying. | Medium | Fixed | Changed `passed` to `issues.every((i) => i.severity !== 'blocking')` and separated Blocking Items from Clinical Safety Advisories in the preview panel. |
| Unbounded Vitals & Anesthetic Dose Validation | `src/utils/noteGenerator.ts` / `src/components/PatientBaselineCard.tsx` | 511 / 120 | Vitals and nitrous duration lacked numeric bounds checking, and high cumulative anesthetic/epinephrine carpule totals lacked Maximum Recommended Dose (MRD) alerts. | Medium | Fixed | Added digit-only input sanitization, physiologic vitals bounds checks (`Sys 60-260`, `Dia 30-160`, `HR 30-220`, `Dia < Sys`), and `evaluateAnesthesiaSafety` MRD/epinephrine alerts. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server.ts` | `process.env.GEMINI_API_KEY` is read strictly on the server inside `getGeminiClient()` and never serialized to browser bundles or client responses. |
| Output Rendering | `src/components/*.tsx` | All generated notes, chat messages, and queue items are rendered as plain text via React JSX bindings without raw HTML injection. |
| Third-Party Dependencies | `package.json` / `bun.lock` | `bun audit` verified 0 known vulnerabilities across 261 audited packages. |
| Clinic Access & Supply Closet Locking | `src/components/ClinicAccessGate.tsx` | Chairside preview remains immediately accessible while gating Supply Closet, Rx Library, and Queue edits behind the clinic/doctor PIN flow. |

## PoC Verification

### 1. Invalid Image MIME & Payload Rejection on Multimodal Endpoint

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unrestricted File Upload Validation |
| Impact | High |
| Affected File | `server.ts:717-738`, `src/components/ClinicalPartnerWorkspace.tsx:53-58,694` |
| Test Scenario | `POST /api/gemini/partner-analyze` with `imageMimeType: "image/svg+xml"` and a dummy base64 payload |

#### How It Was Fixed
Both the browser file handler (`ClinicalPartnerWorkspace.tsx`) and `/api/gemini/partner-analyze` (`server.ts`) enforce an explicit allowlist of raster clinical image MIME types (`image/png`, `image/jpeg`, `image/webp`, `image/gif`), valid base64 encoding, and a 5 MB payload ceiling before constructing any Gemini multimodal request.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/gemini/partner-analyze` receives `imageMimeType: "image/svg+xml"` and `imageBase64`. | Enters image validation block at `server.ts:717` |
| 2 | `ALLOWED_IMAGE_MIMES.has("image/svg+xml")` evaluates to `false` at `server.ts:720`. | Rejects request with HTTP `400` (`Unsupported image format...`) |
| 3 | Client-side `attachImageFile` in `ClinicalPartnerWorkspace.tsx:694` applies the matching `ALLOWED_IMAGE_MIME_TYPES` check before reading file bytes. | **Handled Safely** (no SVG/scriptable MIME or oversized payload reaches Gemini) |

#### Conclusion
**Fix Verified** - Non-raster image types, malformed base64 data, and uploads exceeding 5 MB are blocked at both the UI file handler and the Express API boundary.

---

### 2. Automatic Zero-PHI Redaction Across AI Endpoints

#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive Patient Identifier Exposure to External AI |
| Impact | High |
| Affected File | `src/utils/phiGuard.ts:21-46`, `server.ts:68-90` |
| Test Scenario | Input `"Pt Name: John Smith DOB 03/04/1990 MRN: 99182"` vs valid dental shorthand `"Tooth #19 MOD composite, BP 154/86, 4% Septocaine 1:100k 2.5 carps"` |

#### How It Was Fixed
`src/utils/phiGuard.ts` runs structured regex detection and replacement (ordering SSN, DOB, Email, Phone, and MRN/Chart ID ahead of Patient Name headers with lookahead guards against adjacent labels), invoked automatically inside `server.ts` text sanitizers (`sanitizeTextInput`, `sanitizeCapturedItems`, `sanitizeAnswerItems`) and surfaced via one-click **Scrub PHI** warnings in clinical textareas.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Clinical text arrives at `sanitizeTextInput(value, maxLen)` (`server.ts:68`) or client `detectPhiTypes(text)` (`phiGuard.ts:21`). | Invokes `redactPhiText` / `detectPhiTypes` |
| 2 | `redactPhiText('Pt Name: John Smith DOB 03/04/1990 MRN: 99182')` matches `DOB_REGEX`, `MRN_REGEX`, and `PT_NAME_REGEX` cleanly without swallowing adjacent labels. | Returns `'Patient Name: [REDACTED] DOB: [REDACTED] Chart ID: [REDACTED]'` |
| 3 | `detectPhiTypes('Tooth #19 MOD composite, BP 154/86, 4% Septocaine 1:100k 2.5 carps')` runs against all 6 PHI patterns. | **Handled Safely** (returns `[]` with zero false positives on tooth numbers, BP, or anesthetic ratios) |

#### Conclusion
**Fix Verified** - Patient names, DOBs, MRNs, SSNs, phones, and emails are flagged in the UI and automatically redacted before reaching Gemini prompts without breaking clinical notation.

---

### 3. Conditional Doctor PIN Hint & Dismissal Reset

#### Summary
| Field | Value |
|---|---|
| Issue Type | Credential Hint Exposure & Stale Modal State |
| Impact | Medium |
| Affected File | `src/components/DoctorPinModal.tsx:28-32,97-101` |
| Test Scenario | Opening Doctor Admin Mode when practice settings configure a custom `expectedPin` (e.g., `"4829"`), or dismissing the modal after entering digits |

#### How It Was Fixed
The default PIN helper message renders only when `expectedPin === '1234'`, and dismissing via Cancel or the close button executes `handleClose()` to clear entered `pin` digits and error text.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `DoctorPinModal` renders with `expectedPin="4829"`. | Evaluates `{expectedPin === '1234' && (...)}` at `DoctorPinModal.tsx:97` |
| 2 | Condition is `false`, so no default PIN text is rendered in the DOM. | Custom PIN practices do not expose default credentials |
| 3 | Clicking Cancel or X invokes `handleClose()` (`DoctorPinModal.tsx:28`), clearing `pin` and `error`. | **Handled Safely** (no residual PIN digits remain in component state) |

#### Conclusion
**Fix Verified** - Custom Doctor PINs no longer render misleading default-PIN hints, and closing the modal cleanly resets sensitive input state.

---

### 4. Guardrail Advisory Separation & Local Anesthesia Safety Alerts

#### Summary
| Field | Value |
|---|---|
| Issue Type | Clinical Workflow Lockout & Missing MRD Alerts |
| Impact | Medium |
| Affected File | `src/utils/noteGenerator.ts:82-160,511-568,1058-1060` |
| Test Scenario | Crown Prep `#30` with BP `165/92`, HR `74`, and `3` carpules of `4% Septocaine 1:100k` (`51 mcg` epi) |

#### How It Was Fixed
`evaluateAnesthesiaSafety` flags MRD/cardiac epinephrine advisories (`>= 0.04 mg` / `40 mcg` epi, `> 0.2 mg` epi ceiling, and per-agent/combined amide mg ceilings) with `severity: 'warning'`, while `evaluateGuardrails` computes `passed` strictly from blocking items (`issues.every((i) => i.severity !== 'blocking')`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `evaluateGuardrails(session)` checks vitals bounds at `noteGenerator.ts:511-568`. | Emits `htn-ada-repeat` with `severity: 'warning'` for BP `165/92` |
| 2 | `evaluateAnesthesiaSafety(session)` calculates `0.051 mg` (`51 mcg`) epi at `noteGenerator.ts:151-156`. | Emits `mrd-epi-cardiac` with `severity: 'warning'` |
| 3 | Return object at `noteGenerator.ts:1058-1060` checks `issues.every((i) => i.severity !== 'blocking')`. | **Handled Safely** (`passed: true` keeps copy/export enabled while displaying both safety advisories) |

#### Conclusion
**Fix Verified** - Advisory pharmacology and repeat-BP alerts surface prominently to the clinician without falsely blocking note export.
