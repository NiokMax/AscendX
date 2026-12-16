$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression.FileSystem

$RootDir = Split-Path -Parent $PSScriptRoot
$DefaultInstallDir = Join-Path $env:LOCALAPPDATA 'AscendX\Client'

[System.Windows.Forms.Application]::EnableVisualStyles()

$Form = New-Object System.Windows.Forms.Form
$Form.Text = 'AscendX Client Setup'
$Form.ClientSize = New-Object System.Drawing.Size(500, 368)
$Form.StartPosition = 'CenterScreen'
$Form.FormBorderStyle = 'FixedDialog'
$Form.MaximizeBox = $false
$Form.MinimizeBox = $true
$Form.BackColor = [System.Drawing.SystemColors]::Control
$Form.ForeColor = [System.Drawing.SystemColors]::ControlText
$Form.Font = New-Object System.Drawing.Font('Segoe UI', 9)

# Shared Footer
$FooterLine = New-Object System.Windows.Forms.Label
$FooterLine.BorderStyle = 'Fixed3D'
$FooterLine.Location = New-Object System.Drawing.Point(0, 318)
$FooterLine.Size = New-Object System.Drawing.Size(500, 2)
$Form.Controls.Add($FooterLine)

$BtnPrimary = New-Object System.Windows.Forms.Button
$BtnPrimary.Text = 'Install'
$BtnPrimary.FlatStyle = 'Standard'
$BtnPrimary.Location = New-Object System.Drawing.Point(314, 330)
$BtnPrimary.Size = New-Object System.Drawing.Size(82, 25)
$Form.Controls.Add($BtnPrimary)

$BtnCancel = New-Object System.Windows.Forms.Button
$BtnCancel.Text = 'Cancel'
$BtnCancel.FlatStyle = 'Standard'
$BtnCancel.Location = New-Object System.Drawing.Point(404, 330)
$BtnCancel.Size = New-Object System.Drawing.Size(82, 25)
$Form.Controls.Add($BtnCancel)

$Form.AcceptButton = $BtnPrimary
$Form.CancelButton = $BtnCancel

# Top Classic White Header (used by Step 1 and Step 2)
$HeaderPanel = New-Object System.Windows.Forms.Panel
$HeaderPanel.Location = New-Object System.Drawing.Point(0, 0)
$HeaderPanel.Size = New-Object System.Drawing.Size(500, 58)
$HeaderPanel.BackColor = [System.Drawing.SystemColors]::Window
$Form.Controls.Add($HeaderPanel)

$HdrTitle = New-Object System.Windows.Forms.Label
$HdrTitle.UseMnemonic = $false
$HdrTitle.Text = 'Choose Install Location'
$HdrTitle.Location = New-Object System.Drawing.Point(18, 10)
$HdrTitle.Size = New-Object System.Drawing.Size(420, 20)
$HdrTitle.Font = New-Object System.Drawing.Font('Segoe UI', 9.5, [System.Drawing.FontStyle]::Bold)
$HdrTitle.ForeColor = [System.Drawing.SystemColors]::WindowText
$HeaderPanel.Controls.Add($HdrTitle)

$HdrSub = New-Object System.Windows.Forms.Label
$HdrSub.UseMnemonic = $false
$HdrSub.Text = 'Choose the folder in which to install AscendX Client.'
$HdrSub.Location = New-Object System.Drawing.Point(28, 31)
$HdrSub.Size = New-Object System.Drawing.Size(440, 18)
$HdrSub.ForeColor = [System.Drawing.SystemColors]::ControlText
$HeaderPanel.Controls.Add($HdrSub)

$HeaderLine = New-Object System.Windows.Forms.Label
$HeaderLine.BorderStyle = 'Fixed3D'
$HeaderLine.Location = New-Object System.Drawing.Point(0, 58)
$HeaderLine.Size = New-Object System.Drawing.Size(500, 2)
$Form.Controls.Add($HeaderLine)

# =========================================================================
# PAGE 1: Choose Install Location
# =========================================================================
$Page1 = New-Object System.Windows.Forms.Panel
$Page1.Location = New-Object System.Drawing.Point(0, 60)
$Page1.Size = New-Object System.Drawing.Size(500, 258)
$Form.Controls.Add($Page1)

