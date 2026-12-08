#!/bin/bash
# Uso: bash scripts/destino/_subirTanda.sh V52 "mensaje"  — build, commit selectivo (src, scripts, CLAUDE.md, data, server, public, docs de la tanda), push sin --force y espera a produccion.
cd "C:/Users/ERIC/Desktop/CLAUDE PROYECTS/APP RUTAS" || exit 1
T=$1; MSG=$2
npm run build 2>&1 | tail -n 2 | grep -q "built in" || { echo "BUILD FALLA"; exit 2; }
git reset -q
# (V90) `anadir` añade SOLO las rutas que existen: un `git add` con una ruta inexistente (p. ej. PROMPT_TANDA_<n>.md) falla entero y dejaba fuera REPASO, DECISIONES y capturas (pasó en la V86i y la V89).
anadir() { for p in "$@"; do [ -e "$p" ] && git add -- "$p" 2>/dev/null; done; return 0; }
anadirf() { for p in "$@"; do [ -e "$p" ] && git add -f -- "$p" 2>/dev/null; done; return 0; }
git add CLAUDE.md .gitignore src scripts server shared data public supabase api 2>/dev/null
# (V72) TODO lo cambiado que no sea documentación (los archivos de la raíz, vite.config, package*.json, tsconfig…, y lo borrado) entra también: `shared/` estuvo sin subir de la V58 a la V70.
git add -u -- . ':!docs' 2>/dev/null
anadir docs/dias/V95a_DORADOS_FOTOS.html
anadir docs/dias/PROMPT_TANDA_${T}.md docs/dias/PROMPT_SEGUIDO_V52_A_V58.md docs/dias/${T}_capturas docs/dias/${T}_puntos.json docs/dias/REPASO_${T}.md docs/dias/DECISIONES_${T}.md docs/dias/PROMPT_TANDA_V5*.md
anadir docs/dias/CHECKLIST_V60_V65.md docs/dias/REPASO_V60_V65.html docs/dias/_decisiones_V60_V65.md docs/dias/CHECKLIST_V66_V67.md docs/dias/_decisiones_V66_V67.md docs/dias/CATALOGO_AVISOS.html docs/dias/PROMPT_SEGUIDO_V66_V67.md
anadir docs/dias/_bateria_pasada1.json docs/dias/PUNTOS_DE_FOTO_PROPUESTOS.md docs/dias/PROMPT_FINDE_PRUEBAS.md docs/dias/PROMPT_SEGUIDO_FINDE.md docs/dias/CHECKLIST_V77_V81.md docs/dias/CHECKLIST_V86h_V90.md docs/dias/REPASO_V86h_V90.html docs/dias/_decisiones_V86h_V90.md docs/dias/CHECKLIST_V86b_V86g.md docs/dias/REPASO_V86b_V86g.html docs/dias/_decisiones_V86b_V86g.md docs/dias/CHECKLIST_V86_V88.md docs/dias/REPASO_V86_V88.html docs/dias/_decisiones_V86_V88.md docs/dias/CHECKLIST_V82_V85.md docs/dias/REPASO_V82_V85.html docs/dias/_decisiones_V82_V85.md docs/dias/INFORME_FINDE.md docs/dias/REPASO_FINDE.html docs/dias/INFORME_FINDE_PASO*.md docs/dias/FINDE_capturas docs/dias/REPASO_V77_V81.html docs/dias/_decisiones_V77_V81.md
anadirf docs/dias/_bateria_365.md docs/dias/_tiempos_bateria.json
anadir docs/dias/CHECKLIST_V86h_V90.md docs/dias/CHECKLIST_V91_V92.md docs/dias/CHECKLIST_P1_V92b.md docs/dias/PRUEBAS_A_CERO.md docs/dias/_p1 docs/dias/_bateria_p1_antes.md docs/dias/_bateria_p1_despues.md docs/dias/_bateria_p1_antes.json docs/dias/_bateria_p1_despues.json
anadir docs/dias/CHECKLIST_V72_V76.md docs/dias/REPASO_V72_V76.html docs/dias/_decisiones_V72_V76.md docs/dias/PROMPT_SEGUIDO_V72_A_V76.md
anadir docs/dias/CHECKLIST_V68_V71.md docs/dias/REPASO_V68_V71.html docs/dias/_decisiones_V68_V71.md docs/dias/PROMPT_SEGUIDO_V68_A_V71.md
anadir docs/dias/catalogo docs/dias/REPASO_V66_V67.html docs/dias/V6*_log_*.json
anadir docs/civitatis docs/dias/PROMPT_SEGUIDO_V60_A_V65.md docs/dias/${T}_puntos.json
anadir docs/dias/CHECKLIST_P2a_P2b.md docs/dias/_bateria_p2a.json docs/dias/_bateria_p2a.md docs/dias/PROMPT_SEGUIDO_P2a_P2b.md
# (P2c) La P2b se sube junto a la P2c: sus informes, y la lista del iPhone de P2c/V93 y la comprobación de la migración.
anadir docs/dias/REPASO_P2b.md docs/dias/DECISIONES_P2b.md docs/dias/P2b_puntos.json docs/dias/P2b_capturas docs/dias/P2b_PROPUESTA_MIGRACION_FECHAS.sql docs/dias/_bateria_p2b.json docs/dias/_p2b_finales.json docs/dias/_p2b_repeticion.json
anadir docs/dias/CHECKLIST_P2c_V93.md docs/dias/COMPROBAR_0096.sql docs/dias/_bateria_p2c.json docs/dias/_bateria_p2c.md docs/dias/_p2c_repeticion.json docs/dias/_p2c_repeticion_largas.json
anadir docs/diseno/proyecto docs/dias/capturas_jutrip/hoy2b_reto_3_4.jpg docs/dias/CHECKLIST_V82_V85.md docs/dias/CHECKLIST_V86b_V86g.md
# (V93a) La lista de lo que se copia de Design y la batería de la tanda.
anadir docs/DISENO_QUE_SE_COPIA_V93_V94.md docs/dias/_bateria_v93a.json docs/dias/_bateria_v93a.md docs/dias/_v93a_repeticion.json
# (V93b) La guía del compañero y la batería de la tanda.
anadir docs/GUIA_DEL_COMPANERO.md docs/dias/_bateria_v93b.json docs/dias/_bateria_v93b.md docs/dias/_v93b_repeticion.json docs/dias/_v93b_repeticion.md
# (V93c) La lista del iPhone, el informe de la P2c/V93 que quedó sin subir, las notas de las fotos y las pruebas de la tanda.
anadir docs/dias/CHECKLIST_V93c_V95.md docs/dias/INFORME_P2c_V93.md docs/dias/_v93c_fotos.md docs/dias/_pruebas_v93c.json docs/dias/_pruebas_v93c.md docs/dias/_pruebas_v93c_repeticion.json docs/dias/_pruebas_v93c_repeticion.md docs/GUIA_DEL_COMPANERO.md docs/DISENO_QUE_SE_COPIA_V93_V94.md
# (V93d) La lista del iPhone (sección V93d), los dibujos nuevos («Mañana con luz») y las guías.
anadir docs/dias/CHECKLIST_V93c_V95.md docs/diseno/proyecto docs/GUIA_DEL_COMPANERO.md docs/DISENO_QUE_SE_COPIA_V93_V94.md
anadir docs/dias/_pruebas_v93d.json docs/dias/_pruebas_v93d.md docs/dias/_pruebas_v93d_repeticion.json docs/dias/_pruebas_v93d_repeticion.md docs/dias/_pruebas_v93d_jutrip.json
# (V94b) Las pruebas de la tanda.
anadir docs/dias/_pruebas_v94b.json docs/dias/_pruebas_v94b.md docs/dias/_pruebas_v94b_repeticion.json docs/dias/_pruebas_v94b_repeticion.md
# (V95b) La hoja de los trofeos quietos y la batería entera de la tanda.
anadir docs/dias/V95b_TROFEOS.html docs/dias/_bateria_v95b.json docs/dias/CHECKLIST_V93c_V95.md
# (V96) Los exclusivos: el informe, las decisiones, el prompt, las capturas (la lista del iPhone ya va en CHECKLIST_V93c_V95) y los dibujos de Design (docs/diseno/proyecto, arriba).
anadir docs/dias/V96_capturas docs/dias/REPASO_V96.md docs/dias/DECISIONES_V96.md docs/dias/PROMPT_TANDA_V96.md docs/dias/CHECKLIST_V93c_V95.md
# (UNETE1) La página /unete y los dos apartados del Panel: informe, decisiones, migración (SIN aplicar, a mano), su comprobación, el original de Eric y las capturas.
anadir docs/dias/REPASO_UNETE1.md docs/dias/DECISIONES_UNETE1.md docs/dias/PROMPT_TANDA_UNETE1.md docs/dias/MIGRACION_UNETE1.sql docs/dias/COMPROBAR_UNETE1.sql docs/dias/UNETE_original.html docs/dias/UNETE1_capturas
# (V96b) La edición del año: informe, decisiones, prompt y capturas.
anadir docs/dias/V96b_capturas docs/dias/V96_capturas docs/dias/REPASO_V96b.md docs/dias/DECISIONES_V96b.md docs/dias/PROMPT_TANDA_V96b.md
# (V97a) Los logros solo cuando toca: la migración de Primeras huellas (SIN aplicar, la pega Eric), su COMPROBAR y los informes.
anadir docs/dias/MIGRACION_V97a_pionero.sql docs/dias/COMPROBAR_V97a.sql docs/dias/_bateria_v97a.json docs/dias/_bateria_v97a_2.json docs/dias/REPASO_V97a.md docs/dias/DECISIONES_V97a.md docs/dias/PROMPT_TANDA_V97a.md docs/dias/LOGROS_COMO_SE_GANAN.md
# (V96d) La tabla de cómo se gana cada logro, la propuesta de Primeras huellas (SIN aplicar) y la batería de la tanda.
anadir docs/dias/LOGROS_COMO_SE_GANAN.md docs/dias/PROPUESTA_V96d_pionero.sql docs/dias/_bateria_v96d.json docs/dias/REPASO_V96d.md docs/dias/DECISIONES_V96d.md docs/dias/PROMPT_TANDA_V96d.md
for p in docs/dias/RUTAS_REVISION.html docs/dias/RUTAS_REVISION.json docs/dias/RUTAS_REVISION_LARGOS.html docs/dias/RUTAS_REVISION_LARGOS.json; do [ -e "$p" ] && git add -A -- "$p" 2>/dev/null; done
# (V72) Antes del commit y del push: si queda CÓDIGO (todo lo que no sea docs/) modificado o nuevo sin subir, se para y se dice cuál.
SOBRA=$(git status --short | grep -E '^(.[MDAT]|\?\?)' | grep -Ev '^.. "?docs/')
[ -n "$SOBRA" ] && { echo "QUEDA CODIGO SIN SUBIR (añádelo al script o revísalo):"; echo "$SOBRA"; exit 6; }
git diff --cached --name-only | grep -Ei '(^|/)\.env' && { echo ".ENV EN EL COMMIT"; exit 3; }
# (UNETE1, Eric) El escaner ignora docs/dias/MIGRACION_*.sql (como supabase/migrations) y la palabra suelta «service_role» no cuenta: las claves de verdad (sk-… y eyJ…) siguen vigiladas.
git diff --cached -- . ':!scripts/destino/_subirTanda.sh' ':!supabase/migrations' ':!docs/dias/COMPROBAR_*.sql' ':!docs/dias/MIGRACION_*.sql' ':!docs/dias/P2b_PROPUESTA_MIGRACION_FECHAS.sql' ':!docs/dias/CATALOGO_AVISOS.html' ':!docs/dias/REPASO_V*.html' ':!docs/dias/REPASO_FINDE.html' ':!docs/dias/REPASO_V82_V85.html' ':!docs/dias/REPASO_V86_V88.html' ':!docs/dias/REPASO_V86b_V86g.html' ':!docs/dias/REPASO_V86h_V90.html' ':!docs/dias/catalogo' | grep -E '^\+' | grep -Ei '(sk-[A-Za-z0-9]{20,}|eyJ[A-Za-z0-9_-]{30,})' | head -n 2 | grep . && { echo "POSIBLE CLAVE"; exit 4; }
git commit -q -m "$MSG

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>" || { echo "NADA QUE COMMITEAR"; }
git push origin main 2>&1 | tail -n 1
MARCA=$3
# (V86) La marca puede estar en un trozo que el index no cita directamente (V83: falso negativo): se siguen los trozos que citan otros trozos, hasta 4 niveles.
buscar() {
  local vistos=" " cola="$1" nivel=0 f n
  while [ -n "$cola" ] && [ $nivel -lt 4 ]; do
    n=""
    for f in $cola; do
      case "$vistos" in *" $f "*) continue;; esac
      vistos="$vistos$f "
      local cuerpo; cuerpo=$(curl -s "https://jutrip.app/$f")
      echo "$cuerpo" | grep -q "$MARCA" && { echo "$f"; return 0; }
      n="$n $(echo "$cuerpo" | grep -o 'assets/[A-Za-z0-9_.-]*.js' | sort -u | tr '
' ' ')"
    done
    cola="$n"; nivel=$((nivel+1))
  done
  return 1
}
for i in $(seq 1 30); do
  P=$(curl -s https://jutrip.app/ | grep -o "assets/index-[A-Za-z0-9_-]*.js" | head -n 1)
  if [ -n "$P" ]; then R=$(buscar "$P") && { echo "PRODUCCION OK ($R)"; exit 0; }; fi
  sleep 20
done
echo "PRODUCCION NO TIENE LA MARCA"; exit 5
