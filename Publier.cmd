@echo off
rem Publie Ombre de Sarrane (site GitHub Pages et APK), puis le catalogue Mes jeux. V = version de l'APK. Suivi dans publication-journal.txt.
setlocal
set V=1.2
set "R=jpotron/ombre-de-sarrane"
cd /d "%~dp0" || exit /b 1
set "J=%~dp0publication-journal.txt"
echo ETAPE depot > "%J%"
if not exist Ombre-de-Sarrane.apk goto erreur
if not exist .git (
  git init -b main >> "%J%" 2>&1 || goto erreur
  git config user.name jpotron
  git config user.email 55196209+jpotron@users.noreply.github.com
)
git add -A >> "%J%" 2>&1 || goto erreur
rem Securite : ni cle de signature ni APK dans le depot.
git ls-files | findstr /i /c:".jks" /c:"motdepasse" /c:".apk" >> "%J%" && goto erreur
git diff --cached --quiet || git commit -m "Ombre de Sarrane %V%" >> "%J%" 2>&1 || goto erreur
echo ETAPE envoi >> "%J%"
git remote get-url origin >nul 2>&1
if errorlevel 1 (
  gh repo create %R% --public --source . --remote origin --push --description "Ombre de Sarrane : infiltration et parkour en 3D, moteur maison WebGL2" >> "%J%" 2>&1 || goto erreur
) else (
  git push -u origin main >> "%J%" 2>&1 || goto erreur
)
echo ETAPE page web >> "%J%"
gh api repos/%R%/pages >nul 2>&1 || gh api -X POST repos/%R%/pages -f "source[branch]=main" -f "source[path]=/" >> "%J%" 2>&1 || goto erreur
echo ETAPE application >> "%J%"
gh release view v%V% --repo %R% >nul 2>&1 || gh release create v%V% Ombre-de-Sarrane.apk --repo %R% --title "Ombre de Sarrane %V%" --notes "Application Android (Android 8 ou plus). Le jeu se met a jour tout seul a l'ouverture." >> "%J%" 2>&1 || goto erreur
echo ETAPE catalogue >> "%J%"
cd /d "%~dp0..\Catalogue de jeux" || goto erreur
git add jeux.js icones/sarrane.webp >> "%J%" 2>&1 || goto erreur
git diff --cached --quiet || git commit -m "Ajout de Ombre de Sarrane" >> "%J%" 2>&1 || goto erreur
git push origin main >> "%J%" 2>&1 || goto erreur
echo TERMINE >> "%J%"
exit /b 0
:erreur
echo ERREUR >> "%J%"
echo Echec : voir publication-journal.txt
pause
exit /b 1