$LblIntro = New-Object System.Windows.Forms.Label
$LblIntro.UseMnemonic = $false
$LblIntro.Text = 'Setup will install AscendX Client in the following folder. To install in a different folder, click Browse and select another folder. Click Install to start the installation.'
$LblIntro.Location = New-Object System.Drawing.Point(20, 16)
$LblIntro.Size = New-Object System.Drawing.Size(460, 44)
$Page1.Controls.Add($LblIntro)

$GrpDest = New-Object System.Windows.Forms.GroupBox
$GrpDest.Text = 'Destination Folder'
$GrpDest.Location = New-Object System.Drawing.Point(20, 74)
$GrpDest.Size = New-Object System.Drawing.Size(460, 66)
$Page1.Controls.Add($GrpDest)

$TxtDest = New-Object System.Windows.Forms.TextBox
$TxtDest.Text = $DefaultInstallDir
$TxtDest.Location = New-Object System.Drawing.Point(14, 27)
$TxtDest.Size = New-Object System.Drawing.Size(344, 23)
$GrpDest.Controls.Add($TxtDest)

$BtnBrowse = New-Object System.Windows.Forms.Button
$BtnBrowse.Text = 'Browse...'
$BtnBrowse.FlatStyle = 'Standard'
$BtnBrowse.Location = New-Object System.Drawing.Point(366, 26)
$BtnBrowse.Size = New-Object System.Drawing.Size(80, 24)
$GrpDest.Controls.Add($BtnBrowse)

$LblSpaceReq = New-Object System.Windows.Forms.Label
$LblSpaceReq.UseMnemonic = $false
$LblSpaceReq.Text = 'Space required: 48.0 MB'
$LblSpaceReq.Location = New-Object System.Drawing.Point(20, 198)
$LblSpaceReq.Size = New-Object System.Drawing.Size(300, 18)
$Page1.Controls.Add($LblSpaceReq)

$LblSpaceAvail = New-Object System.Windows.Forms.Label
$LblSpaceAvail.UseMnemonic = $false
$LblSpaceAvail.Text = 'Space available: Checking...'
$LblSpaceAvail.Location = New-Object System.Drawing.Point(20, 218)
$LblSpaceAvail.Size = New-Object System.Drawing.Size(300, 18)
$Page1.Controls.Add($LblSpaceAvail)

function Update-AvailableSpace {
    try {
        $p = $TxtDest.Text.Trim()
        if ($p.Length -ge 2 -and $p[1] -eq ':') {
            $drv = New-Object System.IO.DriveInfo($p.Substring(0, 2))
            $gb = [Math]::Round($drv.AvailableFreeSpace / 1GB, 1)
            $LblSpaceAvail.Text = "Space available: $gb GB"
            return
        }
    } catch { }
    $LblSpaceAvail.Text = 'Space available: Ready'
}
Update-AvailableSpace
$TxtDest.Add_TextChanged({ Update-AvailableSpace })

$BtnBrowse.Add_Click({
    $dlg = New-Object System.Windows.Forms.FolderBrowserDialog
    $dlg.Description = 'Select where to install AscendX Client'
    $dlg.SelectedPath = $TxtDest.Text
    if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
        $TxtDest.Text = $dlg.SelectedPath
        Update-AvailableSpace
    }
})

# =========================================================================
# PAGE 2: Installing (non-blocking progress + instant Show details)
# =========================================================================
$Page2 = New-Object System.Windows.Forms.Panel
$Page2.Location = New-Object System.Drawing.Point(0, 60)
$Page2.Size = New-Object System.Drawing.Size(500, 258)
$Page2.Visible = $false
$Form.Controls.Add($Page2)

$LblStep2Status = New-Object System.Windows.Forms.Label
$LblStep2Status.UseMnemonic = $false
$LblStep2Status.Text = 'Preparing installation...'
$LblStep2Status.Location = New-Object System.Drawing.Point(20, 18)
$LblStep2Status.Size = New-Object System.Drawing.Size(460, 18)
$Page2.Controls.Add($LblStep2Status)

$ProgressBar = New-Object System.Windows.Forms.ProgressBar
$ProgressBar.Location = New-Object System.Drawing.Point(20, 42)
$ProgressBar.Size = New-Object System.Drawing.Size(460, 20)
$ProgressBar.Minimum = 0
$ProgressBar.Maximum = 100
$Page2.Controls.Add($ProgressBar)

