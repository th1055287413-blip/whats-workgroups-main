# Activity Logs Page Design

## Overview

Leader-only audit log page. Leaders can view operation records of their workgroup members, including messages sent/revoked/deleted and chats archived/unarchived.

## Route & Access

- Route: `/activity-logs`
- Guard: leader-only (add to `auth.global.ts`)
- Sidebar: new entry visible only to leaders

## API

`GET /api/agent/activity-logs`

Query params: `page`, `page_size`, `agent_id`, `operation_type`, `start_time`, `end_time`

## Page Layout

### Filter Bar

- Member dropdown: fetched from `GET /api/agent/members`, display username, value = agent_id
- Operation type dropdown: fixed options (send / revoke / delete / archive / unarchive)
- Start date / End date: `<input type="date">`, format `YYYY-MM-DD`
- Search button: reset page=1, fetch

### Table Columns

| Column | Source | Display |
|--------|--------|---------|
| Time | `created_at` | `MM/DD HH:mm` |
| Agent | `agent_name` | text |
| Operation | `operation_type` | UBadge with color |
| Summary | `after_value` | formatted by operation_type |
| IP | `ip_address` | text |
| Status | `status` | green/red Badge |

### Badge Colors

- send: info (blue)
- revoke: warning (yellow)
- delete: error (red)
- archive: neutral (gray)
- unarchive: neutral (gray)

### Summary Formatting

- send: "Send {media_type} message to ...{jid last 4}"
- revoke: "Revoke message #{message_id}"
- delete: "Delete message #{message_id}"
- archive: "Archive chat ...{jid last 4}"
- unarchive: "Unarchive chat ...{jid last 4}"

### Expandable Row

Click row to expand, showing all `after_value` key-value pairs in a `dl` list.

### Pagination

- `UPagination`, page synced to URL query
- page_size: 20

## i18n

Add `activityLogs` namespace to both `zh-TW.json` and `en.json`.

## Data Flow

1. Page load → fetch members + activity-logs concurrently
2. Filter change → click search → reset page=1 → fetch
3. Page change → sync URL → fetch
