# 🪩 Mega Disco

Juego para Android de **construir macrodiscotecas en 3D**: salas cubiertas y zonas al aire libre, escenarios,
cabezas móviles, láseres, pantallas LED, humo, CO2, llamas, pirotecnia, fuegos artificiales, bailarines,
barras, reservados VIP, piscinas… con música generada en tiempo real (11 estilos) y todo sincronizado al ritmo.

## Descargar
Cada cambio en `main` compila la APK firmada (siempre con la misma firma) en
**Releases → "Mega Disco (última versión)"** → `MegaDisco.apk`.

Las mejoras pequeñas llegan solas: al abrir el juego descarga la versión nueva y pregunta si reiniciar.

## Código
- `src/*.js` → se unen con `python3 src/build.py` en `app/src/main/assets/game.js`
- Motor 3D: three.js (MIT)
