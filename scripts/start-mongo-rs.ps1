param(
  [int]$Port = 27018,
  [string]$DataDir = (Join-Path $PSScriptRoot "..\.mongodb-data")
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $DataDir)) {
  New-Item -ItemType Directory -Path $DataDir -Force | Out-Null
}

$logPath = Join-Path $DataDir "mongod.log"
Write-Host "Starting persistent MongoDB replica set (rs0) on port $Port using $DataDir ..."

Start-Process -FilePath "mongod" -ArgumentList @(
  "--replSet", "rs0",
  "--dbpath", "`"$DataDir`"",
  "--port", "$Port",
  "--bind_ip", "127.0.0.1",
  "--logpath", "`"$logPath`""
) -WindowStyle Hidden

Start-Sleep -Seconds 3

$initScript = @"
try {
  const status = rs.status();
  print('Replica set already initialized: ' + status.set);
} catch (e) {
  print('Initializing replica set rs0...');
  rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: '127.0.0.1:$Port' }] });
}
"@

mongosh --port $Port --quiet --eval $initScript
Write-Host "MongoDB replica set rs0 is ready at mongodb://127.0.0.1:$Port/eventify?replicaSet=rs0"
