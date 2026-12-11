# GitHub Submission Checklist

This ZIP-extracted project had no `.git` history. The release copy begins a new Git history; it cannot restore commits that were not present in the archive.

## 1. Run and check the release copy

Use the sanitized `.github-release` directory. Its demo `data/db.json` contains products only; customer, order, settlement, and audit collections are empty.

```sh
npm install
npm test
npm start
```

Open `http://localhost:3000`. `npm test` runs the in-memory `node:test` suites. Do not copy real customer records into the public sample database.

## 2. Create the public GitHub repository

Create a repository named `ShopLedger` under the intended GitHub account and choose **Public**. Do not have GitHub generate a README or license; this release already contains its project files.

## 3. Push the prepared commit history

From the release directory, add the new GitHub remote and push the main branch:

```sh
git remote add origin https://github.com/<OWNER>/ShopLedger.git
git branch -M main
git push -u origin main
```

Replace `<OWNER>` with the GitHub account or organization that should own the public repository.

## 4. Check the submission

Confirm the GitHub page shows `AGENTS.md`, `README.md`, the tests, architecture diagrams, and `docs/evidence-pack.md`. Run the tests locally after cloning. This release is runnable locally; it has not been deployed to a public hosting service, so there is no live URL yet.
