# Novedades / What's new

## 1.11.2
- **Arreglo:** ya no se abren ventanitas negras de CMD al hacer clic en el programa (ni mientras genera o publica en segundo plano).

## 1.11.1
- **Arreglo:** después de actualizar, la ventana del programa podía seguir mostrando el diseño viejo (guardaba una copia). Ahora cada versión carga su diseño y sus funciones nuevas al abrirse.

## 1.11.0
- **Nuevo «Programador»** (en el menú): el programa hace los videos y los sube solo, **varias veces al día**, sin que toques nada. Dos formas:
  - **Cada X horas** (por ejemplo, cada 5 horas, que encaja con el límite de Claude Pro, que se renueva 5 horas después de empezar a usarlo). Las horas siguen una cuenta continua, así que no se corren de un día a otro.
  - **A horas fijas**: agregas las horas que quieras (9:00, 13:00, 19:00…) y cuántos videos en cada una.
- Eliges **en qué canal** se hace cada tanda (o que se turnen los canales), **qué días**, y **a qué cuentas se suben**: todas las conectadas en el programa (también las de otros canales y las que conectes después) o solo las que marques.
- Los videos se suben **apenas están listos** (o repartidos en el horario del canal). Opción de **aprobarlos antes** en Mis videos.
- Si **se acaba el límite de Claude**, la tanda se reintenta sola cada 30 minutos hasta que vuelva. Si la PC estuvo apagada a la hora de una tanda, se hace al prenderla (mientras no empiece la siguiente).
- Muestra cuántos videos salen por día, cuántas subidas y avisa si pasarías el límite diario de alguna red. Botón **«Hacer 1 video ahora»** para probar.
- El Programador **reemplaza** la antigua «generar una vez al día» (se quita sola al encenderlo).
- **Diseño nuevo:** más moderno, oscuro con violeta (#8b5cf6), brillos en los botones y en lo activo, y la próxima tanda siempre a la vista en el menú.

## 1.10.1
- **Actualizaciones que sí se instalan:** el botón «Actualizar ahora» ya no usa PowerShell (Windows lo bloqueaba en silencio y el programa se cerraba sin actualizar). Ahora la copia la hace el propio programa: espera a que se cierre, reemplaza los archivos (aunque alguno esté en uso), vuelve a abrirse solo y te avisa «¡Actualizado a la versión…!». Si algo falla, te dice qué pasó y sigues con la versión anterior funcionando.
- **Instagram: máximo 5 hashtags** por Reel (el límite de Instagram desde diciembre de 2025). Los hashtags fijos de tu canal van primero. YouTube siempre lleva #Shorts.

## 1.10.0
- **Publicación automática en YouTube e Instagram (y Facebook).** Cada canal puede publicar solo sus videos nuevos, repartidos en el horario que elijas (por ejemplo, de 9:00 a 21:00). Se configura una vez: las claves en Ajustes → «Publicación automática» (con guía paso a paso) y, en cada canal, «Conectar YouTube» y el token de Meta para Instagram/Facebook. Opción «Esperar mi aprobación» si prefieres revisar cada video antes. YouTube marca el video como contenido creado con IA. Al publicar te llega un aviso por Telegram con los links.
- **Varias cuentas por red:** un mismo canal puede publicar el mismo video en varias cuentas de YouTube y de Instagram (y Páginas de Facebook) a la vez. En el canal: «+ Otra cuenta de YouTube» y «+ Agregar» con el token de Meta; cada cuenta se puede quitar con ✕.
- **Nueva pantalla «Mis videos»:** todos los videos en un solo lugar (sin buscar carpetas), con filtros (sin publicar, programados, publicados, con error), su título, descripción, textos por red y en qué redes ya están. Botones «Publicar ahora», «Programar», «Aprobar» y «Quitar de la cola».
- **Botón «Abrir video»** (y «Abrir carpeta») para ver el video terminado al instante en tu PC.
- **«Generar varios videos»** en Inicio: eliges la cantidad y el canal, y con «Solo guardarlos» quedan en Mis videos sin publicarse.
- **Se quitó la opción de grabar con tu voz:** todos los canales usan voz IA. Los canales que estaban en «grabar» ahora hacen el video completo solos.

## 1.9.1
- **Textos para cada red social:** en «Listo para subir», además del título y la descripción, cada video muestra la descripción y los hashtags para **YouTube, TikTok, Instagram y Facebook** (con un botón de Copiar para cada uno), otros 4 títulos para elegir y el comentario fijado. Los hashtags fijos de tu canal van primero en todas las redes, y YouTube lleva #Shorts.
- Con los motores Claude y Masivo, estos textos los escribe el director para cada red; con los demás motores se usa la descripción del video en todas.

## 1.9.0
- **Motor nuevo «Masivo 2.5D» ⚡ para hacer muchos videos.** Claude investiga el tema y dirige el video plano por plano (guion, escenas, cámara, efectos, textos, sonidos, miniatura y textos para publicar), pero **el programa anima solo** con su propia biblioteca de escenas 2.5D. Claude ya no dibuja cada video: gasta mucho menos de tu plan y cada video tarda unos 10–15 minutos en vez de 45–60.
- **Biblioteca de 19 escenas 2.5D:** pregunta gancho, objeto protagonista, varios objetos, dato con contador, comparación A vs B, gráficos, listas, celular (batería, chat, notificaciones), personaje con expresiones y acciones, interiores (sala, cocina, dormitorio, oficina, laboratorio, aula, hospital), ciudad (día, noche, lluvia, tormenta, terremoto, inundación), naturaleza (bosque, montaña, desierto, playa, selva, nieve, volcán, pradera), océano, espacio (planetas), microscopio (células, átomos, virus, ADN, neuronas), cuerpo humano, línea de tiempo, alerta y cierre. Todas con capas de profundidad, luz, partículas, 10 movimientos de cámara, 6 transiciones y efectos de sonido.
- **Emojis a color** como actores y objetos (📱🔋🔥🧠…): el director elige el emoji exacto de cada tema. La fuente viene con el programa, así que se ven igual en cualquier PC.
- **Trabajo en cadena:** cuando haces varios videos seguidos, Claude dirige el siguiente mientras tu PC dibuja el actual.
- Para usarlo: Canales → tu canal → Estilo del video → **Masivo 2.5D**. Si Claude no está disponible (por ejemplo, llegaste al límite de tu plan), el video se hace con el motor Estudio.
- El tiempo estimado ahora es realista para los motores Claude y Masivo.

## 1.8.1
- **Tu propio tema:** en la pantalla de Inicio hay un cuadro nuevo, «Tu propio tema». Escribe una idea o pregunta (por ejemplo, «¿Hace daño dejar el celular siempre conectado al cargador?»), elige el canal y dale a «Hacer video con mi tema»: el programa hace el video completo con ese tema, sin tocar tu lista de temas.

## 1.8.0
- **Claude Director 2.0 (nuevo, activado por defecto en el motor Claude):** con solo el tema, Claude investiga en internet (con fuentes), elige el estilo (2.5D, 3D o 2D) y escribe una producción completa: un prompt de 25 secciones (`produccion.txt`) y un plan plano por plano (`produccion.json`, 30–40 planos por minuto con cámara, luz, efectos, sonido y transición de cada uno), igual que el prompt de «El último humano». El programa lo revisa y, si algo no cumple, se lo devuelve a Claude para corregirlo (hasta 3 veces).
- **Arreglado: videos de 2 minutos cuando el canal dice 1.** El guion se alargaba al verificar los datos. Ahora se vuelve a ajustar después y, si sigue largo, se recortan frases del medio (se conservan el gancho y el cierre). Con el director, el guion debe quedar entre el 85 % y el 112 % de las palabras de la duración elegida, o se rechaza.
- **La voz primero, los planos después:** la voz final se graba con el guion del director y el programa mueve cada plano al segundo exacto en que suena su frase.
- **Más 2.5D:** Claude tiene herramientas nuevas para dar profundidad (capas con parallax y desenfoque, cámara virtual, rayos de luz, partículas, niebla, sombras, viñeta, resplandor, temblor) y puede usar **3D real** (Three.js) en los planos que lo necesiten. El video de la Tierra quedó como ejemplo de referencia, con su producción completa.
- **Revisión más estricta:** Claude revisa un fotograma cada ~2 segundos (antes 16 en total) y el programa le avisa dónde la imagen casi no se mueve ("se ve como diapositiva").
- **Paquete completo por video:** `miniatura.png` (portada sin subtítulos con el texto del concepto elegido), `publicacion.txt` (5 títulos, descripción y hashtags para YouTube, TikTok, Instagram y Facebook, comentario fijado, fuentes), `calidad.json` (puntaje del prompt /100, rondas de revisión, tramos quietos), `reproducibilidad.json` y la carpeta `produccion/`.
- **Aprende de cada video:** se guarda un registro de cómo salió cada uno y el director lo lee antes del siguiente. Puedes marcar un video aprobado como referencia (ver PROGRESO.md).
- Ajustes → Claude: interruptor «Claude Director 2.0» (si lo apagas, el motor Claude funciona como en 1.7). Si el director falla, el video se hace igual con el guion de la IA de textos.

## 1.7.2
- **Arreglado (motor Estudio):** Pollinations gratis solo da 1 imagen cada 45 segundos por conexión; antes fallaban casi todas las ilustraciones y salían círculos vacíos. Ahora espera lo que pide y la vuelve a pedir. Con Cloudflare (Ajustes → Avanzado) es mucho más rápido.

## 1.7.1
- **El botón verde lo hace todo:** si un canal está en «grabar mi voz», Inicio te ofrece pasarlo a voz IA (ElevenLabs si pusiste la clave) con un clic. Los guiones que ya esperaban tu grabación se pueden terminar con voz IA («Terminar con voz IA»). Si el canal no tiene una voz de ElevenLabs elegida, se usa la primera de «My Voices».
- **Más simple, con ElevenLabs al centro:** cada canal muestra primero «Voz del narrador (ElevenLabs)» con un botón ▶ Escuchar; grabar tu voz y la voz gratis quedan en «Otras opciones de voz». Los canales nuevos nacen con ElevenLabs. En Ajustes, ElevenLabs va primero y lo opcional (clips de stock, ilustraciones, YouTube) queda dentro de «Avanzado». Si falta la clave, Inicio te lo avisa.
- **Botón «Generar 1 video de prueba»** en Inicio (con selector de canal si tienes varios activos). «Generar ahora para este canal» en Canales también hace 1 solo video.
- **Arreglado:** con el plan gratis de Groq, «Rate limit reached… try again in 1.4s» hacía saltar la verificación de datos; ahora espera lo que pide Groq y lo intenta de nuevo.

## 1.7.0
- **Motor Claude (nuevo):** tu suscripción de Claude (Pro o Max) dibuja cada video a la medida, con la calidad de los ejemplos que hicimos (procesador, sal, galletas, parodia): un mundo continuo donde la cámara viaja, personajes con cara, un "hilo" que conecta la historia (medidor, carrera, contador), todo sincronizado con cada palabra de la voz y unos 50 efectos de sonido. Se elige por canal en Canales → Estilo del video → **Claude**.
- **Claude se revisa solo:** después de dibujar, el programa compila el video y le manda hojas con fotogramas; Claude corrige lo que se vea mal (texto encimado, escenas vacías, cosas fuera de pantalla). De 0 a 3 rondas (2 por defecto).
- **Ajustes → Claude:** botones para instalar Claude Code y para iniciar sesión con tu cuenta (sin claves), probar la conexión, elegir el modelo y las rondas de revisión.
- **Respaldo:** si Claude no puede (sin sesión, o llegaste al límite de tu plan), el video se hace con el motor Estudio para no perderlo (se puede apagar).
- Funciona con las voces de ElevenLabs, la voz gratis de Microsoft y tu voz grabada. El volumen final queda a −14 LUFS (el estándar de las redes).
- Cada video con Claude tarda unos 10–20 minutos y usa parte del límite de tu plan de Claude (se recupera solo cada pocas horas).

## 1.6.0
- **Animación 2D (nuevo, viene por defecto en el motor Estudio):** colores planos, contornos gruesos, rayos que giran, objetos que rebotan, giran, tiemblan, laten, cruzan o caen, y subtítulos tipo karaoke. El 3D sigue disponible (Canales → Animación).
- **Escenas nuevas (2D y 3D):** comparación con "VS", lista con palomitas que aparecen al decirlas, gráfico de barras con números del guion, y palabras gigantes que golpean la pantalla.
- **Tiempo estimado:** en Inicio y en cada canal ves cuánto va a tardar; mientras genera, ves el tiempo transcurrido, lo que falta y una barra de progreso. El programa mide cada video y se ajusta a la velocidad de tu PC.
- **Acceso desde cualquier lugar:** en Ajustes, un interruptor crea un enlace seguro (túnel gratis de Cloudflare) para abrir el panel desde el celular fuera de casa, con un PIN de 8 dígitos que se bloquea tras 5 intentos. La primera vez descarga cloudflared (unos 50 MB).
- **ElevenLabs:** voces premium por canal (por ejemplo «Jaider»), con el tiempo exacto de cada palabra para los subtítulos. Funciona con los dos motores.

## 1.5.0
- **Arreglado:** «response was cut off at the output token limit» con Groq. El modelo gastaba su espacio pensando; ahora piensa breve, tiene más espacio y, si aun así se corta, se reintenta una vez.
- **Ideas virales (nueva página):** la IA mira lo que está pegando hoy (Google Trends, lo más leído de Wikipedia, Reddit y, con clave gratis, los Shorts de tu nicho con muchas más vistas que suscriptores) y propone temas con un dato sorprendente, puntuados por sorpresa, curiosidad y ganas de compartir. Un clic los agrega a tus temas.
- **Guiones que enganchan:** antes de escribir, la IA investiga el tema (Wikipedia), escribe 10 ganchos y elige el mejor, arma el guion con datos cada vez más sorprendentes y un final que vuelve al inicio (para que se vea en bucle).
- **Editor IA:** califica el guion (gancho, ritmo, novedad, claridad, final) y lo reescribe si saca menos de 8/10.
- **Verificación de datos:** otra IA revisa cada afirmación contra las fuentes y corrige o quita lo dudoso. Las fuentes van en la descripción y el resumen en PARA_SUBIR.txt.
- **5 títulos por video** para probar cuál funciona mejor.
- **Tus vistas:** con la clave de YouTube, la página de ideas muestra tus videos más vistos y la IA aprende de ellos.
- **Más ritmo:** narración más rápida (2,8 palabras por segundo), escenas de 1,5 a 3 segundos, golpe de cámara en la palabra más fuerte, entrada con zoom y destello, números que tiemblan al llegar, y objetos que brotan encima de otros. Nueva duración de 45 s.

## 1.4.1
- **Pixabay en lugar de Pexels:** Pexels pausó las claves nuevas. Ahora puedes poner una clave gratis de Pixabay en Ajustes; si no hay clave de Pexels, los clips salen de Pixabay automáticamente.
- Los canales con estilo Estudio ya no necesitan clave de clips de video.

## 1.4.0
- **Motor Estudio (nuevo estilo de video):** ilustraciones creadas con IA y recortadas, un cerebro de neón, termómetro, moléculas y vapor animados, números grandes que cuentan, etiquetas con el nombre de cada concepto, subtítulos palabra por palabra con recuadro de selección, efectos de sonido y música original. Se elige por canal en Canales → Estilo del video.
- **Director IA:** convierte el guion en escenas de 2 a 4 segundos, reutiliza un objeto principal (cambiándolo) para enganchar, y solo muestra números que están en el guion.
- **Logos en los videos:** cada canal puede tener su logo (PNG). Opcional: solo en temas con ciertas palabras (por ejemplo Hallie's Delights solo en temas de repostería).
- **Ilustraciones gratis:** Cloudflare Workers AI (cuenta gratis, mejor calidad) o Pollinations (sin cuenta). Se configura en Ajustes.
- Los números se dicen en palabras ("140" → "ciento cuarenta") pero en pantalla se ven como cifras.
- Con tu voz grabada, el programa escucha la grabación para poner cada palabra en su momento.
- El instalador ahora incluye Node.js y el motor de video (descarga más grande, una sola vez).

## 1.3.0
- **Duración del video:** en cada canal eliges cuánto dura: 30 s, 1, 1,5, 2, 3, 4, 5, 6, 7, 8, 9 o 10 minutos. El guion se escribe a la medida (unas 156 palabras por minuto en español) y se ajusta solo si queda corto o largo.
- Aviso cuando pasa de 3 minutos: en YouTube ya no cuenta como Short.
- **Guiones con estructura de retención:** gancho con un dato real en la primera frase, frases cortas en "tú", imágenes cotidianas, el porqué explicado con ciencia sencilla, un reto práctico y "Sígueme" al final. Los videos largos se arman por bloques con mini-ganchos.
- Si la IA falla, ya no se usa el mensaje de error como guion.

## 1.2.1
- **Arreglado "Internal Server Error":** pasaba al abrir el .exe directamente desde dentro del ZIP (WinRAR/Windows borran esa carpeta temporal). Ahora el programa te avisa que primero hay que extraer el ZIP.
- Si quedó abierto un panel viejo o dañado, el programa lo cierra solo y abre el bueno.
- Si faltan archivos, se muestra una página clara con los pasos en lugar del error.

## 1.2.0
- **Programa con ventana propia:** TirsoGeneraDinero.exe ya no abre Chrome; se abre en su propia ventana (motor WebView2 de Windows) con su ícono en la barra de tareas. Al cerrarla se cierra el programa.
- Si vuelves a abrir el .exe con el programa abierto, trae la ventana al frente en lugar de abrir otra.
- Recuerda el tamaño y la posición de la ventana.
- Si hay videos generándose y cierras la ventana, pregunta antes de cancelar.
- Cuando termina un trabajo, el botón de la barra de tareas parpadea para avisarte.
- Accesos directos en el Escritorio y en el menú Inicio (se crean solos la primera vez; también desde Ajustes).

## 1.1.0
- **TirsoDrive:** cada video terminado se guarda en un canal de Telegram de TirsoDrive con su título, descripción y hashtags.
- Nueva pantalla **TirsoDrive** en el panel: ver, buscar, descargar y copiar los textos de todos los videos (tuyos y de Ege), y marcarlos como publicados.
- Ajustes › TirsoDrive: cargar el archivo de conexión, canal por defecto y guardado automático.

## 1.0.0
- Primera versión instalable: TirsoGeneraDinero.exe con todo incluido y actualizaciones desde el panel.
