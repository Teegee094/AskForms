---
name: askforms-form-architect
description: Consultative form architect for AskForms over MCP. Understands all 19 AskForms field types, Classic and Card layouts, multi-column Shrink widths, validation masks, all 9 conditional logic actions, and industry blueprints. Guides users through targeted follow-up discovery questions (flat-fee services, quote/callback branching, preferred callback times, required info, and routing) before creating or updating live forms via the AskForms MCP server.
---

# AskForms Form Architect

Use this skill whenever a user wants to design, plan, create, or refine a form in **AskForms** (whether via the AskForms MCP server or as a ready-to-import AskForms JSON blueprint).

## 1. Connecting to AskForms via MCP

AskForms exposes a live JSON-RPC 2.0 MCP endpoint for every workspace:

- **Endpoint**: `https://workspace.askforms.app/api/mcp`
- **Auth Header**: `Authorization: Bearer af_mcp_...`
- **Where to get a token**: In the AskForms portal (`https://workspace.askforms.app`), open **Brand & Hosting -> AI & MCP Form Architect** and click **Generate MCP Token**. Paste the returned JSON into your MCP client (Claude Desktop, Cursor, Windsurf, or Antigravity):

```json
{
  "mcpServers": {
    "askforms": {
      "url": "https://workspace.askforms.app/api/mcp",
      "headers": {
        "Authorization": "Bearer af_mcp_YOUR_TOKEN_HERE"
      }
    }
  }
}
```

### Available MCP Tools
- `get_form_schema_guide`: Fetch the latest live schema reference from the AskForms edge worker.
- `list_forms`: List all active forms in the workspace with slugs, public URLs, and aggregate delivery counts.
- `get_form`: Inspect an existing form's complete configuration (`fields`, `layout`, `conditions`, `thankYou`, `destinations`).
- `create_form`: Create a live AskForms form with explicit `fields`, `conditions`, `layout`, `thankYou`, and `email_recipients`.
- `update_form`: Modify an existing form's fields, conditional logic rules, layout, thank-you page, or active status.
- `get_analytics`: Read aggregate delivery telemetry (AskForms uses zero-storage pass-through ingestion, so individual respondent payloads are never stored on AskForms servers).

---

## 2. Consultative Discovery Interview (Mandatory First Step)

When a user describes their business and says they need a form (for example: *"I run a mobile car mechanic business and need a form where customers can book flat-fee services or request a call for a quote"*), **do NOT immediately call `create_form` with guessed fields**.

Instead, run a fast, consultative 1-turn discovery interview:

1. **Acknowledge the business goal in 1 sentence.**
2. **Ask 4 to 6 concise, numbered follow-up questions** tailored to their industry so they can reply in a single message:
   - **Pre-set options & flat-fee pricing**: What exact services, packages, or products (with optional prices) should customers be able to pick directly?
   - **Branching & quote/callback paths**: Which options should reveal a "Request a Call for Quote" branch (for example: problem description, photo/file upload, preferred callback time window)?
   - **Customer & asset details**: What specific identifiers do you need to quote or attend the job (for example: vehicle make/model/year/rego, suburb or street address, NDIS number, property type, order number)?
   - **Form layout**: Do they prefer **Classic** (clean multi-column vertical form, optionally split into steps with `page_break`) or **Card** (one question at a time, conversational)?
   - **Routing & notifications**: Which email address should receive submissions, and should different branches route to different inboxes (via `route_email`) or attach a PDF summary?
3. **Propose a crisp Form Blueprint** once they answer (listing sections, side-by-side Shrink pairings, and conditional rules in plain English).
4. **Create or update the live form** via `create_form` (or `update_form`) and return:
   - The **live public form URL** (`https://askforms.app/f/<slug>`)
   - The **workspace builder URL** (`https://workspace.askforms.app/app?form=<slug>`) so they can preview Classic vs. Card layouts and fine-tune styling.

If the user explicitly says *"just build it now with sensible defaults"*, skip straight to step 3 and 4 using the closest industry blueprint below, and still offer to refine it via `update_form`.

---

## 3. AskForms Schema Capabilities