$BtnDetails = New-Object System.Windows.Forms.Button
$BtnDetails.Text = 'Show details'
$BtnDetails.FlatStyle = 'Standard'
$BtnDetails.Location = New-Object System.Drawing.Point(20, 72)
$BtnDetails.Size = New-Object System.Drawing.Size(92, 23)
$Page2.Controls.Add($BtnDetails)

$LogBox = New-Object System.Windows.Forms.TextBox
$LogBox.Multiline = $true
$LogBox.ScrollBars = 'Vertical'
$LogBox.ReadOnly = $true
$LogBox.Visible = $false
$LogBox.Location = New-Object System.Drawing.Point(20, 102)
$LogBox.Size = New-Object System.Drawing.Size(460, 140)
$LogBox.BackColor = [System.Drawing.SystemColors]::Window
$LogBox.ForeColor = [System.Drawing.SystemColors]::WindowText
$Page2.Controls.Add($LogBox)

$BtnDetails.Add_Click({
    $LogBox.Visible = -not $LogBox.Visible
    $BtnDetails.Text = if ($LogBox.Visible) { 'Hide details' } else { 'Show details' }
})

# =========================================================================
# PAGE 3: Finish Screen (Completing AscendX Client Setup)
# =========================================================================
$Page3 = New-Object System.Windows.Forms.Panel
$Page3.Location = New-Object System.Drawing.Point(0, 0)
$Page3.Size = New-Object System.Drawing.Size(500, 318)
$Page3.BackColor = [System.Drawing.SystemColors]::Window
$Page3.Visible = $false
$Form.Controls.Add($Page3)

$SideArt = New-Object System.Windows.Forms.Panel
$SideArt.Location = New-Object System.Drawing.Point(0, 0)
$SideArt.Size = New-Object System.Drawing.Size(164, 318)
$SideArt.BackColor = [System.Drawing.Color]::FromArgb(20, 22, 32)
$Page3.Controls.Add($SideArt)

$SideArt.Add_Paint({
    param($sender, $e)
    $g = $e.Graphics
    $brushBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(244, 114, 182))
    $g.FillRectangle($brushBg, 28, 36, 42, 42)
    $fontMark = New-Object System.Drawing.Font('Segoe UI', 14, [System.Drawing.FontStyle]::Bold)
    $brushDark = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(18, 16, 26))
    $g.DrawString('AX', $fontMark, $brushDark, 35, 45)
    $fontTitle = New-Object System.Drawing.Font('Segoe UI', 12, [System.Drawing.FontStyle]::Bold)
    $brushWhite = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $g.DrawString('ASCENDX', $fontTitle, $brushWhite, 26, 94)
    $fontSub = New-Object System.Drawing.Font('Segoe UI', 8.5)
    $brushMuted = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(170, 178, 198))
    $g.DrawString("Minecraft Client v1.0`r`nVulkan 1.3 + Creator Mode", $fontSub, $brushMuted, 26, 120)
    $brushBg.Dispose(); $fontMark.Dispose(); $brushDark.Dispose()
    $fontTitle.Dispose(); $brushWhite.Dispose(); $fontSub.Dispose(); $brushMuted.Dispose()
})

$LblFinishTitle = New-Object System.Windows.Forms.Label
$LblFinishTitle.UseMnemonic = $false
$LblFinishTitle.Text = 'Completing AscendX Client Setup'
$LblFinishTitle.Location = New-Object System.Drawing.Point(184, 24)
$LblFinishTitle.Size = New-Object System.Drawing.Size(296, 44)
$LblFinishTitle.Font = New-Object System.Drawing.Font('Segoe UI', 13, [System.Drawing.FontStyle]::Bold)
$Page3.Controls.Add($LblFinishTitle)

$LblFinishBody = New-Object System.Windows.Forms.Label
$LblFinishBody.UseMnemonic = $false
$LblFinishBody.Text = "AscendX Client has been installed on your computer.`r`n`r`nClick Finish to close Setup."
$LblFinishBody.Location = New-Object System.Drawing.Point(184, 78)
$LblFinishBody.Size = New-Object System.Drawing.Size(296, 68)
$Page3.Controls.Add($LblFinishBody)

