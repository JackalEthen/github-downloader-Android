# Build the Go bridge (core.aar) and the Android APK.
# Usage:  powershell -ExecutionPolicy Bypass -File scripts\build.ps1
#         -SkipBind   reuse an existing core.aar
#         -Install    adb install -r the built APK when adb is on PATH
#         -Release    build and sign the release APK (android/keystore.properties)
param(
    [switch]$SkipBind,
    [switch]$Install,
    [switch]$Release
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# --- Android SDK / NDK ---
if (-not $env:ANDROID_HOME) {
    if (Test-Path 'T:\Android\Sdk') { $env:ANDROID_HOME = 'T:\Android\Sdk' }
}
if (-not $env:ANDROID_HOME -or -not (Test-Path $env:ANDROID_HOME)) {
    throw 'ANDROID_HOME is not set. Point it at an Android SDK that has platform 36 and build-tools.'
}
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
if (-not $env:ANDROID_NDK_HOME) {
    $ndks = Get-ChildItem (Join-Path $env:ANDROID_HOME 'ndk') -Directory -ErrorAction SilentlyContinue | Sort-Object Name
    if (-not $ndks) { throw 'No NDK found under $ANDROID_HOME\ndk (gomobile bind needs one).' }
    $env:ANDROID_NDK_HOME = ($ndks | Select-Object -Last 1).FullName
}

$aar = Join-Path $root 'android\app\libs\core.aar'
New-Item -ItemType Directory -Force -Path (Split-Path $aar) | Out-Null

if (-not $SkipBind) {
    $env:GOTOOLCHAIN = 'go1.27.5'
    $env:GOSUMDB = 'sum.golang.google.cn'
    $env:GO111MODULE = 'on'
    $env:CGO_ENABLED = '1'

    $env:Path = "$(go env GOPATH)\bin;$env:Path"
    if (-not (Get-Command gomobile -ErrorAction SilentlyContinue) -or -not (Get-Command gobind -ErrorAction SilentlyContinue)) {
        Write-Host '[1/4] installing gomobile + gobind...'
        go install golang.org/x/mobile/cmd/gomobile@latest
        go install golang.org/x/mobile/cmd/gobind@latest
        if ($LASTEXITCODE -ne 0) { throw 'go install gomobile/gobind failed' }
        $env:Path = "$(go env GOPATH)\bin;$env:Path"
    }
    $prevEAP = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    go list -m golang.org/x/mobile *> $null
    $hasMobile = $LASTEXITCODE -eq 0
    $ErrorActionPreference = $prevEAP
    if (-not $hasMobile) {
        Write-Host '[1/4] adding golang.org/x/mobile to go.mod...'
        go get -tool golang.org/x/mobile/cmd/gobind@latest
    }

    Write-Host '[2/4] gomobile bind -> android\app\libs\core.aar'
    gomobile bind -target=android/arm64 -javapkg com.githubdownloader.android -o $aar ./mobile
    if ($LASTEXITCODE -ne 0) { throw 'gomobile bind failed' }

    # gomobile decides the final Java package name for the bound Go package.
    # Detect it from classes.jar and align the Java imports if it differs from
    # the expected com.githubdownloader.android.mobile.
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $tmpJar = Join-Path $root '.tools\classes.jar'
    New-Item -ItemType Directory -Force -Path (Split-Path $tmpJar) | Out-Null
    $zip = [IO.Compression.ZipFile]::OpenRead($aar)
    try {
        $entry = $zip.Entries | Where-Object { $_.FullName -eq 'classes.jar' } | Select-Object -First 1
        if ($entry) { [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $tmpJar, $true) }
    } finally { $zip.Dispose() }
    if (Test-Path $tmpJar) {
        $jar = [IO.Compression.ZipFile]::OpenRead($tmpJar)
        try {
            $mobileClass = $jar.Entries | Where-Object { $_.FullName -match '(^|/)Mobile\.class$' } | Select-Object -First 1
            if ($mobileClass) {
                $pkg = ($mobileClass.FullName -replace '\.class$', '') -replace '/', '.'
                $pkg = $pkg -replace '\.Mobile$', ''
                $expected = 'com.githubdownloader.android.mobile'
                Write-Host "      generated Java package: $pkg"
                if ($pkg -ne $expected) {
                    $javaDir = Join-Path $root 'android\app\src\main\java\com\githubdownloader\android'
                    Get-ChildItem $javaDir -Filter *.java | ForEach-Object {
                        $text = [IO.File]::ReadAllText($_.FullName, (New-Object Text.UTF8Encoding($false)))
                        $fixed = $text -replace 'import com\.githubdownloader\.android\.mobile\.', "import $pkg."
                        if ($fixed -ne $text) { [IO.File]::WriteAllText($_.FullName, $fixed, (New-Object Text.UTF8Encoding($false))) }
                    }
                }
            }
        } finally { $jar.Dispose() }
    }
}

# --- Gradle ---
$gradleExe = $null
$gradleCmd = Get-Command gradle -ErrorAction SilentlyContinue
if ($gradleCmd) {
    $gradleExe = $gradleCmd.Source
} else {
    $gradleDir = Join-Path $root '.tools\gradle-8.11.1'
    $gradleBat = Join-Path $gradleDir 'bin\gradle.bat'
    if (-not (Test-Path $gradleBat)) {
        Write-Host '[3/4] downloading Gradle 8.11.1...'
        New-Item -ItemType Directory -Force -Path (Split-Path $gradleDir) | Out-Null
        $gz = Join-Path $root '.tools\gradle-8.11.1-bin.zip'
        Invoke-WebRequest 'https://services.gradle.org/distributions/gradle-8.11.1-bin.zip' -OutFile $gz -UseBasicParsing
        Expand-Archive -LiteralPath $gz -DestinationPath (Split-Path $gradleDir) -Force
        Remove-Item -LiteralPath $gz -Force
    }
    $gradleExe = $gradleBat
}

$localProps = Join-Path $root 'android\local.properties'
if (-not (Test-Path $localProps)) {
    $escapedSdk = $env:ANDROID_HOME -replace '\\', '\\'
    Set-Content -LiteralPath $localProps -Value "sdk.dir=$escapedSdk" -Encoding ascii
}

$task = if ($Release) { 'assembleRelease' } else { 'assembleDebug' }
Write-Host "[4/4] gradle clean $task"
& $gradleExe -p android clean $task --console=plain
if ($LASTEXITCODE -ne 0) { throw 'Gradle build failed' }

$apk = if ($Release) {
    Join-Path $root 'android\app\build\outputs\apk\release\app-release.apk'
} else {
    Join-Path $root 'android\app\build\outputs\apk\debug\app-debug.apk'
}
Write-Host "APK: $apk"

if ($Install) {
    $adb = Get-Command adb -ErrorAction SilentlyContinue
    if (-not $adb) {
        $adbCandidate = Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe'
        if (Test-Path $adbCandidate) { $adb = @{ Source = $adbCandidate } }
    }
    if (-not $adb) { throw 'adb not found; install platform-tools or copy the APK manually.' }
    & $adb.Source install -r $apk
    if ($LASTEXITCODE -ne 0) { throw 'adb install failed' }
}
