@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "pkg=dsh-fairy-workspace-1.3.4.tgz"
where dsh >nul 2>nul || (echo Enable the DSH CLI first. & goto fail)
powershell.exe -NoProfile -NonInteractive -Command "if ((Get-FileHash -LiteralPath $env:pkg -Algorithm SHA256 -ErrorAction Stop).Hash -ne '88929a3c1e6bcfb10ffbbe9303b044d488eab9004e1fbb9d58e6957fa56a2d5e') {exit 1}" || goto fail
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
