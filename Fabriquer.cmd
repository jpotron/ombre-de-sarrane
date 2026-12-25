@echo off
rem Fabrique Ombre-de-Sarrane.apk. Suivi dans fabrication-journal.txt.
setlocal
set "J=%~dp0fabrication-journal.txt"
echo ETAPE fabrication > "%J%"
set "B=%ProgramFiles%\Git\bin\bash.exe"
if not exist "%B%" set "B=%LOCALAPPDATA%\Programs\Git\bin\bash.exe"
if not exist "%B%" goto erreur
cd /d "%~dp0" || goto erreur
"%B%" -l -c "cd '/e/JM/Claude/Ombre de Sarrane' && bash android/fabriquer.sh" >> "%J%" 2>&1 || goto erreur
echo TERMINE >> "%J%"
exit /b 0
:erreur
echo ERREUR >> "%J%"
echo Echec : voir fabrication-journal.txt
pause
exit /b 1
