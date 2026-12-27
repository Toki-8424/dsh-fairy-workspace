@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "pkg=dsh-fairy-workspace-1.3.3.tgz"
where dsh >nul 2>nul || (echo Enable the DSH CLI first. & goto fail)
powershell.exe -NoProfile -NonInteractive -Command "if ((Get-FileHash -LiteralPath $env:pkg -Algorithm SHA256 -ErrorAction Stop).Hash -ne 'a14b265e694e5980331f64ca2e83aa9971caae6beed07541219fc9c6c918515d') {exit 1}" || goto fail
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
