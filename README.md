# Spin Master: Shuttle Edition

Arcade vertical de acción y supervivencia construido con React, TypeScript, Vite y Canvas 2D. Diseñado para jugarse sin conexión después de cargar la aplicación.

## Características

- Núcleo giratorio y hasta tres anillos orbitales configurables.
- Hojas desbloqueables y mejorables, combinaciones y sinergias.
- Cinco modos principales: Campaña, Infinito, Boss, Diario y Caos.
- Mundos y dificultades seleccionables.
- Jefes, enemigos especiales, habilidades activas, drones y reliquias.
- Mejoras permanentes, ascensión y alquimia para convertir oro en esencia.
- Modo historia con capítulos, escenas y recompensas.
- Progresión diaria, logros, rueda de premios y guardado local.
- Minijuego secreto inspirado en Friday Night Funkin'.
- Controles táctiles y teclado, con calidad gráfica configurable.
- El motor Canvas se detiene al enviar la app al segundo plano, libera teclas/gestos retenidos y evita crear bucles de animación duplicados al volver.
- Aplicación Android (APK), versión portable para Windows y actualización OTA.

## Controles

| Acción | Control |
| --- | --- |
| Mover el núcleo | Arrastrar con el dedo o ratón |
| Ataque rápido | Tocar cerca de un enemigo |
| Dash | Doble toque |
| Pausar | Escape o P |
| Habilidades | Teclas 1–4 y teclas adicionales mostradas en el HUD |

En móvil, los botones de habilidades del HUD permiten jugar sin teclado.

## Desarrollo

Requisitos: Node.js 22 o superior y npm.

```bash
npm install
npm run dev
```

Crear una compilación web:

```bash
npm run build
npm run preview
```

Comprobación de tipos:

```bash
npm run lint
```

## Versiones y actualizaciones

La versión pública se declara en `version.json`. El cliente compara `versionCode` remoto con `LOCAL_VERSION_CODE` en `src/game/updateCheck.ts`.

- **v6.3.0 / versionCode 12**: allowlist OTA limitada a los ZIP oficiales de la rama `ota`; mejoras de rendimiento para rayos en cadena, explosiones y hordas; límite de seguridad de 72 enemigos simultáneos; navegación completa de los 12 actos de historia y logro de las 42 reliquias corregido.
- **v6.2.0 / versionCode 11**: actualización OTA automática sin redirecciones a GitHub Actions, y workflow optimizado con una única compilación web compartida entre APK, EXE y OTA.
- Cada ejecución del workflow `Build APK & EXE` genera el APK, el EXE portable y un ZIP web OTA.
- El workflow publica `ota.json`, el archivo numerado `dist-bN.zip` y el alias estable `dist.zip` en la rama `ota`.
- El manifiesto contiene SHA-256; el cliente lo valida con CapacitorUpdater antes de instalar.
- Si falla el ZIP numerado, el cliente intenta el alias estable con el mismo checksum.
- El workflow verifica la integridad del ZIP, la presencia de `index.html` en la raíz y que el alias sea idéntico al archivo numerado.

**Prueba de actualización v6.3:** instala la v6.2 o una versión anterior, abre el juego con conexión y espera el aviso `Spin Master v6.3 disponible`. Pulsa `Reintentar` y, al terminar la instalación OTA, comprueba que la app vuelve a abrir con normalidad. La progresión se conserva porque la actualización sustituye el bundle web, no el almacenamiento local.

**Importante:** el aviso OTA aparece cuando la compilación remota ya está publicada en la rama `ota`. El commit que cambia el código inicia automáticamente el workflow; espera a que termine correctamente antes de probar la actualización desde una APK antigua.

## Publicación

El workflow se ejecuta al hacer push a `main`, al publicar una etiqueta `v*` o manualmente desde GitHub Actions. Los artefactos APK y EXE quedan disponibles en la ejecución correspondiente.

## Privacidad y guardado

La progresión se guarda localmente en el dispositivo mediante almacenamiento del navegador. Usa la opción de exportar copia de seguridad del juego antes de borrar datos o reinstalar la aplicación.

## Licencia

El código fuente incluye las cabeceras de licencia Apache-2.0 donde se declaran. Consulta los archivos del repositorio para los avisos aplicables a cada componente.
