$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
$sdk = if ($env:ANDROID_HOME) {$env:ANDROID_HOME} else {"$env:USERPROFILE\AppData\Local\Android\Sdk"}
$tools="$sdk\build-tools\36.0.0"
$platform="$sdk\platforms\android-36\android.jar"
function Invoke-BuildStep($tool, [string[]]$parameters) {
    & $tool @parameters
    if($LASTEXITCODE -ne 0){throw "$tool failed with code $LASTEXITCODE"}
}
Invoke-BuildStep npm.cmd @('run','build')
$out="$PSScriptRoot\build"
$stage="$out\$([Guid]::NewGuid())"
New-Item -ItemType Directory -Path "$stage\res\drawable-nodpi","$stage\classes" | Out-Null
Copy-Item "$PSScriptRoot\res\*" "$stage\res" -Recurse
Copy-Item dist\icons\icon-512.png "$stage\res\drawable-nodpi\garden.png"
Copy-Item dist "$stage\assets" -Recurse
Invoke-BuildStep "$tools\aapt2.exe" @('compile','--dir',"$stage\res",'-o',"$stage\res.zip")
Invoke-BuildStep "$tools\aapt2.exe" @('link','-o',"$stage\base.apk",'-I',$platform,'--manifest',"$PSScriptRoot\AndroidManifest.xml","$stage\res.zip")
Invoke-BuildStep javac @('-encoding','UTF-8','-source','8','-target','8','-bootclasspath',$platform,'-d',"$stage\classes","$PSScriptRoot\GardenActivity.java")
Invoke-BuildStep jar @('cf',"$stage\classes.jar",'-C',"$stage\classes",'.')
Invoke-BuildStep "$tools\d8.bat" @('--min-api','26','--lib',$platform,'--output',$stage,"$stage\classes.jar")
Invoke-BuildStep jar @('uf',"$stage\base.apk",'-C',$stage,'classes.dex','-C',$stage,'assets')
Invoke-BuildStep "$tools\zipalign.exe" @('-p','4',"$stage\base.apk","$stage\aligned.apk")
$key="$out\playtest.jks"
if(!(Test-Path $key)){
    Invoke-BuildStep keytool @('-genkeypair','-alias','playtest','-keyalg','RSA','-validity','3650','-keystore',$key,'-storepass','android','-keypass','android','-dname','CN=Gorilla Garden Playtest')
}
$apk="$out\Gorilla-Garden-0.0.17.apk"
Invoke-BuildStep "$tools\apksigner.bat" @('sign','--ks',$key,'--ks-pass','pass:android','--out',$apk,"$stage\aligned.apk")
Invoke-BuildStep "$tools\apksigner.bat" @('verify','--verbose',$apk)
# Verify exact Android paths and bytes, including nested Vite and audio assets.
$archive=[IO.Compression.ZipFile]::OpenRead($apk)
try {
    foreach($file in (Get-ChildItem dist -Recurse -File)){
        $name='assets/'+$file.FullName.Substring((Resolve-Path dist).Path.Length+1).Replace('\','/')
        $entry=$archive.GetEntry($name)
        if(!$entry){throw "Missing $name"}
        $stream=$entry.Open()
        try {
            if((Get-FileHash -InputStream $stream).Hash -ne (Get-FileHash -LiteralPath $file.FullName).Hash){throw "Mismatch $name"}
        } finally {$stream.Dispose()}
    }
} finally {$archive.Dispose()}
Write-Output $apk
