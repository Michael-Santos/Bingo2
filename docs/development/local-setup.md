# Run the project locally

[Ticket #14](https://github.com/Michael-Santos/Bingo2/issues/14) · [Room checklist](../../specs/001-room-management/quickstart.md)

Each section starts at the repository root in PowerShell 7. Run the sections
independently. The bootstrap serves a heading and an empty Ktor application.
No room routes, migrations or external accounts are needed for these checks.

## Backend

Set JAVA_HOME to a JDK 21 installation. The wrapper downloads Gradle and
checks the distribution checksum. The version catalog declares requested
versions. Gradle checks resolved project dependencies against the committed
lockfiles. Gradle also verifies dependency and plugin files against the
SHA-256 checksums in `backend/gradle/verification-metadata.xml`.
Use ./gradlew on Linux or macOS.

```powershell
Set-Location backend
.\gradlew.bat check installDist koverXmlReport koverHtmlReport
.\gradlew.bat run
```

Ktor listens on 127.0.0.1 port 8080. An unregistered path returns 404.
Open `backend/build/reports/kover/html/index.html` to inspect missed lines.

### Update backend dependencies

For an intentional dependency change, edit the catalog or build script.
Generate candidate lockfiles and checksums from `backend` in PowerShell.
Reserve both write flags for deliberate updates.
When a clean CI runner requests additional metadata, repeat the review in
a disposable checkout with an empty Gradle user home. Add
`--gradle-user-home <empty-directory>` to the generation and verification
commands. A warm cache can skip downloads of POM or Gradle module files.

```powershell
.\gradlew.bat dependencies check installDist koverXmlReport koverHtmlReport --write-locks --write-verification-metadata sha256
git diff -- gradle.lockfile settings-gradle.lockfile gradle/verification-metadata.xml
```

Review direct and transitive changes by configuration in `gradle.lockfile`.
Gradle also generates `settings-gradle.lockfile` for settings such as the
version catalog import.

Treat generated hashes as candidates. Compare new entries with trusted
publisher checksums or a separate download from the expected repository.
For example, plugin marker POMs may differ between the Gradle Plugin Portal
and Maven Central. A Gradle module's `.module` file can map a local JAR name
to a different download URL. Investigate any mismatch before accepting a
change. Never regenerate the checksums just to clear a verification failure.

After review, run the normal build without write flags and commit the
reviewed metadata and lockfiles with the dependency change.

```powershell
.\gradlew.bat --dependency-verification strict check installDist koverXmlReport koverHtmlReport
```

## Frontend

Use Node 26.8.1 and npm 11.19.0. The Angular development server forwards
/api requests and WebSocket upgrades to Ktor. Stop it before running the
browser test if you want Playwright to launch a fresh server.

```powershell
Set-Location frontend
npm ci
npm run check
npm run build
npm run coverage
npx playwright install chromium --only-shell
npm run e2e
npm start
```

Open http://localhost:4200. Vitest writes reports under
`frontend/coverage/bingo2`. CI reports branches separately and checks the
[initial line targets](testing-strategy.md). A zero branch count is N/A.

## Contracts

Use the same Node and npm versions. This package has its own lockfile.
The parsers check the API descriptions and Ajv checks payloads. The negative
tests modify examples in memory and require validation to fail.

```powershell
Set-Location tools/contracts
npm ci
npm run check
npm test
```

## Local PostgreSQL

Install Docker with Compose v2. Target PostgreSQL 17 and compare the major
with `SHOW server_version` on Supabase before deployment. Use an isolated
volume, database and local credentials. Never copy a hosted connection string.
Generate two independent test values once in a fresh checkout. Keep .env
private. The recovery key is reserved for the later session work.

```powershell
if (Test-Path .env) { throw 'Keep the existing .env' }
function New-BingoTestSecret {
    $bytes = [byte[]]::new(32)
    [System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
    [Convert]::ToBase64String($bytes)
}
Get-Content .env.example |
    ForEach-Object {
        if ($_ -match '^(POSTGRES_PASSWORD|HOST_RECOVERY_KEY)=$') {
            $_ + (New-BingoTestSecret)
        } else { $_ }
    } | Set-Content -Encoding utf8NoBOM .env
docker compose up -d --wait postgres
docker compose exec postgres psql -U bingo2_local -d bingo2_local -c 'SHOW server_version'
docker compose down
```

The default host address is 127.0.0.1 port 55432. Change POSTGRES_PORT in
.env if occupied. Compose preserves the named volume across restarts.
The image initializes its password only when the volume is empty.

## Reproducibility exercise

Compare a fresh checkout with your development tree. The wrapper controls
which Gradle runs. The npm lockfiles record resolved transitive packages
and integrity hashes. In a disposable copy, change one exact npm dependency
without regenerating the lockfile. Predict which check will fail and run
`npm ci`. Restore the manifest and repeat. Compare the result with Verify
on the same commit. A successful build demonstrates a working clean install
without promising byte-identical artifacts.
