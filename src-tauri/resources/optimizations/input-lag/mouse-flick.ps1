Set-ItemProperty -Path 'HKCU:\Control Panel\Mouse' -Name 'MouseHoverTime' -Value '8'
powercfg /SETACVALUEINDEX SCHEME_CURRENT SUB_NONE 898f7e35-505a-40a8-9cd7-813468f6b736 0 2>$null
powercfg /SETDCVALUEINDEX SCHEME_CURRENT SUB_NONE 898f7e35-505a-40a8-9cd7-813468f6b736 0 2>$null
exit 0
