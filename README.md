# Sri Sankara College Website

Next.js website with Payload CMS and SQLite.

## Run on a new device

On Windows, install Git, clone the repository and run the launcher:

```powershell
git clone https://github.com/hkrishnan8540-netizen/sankara_college_website.git
cd sankara_college_website
.\run-website.cmd
```

You can also double-click `run-website.cmd` in the project folder.
The launcher downloads the project Node version, installs dependencies and starts
the website. Run the same command after pulling updates. It reinstalls dependencies
when the lockfile or Node version changes. Stop the website with Ctrl+C before
running the launcher again if dependencies have changed.

On macOS or Linux, install the Node version in `.nvmrc`, then run `npm ci` and
`npm run dev` from the cloned repository.

Open http://localhost:3000. The CMS is at http://localhost:3000/admin.

## Windows installation errors

If `npm ci` reports `EPERM` while unlinking `@libsql/.../index.node`, stop the
website with Ctrl+C in its terminal and close any other dev or production
servers using this project. Windows can keep the native library locked while
the server is running. Then run `npm ci` again.

For `EBADENGINE`, check `node --version`. The Windows launcher uses a local Node
runtime, so no global Node changes are needed. To reinstall manually, run
`powershell -ExecutionPolicy Bypass -File .\setup-windows.ps1`.

On first `npm run dev` or `npm start`, the app imports the bundled images from
`public/` into the local Payload media library and creates the initial CMS content
in SQLite. Existing CMS content is skipped. The first startup prints the generated
admin password in the terminal. You can set `INITIAL_ADMIN_PASSWORD` in `.env`
before first startup to choose it yourself. The first import may take a while.

The explicit `npm run seed` command updates CMS globals and may overwrite edits
in an existing database. Use it only when you intend to reseed.

## Reset an administrator password

From the project directory, run `npm run admin:reset-password` in a terminal.
Enter and confirm the new password when prompted. Input is hidden. To select
another administrator, pass the email with `npm run admin:reset-password -- admin@example.com`.
The command updates the account in the configured database.

## Moving an existing CMS installation

`data/*.db` and `media/` are ignored by Git. Images uploaded in the CMS and edits
made after seeding therefore do not travel with a clone. To move those changes,
copy the `media/` directory and a consistent backup of the SQLite database to the
new installation. Stop the source app before copying the database and its WAL
files, or use SQLite's backup facility. Keep private data and credentials out of
the repository. Set `PAYLOAD_SECRET` securely in `.env` for your deployment.