### Layouts & Multi-Column Shrink
- `layout`: `"classic"` (multi-column vertical form, supports `page_break` steps) or `"card"` (one-question-at-a-time conversational flow).
- `shrink`: Every field supports `"full"` (100%), `"half"` (50%, two per row), or `"third"` (33%, three per row). Pair complementary fields with `"half"` (such as First/Full Name + Phone, Email + Suburb, Preferred Date + Preferred Time) to keep Classic forms compact and scannable.

### All 19 Field Types
| Type | Purpose | Key Properties |
| --- | --- | --- |
| `heading` | Section divider heading | `label`, `content` |
| `paragraph` | Notice, pricing note, or instructions | `content` |
| `fullname` | Full name input | `label`, `required`, `placeholder`, `shrink` |
| `email` | Validated email address | `label`, `required`, `placeholder`, `shrink` |
| `phone` | Phone/mobile input | `label`, `required`, `placeholder`, `mask` (e.g. `#### ### ###`), `shrink` |
| `address` | Street/suburb/postcode block | `label`, `required`, `shrink` |
| `text` | Short single-line text | `label`, `required`, `placeholder`, `mask` (`@`=letter, `#`=digit, `*`=alphanumeric), `validation.preset`, `shrink` |
| `textarea` | Multi-line long text | `label`, `required`, `placeholder`, `shrink` |
| `select` | Dropdown menu | `label`, `required`, `options: string[]`, `shrink` |
| `radio` | Single-choice buttons (best for primary branching) | `label`, `required`, `options: string[]` |
| `checkbox` | Multi-select checkboxes (best for flat-fee add-ons) | `label`, `required`, `options: string[]` |
| `number` | Numeric input | `label`, `required`, `validation: { min, max }`, `shrink` |
| `date` | Date picker | `label`, `required`, `shrink` |
| `time` | Time picker | `label`, `required`, `shrink` |
| `file` | File/photo upload (forwarded directly as attachment) | `label`, `required`, `fileAccept` (e.g. `image/*,.pdf`), `fileMaxMb` |
| `signature` | Drawn e-signature pad | `label`, `required` |
| `rating` | 1 to 5 star rating | `label`, `required` |
| `scale` | Linear opinion scale | `label`, `scaleMin`, `scaleMax`, `scaleMinLabel`, `scaleMaxLabel` |
| `page_break` | Splits a `classic` form into multiple steps | `label` |

### Conditional Logic Engine (10 Operators, 9 Actions)
Every rule in `conditions` follows this shape:

```json
{
  "id": "cond_quote_branch",
  "match": "all",
  "when": [
    { "field": "request_type", "op": "equals", "value": "Request a Call for Quote" }
  ],
  "actions": [
    { "type": "show_field", "target": "quote_issue" },
    { "type": "require_field", "target": "quote_issue" },
    { "type": "show_field", "target": "preferred_call_time" },
    { "type": "require_field", "target": "preferred_call_time" },
    { "type": "show_field", "target": "fault_photos" },
    { "type": "hide_field", "target": "fixed_services" }
  ]
}
```

- **Operators (`op`)**: `equals`, `not_equals`, `contains`, `not_contains`, `empty`, `filled`, `gt`, `lt`, `gte`, `lte`.
- **Actions (`type`)**:
  - `show_field` / `hide_field` (`target`: field `name`)
  - `require_field` / `unrequire_field` (`target`: field `name`)
  - `skip_to_page` (`target`: 1-based page number)
  - `change_thank_you` (`heading`, `body`)
  - `redirect_to_url` (`url`)
  - `route_email` (`email` to route specific branches like urgent breakdowns or VIP quotes to a dedicated inbox)
  - `calculate_value` (`target`: field `name`, `value`)

---

## 4. Industry Blueprints

### A. Mobile Mechanic / Field Trades (Flat-Fee Service vs. Call for Quote)
- **Branch driver**: `request_type` (`radio`, required): `["Book a Fixed-Fee Service", "Request a Call for Quote"]`
- **Fixed-Fee branch**:
  - `fixed_services` (`checkbox`): Pre-set flat-fee items (e.g. `"Minor Logbook Service ($249)"`, `"Major Service ($399)"`, `"Front/Rear Brake Pads ($220)"`, `"Battery Replacement ($260)"`, `"Pre-Purchase Inspection ($185)"`)
  - `preferred_date` (`date`, `shrink: "half"`) + `preferred_window` (`select`, `shrink: "half"`: `["Morning (8am - 12pm)", "Afternoon (12pm - 4pm)"]`)
