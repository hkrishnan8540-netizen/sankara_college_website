# Sri Sankara College Website

Next.js website with Payload CMS and SQLite.

## Run on a new device

Install Node.js 22.24.0 and Git, then run:

```powershell
git clone https://github.com/hkrishnan8540-netizen/sankara_college_website.git
cd sankara_college_website
npm ci
npm run dev
```

Open http://localhost:3000. The CMS is at http://localhost:3000/admin.

## Windows installation errors

If `npm ci` reports `EPERM` while unlinking `@libsql/.../index.node`, stop the
website with Ctrl+C in its terminal and close any other dev or production
servers using this project. Windows can keep the native library locked while
the server is running. Then run `npm ci` again.

For `EBADENGINE`, check `node --version`. On Windows you can install the
project's portable Node runtime and dependencies with `powershell -ExecutionPolicy Bypass -File .\setup-windows.ps1`.
Then run `powershell -ExecutionPolicy Bypass -File .\start-windows.ps1` to start
the development server using that runtime. No global Node changes are needed.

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