$ChkRunAfter = New-Object System.Windows.Forms.CheckBox
$ChkRunAfter.UseMnemonic = $false
$ChkRunAfter.Text = 'Run AscendX Client'
$ChkRunAfter.Checked = $true
$ChkRunAfter.Location = New-Object System.Drawing.Point(184, 158)
$ChkRunAfter.Size = New-Object System.Drawing.Size(260, 22)
$Page3.Controls.Add($ChkRunAfter)

$ChkDesktopShortcut = New-Object System.Windows.Forms.CheckBox
$ChkDesktopShortcut.UseMnemonic = $false
$ChkDesktopShortcut.Text = 'Create desktop shortcut'
$ChkDesktopShortcut.Checked = $true
$ChkDesktopShortcut.Location = New-Object System.Drawing.Point(184, 186)
$ChkDesktopShortcut.Size = New-Object System.Drawing.Size(260, 22)
$Page3.Controls.Add($ChkDesktopShortcut)

$script:WizardStep = 1
$script:InstalledExe = $null
$script:InstalledDir = $null
$script:AbortRequested = $false

function Set-Progress([string]$Status, [int]$Pct, [string]$Detail = '') {
    $LblStep2Status.Text = $Status
    $ProgressBar.Value = [Math]::Min(100, [Math]::Max(0, $Pct))
    if ($Detail) {
        $LogBox.AppendText("$Detail`r`n")
    } elseif ($Status) {
        $LogBox.AppendText("$Status`r`n")
    }
    [System.Windows.Forms.Application]::DoEvents()
}

function Invoke-SilentProcess([string]$ExePath, [string]$ArgString, [string]$WorkDir) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $ExePath
    $psi.Arguments = $ArgString
    $psi.WorkingDirectory = $WorkDir
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.WindowStyle = [System.Diagnostics.ProcessWindowStyle]::Hidden
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true

    $proc = New-Object System.Diagnostics.Process
    $proc.StartInfo = $psi
    [void]$proc.Start()
    $outTask = $proc.StandardOutput.ReadToEndAsync()
    $errTask = $proc.StandardError.ReadToEndAsync()

    while (-not $proc.HasExited) {
        [System.Windows.Forms.Application]::DoEvents()
        Start-Sleep -Milliseconds 40
        if ($script:AbortRequested) {
            try { $proc.Kill() } catch { }
            throw 'Installation cancelled by user.'
        }
    }
    $proc.WaitForExit()
    return @{
        Code   = $proc.ExitCode
        StdOut = $outTask.Result
        StdErr = $errTask.Result
    }
}

function Download-FileNonBlocking([string]$Url, [string]$DestPath, [int]$StartPct, [int]$EndPct, [string]$LabelPrefix) {
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12
    $wc = New-Object System.Net.WebClient
    $wc.Headers.Add('User-Agent', 'AscendX-Setup/1.0')

    $state = [hashtable]::Synchronized(@{
        Received = [int64]0
        Total    = [int64]0
    })

    $wc.add_DownloadProgressChanged({
        param($s, $ev)
        $state.Received = $ev.BytesReceived
        $state.Total = $ev.TotalBytesToReceive
    })

    $dlTask = $wc.DownloadFileTaskAsync([Uri]$Url, $DestPath)
    while (-not $dlTask.IsCompleted) {
        if ($script:AbortRequested) {
            try { $wc.CancelAsync() } catch { }
            $wc.Dispose()
            throw 'Installation cancelled by user.'
        }
        $recMb = [Math]::Round($state.Received / 1MB, 1)
        if ($state.Total -gt 0) {
            $totMb = [Math]::Round($state.Total / 1MB, 1)
            $frac = [double]$state.Received / [double]$state.Total
            $pct = [int]($StartPct + ($EndPct - $StartPct) * $frac)
            $ProgressBar.Value = [Math]::Min(100, [Math]::Max(0, $pct))
            $LblStep2Status.Text = "$LabelPrefix ($recMb / $totMb MB)"
        } elseif ($recMb -gt 0) {
            $LblStep2Status.Text = "$LabelPrefix ($recMb MB)..."
        }
        [System.Windows.Forms.Application]::DoEvents()
        Start-Sleep -Milliseconds 40
    }
    $wc.Dispose()
    if ($dlTask.IsFaulted) {
        if ($dlTask.Exception -and $dlTask.Exception.InnerException) {
            throw $dlTask.Exception.InnerException
        }
        throw 'Download failed.'
    }
}

