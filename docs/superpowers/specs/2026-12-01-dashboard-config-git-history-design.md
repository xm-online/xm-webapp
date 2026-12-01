# Dashboard Configuration Git History

## Context

Dashboard and widget configuration history currently comes from the dashboard
backend audit endpoints. When configuration is stored in Git instead of the
database, the existing history modal has no source of audit events, so the
history action appears to do nothing useful.

The application is deployed to multiple environments. Each deployment must
open the Git repository and ref belonging to that environment, without
hardcoding a DEV URL in shared application code.

## Goals

- Preserve the current database-backed history modal.
- Open GitLab commit history for Git-backed dashboard and widget configuration.
- Select the source globally per deployment (`db` or `git`).
- Resolve environment-specific GitLab project, ref, tenant path, and object path
  from deployment configuration.
- Open GitLab history in a new browser tab.
- Fail explicitly when Git mode is enabled but required repository metadata is
  incomplete.

## Non-goals

- Recreating GitLab commit history inside the application.
- Adding a new backend audit API for Git.
- Supporting mixed DB/Git sources for individual dashboard or widget records.
- Guessing GitLab URLs from the API URL.

## Proposed architecture

Extend the environment/runtime configuration with a global dashboard
configuration source and Git repository metadata:

```ts
dashboardConfigSource: 'db' | 'git';
dashboardConfigRepository?: {
    projectUrl: string;
    ref: string;
    tenantPath: string;
};
```

The exact runtime delivery mechanism should follow the repository's existing
environment configuration convention. The configuration must be supplied
independently for each deployment.

Add a small URL resolver service with an explicit input describing the history
target:

```ts
interface DashboardConfigHistoryTarget {
    itemType: 'dashboard' | 'widget';
    configPath: string;
}
```

The resolver validates the repository metadata, normalizes the project URL,
and builds a GitLab history URL using the configured ref and path:

```text
<projectUrl>/-/commits/<ref>/<configPath>
```

The path mapping must use the actual configuration repository layout. A
dashboard uses its dashboard configuration file or directory. A widget uses
its own configuration file when one exists; when widgets are embedded in a
dashboard file, the target is the containing dashboard file because GitLab
cannot show history for an embedded JSON fragment independently.

## User flow

1. The dashboard or widget history action checks the global source.
2. For `db`, it opens the existing history modal and continues using the
   current audit observables and pagination.
3. For `git`, it resolves the target path and opens the GitLab commits URL in a
   new tab.
4. If Git metadata or the target path is missing, the action does not navigate
   to a partial URL. It reports a localized error through the existing
   notification mechanism.

The existing history button and tooltip remain unchanged unless a separate
design update is required.

## Error handling and security

- Do not derive repository URLs from `serverApiUrl`.
- Do not accept an arbitrary URL from dashboard JSON.
- Validate that the configured project URL is an allowed GitLab base/project URL
  according to the existing deployment policy.
- Encode ref and path segments safely while preserving GitLab path semantics.
- Use a safe new-tab navigation approach that prevents the opened page from
  controlling the application window.
- Keep the current DB error notification behavior unchanged.

## Testing

Add focused unit tests for:

- DB source selecting the existing modal flow.
- Git source generating dashboard history URLs.
- Git source generating widget history URLs.
- Embedded widgets resolving to the containing dashboard file.
- Missing or incomplete Git metadata producing an explicit error and no
  navigation.
- Ref/path encoding and trailing-slash normalization.

Run the relevant administration package tests and lint checks. Browser
verification should confirm both source modes and that GitLab opens in a new
tab; no write operation is required.

## Open implementation detail

Before coding, confirm the exact dashboard/widget file layout in the
configuration repository and identify the existing runtime configuration
injection point. The resolver should consume that established path metadata
instead of reconstructing paths from display names.