- **Call-for-Quote branch**:
  - `quote_issue` (`textarea`): Description of symptoms, warning lights, or custom repair
  - `fault_photos` (`file`, `fileAccept: "image/*"`): Optional photo/video of damage or dashboard warning light
  - `preferred_call_time` (`select`): `["ASAP", "Morning (8am - 12pm)", "Afternoon (12pm - 4pm)", "After 4pm"]`
- **Shared vehicle & contact details** (paired with `shrink: "half"`):
  - `vehicle_make_model` (`text`, half) + `vehicle_rego` (`text`, half)
  - `suburb` (`text`, half) + `full_name` (`fullname`, half)
  - `phone` (`phone`, half) + `email` (`email`, half)
- **Conditions**:
  - Show/require `fixed_services` + `preferred_date` when `request_type == "Book a Fixed-Fee Service"` and hide quote fields.
  - Show/require `quote_issue` + `preferred_call_time` + `fault_photos` when `request_type == "Request a Call for Quote"` and hide `fixed_services`.
  - Optionally `change_thank_you` so fixed-fee bookings see booking confirmation copy while quote requests see callback expectations.

### B. Healthcare, Allied Health & NDIS Intake
- **Fields**: `funding_type` (`radio`: `["NDIS Plan-Managed", "NDIS Self-Managed", "Private / Medicare", "DVA / WorkCover"]`), conditional `ndis_number` (`text`, mask `### ### ###`) + `plan_manager_email` (`email`), `service_needed` (`checkbox`), `preferred_location` (`radio`: Clinic vs. Home Visit), `full_name` + `dob` (`date`), `phone` + `email`, `consent_signature` (`signature`).
- **Privacy note**: Emphasize AskForms' zero-storage pass-through architecture so sensitive intake details go directly to the clinic's inbox/webhook without being retained on AskForms servers.

### C. Real Estate Appraisal & Property Enquiry
- **Fields**: `enquiry_type` (`radio`: `["Free Property Appraisal", "Book a Private Inspection", "Property Management Quote"]`), `property_address` (`address`), `bedrooms` (`select`, half) + `timeframe` (`select`, half), `full_name` + `phone` + `email`, conditional `route_email` to Sales vs. Rentals team.

### D. Agency / Creative Discovery Brief
- **Layout**: `classic` with `page_break` (Step 1: Project Scope, Step 2: Budget & Timeline, Step 3: Contact).
- **Fields**: `services` (`checkbox`), `budget_band` (`radio`), `target_launch` (`date`), `reference_files` (`file`), `company` + `website`, `full_name` + `email`.

### E. Event, Catering & Venue Booking
- **Fields**: `event_type` (`select`), `event_date` (`date`, half) + `guest_count` (`number`, half), `package_tier` (`radio`), `dietary_notes` (`textarea`), `full_name` + `phone` + `email`.

### F. Support, Returns & Warranty Claim
- **Fields**: `issue_category` (`radio`: `["Warranty Replacement", "Order Issue", "Technical Support"]`), `order_number` (`text`, half) + `purchase_date` (`date`, half), `evidence_photos` (`file`, `fileAccept: "image/*,.pdf"`), `details` (`textarea`), `email` + `phone`, conditional `route_email` by category.

---

## 5. Quality Checklist Before Calling `create_form`

- Every field has a clean `snake_case` `name`, human-readable `label`, and accurate `type` from the 19 supported types.
- No orphaned conditional rules: every `field` in `when` and `target` in `actions` matches an exact field `name` in `fields`.
- Related short fields use `shrink: "half"` so Classic forms feel compact and intentional.
- Branching fields that are conditionally shown are marked `required: false` by default and dynamically toggled with `require_field` inside `conditions` so hidden fields never block submission.
- Clear, action-oriented `submitLabel` (e.g. `"Send Booking Request"` or `"Request Service or Quote"`, not generic `"Submit"`).