function Extract-ZipNonBlocking([string]$ZipPath, [string]$DestDir) {
    if (Test-Path $DestDir) { Remove-Item $DestDir -Recurse -Force }
    $extractTask = [System.Threading.Tasks.Task]::Run([Action]{
        [System.IO.Compression.ZipFile]::ExtractToDirectory($ZipPath, $DestDir)
    })
    while (-not $extractTask.IsCompleted) {
        if ($script:AbortRequested) { throw 'Installation cancelled by user.' }
        [System.Windows.Forms.Application]::DoEvents()
        Start-Sleep -Milliseconds 40
    }
    if ($extractTask.IsFaulted) {
        if ($extractTask.Exception -and $extractTask.Exception.InnerException) {
            throw $extractTask.Exception.InnerException
        }
        throw 'Extraction failed.'
    }
}

function Find-ExistingJava([string]$GameDir) {
    foreach ($ver in @('25', '21')) {
        $localJ = Join-Path $GameDir "runtime\java-$ver\bin\java.exe"
        if (Test-Path $localJ) { return $localJ }
    }
    $roots = @(
        (Join-Path $env:ProgramFiles 'Eclipse Adoptium'),
        (Join-Path $env:ProgramFiles 'Java'),
        (Join-Path $env:ProgramFiles 'Microsoft'),
        (Join-Path $env:ProgramFiles 'Zulu')
    )
    foreach ($r in $roots) {
        if (Test-Path $r) {
            $hit = Get-ChildItem -Path $r -Filter 'java.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
            if ($hit) { return $hit.FullName }
        }
    }
    $cmd = Get-Command java.exe -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    return $null
}

