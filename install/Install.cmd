@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "pkg=dsh-fairy-workspace-1.3.0.tgz"
where dsh >nul 2>nul || (echo Enable the DSH CLI first. & goto fail)
powershell.exe -NoProfile -NonInteractive -Command "if ((Get-FileHash -LiteralPath $env:pkg -Algorithm SHA256 -ErrorAction Stop).Hash -ne 'e68b5477c161a943654334a11ed6251f583eca24e0275decd80a283fe57a65f4') {exit 1}" || goto fail
call dsh plugin --profile desktop add "./%pkg%" --ignore-scripts
if errorlevel 1 goto fail
echo Installed Fairy. Disable other themes, save work and restart DSH.
popd
pause
exit /b 0
:fail
echo Installation failed. See the README for manual installation.
popd
pause
exit /b 1
