# Driveline Studios: Hiring Page

Single-page application form. Same setup as `dls-rsvp`: a static HTML page, two Vercel serverless functions, and Neon Postgres for storage.

## Structure

```
index.html      the hiring page (edit roles and copy here)
api/apply.js    receives an application and saves it to the database
api/list.js     private page to read and export applications (needs ADMIN_KEY)
package.json    tells Vercel which database library to install
```

## Deploy (one time, about 20 minutes)

1. **GitHub.** Create a new repo named `dls-careers` and upload these files. `index.html` must sit at the top level of the repo, not inside a folder.
2. **Vercel.** Add New > Project > import `dls-careers`. No build settings needed.
3. **Database.** In the project, open the Storage tab and add Neon Postgres. It sets `DATABASE_URL` for you. The table creates itself on the first application.
4. **Admin key.** Settings > Environment Variables > add `ADMIN_KEY` with a long password you make up. Then redeploy (Deployments > the three dots > Redeploy), because new variables only apply on the next deploy.
5. **Domain.** Settings > Domains > add `careers.drivelinestudios.com`, then create the CNAME record Vercel shows you in the DNS for drivelinestudios.com.

## Reading applications

`https://careers.drivelinestudios.com/api/list?key=YOUR_ADMIN_KEY`

Add `&csv=1` to download a spreadsheet.

## Changing or closing a role

Roles are listed in two places and both need to match:

- `index.html`: the `roles` list and the `position` radio buttons
- `api/apply.js`: the `POSITIONS` list at the top