function Run-InstallStep {
    $script:WizardStep = 2
    $script:AbortRequested = $false
    $Page1.Visible = $false
    $Page2.Visible = $true
    $HdrTitle.Text = 'Installing'
    $HdrSub.Text = 'Please wait while AscendX Client is being installed.'
    $BtnPrimary.Enabled = $false
    $BtnCancel.Enabled = $true
    [System.Windows.Forms.Application]::DoEvents()

    try {
        $InstallDir = $TxtDest.Text.Trim()
        if ([string]::IsNullOrWhiteSpace($InstallDir)) {
            throw 'Destination folder cannot be empty.'
        }

        Set-Progress 'Creating application folders...' 12 "Install folder: $InstallDir"
        New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null

        # Place game-data inside chosen InstallDir when writable so drive selection is honored
        $GameDir = Join-Path $InstallDir 'game-data'
        try {
            New-Item -ItemType Directory -Path $GameDir -Force | Out-Null
            $probe = Join-Path $GameDir '.write-test'
            [System.IO.File]::WriteAllText($probe, 'ok')
            Remove-Item $probe -Force -ErrorAction SilentlyContinue
        } catch {
            $GameDir = Join-Path $env:APPDATA '.ascendx-minecraft'
            New-Item -ItemType Directory -Path $GameDir -Force | Out-Null
        }
        New-Item -ItemType Directory -Path (Join-Path $GameDir 'mods') -Force | Out-Null
        New-Item -ItemType Directory -Path (Join-Path $GameDir 'instances') -Force | Out-Null

        $ExeDest = Join-Path $InstallDir 'ascendx-client.exe'
        $BundledExe = Join-Path $RootDir 'ascendx-client.exe'

        if (Test-Path $BundledExe) {
            Set-Progress 'Copying AscendX Client files...' 55
            Copy-Item -Path $BundledExe -Destination $ExeDest -Force
        } else {
            Set-Progress 'Building AscendX Client desktop application...' 28
            $CsCandidate1 = Join-Path $PSScriptRoot 'AscendXClient.cs'
            $CsCandidate2 = Join-Path $RootDir 'client-win\AscendXClient.cs'
            $CsPath = if (Test-Path $CsCandidate1) { $CsCandidate1 } else { $CsCandidate2 }
            if (-not (Test-Path $CsPath)) {
                throw "Missing launcher payload file (AscendXClient.cs)."
            }
            $Csc64 = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
            $Csc32 = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
            $CscPath = if (Test-Path $Csc64) { $Csc64 } elseif (Test-Path $Csc32) { $Csc32 } else { $null }
            if (-not $CscPath) {
                throw '.NET Framework 4.x compiler (csc.exe) was not found.'
            }
            $CscArgs = "/nologo /target:winexe /optimize+ /out:`"$ExeDest`" /r:System.dll /r:System.Core.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.Web.Extensions.dll `"$CsPath`""
            $res = Invoke-SilentProcess $CscPath $CscArgs $RootDir
            if ($res.Code -ne 0 -or -not (Test-Path $ExeDest)) {
                $detail = ($res.StdOut + "`n" + $res.StdErr).Trim()
                throw "Build failed (exit $($res.Code)): $detail"
            }
            Set-Progress 'Compiled AscendX Client desktop application.' 52 "Output binary: $ExeDest"
        }

        # Check / non-blocking download of Eclipse Temurin Java 25 (runs latest Minecraft 26.4)
        $JavaExe = Find-ExistingJava $GameDir
        if ($JavaExe) {
            Set-Progress 'Java runtime detected.' 82 "Java path: $JavaExe"
        } else {
            Set-Progress 'Downloading Java 25 Runtime...' 56 'Fetching Eclipse Temurin Java 25 Runtime (non-blocking)...'
            try {
                $JreZip = Join-Path $env:TEMP 'ascendx-temurin-25.zip'
                $JreUrl = 'https://api.adoptium.net/v3/binary/latest/25/ga/windows/x64/jre/hotspot/normal/eclipse'
                Download-FileNonBlocking $JreUrl $JreZip 56 80 'Downloading Java 25 Runtime...'

                Set-Progress 'Extracting Java 25 Runtime...' 82 'Extracting runtime files...'
                $ExtractTmp = Join-Path $env:TEMP 'ascendx-jre-extract'
                Extract-ZipNonBlocking $JreZip $ExtractTmp
                Remove-Item $JreZip -Force -ErrorAction SilentlyContinue

                $TopDir = Get-ChildItem -Path $ExtractTmp -Directory | Select-Object -First 1
                $RuntimeTarget = Join-Path $GameDir 'runtime\java-25'
                New-Item -ItemType Directory -Path (Split-Path -Parent $RuntimeTarget) -Force | Out-Null
                if (Test-Path $RuntimeTarget) { Remove-Item $RuntimeTarget -Recurse -Force }
                Move-Item -Path $TopDir.FullName -Destination $RuntimeTarget -Force
                Remove-Item $ExtractTmp -Recurse -Force -ErrorAction SilentlyContinue

                $LocalJ = Join-Path $RuntimeTarget 'bin\java.exe'
                if (Test-Path $LocalJ) {
                    $JavaExe = $LocalJ
                    Set-Progress 'Java 25 Runtime installed.' 86 "Installed Java 25: $JavaExe"
                }
            } catch {
                if ($script:AbortRequested) { throw }
                Set-Progress 'Java runtime will download on first launch.' 86 "Note: $($_.Exception.Message)"
            }
        }

        Set-Progress 'Writing launcher configuration...' 90
        $PathsObj = @{
            launcher_dir  = $InstallDir
            game_data_dir = $GameDir
            java_path     = $JavaExe
        } | ConvertTo-Json -Depth 4
        Set-Content -Path (Join-Path $InstallDir 'install-paths.json') -Value $PathsObj -Encoding UTF8
        $AppDataDir = Join-Path $env:LOCALAPPDATA 'AscendXClient\data'
        New-Item -ItemType Directory -Path $AppDataDir -Force | Out-Null
        Set-Content -Path (Join-Path $AppDataDir 'install-paths.json') -Value $PathsObj -Encoding UTF8

        $DlProfile = Join-Path ([Environment]::GetFolderPath('UserProfile')) 'Downloads\ascendx-profile.json'
        $LocalProfile = Join-Path $RootDir 'ascendx-profile.json'
        $SrcProfile = if (Test-Path $LocalProfile) { $LocalProfile } elseif (Test-Path $DlProfile) { $DlProfile } else { $null }
        if ($SrcProfile) {
            Copy-Item -Path $SrcProfile -Destination (Join-Path $AppDataDir 'ascendx-profile.json') -Force
        }

        Set-Progress 'Creating Start Menu entry & uninstaller...' 95
        $Wsh = New-Object -ComObject WScript.Shell
        $StartFolder = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\AscendX'
        New-Item -ItemType Directory -Path $StartFolder -Force | Out-Null
        $StartLnk = $Wsh.CreateShortcut((Join-Path $StartFolder 'AscendX Client.lnk'))
        $StartLnk.TargetPath = $ExeDest
        $StartLnk.WorkingDirectory = $InstallDir
        $StartLnk.Save()

        $UninstallPs1 = Join-Path $InstallDir 'Uninstall-AscendX.ps1'
        @"
`$DesktopLnk = Join-Path ([Environment]::GetFolderPath('Desktop')) 'AscendX Client.lnk'
`$StartDir = Join-Path `$env:APPDATA 'Microsoft\Windows\Start Menu\Programs\AscendX'
Remove-Item `$DesktopLnk -Force -ErrorAction SilentlyContinue
Remove-Item `$StartDir -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\AscendXClient' -Force -ErrorAction SilentlyContinue
Remove-Item '$InstallDir' -Recurse -Force -ErrorAction SilentlyContinue
"@ | Set-Content -Path $UninstallPs1 -Encoding UTF8

        $RegKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\AscendXClient'
        New-Item -Path $RegKey -Force | Out-Null
        Set-ItemProperty -Path $RegKey -Name 'DisplayName' -Value 'AscendX Client'
        Set-ItemProperty -Path $RegKey -Name 'DisplayVersion' -Value '1.0.0'
        Set-ItemProperty -Path $RegKey -Name 'Publisher' -Value 'AscendX Studio'
        Set-ItemProperty -Path $RegKey -Name 'InstallLocation' -Value $InstallDir
        Set-ItemProperty -Path $RegKey -Name 'UninstallString' -Value "powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -File `"$UninstallPs1`""

        Set-Progress 'Installation complete.' 100
        $script:InstalledExe = $ExeDest
        $script:InstalledDir = $InstallDir

        # Transition automatically to Step 3: Finish
        $script:WizardStep = 3
        $HeaderPanel.Visible = $false
        $HeaderLine.Visible = $false
        $Page2.Visible = $false
        $Page3.Visible = $true
        $BtnPrimary.Text = 'Finish'
        $BtnPrimary.Enabled = $true
        $BtnCancel.Enabled = $false
    } catch {
        Set-Progress "Error: $($_.Exception.Message)" 0
        $LogBox.Visible = $true
        $BtnDetails.Text = 'Hide details'
        $BtnCancel.Enabled = $true
        if (-not $script:AbortRequested) {
            [System.Windows.Forms.MessageBox]::Show("Setup failed:`n$($_.Exception.Message)", 'AscendX Client Setup', 'OK', 'Error') | Out-Null
        }
    }
}

$BtnPrimary.Add_Click({
    if ($script:WizardStep -eq 1) {
        Run-InstallStep
    } elseif ($script:WizardStep -eq 3) {
        if ($ChkDesktopShortcut.Checked -and $script:InstalledExe) {
            try {
                $Wsh = New-Object -ComObject WScript.Shell
                $DesktopLnk = $Wsh.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'AscendX Client.lnk'))
                $DesktopLnk.TargetPath = $script:InstalledExe
                $DesktopLnk.WorkingDirectory = $script:InstalledDir
                $DesktopLnk.Description = 'AscendX Minecraft Java Edition Launcher'
                $DesktopLnk.Save()
            } catch { }
        }
        if ($ChkRunAfter.Checked -and $script:InstalledExe -and (Test-Path $script:InstalledExe)) {
            Start-Process -FilePath $script:InstalledExe -WorkingDirectory $script:InstalledDir
        }
        $Form.Close()
    }
})

$BtnCancel.Add_Click({
    if ($script:WizardStep -eq 2) {
        $script:AbortRequested = $true
    }
    $Form.Close()
})

[void]$Form.ShowDialog()
