# Staff dashboard guide

## Sign in and initial owner

Open `/login` and sign in with Google. There is no application two-factor step. Signing in does not make someone staff. An operator must run the documented `owner:bootstrap` API command for the first verified account; `/setup` is informational and cannot grant ownership. Never share production credentials with maintainers.

## Manage the team

The owner opens `/admin`. Create a Writer, Reviewer or Content manager role using the preset buttons, then enter the email of someone who has already signed in with Google and select their role. Writers create and edit their own notices and submit them. Reviewers inspect and approve notices. Content managers can edit, publish, withdraw and delete content across categories. None of these presets grants owner or team-administration privileges. Removing a staff member immediately prevents subsequent protected requests; it does not delete their reader account. Owners cannot remove themselves or another owner here.

## Manage notices

Open `/staff`, select Create notice and choose its category. Fill the title, summary and official/source links, plus applicable dates and details. Save the draft, then submit it for review. A different authorized person must approve the revision before publishing; even the owner cannot approve their own revision.

Search or filter the dashboard to find a notice. Edit saves a new draft without replacing an already published revision. Submit and review that new revision before publishing it. Withdraw removes the published revision from API responses. Delete asks for confirmation and archives the notice, retaining revisions and audit history; restore and permanent deletion are not yet available. If a concurrent edit causes a conflict, refresh and check the latest version before retrying.

The dashboard currently lists at most 200 accessible notices. Full pagination, preview, scheduling and invitation delivery remain pending. Public Next.js pages still require API integration, so publication or withdrawal is not yet reflected throughout the live website.

## Profile and security

`/profile` saves notification preferences and links authorized staff to their dashboard. Notification delivery is not implemented yet. Google OAuth must be configured and tested with the deployment's callback URL before public use. Application MFA is disabled, so Google account compromise can expose the permissions assigned to that account. Permissions, exact Origin checks, optimistic write versions and audit transactions remain enforced on the server.
