@echo off
chcp 65001 >nul
title Wagon - trafic en direct
echo.
echo === Wagon : installation du relevé du trafic sur ce PC ===
echo.
set "DEST=%LOCALAPPDATA%\WagonTrafic"

rem 1. Python
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY where python >nul 2>nul && set "PY=python"
if not defined PY (
  echo Python absent : installation avec winget...
  winget install -e --id Python.Python.3.12 --accept-source-agreements --accept-package-agreements
  set "PY=py -3"
)
%PY% --version || (echo [ERREUR] Python introuvable. Relance ce fichier apres avoir redemarre. & pause & exit /b 1)
%PY% -m pip install --quiet --upgrade tzdata

rem 2. Fichiers
if not exist "%DEST%" mkdir "%DEST%"
copy /Y "%~dp0trafic_aorus.py" "%DEST%\" >nul
rem dans le depot : outils\voies.py et geo\*.json ; sinon, a cote de ce fichier
for %%f in ("%~dp0..\voies.py" "%~dp0voies.py") do if exist %%f copy /Y %%f "%DEST%\" >nul
for %%f in ("%~dp0..\..\geo\regions.json" "%~dp0regions.json") do if exist %%f copy /Y %%f "%DEST%\" >nul
for %%f in ("%~dp0..\..\geo\lgv.json" "%~dp0lgv.json") do if exist %%f copy /Y %%f "%DEST%\" >nul
for /f "delims=" %%i in ('%PY% -c "import sys,os;print(os.path.join(os.path.dirname(sys.executable),'pythonw.exe'))"') do set "PYW=%%i"
echo Python sans fenetre : %PYW%

rem 3. Lancement automatique a l'ouverture de session (sans fenetre)
> "%DEST%\lancer.vbs" echo CreateObject("WScript.Shell").Run """%PYW%"" ""%DEST%\trafic_aorus.py""", 0, False
copy /Y "%DEST%\lancer.vbs" "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Wagon trafic.vbs" >nul

rem 4. Demarrage maintenant
taskkill /F /FI "WINDOWTITLE eq Wagon trafic*" >nul 2>nul
for /f "tokens=5" %%p in ('netstat -ano ^| findstr "127.0.0.1:8787" ^| findstr LISTENING') do taskkill /F /PID %%p >nul 2>nul
wscript "%DEST%\lancer.vbs"
echo Attente du premier releve (30 s)...
timeout /t 30 /nobreak >nul
curl -s http://127.0.0.1:8787/etat
echo.

rem 5. Publication en https par Tailscale Funnel
set "TS=tailscale"
where tailscale >nul 2>nul || set "TS=%ProgramFiles%\Tailscale\tailscale.exe"
"%TS%" funnel --bg 8787
echo.
"%TS%" funnel status
echo.
echo === Termine. Envoie a Claude l'adresse https://....ts.net affichee juste au-dessus. ===
echo Journal du releve : %DEST%\journal.txt
pause
