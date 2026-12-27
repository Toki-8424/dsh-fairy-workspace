@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "pkg=dsh-fairy-workspace-1.1.0.tgz"
where dsh >nul 2>nul || (echo Enable the DSH CLI first. & goto fail)
powershell.exe -NoProfile -NonInteractive -Command "if ((Get-FileHash -LiteralPath $env:pkg -Algorithm SHA256 -ErrorAction Stop).Hash -ne '39f99104e9c0845c6990a7f934fbff341e819ca7c48d9f037fd246315a3fec64') {exit 1}" || goto fail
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
