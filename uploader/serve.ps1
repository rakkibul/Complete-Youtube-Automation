# Local file server for the YouTube Studio uploader (studio-helpers.js).
# Serves .mp4 / .png files under -Root (your channel folder) on http://localhost:8766/
# and this folder's yt-meta.json at http://localhost:8766/__meta.json
# Example:
#   powershell -NoProfile -ExecutionPolicy Bypass -File uploader\serve.ps1 -Root "D:\Youtube\MyChannel"
param([string]$Root = (Join-Path $PSScriptRoot '..'))
$root = [IO.Path]::GetFullPath($Root).TrimEnd('\')
$meta = Join-Path $PSScriptRoot 'yt-meta.json'
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://localhost:8766/')
$listener.Start()
Write-Host "Serving $root on http://localhost:8766/  (meta: $meta)"
try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        $res = $ctx.Response
        try {
            $res.Headers.Add('Access-Control-Allow-Origin', '*')
            $res.Headers.Add('Access-Control-Allow-Private-Network', 'true')
            $res.Headers.Add('Access-Control-Allow-Methods', 'GET, OPTIONS')
            $res.Headers.Add('Access-Control-Allow-Headers', '*')
            if ($ctx.Request.HttpMethod -eq 'OPTIONS') { $res.StatusCode = 204; continue }
            $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
            $isMeta = $rel -eq '__meta.json'
            if ($isMeta) { $full = $meta } else { $full = [IO.Path]::GetFullPath((Join-Path $root $rel)) }
            $isPng = $full.ToLower().EndsWith('.png')
            $inRoot = $full.StartsWith($root + [IO.Path]::DirectorySeparatorChar)
            $ok = ($isMeta -or ($inRoot -and ($isPng -or $full.ToLower().EndsWith('.mp4')))) -and (Test-Path -LiteralPath $full -PathType Leaf)
            if (-not $ok -or $ctx.Request.HttpMethod -ne 'GET') { $res.StatusCode = 404; continue }
            $bytes = [IO.File]::ReadAllBytes($full)
            $res.ContentType = $(if ($isMeta) { 'application/json; charset=utf-8' } elseif ($isPng) { 'image/png' } else { 'video/mp4' })
            $res.ContentLength64 = $bytes.Length
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
            Write-Host "$(Get-Date -Format HH:mm:ss) $rel $($bytes.Length)"
        } catch {
            Write-Host "error: $_"
        } finally {
            $res.Close()
        }
    }
} finally {
    $listener.Stop()
}
