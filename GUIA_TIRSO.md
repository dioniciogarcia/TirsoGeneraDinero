# TirsoGeneraDinero — Guía en español

Este proyecto es una copia (fork) de [MoneyPrinterTurbo](https://github.com/harry0703/MoneyPrinterTurbo) con una capa propia en español para producir Shorts para varios canales y subirlos **a mano desde el celular**.

## Qué hace

1. Toma un tema de la lista de cada canal (sin repetir ni usar temas casi iguales).
2. Escribe el guion con IA (Groq, gratis).
3. Pone la voz:
   - **Modo `grabacion` (recomendado):** te da el guion, tú lo grabas con el celular y el programa arma el video con tu voz real.
   - **Modo `tts`:** voz automática gratuita de Microsoft Edge (hay voces bolivianas).
4. Busca clips de video gratis (Pixabay o Pexels), agrega subtítulos con el estilo del canal y música libre de derechos.
5. Deja un **paquete listo para subir**: `video.mp4`, título, descripción con hashtags y una lista de revisión (`PARA_SUBIR.txt`).
6. Opcional: te manda el video y los textos por **Telegram** para subirlo directo desde el celular.

No necesita tarjeta gráfica. Todo lo pesado (guion, voz, clips) se hace en servicios gratuitos de internet; tu PC solo arma el video.

---

## 1. Instalación con el .exe (recomendado)

1. Entra a **[Releases](https://github.com/dioniciogarcia/TirsoGeneraDinero/releases/latest)** y descarga **`TirsoGeneraDinero-windows-x64.zip`**.
2. Descomprímelo completo donde quieras (por ejemplo `C:\TirsoGeneraDinero`).
3. Abre **`TirsoGeneraDinero.exe`**. Si Windows muestra "Windows protegió su PC", toca **Más información → Ejecutar de todas formas**.
4. Se abre el programa en su propia ventana y se crean accesos directos en el Escritorio y en el menú Inicio. En **Ajustes** pega tus claves gratuitas de Groq y Pixabay.

Ya trae todo incluido: Python, las dependencias y FFmpeg. No hay que instalar nada más.

**Tus datos** (canales, temas, música, videos y claves) se guardan en **`Documentos\TirsoGeneraDinero`**, separados del programa.

**Actualizar:** en el panel, **Ajustes → Actualizaciones → Buscar actualizaciones → Actualizar ahora**. Descarga la versión nueva desde GitHub, cierra el panel, la instala y lo vuelve a abrir solo. Si solo cambió el código, la descarga es de pocos MB; si cambiaron Python o las dependencias, baja el paquete completo. Tus datos nunca se tocan.

**Publicar una versión nueva (para quien programa):** cambia el número en `tirso/VERSION` y súbelo a `main`. GitHub Actions compila el .exe, lo prueba y crea la versión en Releases automáticamente.

## 1b. Instalación desde el código (alternativa)


1. En GitHub, en esta página, toca el botón verde **Code → Download ZIP**.
2. Descomprime el ZIP en una carpeta **sin espacios ni tildes**, por ejemplo `C:\TirsoGeneraDinero`.
3. Abre la carpeta y haz doble clic en **`INSTALAR.bat`**.
   - Si Windows muestra "Windows protegió su PC", toca **Más información → Ejecutar de todas formas**.
   - La instalación descarga Python y las dependencias (unos minutos).
4. Al final te pedirá las claves gratuitas:
   - **Groq** (escribe los guiones): entra a <https://console.groq.com/keys>, crea una cuenta y toca *Create API Key*.
   - **Pixabay** (clips de video; Pexels pausó las claves nuevas): crea una cuenta gratis en pixabay.com, entra a <https://pixabay.com/api/docs/> y copia la clave que aparece en la sección *Parameters* (campo `key`).
   - **Telegram** (opcional): en Telegram habla con **@BotFather**, escribe `/newbot`, sigue los pasos y pega el token. Después envíale "hola" a tu bot.

Puedes cambiar las claves cuando quieras con **`CONFIGURAR.bat`**. Las claves se guardan en `config.toml`, que **nunca se sube a GitHub**.

## 2. Configurar tus canales

Cada canal es un archivo en `tirso/canales/` y su lista de temas está en `tirso/temas/` (con el .exe, en `Documentos\TirsoGeneraDinero\canales` y `...\temas`):

| Archivo | Qué es |
|---|---|
| `tirso/canales/tirso.toml` | Tu canal (activo, modo grabación) |
| `tirso/canales/ege.toml` | Canal de Ege (desactivado hasta que lo configure) |
| `tirso/canales/ejemplo_voz_ia.toml` | Plantilla de canal con voz automática (desactivado) |
| `tirso/temas/<canal>.txt` | Un tema por línea |

Lo más fácil es editarlos desde el panel, en **Canales**. También puedes abrirlos con el Bloc de notas. Lo más importante para cambiar:

- `nicho`: de qué trata el canal.
- `activo`: `true` o `false`.
- `videos_por_dia`: cuántos generar cada vez.
- `[voz] modo`: `"grabacion"` o `"tts"`.
- `[guion] instrucciones`: el estilo del guion (tono, duración, cómo empezar y terminar).
- `[subtitulos]`: fuente, tamaño, colores y posición. **Usa un estilo distinto en cada canal.**
- `[publicacion]`: hashtags fijos y una "firma" que se agrega a la descripción.

Para crear un canal nuevo, copia un `.toml`, cámbiale el nombre (por ejemplo `cocina.toml`) y crea `tirso/temas/cocina.txt`.

**Música:** lee `tirso/musica/LEEME.txt`. Descarga canciones de la *Biblioteca de audio* de YouTube Studio y ponlas en `tirso/musica/<canal>/`.

## 3. Uso diario: el panel

Con el .exe, el panel se abre en su propia ventana. Desde el código, haz doble clic en **`INICIAR_PANEL.bat`** y se abre en tu navegador. Está en español o inglés, con modo claro u oscuro:

| Pantalla | Para qué sirve |
|---|---|
| **Inicio** | Botón "Generar videos de hoy", los 4 pasos del día con sus contadores y tus canales |
| **Grabar voz** | El guion en letra grande (con teleprompter). Graba con el micrófono de la PC o sube el audio del celular, y toca "Armar video" |
| **Listo para subir** | Vista previa, copiar título y descripción, lista de revisión, enviar a Telegram, descargar y marcar como publicado |
| **Canales** | Editar nicho, voz, estilo del guion, subtítulos (con vista previa), música y temas; sugerir temas con IA; crear canales |
| **Ajustes** | Idioma, tema claro/oscuro, claves (con botón "Probar"), Telegram y la generación automática diaria |

**Desde el celular:** abre **`PANEL_CELULAR.bat`** en la PC. La ventana muestra una dirección (por ejemplo `http://192.168.1.10:8600`) y un **PIN**. Abre esa dirección en el navegador del celular conectado al mismo Wi-Fi y escribe el PIN. Si Windows pregunta por el Firewall, permite el acceso en "Redes privadas". En el celular, grabar con el micrófono no está disponible: graba con la grabadora y sube el archivo.

También existen los archivos de doble clic sin panel:

| Doble clic en | Qué hace |
|---|---|
| `GENERAR.bat` | Genera los videos del día de todos los canales activos |
| `COMPLETAR_GRABACIONES.bat` | Arma los videos que ya tienen tu grabación |
| `ESTADO.bat` | Muestra cuántos temas quedan y qué grabaciones faltan |
| `PROGRAMAR_DIARIO.bat` / `QUITAR_PROGRAMACION.bat` | Generación automática diaria (también se activa desde Ajustes) |
| `PANEL_AVANZADO.bat` | El panel original de MoneyPrinterTurbo, para pruebas |

### Flujo con tu voz (modo grabación)

1. `GENERAR.bat` → en `salida\tirso\` aparece una carpeta por video con `GUION_PARA_GRABAR.txt` (si tienes Telegram, también te llega el guion).
2. Graba el guion con la grabadora del celular, en un lugar silencioso.
3. Pasa el audio a esa carpeta con el nombre **`voz.m4a`** (también sirve `voz.mp3` o `voz.wav`).
   *Las notas de voz de WhatsApp (.opus) no sirven: usa la grabadora del celular.*
4. `COMPLETAR_GRABACIONES.bat` → se arma el video con tu voz y queda listo para subir.

### Subir desde el celular

1. Abre `PARA_SUBIR.txt` (o el mensaje de Telegram).
2. **Mira el video completo** y revisa que los datos sean correctos.
3. Súbelo con la app de YouTube y copia el título y la descripción.
4. Si la voz fue generada por IA (modo `tts`), marca **"Contenido alterado o sintético: Sí"**.
5. Guarda el link en `link.txt` dentro de la carpeta del video.

## 3b. TirsoDrive: todos los videos en Telegram

Cada video terminado se guarda en un canal de Telegram de **TirsoDrive** con su **título, descripción y hashtags**. Así Tirso y Ege ven todos los videos (los de los dos), los comparten y los descargan desde cualquier lugar.

**Conectar (una vez):**
1. En TirsoDrive: **Ajustes › Programas conectados › Conectar otro programa…**
2. Nombre: `TirsoGeneraDinero`. Canales (opcional): por ejemplo `Tirso, Ege`. TirsoDrive crea un bot solo para este programa, que únicamente puede publicar en esos canales, y guarda `tirsogeneradinero-telegram.json` en `Descargas\TirsoDrive`.
3. En el panel: **Ajustes › TirsoDrive › Cargar archivo de conexión**.
4. **Para Ege:** agrégalo a esos canales desde Telegram (o TirsoDrive) y pásale el mismo archivo por un medio privado. Él lo carga en su panel y sus videos llegan a los mismos canales. El archivo permite publicar en tus canales: no lo compartas con nadie más.

**Cómo se usa:**
- Si "Guardar cada video nuevo automáticamente" está activo, cada video terminado se sube solo. Si un canal de TirsoDrive se llama igual que un canal de video (por ejemplo "Tirso" o "Ege"), va ahí; si no, al canal por defecto.
- En **Listo para subir** verás "Guardado en TirsoDrive", o un botón para subirlo a mano.
- La pantalla **TirsoDrive** muestra todos los videos de los canales: filtra por canal, busca por título o hashtag, mira el video, copia los textos, descárgalo y márcalo como publicado (el estado se ve en las dos PCs). Toca **Sincronizar** para traer los nuevos de Ege.
- La información viaja dentro del texto de cada mensaje de Telegram, así que TirsoDrive en Windows, Android y TV también los muestra (en "Programas"), y una futura app de Android podrá leerlos igual.

## 3c. Motor Estudio: videos con ilustraciones (estilo explicativo)

En **Canales → Estilo del video** elige **Estudio**. Cada video se arma así:
guion → voz (con el tiempo de cada palabra) → la IA decide las escenas → ilustraciones
gratis → números, etiquetas, efectos y música → video final.

**Ilustraciones (gratis):** en **Ajustes → Ilustraciones** elige el servicio.
- **Cloudflare** (recomendado, mejor calidad): crea una cuenta gratis en cloudflare.com,
  copia tu *Account ID* y crea un token con permiso **Workers AI**. Alcanza para unas
  230 imágenes al día.
- **Pollinations**: funciona sin cuenta, pero es más lento y de menor calidad.

**Logo:** en cada canal, **Subir logo (PNG)**. Si escribes palabras (por ejemplo
`pastel, repostería, galletas`), el logo solo aparece en temas que las mencionen.

**Tiempo:** sin tarjeta gráfica, cuenta con unos 5 a 15 minutos de dibujo por cada
minuto de video. La primera vez descarga un modelo de 179 MB para recortar las imágenes.

## 3d. Ideas virales y guiones que enganchan

- **Ideas virales** (menú izquierdo): pulsa **Buscar ideas nuevas**. Cada idea trae su gancho, el dato
  clave, el formato y un puntaje. **+ Agregar a temas** la pone en la lista del canal.
- **Clave gratis de YouTube (opcional, recomendada):** en Google Cloud Console crea un proyecto, activa
  *YouTube Data API v3* y crea una *API key*. Pégala en **Ajustes**. Con ella verás qué Shorts de tu
  nicho están explotando y cuántas vistas tienen tus videos (pega el link de cada video al publicarlo).
- Cada guion pasa por: investigación → 10 ganchos → guion → editor IA → verificación de datos → 5 títulos.
  Revisa siempre el resumen de datos en **PARA_SUBIR.txt** antes de publicar.

## 3e. Acceso desde cualquier lugar, tiempos y ElevenLabs

- **Desde fuera de casa:** en **Ajustes → Acceso desde cualquier lugar**, enciende el interruptor. Aparece un
  enlace https://….trycloudflare.com y un PIN de 8 dígitos. Ábrelo en el celular. La PC debe quedar encendida
  con el programa abierto. Apágalo cuando no lo uses (el enlace cambia cada vez).
- **Tiempo estimado:** Inicio y cada canal muestran cuánto tardará. Tras 2 videos, el cálculo usa lo que tarda tu PC.
- **ElevenLabs:** crea una cuenta en elevenlabs.io, copia tu API key (Settings → API Keys) y pégala en **Ajustes**.
  En la biblioteca de voces, pulsa *Add to My Voices* en la que te guste (por ejemplo «Jaider»). Luego, en el canal,
  elige **ElevenLabs** y la voz. Ojo: el plan gratis (unos 10 minutos al mes) no permite uso comercial; para
  canales monetizados hace falta un plan de pago.

## 4. Reglas para no perder la monetización

- YouTube no monetiza contenido "inauténtico": videos repetitivos o hechos con plantilla y poca variación. Por eso cada canal tiene su propio nicho, voz, estilo de subtítulos y música, y conviene **revisar cada video antes de subirlo**.
- Usa **solo música libre de derechos** (Biblioteca de audio de YouTube).
- Los guiones de IA pueden equivocarse: **verifica los datos**.
- Calidad antes que cantidad: es mejor empezar con 1 o 2 videos diarios buenos que con 3 flojos.

## 5. ¿Por qué no se genera en GitHub?

El código vive en GitHub, pero **los videos se generan en tu PC**. Las condiciones de GitHub Actions prohíben usar sus servidores para tareas que no sean desarrollar, probar o publicar el propio software, y generar videos para monetizar quedaría fuera de eso. Hacerlo arriesgaría tu cuenta de GitHub, donde tienes tus otros proyectos. `PROGRAMAR_DIARIO.bat` consigue lo mismo con la PC encendida. GitHub solo se usa para compilar y publicar el programa (.exe), que es justamente para lo que sirve.

## 6. Traer las mejoras del proyecto original (MoneyPrinterTurbo)

En la página de tu fork en GitHub toca **Sync fork → Update branch**. Después descarga el ZIP de nuevo y copia a la carpeta nueva tu `config.toml`, la carpeta `salida` y tus canciones de `tirso/musica`.

## Para desarrolladores

- La capa propia está en `tirso/` (panel: `tirso/panel/`, FastAPI + HTML/JS sin compilación; lanzador del .exe: `tirso/lanzador.py`; empaquetado: `tirso/empaquetar.py`; actualizaciones: `tirso/actualizar.py`; TirsoDrive: `tirso/tirsodrive.py`; flujo de compilación: `.github/workflows/tirso-windows.yml`). No se modificó el código de `app/`, para que las actualizaciones del proyecto original no choquen.
- Pruebas: `uv run python -m pytest test/test_tirso.py test/test_tirso_panel.py test/test_tirso_actualizar.py test/test_tirso_tirsodrive.py`
- El generador llama a `cli.py` de MoneyPrinterTurbo; ver `tirso/generar.py`.
