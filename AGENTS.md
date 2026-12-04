<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep public website routes separate from authenticated business and platform routes so public pages remain shareable.
- Store tenant records with business identifiers and enforce membership, roles and subscription restrictions in PostgreSQL; browser controls are not authorization.
- Run financial and stock mutations through atomic database functions so records cannot be partially posted.
- Use one root authentication listener and clear query caches before sign-out to prevent stale private data.
- Use server functions for private workspace reads and privileged invitations, with verified bearer middleware.

- Lazy-load Excel workbook generation only from browser export actions to keep it outside server runtime work.
- Store product/proof media in private tenant-folder buckets and serve signed URLs; database backups do not include these files.
- Keep rollback-only SQL regression fixtures next to application tests and never leave verification financial records in real businesses.
- Keep home-screen installation manifest-only unless offline use is explicitly requested; app-shell service workers can serve stale previews and must follow the PWA skill.
- Use native phone credentials and SMS verification for phone accounts; normalize identifiers with the shared phone helper and retain email sign-in for existing identities to avoid account lockout or synthetic-email workarounds.
