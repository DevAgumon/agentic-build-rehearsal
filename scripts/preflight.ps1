$ErrorActionPreference = "Stop"

$checks = [System.Collections.Generic.List[object]]::new()

function Add-Check {
    param(
        [string]$Name,
        [bool]$Passed,
        [string]$Detail
    )

    $checks.Add([PSCustomObject]@{
        Check  = $Name
        Status = if ($Passed) { "PASS" } else { "FAIL" }
        Detail = $Detail
    })
}

foreach ($commandName in @("node", "npm", "git", "gh")) {
    $command = Get-Command $commandName -ErrorAction SilentlyContinue
    Add-Check -Name "Command: $commandName" -Passed ($null -ne $command) -Detail $(
        if ($command) { $command.Source } else { "Not found on PATH" }
    )
}

if (Get-Command node -ErrorAction SilentlyContinue) {
    Add-Check -Name "Node version" -Passed $true -Detail ((node --version) -join " ")
}

if (Get-Command npm -ErrorAction SilentlyContinue) {
    Add-Check -Name "npm version" -Passed $true -Detail ((npm --version) -join " ")
}

if (Get-Command git -ErrorAction SilentlyContinue) {
    $insideGitRepo = (git rev-parse --is-inside-work-tree 2>$null) -eq "true"
    Add-Check -Name "Git worktree" -Passed $insideGitRepo -Detail $(
        if ($insideGitRepo) { (git rev-parse --show-toplevel) } else { "Run git init -b main in the timed-work folder" }
    )

    $gitName = git config --get user.name
    $gitEmail = git config --get user.email
    Add-Check -Name "Git identity" -Passed ([bool]$gitName -and [bool]$gitEmail) -Detail "$gitName <$gitEmail>"
    $usesNoReply = $gitEmail -match "@users\.noreply\.github\.com$"
    Add-Check -Name "Public commit privacy" -Passed $usesNoReply -Detail $(
        if ($usesNoReply) { $gitEmail } else { "Set a repository-local GitHub noreply email before a public commit" }
    )
}

if (Get-Command gh -ErrorAction SilentlyContinue) {
    try {
        $githubLogin = gh api user --jq .login 2>$null
        Add-Check -Name "GitHub auth" -Passed ([bool]$githubLogin) -Detail "API login: $githubLogin"
    }
    catch {
        Add-Check -Name "GitHub auth" -Passed $false -Detail $_.Exception.Message
    }
}

$curl = Get-Command curl.exe -ErrorAction SilentlyContinue
if ($curl) {
    $httpCode = & curl.exe --location --silent --show-error --max-time 10 --output NUL --write-out "%{http_code}" "https://github.com" 2>$null
    $networkPassed = ($LASTEXITCODE -eq 0) -and ($httpCode -match "^[234]")
    Add-Check -Name "Network" -Passed $networkPassed -Detail "github.com HTTP $httpCode"
}
else {
    $networkPassed = Test-NetConnection -ComputerName "github.com" -Port 443 -InformationLevel Quiet
    Add-Check -Name "Network" -Passed $networkPassed -Detail "github.com TCP 443"
}

$pathHasNonAscii = (Get-Location).Path -match "[^\x00-\x7F]"
Add-Check -Name "Short ASCII work path" -Passed (-not $pathHasNonAscii) -Detail $(
    if ($pathHasNonAscii) { "Use a short non-OneDrive path for the timed run, e.g. C:\assessment\work" }
    else { (Get-Location).Path }
)

$checks | Format-Table -AutoSize

if ($checks.Status -contains "FAIL") {
    exit 1
}
