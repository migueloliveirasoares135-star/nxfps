@echo off

rem Alguns builds marcam o People como componente protegido: Remove-AppxPackage falha sempre.
rem Nesse caso nao ha o que remover, e a rodada nao pode marcar falha por isso.
powershell -NoProfile -Command "$alvo = @(Get-AppxPackage '*people*' | Where-Object { -not $_.NonRemovable }); if ($alvo) { $alvo | Remove-AppxPackage } else { Write-Host 'People ausente ou protegido pelo Windows; nada a remover.'; exit 0 }"
