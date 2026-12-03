/* TirsoGeneraDinero — panel (JavaScript sin dependencias). */
'use strict';

// ---------------------------------------------------------------------------
// Textos en español e inglés
// ---------------------------------------------------------------------------
const TEXTOS = {
  es: {
    nav_drive: 'TirsoDrive', drive_titulo: 'TirsoDrive', drive_sub: 'Todos los videos guardados en los canales de Telegram de TirsoDrive, con su título, descripción y hashtags.',
    drive_sincronizar: 'Sincronizar', drive_sincronizando: 'Sincronizando con Telegram…', drive_actualizado: 'Actualizado: {f}', drive_total: '{n} video(s)',
    drive_todos: 'Todos', drive_buscar: 'Buscar por título, tema o hashtag…', drive_vacio: 'Todavía no hay videos', drive_vacio_p: 'Los videos nuevos se guardan aquí automáticamente. Toca "Sincronizar" para traer los de Ege.',
    drive_publicado: 'Publicado', drive_pendiente: 'Sin publicar', drive_cargando_video: 'Trayendo el video desde Telegram…',
    drive_no_conectado: 'Conecta TirsoDrive', drive_paso1: '1. En TirsoDrive abre Ajustes › Programas conectados › Conectar otro programa…',
    drive_paso2: '2. Nombre: TirsoGeneraDinero. Canales (opcional): por ejemplo "Tirso, Ege". TirsoDrive guarda tirsogeneradinero-telegram.json en Descargas\\TirsoDrive.',
    drive_paso3: '3. Carga ese archivo aquí.', drive_paso4: 'Para que Ege vea los videos, agrégalo a esos canales desde Telegram y pásale el mismo archivo de conexión (es privado).',
    drive_cargar: 'Cargar archivo de conexión', drive_cargar_otro: 'Cargar otro archivo', drive_desconectar: 'Desconectar', drive_desconectar_conf: '¿Desconectar TirsoDrive de este programa? Los videos se quedan en Telegram.',
    drive_conectado: 'Conectado: {p} · bot @{b}', drive_canales: 'Canales: {c}', drive_canal_defecto: 'Canal por defecto', drive_auto: 'Guardar cada video nuevo automáticamente',
    drive_auto_p: 'Si el nombre de un canal de TirsoDrive coincide con el de un canal de video (por ejemplo "Tirso"), se usa ese; si no, el de por defecto.',
    drive_guardado: 'Guardado en TirsoDrive', drive_guardar: 'Guardar en TirsoDrive', drive_subiendo: 'Subiendo a TirsoDrive…', drive_solo_pc: 'Solo se puede cargar desde la PC.',
    nav_inicio: 'Inicio', prov_voz: 'Servicio de voz', prov_edge: 'Edge (gratis)', prov_eleven: 'ElevenLabs', eleven_voz: 'Voz de ElevenLabs', eleven_sin: 'Agrega tu clave de ElevenLabs en Ajustes y, en elevenlabs.io, añade las voces que quieras (por ejemplo «Jaider») a «My Voices».', eleven_t: 'ElevenLabs · voces premium (plan gratis sin uso comercial)', est_total: 'Tiempo estimado: {t} ({n} videos, unos {v} cada uno)', est_uno: 'Tiempo estimado por video: {t}', est_aprox: ' · aproximado; se ajusta solo a tu PC después de 2 videos', transcurrido: 'Transcurrido {t}', quedan: 'quedan {t}', casi: 'ya casi', remoto_t: 'Acceso desde cualquier lugar (internet)', remoto_p: 'Crea un enlace seguro (túnel gratis de Cloudflare) para abrir el panel desde el celular aunque no estés en casa. La PC debe quedar encendida con el programa abierto. El enlace cambia cada vez y pide un PIN de 8 dígitos.', remoto_url: 'Enlace', remoto_pin: 'PIN', remoto_aviso: 'Apágalo cuando no lo uses. Tras 5 PIN incorrectos se bloquea 15 minutos.', remoto_abriendo: 'Abriendo el túnel…', copiar: 'Copiar', copiado: 'Copiado', estilo_vis: 'Animación', estilo_2d: '2D caricatura', estilo_2d_p: 'Colores planos, rebotes, listas, comparaciones y palabras que golpean', estilo_3d: '3D', estilo_3d_p: 'Ilustraciones con luz, brillo y profundidad', nav_ideas: 'Ideas virales', ideas_titulo: 'Ideas virales', ideas_sub: 'La IA mira lo que está pegando hoy (Google Trends, Wikipedia, Reddit y YouTube) y propone temas con un dato sorprendente, puntuados para tu canal.', ideas_buscar: 'Buscar ideas nuevas', ideas_vacio: 'Todavía no hay ideas para este canal. Pulsa «Buscar ideas nuevas».', ideas_agregar: '+ Agregar a temas', ideas_agregada: 'En la lista de temas', ideas_descartar: 'Descartar', ideas_gancho: 'Gancho', ideas_dato: 'Dato clave', ideas_porque: 'Por qué funciona', ideas_yt: 'Tip: con una clave gratis de YouTube (Ajustes) también verás qué Shorts de tu nicho están explotando y cuántas vistas tienen tus videos.', rend_titulo: 'Tus videos con más vistas', rend_vacio: 'Cuando publiques y pegues el link de cada video, aquí verás sus vistas.', rend_actualizar: 'Actualizar vistas', vistas: 'vistas', youtube_t: 'YouTube Data API · ideas y vistas (opcional)', nav_grabar: 'Grabar voz', nav_canales: 'Canales', nav_ajustes: 'Ajustes',
    idioma: 'Idioma', tema: 'Tema', claro: 'Claro', oscuro: 'Oscuro',
    pc_lista: 'Todo listo para generar', pc_faltan: 'Faltan claves en Ajustes',
    hola: 'Hola', hoy_titulo: 'Videos de hoy',
    hoy_texto: 'Se hace todo solo para tus canales activos: guion, voz de ElevenLabs y video. Si el canal publica solo, también se suben a tus redes en su horario.',
    hoy_boton: 'Generar videos de hoy', faltan_claves: 'Primero agrega tu clave gratis de Groq y una de Pixabay (o usa el estilo Estudio).', ir_ajustes: 'Ir a Ajustes', uno_boton: 'Generar 1 video de prueba', propio_titulo: 'Tu propio tema', propio_texto: 'Escribe una idea o pregunta y el programa hace el video completo con ese tema.', propio_ejemplo: 'Ej.: ¿Hace daño dejar el celular siempre conectado al cargador?', propio_boton: 'Hacer video con mi tema', propio_canal: 'Canal para tu tema', propio_vacio: 'Escribe primero tu tema', uno_canal: 'Canal para el video de prueba', voz_principal: 'Voz del narrador (ElevenLabs)', voz_escuchar: '▶ Escuchar', voz_otras: 'Otras opciones de voz (voz gratis)', voz_usa_otra: 'Este canal usa {v}.', voz_usar_eleven: 'Usar ElevenLabs', voz_edge_n: 'la voz gratis de Microsoft', voz_mia_n: 'tu voz grabada',
    eleven_falta_t: 'Conecta ElevenLabs para voces naturales', eleven_falta_p: 'Pega tu clave en Ajustes y todos los canales usarán tus voces de «My Voices».', avanzado: 'Avanzado (opcional)', avanzado_p: 'Clips de stock, ilustraciones del motor Estudio y estadísticas de YouTube.', vozia_t: 'Estos canales esperan que grabes tu voz: {c}', vozia_p: 'Pásalos a voz IA y el botón verde hará todo solo: guion, voz de ElevenLabs y video.', vozia_boton: 'Usar voz IA en todos', vozia_listo: 'Listo: {c} ahora usan voz IA', vozia_eleven: ' (ElevenLabs)',
    completar_ia_t: 'Tienes {n} guion(es) esperando tu voz', completar_ia_p: 'Termínalos ahora con voz IA: se hacen los videos sin grabar nada.', completar_ia_boton: 'Terminar con voz IA',
    sin_canales_activos: 'No hay canales activos. Activa uno en Canales.',
    paso1: 'Generados hoy', paso1_p: 'Guiones o videos creados hoy',
            paso4: 'Publicados', paso4_p: 'Este mes',
    tus_canales: 'Tus canales', ver_todos: 'Ver todos', temas_restantes: 'Temas restantes',
    activo: 'Activo', pausado: 'Pausado', mi_voz: 'Voz grabada', voz_ia: 'Voz IA',
    trabajando: 'Trabajando…', trabajo_ok: 'Terminado', trabajo_error: 'Terminó con errores', cancelar: 'Cancelar', cerrar: 'Cerrar',
    trabajo_generar: 'Generando videos', trabajo_completar: 'Armando video con tu voz', trabajo_ideas: 'Buscando ideas virales', trabajo_estadisticas: 'Actualizando vistas',
    ocupado: 'Ya hay un trabajo en curso. Espera a que termine.',
    // Grabar
    grabar_titulo: 'Grabar tu voz', grabar_sub: '{n} guion(es) esperan tu grabación. Lee el texto en voz alta y sube el audio.',
    grabar_vacio: 'No hay guiones para grabar', grabar_vacio_p: 'Cuando generes videos de un canal con "voz grabada", los guiones aparecerán aquí.',
    ahora: 'AHORA', siguiente: 'EN COLA', lectura: '≈ {s} segundos de lectura',
    guion_leer: 'GUION PARA LEER', letra_menos: 'Letra más pequeña', letra_mas: 'Letra más grande', teleprompter: 'Teleprompter',
    opcion_a: 'Opción A: grabar aquí', opcion_a_p: 'Usa el micrófono de la PC. Vuelve a grabar las veces que quieras.',
    empezar_grabar: 'Empezar a grabar', detener: 'Detener', usar_grabacion: 'Usar esta grabación', descartar: 'Descartar',
    mic_no_disponible: 'Para grabar aquí abre el panel en la PC. En el celular usa la opción B.',
    mic_error: 'No se pudo usar el micrófono. Revisa los permisos del navegador.',
    opcion_b: 'Opción B: subir un audio', opcion_b_p: 'Graba con la grabadora del celular y elige el archivo, o arrástralo aquí.',
    elegir_archivo: 'Elegir archivo', subiendo: 'Subiendo…', voz_lista: 'Grabación lista: {f}', escuchar: 'Escuchar',
    consejo: 'Consejo: lugar silencioso, celular a 20 cm de la boca, habla con energía.',
    armar_video: 'Armar video', iniciar: 'Iniciar', pausar: 'Pausar', velocidad: 'Velocidad',
    // Subir
        subir_vacio: 'No hay videos listos', subir_vacio_p: 'Los videos terminados aparecerán aquí.',
    nav_subir: "Mis videos", subir_titulo: "Mis videos", subir_sub: "Todos tus videos con su título, descripción y en qué redes ya se publicaron.", paso2: "Programados", paso2_p: "Se publican solos", paso3: "Sin publicar", paso3_p: "Listos en Mis videos", f_todos: "Todos", f_sin: "Sin publicar", f_prog: "Programados", f_pub: "Publicados", f_err: "Con error", f_vacio: "No hay videos aquí.", abrir_video: "▶ Abrir video", abrir_carpeta_v: "Abrir carpeta", pub_t: "PUBLICACIÓN", pub_ahora: "Publicar ahora", pub_cola: "Programar", pub_quitar: "Quitar de la cola", pub_aprobar: "Aprobar publicación", pub_sin_redes: "Este canal todavía no publica solo. Actívalo en Canales → {c} → Publicación automática.", est_publicado: "Publicado", est_programado: "Programado · {h}", est_espera: "Espera tu aprobación · {h}", est_error: "Error", est_sin: "Sin programar", sin_video: "Este guion quedó esperando una grabación. Termínalo con voz IA desde Inicio.", programado_ok: "Programado", publicando: "Publicando…", varios_t: "Generar varios videos", varios_p: "Elige cuántos y en qué canal. Con «Solo guardarlos» quedan en Mis videos sin publicarse.", varios_cant: "Cantidad", varios_guardar: "Solo guardarlos (no publicar)", varios_boton: "Generar", publica_solo: "Publica solo", auto_t: "Publicación automática", auto_p: "Los videos de este canal se suben solos, repartidos en el horario que elijas.", auto_activar: "Publicar automáticamente los videos nuevos", yt_conectar: "Conectar YouTube", meta_conectar: "Conectar", meta_token: "Pega aquí el token de Meta (Facebook)", desconectar: "Desconectar", privacidad: "Privacidad en YouTube", priv_public: "Público", priv_unlisted: "Oculto", priv_private: "Privado", aprobar_t: "Esperar mi aprobación antes de publicar cada video", ventana: "Publicar entre las", y_las: "y las", falta_google: "Primero pon el ID y el secreto de Google en Ajustes → Publicación automática.", elegir_pagina: "Ese token tiene varias Páginas. Elige la de este canal:", no_conectado: "sin conectar", conectado_como: "conectado: {n}", yt_otra: "+ Otra cuenta de YouTube", meta_otra: "+ Agregar", varias_cuentas: "Puedes conectar varias cuentas por red: el video se publica en todas las cuentas marcadas. Para otra cuenta de Instagram/Facebook, pega un token y elige su Página.", yt_abierto: "Se abrió Google en tu navegador. Inicia sesión con la cuenta del canal y acepta; luego vuelve aquí.", actualizar: "Actualizar", pubaj_t: "Publicación automática (YouTube, Instagram, Facebook)", pubaj_p: "Pon estas claves una sola vez. Después, en cada canal conectas su cuenta.", g_id: "ID de cliente de Google", g_sec: "Secreto de cliente de Google", m_id: "Identificador de la app de Meta", m_sec: "Clave secreta de la app de Meta", guia_google: "Cómo conseguir las claves de Google (YouTube)", guia_meta: "Cómo conseguir las claves de Meta (Instagram y Facebook)", 
    titulo: 'TÍTULO', descripcion: 'DESCRIPCIÓN + HASHTAGS', copiar: 'Copiar', copiado: 'Copiado', por_red: 'PARA CADA RED SOCIAL', red_texto: 'Descripción + hashtags', red_tags: 'Solo hashtags', otros_titulos: 'OTROS TÍTULOS', comentario_fijado: 'COMENTARIO FIJADO', 
    antes_publicar: 'ANTES DE PUBLICAR', chk1: 'Vi el video completo y los clips coinciden', chk2: 'Los datos del guion son correctos',
    chk3: 'Público: "No, no es contenido para niños"',
    chk_ia: 'La voz es de IA: marca "Contenido alterado o sintético: Sí"', voz_real_nota: 'Voz real: márcalo como sintético solo si hay imágenes realistas hechas con IA.',
    enviar_telegram: 'Enviar al celular (Telegram)', descargar: 'Descargar video', marcar_publicado: 'Marcar como publicado',
    link_youtube: 'Link del video publicado (opcional)', guardar: 'Guardar', enviado: 'Enviado a Telegram',
    telegram_falta: 'Conecta Telegram en Ajustes primero.', publicado_ok: '¡Publicado! Buen trabajo.',
    descartar_video: 'Descartar', descartar_conf: '¿Descartar este video? Se moverá a salida/_descartados.',
    abrir_youtube: 'Abrir YouTube para subir', pasos_movil: 'Desde el celular: 1) descarga el video, 2) copia el título, 3) copia la descripción, 4) abre YouTube.',
    publicados_recientes: 'Publicados recientemente', ver_link: 'Ver en YouTube',
    // Canales
    canales_titulo: 'Canales', canales_sub: 'Cada canal tiene su propio estilo para que ninguno se parezca a otro.',
    nuevo_canal: '+ Nuevo canal', nombre_canal: 'Nombre del canal', videos_dia: 'Videos por día', nicho: '¿De qué trata? (nicho)', duracion: 'Duración del video', motor: 'Estilo del video', motor_clasico: 'Clásico', motor_clasico_p: 'Clips de stock (Pixabay/Pexels) · rápido', motor_estudio: 'Estudio', motor_estudio_p: 'Ilustraciones animadas, números y subtítulos palabra por palabra', motor_claude: 'Claude', motor_claude_p: 'Premium: Claude investiga, dirige y dibuja cada video a la medida (45–60 min por video)', motor_masivo: 'Masivo 2.5D', motor_masivo_p: 'Para muchos videos: Claude investiga y dirige; el programa anima con su biblioteca de escenas 2.5D (unos 10–15 min por video)', claude_no: 'El motor Claude no está listo: {m}',
    claude_t: 'Claude · motor de videos a la medida', claude_p: 'Usa tu suscripción de Claude (Pro o Max) con Claude Code instalado en esta PC. No necesita clave: inicias sesión una vez con tu cuenta. Cada video usa parte del límite de tu plan.',
    claude_instalado: 'Claude Code {v}', claude_no_instalado: 'Claude Code no está instalado', claude_sesion: 'Sesión iniciada', claude_sin_sesion: 'Sin sesión', claude_instalar: '1. Instalar Claude Code', claude_iniciar: '2. Iniciar sesión',
    claude_instalar_p: 'Se abre una ventana azul (PowerShell) que lo instala. Cuando diga que terminó, ciérrala y pulsa «Iniciar sesión».', claude_iniciar_p: 'Se abre una ventana y tu navegador: entra con tu cuenta de Claude y vuelve aquí.',
    claude_actualizar: 'Revisar de nuevo', claude_modelo: 'Modelo', claude_modelo_def: 'El de tu plan (recomendado)', claude_revisiones: 'Revisiones con fotogramas', claude_rev_0: 'Ninguna (más rápido)', claude_rev_n: '{n} ronda(s)',
    claude_respaldo: 'Si Claude falla (límite del plan, sin sesión…), hacer el video con el motor Estudio', claude_director: 'Claude Director 2.0: Claude investiga el tema y escribe una producción detallada (guion, 30–40 planos 2.5D, miniatura y textos) antes de animar', claude_solo_pc: 'Esto solo se puede hacer desde la PC.',
    motor_no: 'El motor Estudio no está listo en esta PC: {m}', logo: 'Logo en el video', logo_subir: 'Subir logo (PNG)', logo_quitar: 'Quitar', logo_palabras: 'Solo en temas con estas palabras (vacío = siempre)', logo_p: 'Va en una esquina y al final del video (motor Estudio).',
    imagenes_t: 'Ilustraciones (motor Estudio)', imagenes_p: 'Gratis. Cloudflare da mejor calidad (cuenta gratis, unas 230 imágenes al día). Pollinations funciona sin cuenta pero es más lento.', proveedor: 'Servicio', cf_cuenta: 'Account ID de Cloudflare', cf_token: 'Token de Workers AI', poll_clave: 'Clave de Pollinations (opcional)', dur_short: 'Short / Reel · unas {p} palabras', dur_largo: 'Más de 3 min: en YouTube ya no cuenta como Short (video normal) · unas {p} palabras', seg: 's',
    canal_activo: 'Canal activo', voz: 'Voz', voz_grabada: 'Mi voz (grabada)', voz_grabada_p: 'Recomendado: canal más auténtico',
    voz_auto: 'Voz automática', voz_auto_p: 'Gratis · marcar "contenido sintético"', voz_elegir: 'Voz automática', velocidad_voz: 'Velocidad',
    estilo_guion: 'Estilo del guion', hashtags: 'Hashtags fijos (separados por espacio)', firma: 'Firma al final de la descripción',
    temas_pendientes: 'Temas pendientes ({n})', agregar_tema: 'Escribe un tema nuevo…', agregar: 'Agregar', quitar: 'Quitar',
    sugerir: 'Sugerir 10 temas con IA', sugiriendo: 'Pensando temas…', sugerencias: 'Sugerencias: elige las que te gusten',
    agregar_seleccion: 'Agregar seleccionados', ver_todos_n: 'Ver todos ({n})', ver_menos: 'Ver menos', sin_temas: 'No quedan temas. Agrega algunos o pide sugerencias.',
    estilo_sub: 'ESTILO DE SUBTÍTULOS', color: 'Color', fuente: 'Fuente', tamano: 'Tamaño', posicion: 'Posición',
    pos_arriba: 'Arriba', pos_centro: 'Centro', pos_dos_tercios: 'Abajo (2/3)', pos_abajo: 'Abajo',
    modo_palabra: 'Palabra por palabra', modo_frase: 'Frase completa', animacion: 'Animación rebote',
    musica: 'MÚSICA DE FONDO', canciones: '{n} canción(es)', agregar_canciones: 'Agregar canciones',
    musica_ayuda: 'Usa música libre de derechos (Biblioteca de audio de YouTube Studio).',
    guardar_cambios: 'Guardar cambios', guardado: 'Guardado', generar_canal: 'Generar ahora para este canal',
    nuevo_canal_titulo: 'Nuevo canal', crear: 'Crear canal', texto_muestra: '¿Sabías que…',
    // Ajustes
    ajustes_titulo: 'Ajustes', idioma_tema: 'Idioma y apariencia', idioma_tema_p: 'Se aplica al instante en este navegador.',
    conexiones: 'Conexiones (gratis)', groq_t: 'Groq · escribe los guiones', pexels_t: 'Pexels · clips de video (claves nuevas pausadas)', pixabay_t: 'Pixabay · clips de video (recomendado)',
    telegram_t: 'Telegram · recibir videos en el celular', conectado: 'Conectado', sin_conectar: 'Sin conectar',
    clave_actual: 'Clave: {k}', sin_clave: 'Sin clave', cambiar: 'Cambiar', probar: 'Probar', probando: 'Probando…',
    pega_clave: 'Pega la clave aquí', como_conseguir: 'Cómo conseguirla', prueba_ok: 'Funciona correctamente', prueba_mal: 'No funcionó: {m}',
    telegram_paso1: '1. En Telegram habla con @BotFather, escribe /newbot y copia el token.',
    telegram_paso2: '2. Abre tu bot nuevo y envíale "hola".', telegram_paso3: '3. Toca "Buscar mi chat".',
    buscar_chat: 'Buscar mi chat', chat_ok: 'Chat encontrado. Te enviamos un mensaje de prueba.', chat_mal: 'No encontré tu mensaje. Envía "hola" a tu bot y vuelve a intentar.',
    diario: 'Generar automáticamente cada día', diario_p: 'La PC debe estar encendida a esa hora.',
    hora: 'Hora', solo_windows: 'Disponible solo en Windows.', programado: 'Programado todos los días a las {h}', desprogramado: 'Generación automática desactivada',
    carpeta: 'Carpeta de videos', abrir_carpeta: 'Abrir carpeta', actualizaciones: 'Actualizaciones', ver_github: 'Ver en GitHub',
    version: 'Versión {v}', act_titulo: 'Actualizaciones', act_buscar: 'Buscar actualizaciones', act_buscando: 'Buscando…',
    act_al_dia: 'Tienes la última versión ({v}).', act_nueva: 'Nueva versión disponible: {v}', act_ahora: 'Actualizar ahora',
    act_rapida: 'Actualización rápida · {mb} MB', act_completa: 'Actualización completa · {mb} MB',
    act_nota: 'Tus canales, videos y claves no se tocan. El panel se cerrará y volverá a abrirse solo.',
    act_fuente: 'Estás usando la versión de código. Descarga la versión nueva desde GitHub.', act_ver_github: 'Abrir GitHub',
    act_sin_versiones: 'Todavía no hay versiones publicadas en GitHub.', act_sin_conexion: 'No se pudo conectar con GitHub. Revisa tu internet.',
    act_descargando: 'Descargando actualización… {p}%', act_verificando: 'Verificando archivo…', act_preparando: 'Preparando…',
    act_reiniciando: 'Instalando y reiniciando… esta página se recargará sola.', act_error: 'La actualización falló: {m}', act_listo: '¡Actualizado a la versión {v}!', act_fallo_t: 'La actualización a la versión {v} no se pudo terminar ({m}). Tu programa sigue funcionando con la versión anterior. Cierra el programa y vuelve a intentarlo desde Ajustes → Actualizaciones.',
    celular_titulo: 'Acceso desde el celular', celular_p: 'Abre el panel desde el celular conectado al mismo Wi-Fi, protegido con PIN.',
    celular_dir: 'Dirección: {u}', celular_pin: 'PIN: {p}', celular_reiniciar: 'Reinicia el panel para aplicar el cambio.', reiniciar: 'Reiniciar panel',
    reinicio_manual: 'Cierra el panel y vuelve a abrirlo (PANEL_CELULAR.bat para el celular).', reiniciando: 'Reiniciando el panel…',
    accesos: 'Crear accesos directos', accesos_ok: 'Listo: acceso directo en el Escritorio y en el menú Inicio.', cerrar_panel: 'Cerrar panel', cerrar_conf: '¿Cerrar el panel? Para volver, abre TirsoGeneraDinero otra vez.', panel_cerrado: 'Panel cerrado',
    panel_cerrado_p: 'Ya puedes cerrar esta pestaña. Para volver, abre TirsoGeneraDinero.', datos_en: 'Tus datos: {d}',
    error: 'Algo salió mal: {m}', cargando: 'Cargando…'
  },
  en: {
    nav_drive: 'TirsoDrive', drive_titulo: 'TirsoDrive', drive_sub: 'All videos saved in the TirsoDrive Telegram channels, with their title, description and hashtags.',
    drive_sincronizar: 'Sync', drive_sincronizando: 'Syncing with Telegram…', drive_actualizado: 'Updated: {f}', drive_total: '{n} video(s)',
    drive_todos: 'All', drive_buscar: 'Search by title, topic or hashtag…', drive_vacio: 'No videos yet', drive_vacio_p: 'New videos are saved here automatically. Tap "Sync" to bring Ege\'s too.',
    drive_publicado: 'Published', drive_pendiente: 'Not published', drive_cargando_video: 'Fetching the video from Telegram…',
    drive_no_conectado: 'Connect TirsoDrive', drive_paso1: '1. In TirsoDrive open Settings › Connected programs › Connect another program…',
    drive_paso2: '2. Name: TirsoGeneraDinero. Channels (optional): for example "Tirso, Ege". TirsoDrive saves tirsogeneradinero-telegram.json in Downloads\\TirsoDrive.',
    drive_paso3: '3. Load that file here.', drive_paso4: 'For Ege to see the videos, add him to those channels in Telegram and give him the same connection file (keep it private).',
    drive_cargar: 'Load connection file', drive_cargar_otro: 'Load another file', drive_desconectar: 'Disconnect', drive_desconectar_conf: 'Disconnect TirsoDrive from this program? The videos stay in Telegram.',
    drive_conectado: 'Connected: {p} · bot @{b}', drive_canales: 'Channels: {c}', drive_canal_defecto: 'Default channel', drive_auto: 'Save every new video automatically',
    drive_auto_p: 'If a TirsoDrive channel name matches a video channel (for example "Tirso"), that one is used; otherwise the default.',
    drive_guardado: 'Saved in TirsoDrive', drive_guardar: 'Save to TirsoDrive', drive_subiendo: 'Uploading to TirsoDrive…', drive_solo_pc: 'Can only be loaded from the PC.',
    nav_inicio: 'Home', prov_voz: 'Voice service', prov_edge: 'Edge (free)', prov_eleven: 'ElevenLabs', eleven_voz: 'ElevenLabs voice', eleven_sin: 'Add your ElevenLabs key in Settings and, on elevenlabs.io, add the voices you want (e.g. “Jaider”) to “My Voices”.', eleven_t: 'ElevenLabs · premium voices (free plan has no commercial use)', est_total: 'Estimated time: {t} ({n} videos, about {v} each)', est_uno: 'Estimated time per video: {t}', est_aprox: ' · approximate; it adapts to your PC after 2 videos', transcurrido: 'Elapsed {t}', quedan: '{t} left', casi: 'almost done', remoto_t: 'Access from anywhere (internet)', remoto_p: 'Creates a secure link (free Cloudflare tunnel) to open the panel from your phone even when you are away. The PC must stay on with the program open. The link changes each time and asks for an 8-digit PIN.', remoto_url: 'Link', remoto_pin: 'PIN', remoto_aviso: 'Turn it off when not in use. After 5 wrong PINs it locks for 15 minutes.', remoto_abriendo: 'Opening the tunnel…', copiar: 'Copy', copiado: 'Copied', estilo_vis: 'Animation', estilo_2d: '2D cartoon', estilo_2d_p: 'Flat colors, bounces, lists, comparisons and words that hit', estilo_3d: '3D', estilo_3d_p: 'Illustrations with light, glow and depth', nav_ideas: 'Viral ideas', ideas_titulo: 'Viral ideas', ideas_sub: 'The AI looks at what is trending today (Google Trends, Wikipedia, Reddit and YouTube) and proposes topics with a surprising fact, scored for your channel.', ideas_buscar: 'Find new ideas', ideas_vacio: 'No ideas for this channel yet. Press “Find new ideas”.', ideas_agregar: '+ Add to topics', ideas_agregada: 'In the topic list', ideas_descartar: 'Dismiss', ideas_gancho: 'Hook', ideas_dato: 'Key fact', ideas_porque: 'Why it works', ideas_yt: 'Tip: with a free YouTube key (Settings) you will also see which Shorts in your niche are exploding and how many views your videos get.', rend_titulo: 'Your most viewed videos', rend_vacio: 'When you publish and paste each video link, you will see its views here.', rend_actualizar: 'Refresh views', vistas: 'views', youtube_t: 'YouTube Data API · ideas and views (optional)', nav_grabar: 'Record voice', nav_canales: 'Channels', nav_ajustes: 'Settings',
    idioma: 'Language', tema: 'Theme', claro: 'Light', oscuro: 'Dark',
    pc_lista: 'Ready to generate', pc_faltan: 'Keys missing in Settings',
    hola: 'Hi', hoy_titulo: "Today's videos",
    hoy_texto: 'Everything is done for your active channels: script, ElevenLabs voice and video. If the channel auto-publishes, they also go up to your networks on schedule.',
    hoy_boton: "Generate today's videos", faltan_claves: 'First add your free Groq key and a Pixabay key (or use the Studio style).', ir_ajustes: 'Go to Settings', uno_boton: 'Generate 1 test video', propio_titulo: 'Your own topic', propio_texto: 'Type an idea or question and the app makes the whole video about it.', propio_ejemplo: 'E.g.: Is it bad to leave my phone always plugged in?', propio_boton: 'Make video with my topic', propio_canal: 'Channel for your topic', propio_vacio: 'Type your topic first', uno_canal: 'Channel for the test video', voz_principal: 'Narrator voice (ElevenLabs)', voz_escuchar: '▶ Listen', voz_otras: 'Other voice options (free voice)', voz_usa_otra: 'This channel uses {v}.', voz_usar_eleven: 'Use ElevenLabs', voz_edge_n: 'the free Microsoft voice', voz_mia_n: 'your recorded voice',
    eleven_falta_t: 'Connect ElevenLabs for natural voices', eleven_falta_p: 'Paste your key in Settings and every channel will use your “My Voices”.', avanzado: 'Advanced (optional)', avanzado_p: 'Stock clips, Studio engine illustrations and YouTube stats.', vozia_t: 'These channels wait for you to record your voice: {c}', vozia_p: 'Switch them to AI voice and the green button does everything: script, ElevenLabs voice and video.', vozia_boton: 'Use AI voice on all', vozia_listo: 'Done: {c} now use AI voice', vozia_eleven: ' (ElevenLabs)',
    completar_ia_t: 'You have {n} script(s) waiting for your voice', completar_ia_p: 'Finish them now with AI voice: the videos are made without recording anything.', completar_ia_boton: 'Finish with AI voice',
    sin_canales_activos: 'No active channels. Turn one on in Channels.',
    paso1: 'Created today', paso1_p: 'Scripts or videos made today',
            paso4: 'Published', paso4_p: 'This month',
    tus_canales: 'Your channels', ver_todos: 'See all', temas_restantes: 'Topics left',
    activo: 'Active', pausado: 'Paused', mi_voz: 'Recorded voice', voz_ia: 'AI voice',
    trabajando: 'Working…', trabajo_ok: 'Done', trabajo_error: 'Finished with errors', cancelar: 'Cancel', cerrar: 'Close',
    trabajo_generar: 'Generating videos', trabajo_completar: 'Building video with your voice', trabajo_ideas: 'Finding viral ideas', trabajo_estadisticas: 'Refreshing views',
    ocupado: 'A job is already running. Please wait for it to finish.',
    grabar_titulo: 'Record your voice', grabar_sub: '{n} script(s) waiting for your recording. Read the text aloud and upload the audio.',
    grabar_vacio: 'No scripts to record', grabar_vacio_p: 'When you generate videos for a "recorded voice" channel, scripts will show up here.',
    ahora: 'NOW', siguiente: 'QUEUED', lectura: '≈ {s} seconds to read',
    guion_leer: 'SCRIPT TO READ', letra_menos: 'Smaller text', letra_mas: 'Larger text', teleprompter: 'Teleprompter',
    opcion_a: 'Option A: record here', opcion_a_p: "Use the PC's microphone. Record again as many times as you like.",
    empezar_grabar: 'Start recording', detener: 'Stop', usar_grabacion: 'Use this recording', descartar: 'Discard',
    mic_no_disponible: 'To record here, open the panel on the PC. On the phone use option B.',
    mic_error: "Couldn't use the microphone. Check the browser permissions.",
    opcion_b: 'Option B: upload audio', opcion_b_p: "Record with your phone's voice recorder and pick the file, or drag it here.",
    elegir_archivo: 'Choose file', subiendo: 'Uploading…', voz_lista: 'Recording ready: {f}', escuchar: 'Listen',
    consejo: 'Tip: quiet room, phone 20 cm from your mouth, speak with energy.',
    armar_video: 'Build video', iniciar: 'Start', pausar: 'Pause', velocidad: 'Speed',
        subir_vacio: 'No videos ready', subir_vacio_p: 'Finished videos will show up here.',
    nav_subir: "My videos", subir_titulo: "My videos", subir_sub: "All your videos with their title, description and where they were published.", paso2: "Scheduled", paso2_p: "They publish themselves", paso3: "Not published", paso3_p: "Ready in My videos", f_todos: "All", f_sin: "Not published", f_prog: "Scheduled", f_pub: "Published", f_err: "With errors", f_vacio: "No videos here.", abrir_video: "▶ Open video", abrir_carpeta_v: "Open folder", pub_t: "PUBLISHING", pub_ahora: "Publish now", pub_cola: "Schedule", pub_quitar: "Remove from queue", pub_aprobar: "Approve", pub_sin_redes: "This channel does not publish by itself yet. Turn it on in Channels → {c} → Automatic publishing.", est_publicado: "Published", est_programado: "Scheduled · {h}", est_espera: "Waiting for your approval · {h}", est_error: "Error", est_sin: "Not scheduled", sin_video: "This script was waiting for a recording. Finish it with AI voice from Home.", programado_ok: "Scheduled", publicando: "Publishing…", varios_t: "Generate several videos", varios_p: "Choose how many and which channel. With “Only save them” they stay in My videos without being published.", varios_cant: "Amount", varios_guardar: "Only save them (do not publish)", varios_boton: "Generate", publica_solo: "Auto-publishes", auto_t: "Automatic publishing", auto_p: "This channel’s videos upload by themselves, spread over the hours you choose.", auto_activar: "Publish new videos automatically", yt_conectar: "Connect YouTube", meta_conectar: "Connect", meta_token: "Paste the Meta (Facebook) token here", desconectar: "Disconnect", privacidad: "YouTube privacy", priv_public: "Public", priv_unlisted: "Unlisted", priv_private: "Private", aprobar_t: "Wait for my approval before publishing each video", ventana: "Publish between", y_las: "and", falta_google: "First enter the Google client ID and secret in Settings → Automatic publishing.", elegir_pagina: "That token has several Pages. Choose this channel’s:", no_conectado: "not connected", conectado_como: "connected: {n}", yt_otra: "+ Another YouTube account", meta_otra: "+ Add", varias_cuentas: "You can connect several accounts per network: the video is published to all of them. For another Instagram/Facebook account, paste a token and choose its Page.", yt_abierto: "Google opened in your browser. Sign in with the channel account and accept; then come back here.", actualizar: "Refresh", pubaj_t: "Automatic publishing (YouTube, Instagram, Facebook)", pubaj_p: "Enter these keys once. Then connect each channel’s account.", g_id: "Google client ID", g_sec: "Google client secret", m_id: "Meta app ID", m_sec: "Meta app secret", guia_google: "How to get the Google keys (YouTube)", guia_meta: "How to get the Meta keys (Instagram and Facebook)", 
    titulo: 'TITLE', descripcion: 'DESCRIPTION + HASHTAGS', copiar: 'Copy', copiado: 'Copied', por_red: 'FOR EACH SOCIAL NETWORK', red_texto: 'Description + hashtags', red_tags: 'Hashtags only', otros_titulos: 'OTHER TITLES', comentario_fijado: 'PINNED COMMENT', 
    antes_publicar: 'BEFORE PUBLISHING', chk1: 'I watched the whole video and the clips match', chk2: 'The script facts are correct',
    chk3: 'Audience: "No, it\'s not made for kids"',
    chk_ia: 'AI voice: set "Altered or synthetic content: Yes"', voz_real_nota: 'Real voice: only mark it as synthetic if it shows realistic AI-made images.',
    enviar_telegram: 'Send to phone (Telegram)', descargar: 'Download video', marcar_publicado: 'Mark as published',
    link_youtube: 'Published video link (optional)', guardar: 'Save', enviado: 'Sent to Telegram',
    telegram_falta: 'Connect Telegram in Settings first.', publicado_ok: 'Published! Nice work.',
    descartar_video: 'Discard', descartar_conf: 'Discard this video? It will be moved to salida/_descartados.',
    abrir_youtube: 'Open YouTube to upload', pasos_movil: 'From your phone: 1) download the video, 2) copy the title, 3) copy the description, 4) open YouTube.',
    publicados_recientes: 'Recently published', ver_link: 'View on YouTube',
    canales_titulo: 'Channels', canales_sub: 'Each channel has its own style so none looks like another.',
    nuevo_canal: '+ New channel', nombre_canal: 'Channel name', videos_dia: 'Videos per day', nicho: 'What is it about? (niche)', duracion: 'Video length', motor: 'Video style', motor_clasico: 'Classic', motor_clasico_p: 'Stock clips (Pixabay/Pexels) · fast', motor_estudio: 'Studio', motor_estudio_p: 'Animated illustrations, numbers and word-by-word captions', motor_claude: 'Claude', motor_claude_p: 'Premium: Claude researches, directs and draws each video to measure (45–60 min per video)', motor_masivo: 'Mass 2.5D', motor_masivo_p: 'For many videos: Claude researches and directs; the app animates with its 2.5D scene library (about 10–15 min per video)', claude_no: 'The Claude engine is not ready: {m}',
    claude_t: 'Claude · custom video engine', claude_p: 'Uses your Claude subscription (Pro or Max) with Claude Code installed on this PC. No key needed: sign in once with your account. Each video uses part of your plan limit.',
    claude_instalado: 'Claude Code {v}', claude_no_instalado: 'Claude Code is not installed', claude_sesion: 'Signed in', claude_sin_sesion: 'Not signed in', claude_instalar: '1. Install Claude Code', claude_iniciar: '2. Sign in',
    claude_instalar_p: 'A blue window (PowerShell) opens and installs it. When it says it finished, close it and press “Sign in”.', claude_iniciar_p: 'A window and your browser open: sign in with your Claude account and come back here.',
    claude_actualizar: 'Check again', claude_modelo: 'Model', claude_modelo_def: 'Your plan default (recommended)', claude_revisiones: 'Frame reviews', claude_rev_0: 'None (faster)', claude_rev_n: '{n} round(s)',
    claude_respaldo: 'If Claude fails (plan limit, not signed in…), make the video with the Studio engine', claude_director: 'Claude Director 2.0: Claude researches the topic and writes a detailed production (script, 30–40 2.5D shots, thumbnail and texts) before animating', claude_solo_pc: 'This can only be done from the PC.',
    motor_no: 'The Studio engine is not ready on this PC: {m}', logo: 'Logo in the video', logo_subir: 'Upload logo (PNG)', logo_quitar: 'Remove', logo_palabras: 'Only for topics with these words (empty = always)', logo_p: 'Shown in a corner and at the end of the video (Studio engine).',
    imagenes_t: 'Illustrations (Studio engine)', imagenes_p: 'Free. Cloudflare gives better quality (free account, about 230 images a day). Pollinations works without an account but is slower.', proveedor: 'Service', cf_cuenta: 'Cloudflare Account ID', cf_token: 'Workers AI token', poll_clave: 'Pollinations key (optional)', dur_short: 'Short / Reel · about {p} words', dur_largo: 'Over 3 min: on YouTube it is no longer a Short (regular video) · about {p} words', seg: 's',
    canal_activo: 'Channel active', voz: 'Voice', voz_grabada: 'My voice (recorded)', voz_grabada_p: 'Recommended: more authentic channel',
    voz_auto: 'Automatic voice', voz_auto_p: 'Free · mark as "synthetic content"', voz_elegir: 'Automatic voice', velocidad_voz: 'Speed',
    estilo_guion: 'Script style', hashtags: 'Fixed hashtags (space separated)', firma: 'Signature at the end of the description',
    temas_pendientes: 'Pending topics ({n})', agregar_tema: 'Type a new topic…', agregar: 'Add', quitar: 'Remove',
    sugerir: 'Suggest 10 topics with AI', sugiriendo: 'Thinking of topics…', sugerencias: 'Suggestions: pick the ones you like',
    agregar_seleccion: 'Add selected', ver_todos_n: 'See all ({n})', ver_menos: 'See less', sin_temas: 'No topics left. Add some or ask for suggestions.',
    estilo_sub: 'SUBTITLE STYLE', color: 'Color', fuente: 'Font', tamano: 'Size', posicion: 'Position',
    pos_arriba: 'Top', pos_centro: 'Center', pos_dos_tercios: 'Low (2/3)', pos_abajo: 'Bottom',
    modo_palabra: 'Word by word', modo_frase: 'Full sentence', animacion: 'Bounce animation',
    musica: 'BACKGROUND MUSIC', canciones: '{n} song(s)', agregar_canciones: 'Add songs',
    musica_ayuda: 'Use royalty-free music (YouTube Studio Audio Library).',
    guardar_cambios: 'Save changes', guardado: 'Saved', generar_canal: 'Generate now for this channel',
    nuevo_canal_titulo: 'New channel', crear: 'Create channel', texto_muestra: 'Did you know…',
    ajustes_titulo: 'Settings', idioma_tema: 'Language & appearance', idioma_tema_p: 'Applies instantly in this browser.',
    conexiones: 'Connections (free)', groq_t: 'Groq · writes the scripts', pexels_t: 'Pexels · video clips (new keys paused)', pixabay_t: 'Pixabay · video clips (recommended)',
    telegram_t: 'Telegram · get videos on your phone', conectado: 'Connected', sin_conectar: 'Not connected',
    clave_actual: 'Key: {k}', sin_clave: 'No key', cambiar: 'Change', probar: 'Test', probando: 'Testing…',
    pega_clave: 'Paste the key here', como_conseguir: 'How to get it', prueba_ok: 'Working correctly', prueba_mal: "Didn't work: {m}",
    telegram_paso1: '1. In Telegram talk to @BotFather, type /newbot and copy the token.',
    telegram_paso2: '2. Open your new bot and send it "hi".', telegram_paso3: '3. Tap "Find my chat".',
    buscar_chat: 'Find my chat', chat_ok: 'Chat found. We sent you a test message.', chat_mal: "Couldn't find your message. Send \"hi\" to your bot and try again.",
    diario: 'Generate automatically every day', diario_p: 'The PC must be on at that time.',
    hora: 'Time', solo_windows: 'Only available on Windows.', programado: 'Scheduled every day at {h}', desprogramado: 'Automatic generation turned off',
    carpeta: 'Video folder', abrir_carpeta: 'Open folder', actualizaciones: 'Updates', ver_github: 'View on GitHub',
    version: 'Version {v}', act_titulo: 'Updates', act_buscar: 'Check for updates', act_buscando: 'Checking…',
    act_al_dia: 'You have the latest version ({v}).', act_nueva: 'New version available: {v}', act_ahora: 'Update now',
    act_rapida: 'Quick update · {mb} MB', act_completa: 'Full update · {mb} MB',
    act_nota: "Your channels, videos and keys are not touched. The panel will close and reopen by itself.",
    act_fuente: 'You are running the source version. Download the new version from GitHub.', act_ver_github: 'Open GitHub',
    act_sin_versiones: 'No versions published on GitHub yet.', act_sin_conexion: "Couldn't reach GitHub. Check your internet.",
    act_descargando: 'Downloading update… {p}%', act_verificando: 'Verifying file…', act_preparando: 'Preparing…',
    act_reiniciando: 'Installing and restarting… this page will reload by itself.', act_error: 'Update failed: {m}', act_listo: 'Updated to version {v}!', act_fallo_t: 'The update to version {v} could not finish ({m}). Your program still works with the previous version. Close it and try again from Settings → Updates.',
    celular_titulo: 'Phone access', celular_p: 'Open the panel from your phone on the same Wi-Fi, protected with a PIN.',
    celular_dir: 'Address: {u}', celular_pin: 'PIN: {p}', celular_reiniciar: 'Restart the panel to apply the change.', reiniciar: 'Restart panel',
    reinicio_manual: 'Close the panel and open it again (PANEL_CELULAR.bat for phone access).', reiniciando: 'Restarting the panel…',
    accesos: 'Create shortcuts', accesos_ok: 'Done: shortcut on the Desktop and in the Start menu.', cerrar_panel: 'Close panel', cerrar_conf: 'Close the panel? To come back, open TirsoGeneraDinero again.', panel_cerrado: 'Panel closed',
    panel_cerrado_p: 'You can close this tab now. To come back, open TirsoGeneraDinero.', datos_en: 'Your data: {d}',
    error: 'Something went wrong: {m}', cargando: 'Loading…'
  }
};

// Textos del Programador (1.11.0)
Object.assign(TEXTOS.es, {
  nav_programador: 'Programador', nuevo: 'Nuevo',
  prog_titulo: 'Tu horario de videos', prog_sub: 'El programa genera los videos y los sube solo, todos los días, en el horario que pongas aquí. Deja la PC encendida.',
  prog_encendido: 'Programador encendido', prog_apagado: 'Programador apagado',
  prog_videos_dia: 'Videos por día', prog_cuentas: 'Cuentas que reciben cada video', prog_subidas: 'Subidas por día',
  prog_limites: 'Límites por cuenta al día: YouTube 100 · Instagram 50 · Facebook 30',
  prog_aviso_limite: 'Ojo: con este horario pasarías el límite diario de {r} ({l} por cuenta).',
  prog_horario: 'Horario', modo_cada: 'Cada X horas', modo_horas: 'A horas fijas',
  prog_cada: 'Una tanda cada', horas: 'horas', prog_desde: 'empezando a las', prog_por_tanda: 'Videos por tanda', prog_canal: 'Canal',
  prog_turnar: 'Turnar entre canales activos',
  prog_claude: 'Con Claude Pro, «cada 5 horas» encaja con su límite, que se renueva 5 horas después de empezar a usarlo. Si se acaba antes, el programa reintenta cada 30 minutos.',
  prog_agregar: 'Agregar hora', prog_hora: 'Hora', prog_videos: 'Videos', prog_quitar: 'Quitar hora', prog_sin_tandas: 'Agrega al menos una hora.',
  prog_dias: 'Días', dias_cortos: 'L,M,X,J,V,S,D',
  prog_subir: 'Cuándo se sube', subir_listo: 'Apenas esté listo', subir_repartir: 'Repartido en el horario del canal',
  prog_aprobar: 'Pedirme aprobación en Mis videos antes de subir',
  prog_probar: 'Hacer 1 video ahora (prueba)',
  prog_donde: '¿Dónde se suben?', prog_donde_p: 'Cada video se sube a cada cuenta marcada con su título, descripción y hashtags.',
  prog_todas: 'Todas las cuentas conectadas (también las que conectes después)',
  prog_sin_cuentas: 'Todavía no hay cuentas conectadas. Conéctalas en Canales → Publicación automática.',
  prog_ir_canales: 'Ir a Canales',
  prog_proximas: 'Próximas tandas', prog_ultimas: 'Últimas tandas', prog_nada: 'Nada todavía.',
  prog_estado_ok: 'Hecho', prog_estado_error: 'Error', prog_estado_limite: 'Límite de Claude', prog_estado_corriendo: 'Generando…',
  prog_no_disponible: 'El Programador funciona en el programa de Windows (TirsoGeneraDinero.exe).',
  prog_reemplaza: 'Tenías activada la generación de una vez al día. Al encender el Programador, se reemplaza por este horario.',
  prog_guardado: 'Horario guardado', prog_videos_n: '{n} video(s)', hoy: 'hoy', manana: 'mañana',
  prog_proxima: 'Próxima tanda', prog_inicio_t: 'Programador', prog_inicio_apagado: 'Enciende el Programador para que los videos se hagan y se suban solos varias veces al día.',
  prog_inicio_activo: '{q} · {n} video(s) · se suben a {c} cuenta(s)', prog_ver: 'Ver horario', prog_encender: 'Configurar',
  quitar_diario: 'Quitar la tarea diaria antigua ({h})',
  diario_movido: 'La generación automática ahora está en Programador: varias tandas al día y a qué cuentas se suben.'
});
Object.assign(TEXTOS.en, {
  nav_programador: 'Scheduler', nuevo: 'New',
  prog_titulo: 'Your video schedule', prog_sub: 'The program makes the videos and uploads them by itself, every day, on the schedule you set here. Leave the PC on.',
  prog_encendido: 'Scheduler on', prog_apagado: 'Scheduler off',
  prog_videos_dia: 'Videos per day', prog_cuentas: 'Accounts that get each video', prog_subidas: 'Uploads per day',
  prog_limites: 'Daily limits per account: YouTube 100 · Instagram 50 · Facebook 30',
  prog_aviso_limite: 'Careful: this schedule would go over the daily limit of {r} ({l} per account).',
  prog_horario: 'Schedule', modo_cada: 'Every X hours', modo_horas: 'At fixed times',
  prog_cada: 'One batch every', horas: 'hours', prog_desde: 'starting at', prog_por_tanda: 'Videos per batch', prog_canal: 'Channel',
  prog_turnar: 'Rotate between active channels',
  prog_claude: 'With Claude Pro, “every 5 hours” matches its limit, which renews 5 hours after you start using it. If it runs out earlier, the program retries every 30 minutes.',
  prog_agregar: 'Add time', prog_hora: 'Time', prog_videos: 'Videos', prog_quitar: 'Remove time', prog_sin_tandas: 'Add at least one time.',
  prog_dias: 'Days', dias_cortos: 'Mo,Tu,We,Th,Fr,Sa,Su',
  prog_subir: 'When to upload', subir_listo: 'As soon as it is ready', subir_repartir: 'Spread over the channel’s hours',
  prog_aprobar: 'Ask for my approval in My videos before uploading',
  prog_probar: 'Make 1 video now (test)',
  prog_donde: 'Where do they go?', prog_donde_p: 'Each video is uploaded to every checked account with its title, description and hashtags.',
  prog_todas: 'All connected accounts (also the ones you connect later)',
  prog_sin_cuentas: 'No accounts connected yet. Connect them in Channels → Automatic publishing.',
  prog_ir_canales: 'Go to Channels',
  prog_proximas: 'Next batches', prog_ultimas: 'Last batches', prog_nada: 'Nothing yet.',
  prog_estado_ok: 'Done', prog_estado_error: 'Error', prog_estado_limite: 'Claude limit', prog_estado_corriendo: 'Generating…',
  prog_no_disponible: 'The Scheduler works in the Windows program (TirsoGeneraDinero.exe).',
  prog_reemplaza: 'You had once-a-day generation on. Turning on the Scheduler replaces it with this schedule.',
  prog_guardado: 'Schedule saved', prog_videos_n: '{n} video(s)', hoy: 'today', manana: 'tomorrow',
  prog_proxima: 'Next batch', prog_inicio_t: 'Scheduler', prog_inicio_apagado: 'Turn on the Scheduler so videos are made and uploaded by themselves several times a day.',
  prog_inicio_activo: '{q} · {n} video(s) · uploaded to {c} account(s)', prog_ver: 'See schedule', prog_encender: 'Set up',
  quitar_diario: 'Remove the old daily task ({h})',
  diario_movido: 'Automatic generation now lives in the Scheduler: several batches a day and which accounts get them.'
});

const S = {
  idioma: document.documentElement.lang === 'en' ? 'en' : 'es',
  tema: document.documentElement.dataset.theme || 'dark',
  ruta: 'inicio',
  estado: null,
  grabar: { sel: null, letra: 26, grabador: null, trozos: [], blob: null, url: null },
  subir: { sel: null },
  drive: { canal: '', q: '', datos: null, sincronizando: false },
  ideas: { canal: '' },
  canales: { sel: null, edicion: null, lista: [], sugerencias: null },
  ajustes: null,
  ventana: false,
  actualizacion: null,
  sondeo: null
};

const t = (clave, vars) => {
  let texto = (TEXTOS[S.idioma] && TEXTOS[S.idioma][clave]) || TEXTOS.es[clave] || clave;
  if (vars) Object.keys(vars).forEach((k) => { texto = texto.replace('{' + k + '}', vars[k]); });
  return texto;
};
const e = (valor) => String(valor == null ? '' : valor)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const $ = (sel, raiz) => (raiz || document).querySelector(sel);

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
async function api(ruta, opciones) {
  const o = Object.assign({ headers: {} }, opciones || {});
  if (o.json !== undefined) { o.body = JSON.stringify(o.json); o.headers['Content-Type'] = 'application/json'; delete o.json; }
  const r = await fetch(ruta, o);
  if (r.status === 401) { location.href = '/pin'; throw new Error('pin'); }
  let datos = null;
  try { datos = await r.json(); } catch (err) { datos = null; }
  if (!r.ok) {
    const detalle = datos && datos.detail;
    const err = new Error(typeof detalle === 'string' ? detalle : JSON.stringify(detalle || r.status));
    err.codigo = r.status;
    throw err;
  }
  return datos;
}

function aviso(texto, tipo) {
  const caja = document.createElement('div');
  caja.className = 'aviso' + (tipo === 'error' ? ' error' : '');
  caja.setAttribute('role', 'status');
  caja.innerHTML = '<span class="punto' + (tipo === 'error' ? ' naranja' : '') + '"></span><span>' + e(texto) + '</span>';
  $('#avisos').appendChild(caja);
  setTimeout(() => caja.remove(), 3800);
}
function fallo(err) {
  if (err && err.message === 'ocupado') return aviso(t('ocupado'), 'error');
  aviso(t('error', { m: err && err.message ? err.message : err }), 'error');
}

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
  } catch (err) {
    const area = document.createElement('textarea');
    area.value = texto; document.body.appendChild(area); area.select();
    document.execCommand('copy'); area.remove();
  }
  aviso(t('copiado'));
}

const ICONOS = {
  inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  grabar: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  subir: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  canales: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  luna: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
  atras: '<path d="M15 18l-6-6 6-6"/>',
  basura: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  descargar: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  ideas: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  programador: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  drive: '<path d="M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 9a4 4 0 0 1 0 8.99"/><path d="M12 12v8M9 17l3 3 3-3"/>'
};
const icono = (n, tam) => '<svg width="' + (tam || 20) + '" height="' + (tam || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONOS[n] + '</svg>';
const COLORES_CANAL = ['#A78BFA', '#22D3EE', '#F472B6', '#FBBF24', '#34D399', '#60A5FA'];
const colorCanal = (i) => COLORES_CANAL[i % COLORES_CANAL.length];
const iniciales = (nombre) => (nombre || '?').replace(/^(Canal de |Canal )/i, '').slice(0, 2).toUpperCase();
const segundosLectura = (texto) => Math.max(5, Math.round((texto || '').split(/\s+/).filter(Boolean).length / 2.6));

// ---------------------------------------------------------------------------
// Menú lateral
// ---------------------------------------------------------------------------
function pintarLateral() {
  const c = (S.estado && S.estado.contadores) || {};
  const item = (ruta, insignia) => '<a class="nav" href="#' + ruta + '"' + (S.ruta === ruta ? ' aria-current="page"' : '') + '>' +
    icono(ruta) + '<span class="etq">' + t('nav_' + ruta) + '</span>' + (insignia || '') + '</a>';
  const listo = S.estado ? S.estado.listo_para_generar : true;
  const prog = (S.estado && S.estado.programador) || {};
  $('#lateral').innerHTML =
    '<div class="marca"><div class="logo"><svg width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></div><div>Tirso<span>GeneraDinero</span></div></div>' +
    item('inicio') +
    item('programador', prog.activo ? '<span class="punto vivo" title="' + t('prog_encendido') + '"></span>' : '<span class="insignia morada">' + t('nuevo') + '</span>') +
    item('subir', c.subir ? '<span class="insignia verde">' + c.subir + '</span>' : '') +
    item('ideas') + item('drive') + item('canales') + item('ajustes') +
    '<div class="relleno"></div>' +
    '<div class="preferencias col" style="gap:10px">' +
      '<div class="etiqueta" style="padding:0 8px">' + t('idioma') + '</div>' +
      '<div class="segmentado"><button data-accion="idioma" data-valor="es" aria-pressed="' + (S.idioma === 'es') + '">Español</button><button data-accion="idioma" data-valor="en" aria-pressed="' + (S.idioma === 'en') + '">English</button></div>' +
      '<div class="segmentado"><button data-accion="tema" data-valor="light" aria-pressed="' + (S.tema === 'light') + '">' + icono('sol', 16) + t('claro') + '</button><button data-accion="tema" data-valor="dark" aria-pressed="' + (S.tema === 'dark') + '">' + icono('luna', 16) + t('oscuro') + '</button></div>' +
    '</div>' +
    (prog.activo ? '<a class="tarjeta proxima" href="#programador"><div class="fila" style="gap:8px"><span class="punto vivo"></span><span class="subtitulo">' + t(prog.generando ? 'prog_estado_corriendo' : 'prog_encendido') + '</span></div><div class="h grande">' + e(cuandoTexto(prog.proxima)) + '</div><div class="subtitulo">' + e(t('prog_videos_n', { n: prog.proxima_cantidad })) + ' · ' + prog.cuentas + ' ' + (S.idioma === 'es' ? 'cuentas' : 'accounts') + '</div></a>' : '') +
    '<div class="estado-pc"><span class="punto' + (listo ? '' : ' naranja') + '"></span>' + t(listo ? 'pc_lista' : 'pc_faltan') + '</div>' +
    (S.ventana ? '' : '<button class="nav preferencias" data-accion="salir" style="color:var(--tenue);font-size:14px">' + icono('salir', 18) + '<span class="etq">' + t('cerrar_panel') + '</span></button>');
}

// ---------------------------------------------------------------------------
// Barra de trabajo en curso
// ---------------------------------------------------------------------------
function pintarTrabajo() {
  const tr = S.estado && S.estado.trabajo;
  const zona = $('#trabajo');
  if (!tr || tr.oculto) { zona.innerHTML = ''; return; }
  const corriendo = tr.estado === 'corriendo';
  const titulo = corriendo ? t({ completar: 'trabajo_completar', ideas: 'trabajo_ideas', estadisticas: 'trabajo_estadisticas' }[tr.tipo] || 'trabajo_generar') : t(tr.estado === 'terminado' ? 'trabajo_ok' : 'trabajo_error');
  zona.innerHTML = '<section class="tarjeta col" style="max-width:1180px;margin-bottom:24px;border-color:' + (corriendo ? 'var(--verde)' : tr.estado === 'error' ? 'var(--rojo)' : 'var(--borde)') + '">' +
    '<div class="fila entre"><div class="fila">' + (corriendo ? '<span class="girando" aria-hidden="true"></span>' : '<span class="punto' + (tr.estado === 'error' ? ' naranja' : '') + '"></span>') +
    '<strong>' + e(titulo) + '</strong></div>' +
    (corriendo ? '<button class="btn chico" data-accion="cancelar-trabajo">' + t('cancelar') + '</button>' : '<button class="btn chico" data-accion="cerrar-trabajo">' + t('cerrar') + '</button>') + '</div>' +
    (tr.transcurrido !== undefined ? '<div class="subtitulo">⏱ ' + e(t('transcurrido', { t: reloj(tr.transcurrido) })) +
      (corriendo && tr.estimado ? ' · ' + e(tr.estimado > tr.transcurrido ? t('quedan', { t: duracionTexto(tr.estimado - tr.transcurrido) }) : t('casi')) : '') + '</div>' +
      (corriendo && tr.estimado ? '<div style="height:8px;border-radius:8px;background:var(--borde);overflow:hidden"><div style="height:100%;width:' + Math.min(97, 100 * tr.transcurrido / tr.estimado) + '%;background:var(--verde)"></div></div>' : '') : '') +
    '<div class="registro" id="registro">' + e((tr.lineas || []).join('\n') || t('trabajando')) + '</div></section>';
  const reg = $('#registro'); if (reg) reg.scrollTop = reg.scrollHeight;
}

async function sondear() {
  clearTimeout(S.sondeo);
  try {
    const tr = await api('/api/trabajo');
    const antes = S.estado && S.estado.trabajo;
    if (S.estado) S.estado.trabajo = tr && antes && antes.oculto && antes.id === tr.id ? antes : tr;
    pintarTrabajo();
    if (tr && tr.estado === 'corriendo') { S.sondeo = setTimeout(sondear, 1500); return; }
    if (antes && antes.estado === 'corriendo') {
      if (S.ventana) api('/api/ventana/atencion', { method: 'POST' }).catch(() => {});
      await cargarEstado(); render();
    }
  } catch (err) { S.sondeo = setTimeout(sondear, 4000); }
}

async function iniciarTrabajo(ruta, cuerpo) {
  try {
    const tr = await api(ruta, { method: 'POST', json: cuerpo || {} });
    S.estado.trabajo = tr; pintarTrabajo(); sondear();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) { fallo(err); }
}

// ---------------------------------------------------------------------------
// Páginas
// ---------------------------------------------------------------------------
async function cargarEstado() { S.estado = await api('/api/estado'); }

function duracionTexto(seg) {
  const m = seg / 60;
  if (m < 1) return S.idioma === 'en' ? 'under 1 min' : 'menos de 1 min';
  if (m < 90) return '~' + Math.round(m) + ' min';
  return '~' + (m / 60).toFixed(1).replace('.', S.idioma === 'en' ? '.' : ',') + ' h';
}
function reloj(seg) { seg = Math.max(0, Math.round(seg)); const m = Math.floor(seg / 60), s = seg % 60; return m + ':' + String(s).padStart(2, '0'); }
function textoEstimacion(est) {
  if (!est || !est.canales || !est.canales.length) return '';
  const n = est.canales.reduce((a, c) => a + c.videos, 0);
  const prom = est.total / Math.max(1, n);
  const aprox = est.canales.some((c) => c.fuente === 'aproximado');
  return '<div class="subtitulo" style="margin-top:8px">⏱ ' + e(n > 1 ? t('est_total', { t: duracionTexto(est.total), n: n, v: duracionTexto(prom) }) : t('est_uno', { t: duracionTexto(est.total) })) + (aprox ? e(t('est_aprox')) : '') + '</div>';
}

function paginaInicio() {
  const est = S.estado, c = est.contadores;
  const activos = est.canales.filter((x) => x.activo);
  const corriendo = est.trabajo && est.trabajo.estado === 'corriendo';
  let fecha = new Date().toLocaleDateString(S.idioma === 'es' ? 'es-BO' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  fecha = fecha.charAt(0).toUpperCase() + fecha.slice(1);
  const paso = (n, cls, cuenta, titulo, pista, ruta) => '<a class="paso ' + cls + '" href="#' + ruta + '"><div class="fila entre"><span class="num">' + n + '</span><span class="cuenta">' + cuenta + '</span></div><div class="titulo">' + titulo + '</div><div class="pista">' + pista + '</div></a>';
  let accion;
  if (!est.listo_para_generar) accion = '<div class="col" style="align-items:flex-start"><span class="chip naranja">' + t('faltan_claves') + '</span><a class="btn primario grande" href="#ajustes">' + t('ir_ajustes') + '</a></div>';
  else if (!activos.length) accion = '<a class="btn primario grande" href="#canales">' + t('sin_canales_activos') + '</a>';
  else accion = '<div class="col" style="align-items:flex-start"><button class="btn primario grande" data-accion="generar-hoy"' + (corriendo ? ' disabled' : '') + '>' + icono('play') + t('hoy_boton') + '</button>' + textoEstimacion(S.estimacion) +
    '<div class="fila" style="gap:8px;margin-top:10px;flex-wrap:wrap">' +
      (activos.length > 1 ? '<select id="uno-canal" aria-label="' + t('uno_canal') + '" style="width:auto">' + activos.map((x) => '<option value="' + e(x.id) + '">' + e(x.nombre) + '</option>').join('') + '</select>' : '') +
      '<button class="btn" data-accion="generar-uno" data-canal="' + e(activos[0].id) + '"' + (corriendo ? ' disabled' : '') + '>' + icono('play', 16) + t('uno_boton') + '</button></div></div>';
  return '<div class="encabezado"><div><div class="subtitulo">' + e(fecha) + '</div><h1>' + t('hola') + '</h1></div></div>' +
    tarjetaProgramadorInicio() +
    '<section class="tarjeta hero"><div class="texto"><h2>' + t('hoy_titulo') + '</h2><p>' + t('hoy_texto') + '</p></div>' + accion + '</section>' +
    (est.listo_para_generar && activos.length ? '<section class="tarjeta col"><h2 style="font-size:18px">' + t('propio_titulo') + '</h2><p class="subtitulo" style="margin:0">' + t('propio_texto') + '</p>' +
      '<form class="fila" data-envio="tema-propio" style="gap:8px;flex-wrap:wrap">' +
        '<input type="text" name="tema" id="tema-propio" maxlength="300" value="' + e(S.temaPropio || '') + '" placeholder="' + t('propio_ejemplo') + '" aria-label="' + t('propio_titulo') + '" style="flex:1 1 320px">' +
        (activos.length > 1 ? '<select name="canal" aria-label="' + t('propio_canal') + '" style="width:auto">' + activos.map((x) => '<option value="' + e(x.id) + '"' + (x.id === S.temaCanal ? ' selected' : '') + '>' + e(x.nombre) + '</option>').join('') + '</select>' : '<input type="hidden" name="canal" value="' + e(activos[0].id) + '">') +
        '<button class="btn primario" type="submit"' + (corriendo ? ' disabled' : '') + '>' + icono('play', 16) + t('propio_boton') + '</button></form></section>' : '') +
    (est.elevenlabs === false ? '<section class="tarjeta fila entre" style="border-color:#e8833a"><div style="flex:1 1 320px"><h2 style="font-size:18px">' + t('eleven_falta_t') + '</h2><p class="subtitulo" style="margin:6px 0 0">' + t('eleven_falta_p') + '</p></div><a class="btn primario" href="#ajustes">' + t('ir_ajustes') + '</a></section>' : '') +
    (est.listo_para_generar && activos.length ? '<section class="tarjeta col"><h2 style="font-size:18px">' + t('varios_t') + '</h2><p class="subtitulo" style="margin:0">' + t('varios_p') + '</p>' +
      '<form class="fila" data-envio="generar-varios" style="gap:10px;flex-wrap:wrap;align-items:center">' +
        '<label class="subtitulo" for="varios-cant">' + t('varios_cant') + '</label><input type="number" id="varios-cant" name="cantidad" min="1" max="20" value="' + (S.variosCant || 3) + '" style="width:90px">' +
        (activos.length > 1 ? '<select name="canal" aria-label="' + t('propio_canal') + '" style="width:auto">' + activos.map((x) => '<option value="' + e(x.id) + '"' + (x.id === S.temaCanal ? ' selected' : '') + '>' + e(x.nombre) + '</option>').join('') + '</select>' : '<input type="hidden" name="canal" value="' + e(activos[0].id) + '">') +
        '<label class="check"><input type="checkbox" name="guardar"' + (S.variosGuardar ? ' checked' : '') + '>' + t('varios_guardar') + '</label>' +
        '<button class="btn primario" type="submit"' + (corriendo ? ' disabled' : '') + '>' + icono('play', 16) + t('varios_boton') + '</button></form></section>' : '') +
    (c.grabar ? '<section class="tarjeta fila entre"><div style="flex:1 1 320px"><h2 style="font-size:18px">' + e(t('completar_ia_t', { n: c.grabar })) + '</h2><p class="subtitulo" style="margin:6px 0 0">' + t('completar_ia_p') + '</p></div>' +
      '<button class="btn" data-accion="completar-ia"' + (corriendo ? ' disabled' : '') + '>' + t('completar_ia_boton') + '</button></section>' : '') +
    '<section class="rejilla r4 pasos">' +
      paso(1, '', c.hoy, t('paso1'), t('paso1_p'), 'inicio') +
      paso(2, c.programados ? 'verde' : '', c.programados || 0, t('paso2'), t('paso2_p'), 'subir') +
      paso(3, c.subir ? 'naranja' : '', c.subir, t('paso3'), t('paso3_p'), 'subir') +
      paso(4, '', c.publicados_mes, t('paso4'), t('paso4_p'), 'subir') +
    '</section>' +
    '<section class="col"><div class="fila entre"><h2 style="margin:0;font-size:20px">' + t('tus_canales') + '</h2><a href="#canales">' + t('ver_todos') + '</a></div>' +
    '<div class="rejilla r3">' + est.canales.slice().sort((a, b) => b.activo - a.activo).map((ca, i) => {
      const total = Math.max(ca.temas_total, 1), pct = Math.round(ca.pendientes / total * 100);
      return '<a class="tarjeta canal" href="#canales" data-accion="abrir-canal" data-canal="' + e(ca.id) + '" style="color:var(--texto);text-decoration:none">' +
        '<div class="cabeza"><div class="avatar" style="background:' + colorCanal(i) + '">' + e(iniciales(ca.nombre)) + '</div><div style="min-width:0"><div style="font-weight:600">' + e(ca.nombre) + '</div><div class="subtitulo">' + e(ca.nicho) + '</div></div></div>' +
        '<div class="fila" style="gap:8px"><span class="chip">' + t('voz_ia') + '</span>' + (ca.publica_solo ? '<span class="chip verde">' + t('publica_solo') + '</span>' : '') + '<span class="chip ' + (ca.activo ? 'verde' : '') + '">' + t(ca.activo ? 'activo' : 'pausado') + '</span></div>' +
        '<div><div class="fila entre subtitulo" style="margin-bottom:6px"><span>' + t('temas_restantes') + '</span><strong style="color:var(--texto)">' + ca.pendientes + ' / ' + ca.temas_total + '</strong></div>' +
        '<div class="barra"><div style="width:' + pct + '%;background:' + colorCanal(i) + '"></div></div></div></a>';
    }).join('') + '</div></section>';
}

async function paginaGrabar() {
  const lista = (await api('/api/paquetes?estado=esperando_voz')).reverse();
  if (!lista.length) return '<div class="encabezado"><div><h1>' + t('grabar_titulo') + '</h1></div></div><div class="tarjeta vacio"><h2>' + t('grabar_vacio') + '</h2><p>' + t('grabar_vacio_p') + '</p></div>';
  let sel = lista.find((p) => S.grabar.sel && p.carpeta === S.grabar.sel.carpeta && p.canal === S.grabar.sel.canal) || lista[0];
  S.grabar.sel = sel;
  const micOk = window.isSecureContext && navigator.mediaDevices && window.MediaRecorder;
  const g = S.grabar;
  const grabando = g.grabador && g.grabador.state === 'recording';
  let opcionA = '<div class="tarjeta col" style="align-items:flex-start"><strong>' + t('opcion_a') + '</strong><div class="subtitulo">' + t('opcion_a_p') + '</div>';
  if (!micOk) opcionA += '<span class="chip naranja">' + t('mic_no_disponible') + '</span>';
  else if (grabando) opcionA += '<button class="btn grabar" data-accion="detener-grabacion"><span class="punto" style="background:currentColor"></span>' + t('detener') + '</button>';
  else if (g.blob) opcionA += '<audio controls src="' + g.url + '" style="width:100%"></audio><div class="fila"><button class="btn primario" data-accion="usar-grabacion">' + t('usar_grabacion') + '</button><button class="btn" data-accion="descartar-grabacion">' + t('descartar') + '</button></div>';
  else opcionA += '<button class="btn grabar" data-accion="empezar-grabacion"><span class="punto" style="background:currentColor"></span>' + t('empezar_grabar') + '</button>';
  opcionA += '</div>';
  const vozUrl = '/api/paquetes/' + encodeURIComponent(sel.canal) + '/' + encodeURIComponent(sel.carpeta) + '/voz';
  return '<div class="encabezado"><div><h1>' + t('grabar_titulo') + '</h1><p>' + t('grabar_sub', { n: lista.length }) + '</p></div></div>' +
    '<div class="fila" style="align-items:flex-start;gap:20px">' +
      '<div class="col" style="flex:1 1 260px;max-width:320px;gap:10px">' + lista.map((p, i) =>
        '<button class="lista-item" data-accion="elegir-grabar" data-canal="' + e(p.canal) + '" data-carpeta="' + e(p.carpeta) + '" aria-current="' + (p === sel) + '">' +
        '<div class="meta" style="color:' + (p === sel ? 'var(--naranja)' : 'var(--tenue)') + '">' + e(p.canal_nombre) + ' · ' + t(i === 0 ? 'ahora' : 'siguiente') + '</div>' +
        '<div class="nombre">' + e(p.tema) + '</div><div class="subtitulo">' + t('lectura', { s: segundosLectura(p.guion) }) + (p.tiene_voz ? ' · ✓' : '') + '</div></button>').join('') + '</div>' +
      '<section class="col" style="flex:999 1 480px;min-width:0;gap:16px">' +
        '<div class="tarjeta" style="--letra-guion:' + g.letra + 'px"><div class="fila entre"><span class="etiqueta">' + t('guion_leer') + '</span><div class="fila" style="gap:8px">' +
          '<button class="icono-btn" data-accion="letra" data-valor="-2" aria-label="' + t('letra_menos') + '">A−</button><button class="icono-btn" data-accion="letra" data-valor="2" aria-label="' + t('letra_mas') + '">A+</button>' +
          '<button class="btn chico" data-accion="teleprompter">' + t('teleprompter') + '</button></div></div>' +
          '<p class="guion">' + e(sel.guion) + '</p></div>' +
        '<div class="rejilla r2">' + opcionA +
          '<label class="tarjeta col zona-subida" id="zona-subida" style="align-items:flex-start;cursor:pointer"><strong>' + t('opcion_b') + '</strong><div class="subtitulo">' + t('opcion_b_p') + '</div>' +
          '<span class="btn contorno">' + t('elegir_archivo') + '</span><input type="file" accept="audio/*,.m4a,.mp3,.wav,.ogg,.opus,.webm,.aac" class="oculto" data-cambio="subir-voz"></label></div>' +
        (sel.tiene_voz ? '<div class="tarjeta fila entre"><div class="fila"><span class="chip verde">' + t('voz_lista', { f: e(sel.voz_archivo) }) + '</span><audio controls preload="none" src="' + vozUrl + '?v=' + Date.now() + '"></audio></div></div>' : '') +
        '<div class="tarjeta fila entre" style="padding:16px 20px"><div class="subtitulo">' + t('consejo') + '</div>' +
          '<button class="btn primario grande" data-accion="armar"' + (sel.tiene_voz ? '' : ' disabled') + '>' + t('armar_video') + ' →</button></div>' +
      '</section></div>';
}

const NOMBRES_RED = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook' };

function seccionRedes(pub) {
  if (!pub || !pub.redes) return '';
  const red = pub.redes[S.subir.red] ? S.subir.red : 'youtube';
  const datos = pub.redes[red];
  const copia = (id) => '<button class="btn chico primario" data-accion="copiar" data-de="' + id + '">' + t('copiar') + '</button>';
  const otros = (pub.titulos || []).slice(1);
  return '<div class="tarjeta col"><span class="etiqueta">' + t('por_red') + '</span>' +
      '<div class="segmentado">' + Object.keys(NOMBRES_RED).map((r) => '<button data-accion="red-subir" data-valor="' + r + '" aria-pressed="' + (r === red) + '">' + NOMBRES_RED[r] + '</button>').join('') + '</div>' +
      '<div class="fila entre"><label class="subtitulo" for="campo-red">' + t('red_texto') + '</label>' + copia('campo-red') + '</div>' +
      '<textarea id="campo-red" rows="5">' + e(datos.completo) + '</textarea>' +
      '<div class="fila entre"><label class="subtitulo" for="campo-red-tags">' + t('red_tags') + '</label>' + copia('campo-red-tags') + '</div>' +
      '<input type="text" id="campo-red-tags" value="' + e(datos.hashtags) + '"></div>' +
    (otros.length ? '<div class="tarjeta col"><span class="etiqueta">' + t('otros_titulos') + '</span>' +
      otros.map((tt, i) => '<div class="fila" style="gap:8px;flex-wrap:nowrap"><input type="text" id="campo-tit-' + i + '" value="' + e(tt) + '" style="flex:1 1 auto">' + copia('campo-tit-' + i) + '</div>').join('') + '</div>' : '') +
    (pub.comentario ? '<div class="tarjeta col"><div class="fila entre"><label class="etiqueta" for="campo-comentario">' + t('comentario_fijado') + '</label>' + copia('campo-comentario') + '</div>' +
      '<input type="text" id="campo-comentario" value="' + e(pub.comentario) + '"></div>' : '');
}

function grupoVideo(p) {
  const redes = Object.values((p.publicacion && p.publicacion.redes) || {});
  if (p.estado === 'publicado') return 'pub';
  if (redes.some((r) => r.estado === 'error')) return 'err';
  if (redes.length && redes.some((r) => r.estado !== 'publicado')) return 'prog';
  return 'sin';
}
const horaCorta = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString(S.idioma === 'es' ? 'es-BO' : 'en-US', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};
const NOMBRE_RED = { youtube: 'YouTube', instagram: 'Instagram', facebook: 'Facebook' };

function seccionPublicacion(sel) {
  const canal = (S.estado.canales || []).find((x) => x.id === sel.canal) || {};
  const pub = sel.publicacion || {}, redes = pub.redes || {};
  const nombres = Object.keys(redes);
  const btn = (modo, texto, primario) => '<button class="btn chico' + (primario ? ' primario' : '') + '" data-accion="pub-video" data-modo="' + modo + '">' + texto + '</button>';
  let filas = nombres.map((r) => {
    const d = redes[r];
    let chip;
    if (d.estado === 'publicado') chip = '<span class="chip verde">' + t('est_publicado') + '</span>' + (d.link ? ' <a href="' + e(d.link) + '" target="_blank" rel="noopener">' + e(d.link.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)) + ' ↗</a>' : '');
    else if (d.estado === 'error') chip = '<span class="chip naranja">' + t('est_error') + '</span> <span class="subtitulo" style="font-size:13px">' + e(d.mensaje || '') + '</span>';
    else chip = '<span class="chip">' + e(t(pub.aprobado ? 'est_programado' : 'est_espera', { h: horaCorta(pub.hora) })) + '</span>';
    const red = d.red || r.split(':')[0];
    return '<div class="fila" style="gap:8px;flex-wrap:wrap"><strong style="min-width:90px">' + NOMBRE_RED[red] + (d.nombre ? ' <span class="subtitulo" style="font-weight:400">' + e((red === 'instagram' ? '@' : '') + d.nombre) + '</span>' : '') + '</strong>' + chip +
      (d.estado === 'publicado' && d.mensaje ? '<div class="subtitulo" style="font-size:13px;flex-basis:100%">' + e(d.mensaje) + '</div>' : '') + '</div>';
  }).join('');
  if (!nombres.length) filas = '<div class="subtitulo">' + t('est_sin') + '</div>';
  const pendientes = nombres.some((r) => redes[r].estado !== 'publicado');
  const puede = canal.redes_publicar && canal.redes_publicar.length;
  const botones = !puede ? '<div class="subtitulo" style="font-size:13px">' + e(t('pub_sin_redes', { c: canal.nombre || sel.canal_nombre })) + '</div>' :
    (sel.estado === 'publicado' && !pendientes ? '' : '<div class="fila" style="gap:8px;flex-wrap:wrap">' +
      btn('ahora', t('pub_ahora'), true) +
      (pendientes && !pub.aprobado ? btn('aprobar', t('pub_aprobar')) : '') +
      (!pendientes ? btn('cola', t('pub_cola')) : btn('quitar', t('pub_quitar'))) + '</div>');
  return '<div class="tarjeta col"><span class="etiqueta">' + t('pub_t') + '</span>' + filas + botones + '</div>';
}

async function paginaSubir() {
  const todos = (await api('/api/paquetes')).slice().sort((a, b) => (b.carpeta > a.carpeta ? 1 : -1));
  const filtro = S.subir.filtro || 'todos';
  const cuenta = { todos: todos.length, sin: 0, prog: 0, pub: 0, err: 0 };
  todos.forEach((p) => { cuenta[grupoVideo(p)] += 1; });
  const lista = filtro === 'todos' ? todos : todos.filter((p) => grupoVideo(p) === filtro);
  const filtros = '<div class="segmentado" style="flex-wrap:wrap">' + [['todos', 'f_todos'], ['sin', 'f_sin'], ['prog', 'f_prog'], ['pub', 'f_pub'], ['err', 'f_err']]
    .filter(([k]) => k !== 'err' || cuenta.err).map(([k, n]) => '<button data-accion="filtro-videos" data-valor="' + k + '" aria-pressed="' + (filtro === k) + '">' + t(n) + ' (' + cuenta[k] + ')</button>').join('') + '</div>';
  const cabeza = '<div class="encabezado"><div><h1>' + t('subir_titulo') + '</h1><p>' + t('subir_sub') + '</p></div></div>' + filtros;
  if (!lista.length) return cabeza + '<div class="tarjeta vacio" style="margin-top:16px"><h2>' + t('f_vacio') + '</h2></div>';
  const sel = lista.find((p) => S.subir.sel && p.carpeta === S.subir.sel.carpeta && p.canal === S.subir.sel.canal) || lista[0];
  S.subir.sel = sel;
  const base = '/api/paquetes/' + encodeURIComponent(sel.canal) + '/' + encodeURIComponent(sel.carpeta);
  const chipGrupo = { sin: '<span class="chip naranja">' + t('f_sin') + '</span>', prog: '<span class="chip">' + t('f_prog') + '</span>', pub: '<span class="chip verde">' + t('f_pub') + '</span>', err: '<span class="chip naranja">' + t('f_err') + '</span>' };
  const tarjetas = lista.map((p) => '<button class="tarjeta col" data-accion="elegir-subir" data-canal="' + e(p.canal) + '" data-carpeta="' + e(p.carpeta) + '" aria-pressed="' + (p === sel) + '" style="text-align:left;gap:4px;padding:12px;cursor:pointer;' + (p === sel ? 'border-color:var(--verde)' : '') + '">' +
      '<strong style="font-size:14px;line-height:1.3">' + e(p.titulo || p.tema) + '</strong>' +
      '<span class="subtitulo" style="font-size:12px">' + e(p.canal_nombre) + ' · ' + e(horaCorta(p.creado)) + '</span>' +
      '<span>' + chipGrupo[grupoVideo(p)] + '</span></button>').join('');
  const pc = S.ventana || ['127.0.0.1', 'localhost'].includes(location.hostname);
  const detalle = !sel.tiene_video ? '<div class="tarjeta col"><strong>' + e(sel.tema) + '</strong><p class="subtitulo">' + t('sin_video') + '</p></div>' :
    '<div class="fila" style="align-items:flex-start;gap:20px">' +
      '<div class="col" style="flex:0 1 280px;align-items:center"><video class="video" controls playsinline preload="metadata" poster="' + base + '/miniatura" src="' + base + '/video"></video><div class="subtitulo">' + e(sel.canal_nombre) + '</div>' +
        (pc ? '<div class="fila" style="gap:8px;justify-content:center"><button class="btn chico primario" data-accion="abrir-video" data-que="video">' + t('abrir_video') + '</button><button class="btn chico" data-accion="abrir-video" data-que="carpeta">' + t('abrir_carpeta_v') + '</button></div>' : '') +
        '<div class="fila" style="gap:8px;justify-content:center"><a class="btn chico" href="' + base + '/video" download="' + e(sel.carpeta) + '.mp4">' + t('descargar') + '</a>' +
        '<button class="btn chico" data-accion="telegram">' + t('enviar_telegram') + '</button></div>' +
        (sel.tirsodrive ? '<span class="chip verde">' + icono('drive', 14) + t('drive_guardado') + ' · ' + e(sel.tirsodrive.canal) + '</span>' :
          (S.estado.tirsodrive && S.estado.tirsodrive.conectado ? '<button class="btn chico" data-accion="guardar-drive">' + icono('drive', 16) + t('drive_guardar') + '</button>' : '')) + '</div>' +
      '<section class="col" style="flex:999 1 380px;min-width:0;gap:16px">' +
        seccionPublicacion(sel) +
        '<div class="tarjeta col"><div class="fila entre"><label class="etiqueta" for="campo-titulo">' + t('titulo') + '</label><button class="btn chico primario" data-accion="copiar" data-de="campo-titulo">' + t('copiar') + '</button></div>' +
          '<input type="text" id="campo-titulo" value="' + e(sel.titulo) + '"></div>' +
        '<div class="tarjeta col"><div class="fila entre"><label class="etiqueta" for="campo-desc">' + t('descripcion') + '</label><button class="btn chico primario" data-accion="copiar" data-de="campo-desc">' + t('copiar') + '</button></div>' +
          '<textarea id="campo-desc" rows="5">' + e(sel.descripcion) + '</textarea></div>' +
        seccionRedes(sel.publicar) +
        (sel.estado !== 'publicado' ? '<div class="tarjeta col"><label class="etiqueta" for="campo-link">' + t('link_youtube') + '</label>' +
          '<div class="fila"><input type="url" id="campo-link" placeholder="https://youtube.com/shorts/…" style="flex:1 1 240px"><button class="btn" data-accion="publicado">' + t('marcar_publicado') + '</button></div>' +
          '<div><button class="btn chico peligro" data-accion="descartar-video">' + icono('basura', 16) + t('descartar_video') + '</button></div></div>' : '') +
      '</section></div>';
  return cabeza + '<div class="fila" style="align-items:flex-start;gap:20px;margin-top:16px">' +
    '<div class="col" style="flex:0 1 300px;gap:8px;max-height:calc(100vh - 220px);overflow:auto;padding-right:4px">' + tarjetas + '</div>' +
    '<div style="flex:999 1 520px;min-width:0">' + detalle + '</div></div>';
}

const FUENTES = ['BeVietnamPro-Bold.ttf', 'BeVietnamPro-Medium.ttf', 'UTM Kabel KT.ttf', 'Charm-Bold.ttf', 'MicrosoftYaHeiBold.ttc'];
const COLORES_SUB = ['#FFFFFF', '#FFD54A', '#7CF7FF', '#FF8FC7', '#3DDC84'];
const VOCES = ['es-BO-MarceloNeural-Male', 'es-BO-SofiaNeural-Female', 'es-MX-JorgeNeural-Male', 'es-MX-DaliaNeural-Female', 'es-US-AlonsoNeural-Male', 'es-US-PalomaNeural-Female', 'es-ES-AlvaroNeural-Male', 'es-ES-ElviraNeural-Female', 'es-AR-TomasNeural-Male', 'es-CO-SalomeNeural-Female', 'en-US-GuyNeural-Male', 'en-US-JennyNeural-Female'];
const POSICIONES = { top: '12%', center: '45%', two_thirds_bottom: '62%', bottom: '78%' };

function seccionVoz(c, opcionesVoz) {
  const eleven = c.modo_voz === 'tts' && c.voz_proveedor === 'elevenlabs';
  const voces = S.vocesEleven || [];
  const velocidad = '<div class="campo"><label for="c-vel2">' + t('velocidad_voz') + ' (' + c.velocidad_voz + 'x)</label><input type="range" id="c-vel2" min="0.8" max="1.4" step="0.05" data-campo="velocidad_voz" value="' + c.velocidad_voz + '"></div>';
  let principal;
  if (!S.hayEleven) {
    principal = '<div class="tarjeta col" style="gap:6px;border-color:#e8833a"><strong>' + t('eleven_falta_t') + '</strong><span class="subtitulo">' + t('eleven_falta_p') + '</span><a class="btn chico" href="#ajustes" style="align-self:flex-start">' + t('ir_ajustes') + '</a></div>';
  } else if (!eleven) {
    const actual = c.modo_voz === 'grabacion' ? t('voz_mia_n') : t('voz_edge_n');
    principal = '<div class="fila" style="gap:10px;flex-wrap:wrap"><span class="subtitulo">' + e(t('voz_usa_otra', { v: actual })) + '</span><button class="btn primario chico" data-accion="usar-eleven">' + t('voz_usar_eleven') + '</button></div>';
  } else if (!voces.length) {
    principal = '<div class="subtitulo" style="font-size:13px">' + t('eleven_sin') + '</div>';
  } else {
    const elegida = voces.find((v) => v.id === c.voz_elevenlabs) || voces[0];
    principal = '<div class="rejilla r2"><div class="campo"><label for="c-eleven">' + t('eleven_voz') + '</label><div class="fila" style="gap:8px;flex-wrap:nowrap">' +
      '<select id="c-eleven" data-campo="voz_elevenlabs" style="flex:1 1 auto">' +
      voces.map((v) => '<option value="' + e(v.id) + '"' + (v.id === elegida.id ? ' selected' : '') + '>' + e(v.nombre + (v.detalle ? ' · ' + v.detalle : '')) + '</option>').join('') + '</select>' +
      (elegida.muestra ? '<button class="btn chico" type="button" data-accion="escuchar-voz" data-url="' + e(elegida.muestra) + '">' + t('voz_escuchar') + '</button>' : '') + '</div></div>' + velocidad + '</div>';
  }
  return '<div class="campo"><span class="etiqueta">' + t('voz_principal') + '</span>' + principal + '</div>' +
    '<details class="campo"' + (eleven || !S.hayEleven ? '' : ' open') + '><summary class="subtitulo" style="cursor:pointer">' + t('voz_otras') + '</summary><div class="col" style="gap:12px;margin-top:10px">' +
    (true ? '<div class="campo"><span class="etiqueta">' + t('prov_voz') + '</span><div class="segmentado">' +
      '<button data-accion="proveedor-voz" data-valor="edge" aria-pressed="' + (c.voz_proveedor !== 'elevenlabs') + '">' + t('prov_edge') + '</button>' +
      '<button data-accion="proveedor-voz" data-valor="elevenlabs" aria-pressed="' + (c.voz_proveedor === 'elevenlabs') + '">' + t('prov_eleven') + '</button></div></div>' : '') +
    (!(c.voz_proveedor === 'elevenlabs' && S.hayEleven) ? '<div class="rejilla r2"><div class="campo">' + (c.voz_proveedor === 'elevenlabs'
      ? ((S.vocesEleven && S.vocesEleven.length) ? '<label for="c-eleven">' + t('eleven_voz') + '</label><select id="c-eleven" data-campo="voz_elevenlabs"><option value="">—</option>' +
          S.vocesEleven.map((v) => '<option value="' + e(v.id) + '"' + (v.id === c.voz_elevenlabs ? ' selected' : '') + '>' + e(v.nombre + (v.detalle ? ' · ' + v.detalle : '')) + '</option>').join('') + '</select>'
        : '<div class="subtitulo" style="font-size:13px">' + t('eleven_sin') + ' <a href="#ajustes">' + t('ir_ajustes') + '</a></div>')
      : '<label for="c-voz">' + t('voz_elegir') + '</label><select id="c-voz" data-campo="voz">' + opcionesVoz + '</select>') + '</div>' +
      '<div class="campo"><label for="c-vel">' + t('velocidad_voz') + ' (' + c.velocidad_voz + 'x)</label><input type="range" id="c-vel" min="0.8" max="1.4" step="0.05" data-campo="velocidad_voz" value="' + c.velocidad_voz + '"></div></div>' : '') +
    '</div></details>';
}

function seccionPublicar(c) {
  const p = c.publicar || {}, cu = c.cuentas || {};
  const redes = p.redes || [];
  const cuentas = (red) => {
    const lista = cu[red] || [];
    if (!lista.length) return '<span class="chip">' + t('no_conectado') + '</span>';
    return lista.map((x) => '<span class="chip verde">' + e((red === 'instagram' ? '@' : '') + x.nombre) +
      ' <button class="btn chico" style="padding:0 6px;min-height:0;border:0;background:none" data-accion="pub-desconectar" data-red="' + red + '" data-cuenta="' + e(x.id) + '" aria-label="' + t('desconectar') + ' ' + e(x.nombre) + '" title="' + t('desconectar') + '">✕</button></span>').join(' ');
  };
  const fila = (red, nombre, extra) => '<div class="fila" style="gap:8px;flex-wrap:wrap;align-items:center"><label class="check" style="min-width:120px"><input type="checkbox" data-cambio="pub-red" data-red="' + red + '"' + (redes.includes(red) ? ' checked' : '') + '>' + nombre + '</label>' + cuentas(red) + (extra || '') + '</div>';
  const eleccion = S.metaEleccion && S.metaEleccion.canal === c.id ? '<div class="col" style="gap:6px"><span class="subtitulo">' + t('elegir_pagina') + '</span>' +
    S.metaEleccion.paginas.map((pg) => '<button class="btn chico" data-accion="meta-pagina" data-pagina="' + e(pg.id) + '">' + e(pg.nombre + (pg.ig_usuario ? ' · @' + pg.ig_usuario : '')) + '</button>').join('') + '</div>' : '';
  const hayYt = (cu.youtube || []).length;
  return '<div class="campo tarjeta col" style="gap:12px"><span class="etiqueta">' + t('auto_t') + '</span><span class="subtitulo" style="margin-top:-6px">' + t('auto_p') + '</span>' +
    '<div class="fila entre"><span>' + t('auto_activar') + '</span><button class="interruptor" role="switch" aria-label="' + t('auto_activar') + '" aria-checked="' + !!p.auto + '" data-accion="pub-auto"></button></div>' +
    '<div class="col" style="gap:10px">' +
      fila('youtube', 'YouTube', '<button class="btn chico" data-accion="yt-conectar">' + (hayYt ? t('yt_otra') : t('yt_conectar')) + '</button>') +
      fila('instagram', 'Instagram') + fila('facebook', 'Facebook') +
      '<form class="fila" data-envio="meta-token" style="gap:8px"><input type="password" name="token" autocomplete="off" placeholder="' + t('meta_token') + '" style="flex:1 1 260px" aria-label="' + t('meta_token') + '"><button class="btn chico" type="submit">' + t((cu.instagram || []).length ? 'meta_otra' : 'meta_conectar') + '</button></form>' + eleccion +
      '<div class="subtitulo" style="font-size:13px">' + t('varias_cuentas') + '</div>' +
    '</div>' +
    '<div class="rejilla r2"><div class="campo"><label for="p-priv">' + t('privacidad') + '</label><select id="p-priv" data-cambio="pub-campo" data-clave="privacidad">' +
      ['public', 'unlisted', 'private'].map((v) => '<option value="' + v + '"' + (p.privacidad === v ? ' selected' : '') + '>' + t('priv_' + v) + '</option>').join('') + '</select></div>' +
      '<div class="campo"><span class="etiqueta" style="font-size:13px">' + t('ventana') + '</span><div class="fila" style="gap:6px;flex-wrap:nowrap"><input type="time" data-cambio="pub-campo" data-clave="desde" value="' + e(p.desde || '09:00') + '" style="width:120px" aria-label="desde"><span>' + t('y_las') + '</span><input type="time" data-cambio="pub-campo" data-clave="hasta" value="' + e(p.hasta || '21:00') + '" style="width:120px" aria-label="hasta"></div></div></div>' +
    '<label class="check"><input type="checkbox" data-cambio="pub-campo" data-clave="aprobar"' + (p.aprobar ? ' checked' : '') + '>' + t('aprobar_t') + '</label>' +
  '</div>';
}

async function guardarPublicar(cambios) {
  const c = S.canales.edicion;
  try {
    const r = await api('/api/publicar/' + encodeURIComponent(c.id), { method: 'PUT', json: cambios });
    c.publicar = r.publicar; c.cuentas = r.cuentas; aviso(t('guardado'));
  } catch (err) { fallo(err); }
  render();
}

async function paginaCanales() {
  const lista = await api('/api/canales');
  lista.sort((a, b) => (b.activo - a.activo));
  const elegido = (S.canales.edicion && S.canales.edicion.id) || S.canales.sel || (lista[0] && lista[0].id);
  try { if (elegido) { const est = await api('/api/estimacion?canal=' + encodeURIComponent(elegido)); S.estimacionCanal = est.canales[0]; } } catch (err) { S.estimacionCanal = null; }
  try { if (S.hayEleven === undefined) S.hayEleven = !!(await api('/api/ajustes')).elevenlabs_clave; } catch (err) { S.hayEleven = false; }
  if (!S.vocesEleven && S.hayEleven) { try { S.vocesEleven = (await api('/api/elevenlabs/voces')).voces; } catch (err) { S.vocesEleven = []; } }
  S.canales.lista = lista;
  const encabezado = '<div class="encabezado"><div><h1>' + t('canales_titulo') + '</h1><p>' + t('canales_sub') + '</p></div><button class="btn contorno" data-accion="nuevo-canal">' + t('nuevo_canal') + '</button></div>';
  if (!lista.length) return encabezado;
  if (!S.canales.edicion || !lista.find((c) => c.id === S.canales.edicion.id)) {
    const base = lista.find((c) => c.id === S.canales.sel) || lista[0];
    S.canales.edicion = JSON.parse(JSON.stringify(base));
  }
  const c = S.canales.edicion; S.canales.sel = c.id;
  const sub = c.subtitulos || {}, mus = c.musica || {};
  const opcionesVoz = VOCES.map((v) => '<option value="' + v + '"' + (v === c.voz ? ' selected' : '') + '>' + v.replace(/Neural-(Male|Female)/, ' ($1)') + '</option>').join('');
  const visibles = S.canales.verTodos ? c.temas_pendientes : c.temas_pendientes.slice(0, 6);
  const temas = c.temas_pendientes.length ? visibles.map((tm) => '<div class="tema"><span>' + e(tm) + '</span><button class="icono-btn" style="width:36px;height:36px" data-accion="quitar-tema" data-tema="' + e(tm) + '" aria-label="' + t('quitar') + '">' + icono('basura', 16) + '</button></div>').join('') + (c.temas_pendientes.length > 6 ? '<button class="btn chico" data-accion="ver-temas">' + (S.canales.verTodos ? t('ver_menos') : t('ver_todos_n', { n: c.temas_pendientes.length })) + '</button>' : '') : '<div class="subtitulo">' + t('sin_temas') + '</div>';
  const sug = S.canales.sugerencias;
  const bloqueSug = sug === 'cargando' ? '<div class="fila"><span class="girando"></span>' + t('sugiriendo') + '</div>' :
    Array.isArray(sug) && sug.length ? '<div class="col" style="gap:8px;padding:14px;border:1px solid var(--verde);border-radius:12px"><div class="etiqueta">' + t('sugerencias') + '</div>' +
      sug.map((s, i) => '<label class="check"><input type="checkbox" checked data-sug="' + i + '">' + e(s) + '</label>').join('') +
      '<div><button class="btn chico primario" data-accion="agregar-sugerencias">' + t('agregar_seleccion') + '</button></div></div>' : '';
  const top = POSICIONES[sub.posicion || 'bottom'] || '70%';
  const tam = Math.round((sub.tamano || 64) / 3.4);
  const palabras = t('texto_muestra').split(' ');
  const muestra = sub.modo === 'word_by_word' ? e(palabras[0]) + ' <span style="color:#3DDC84">' + e(palabras.slice(1).join(' ')) + '</span>' : e(t('texto_muestra'));
  return encabezado +
    '<div class="pestanas" role="tablist">' + lista.map((x) => '<button class="pestana" role="tab" data-accion="elegir-canal" data-canal="' + e(x.id) + '" aria-selected="' + (x.id === c.id) + '">' + e(x.nombre) + ' · ' + t(x.activo ? 'activo' : 'pausado') + '</button>').join('') + '</div>' +
    '<div class="fila" style="align-items:flex-start;gap:20px">' +
    '<section class="tarjeta col" style="flex:999 1 440px;min-width:0;gap:18px">' +
      '<div class="fila entre"><label class="check"><input type="checkbox" data-campo="activo"' + (c.activo ? ' checked' : '') + '>' + t('canal_activo') + '</label>' +
        '<div class="col" style="align-items:flex-end;gap:2px"><button class="btn chico" data-accion="generar-canal">' + icono('play', 16) + t('generar_canal') + '</button>' +
        (S.estimacionCanal && S.estimacionCanal.canal === c.id ? '<span class="subtitulo" style="font-size:13px">⏱ ' + e(t('est_uno', { t: duracionTexto(S.estimacionCanal.por_video) })) + '</span>' : '') + '</div></div>' +
      '<div class="rejilla r2"><div class="campo"><label for="c-nombre">' + t('nombre_canal') + '</label><input type="text" id="c-nombre" data-campo="nombre" value="' + e(c.nombre) + '"></div>' +
        '<div class="campo"><label for="c-vpd">' + t('videos_dia') + '</label><input type="number" min="1" max="20" id="c-vpd" data-campo="videos_por_dia" value="' + c.videos_por_dia + '"></div></div>' +
      '<div class="campo"><label for="c-nicho">' + t('nicho') + '</label><input type="text" id="c-nicho" data-campo="nicho" value="' + e(c.nicho) + '"></div>' +
      '<div class="campo"><label for="c-dur">' + t('duracion') + '</label><select id="c-dur" data-campo="duracion">' +
        DURACIONES.map((d) => '<option value="' + d + '"' + (d === c.duracion ? ' selected' : '') + '>' + nombreDuracion(d) + '</option>').join('') +
        '</select><div class="d" id="c-dur-ayuda" style="font-size:13px;opacity:.75;margin-top:4px">' + ayudaDuracion(c) + '</div></div>' +
      '<div class="campo"><span class="etiqueta">' + t('motor') + '</span><div class="rejilla r4">' +
        '<button class="opcion" data-accion="motor" data-valor="clasico" aria-pressed="' + (!['estudio', 'claude', 'masivo'].includes(c.motor)) + '"><div class="t">' + t('motor_clasico') + '</div><div class="d">' + t('motor_clasico_p') + '</div></button>' +
        '<button class="opcion" data-accion="motor" data-valor="estudio" aria-pressed="' + (c.motor === 'estudio') + '"><div class="t">' + t('motor_estudio') + '</div><div class="d">' + t('motor_estudio_p') + '</div></button>' +
        '<button class="opcion" data-accion="motor" data-valor="claude" aria-pressed="' + (c.motor === 'claude') + '"><div class="t">' + t('motor_claude') + ' ✦</div><div class="d">' + t('motor_claude_p') + '</div></button>' +
        '<button class="opcion" data-accion="motor" data-valor="masivo" aria-pressed="' + (c.motor === 'masivo') + '"><div class="t">' + t('motor_masivo') + ' ⚡</div><div class="d">' + t('motor_masivo_p') + '</div></button></div>' +
        ((c.motor === 'claude' || c.motor === 'masivo') && S.claude && !S.claude.ok ? '<div class="d" style="font-size:13px;color:#e8833a;margin-top:6px">' + e(t('claude_no', { m: !S.claude.instalado ? t('claude_no_instalado') : t('claude_sin_sesion') })) + ' · <a href="#ajustes">' + t('ir_ajustes') + '</a></div>' : '') +
        (c.motor === 'estudio' ? '<div class="campo" style="margin-top:10px"><span class="etiqueta">' + t('estilo_vis') + '</span><div class="rejilla r2">' +
          '<button class="opcion" data-accion="estilo-visual" data-valor="2d" aria-pressed="' + (c.estilo_visual !== '3d') + '"><div class="t">' + t('estilo_2d') + '</div><div class="d">' + t('estilo_2d_p') + '</div></button>' +
          '<button class="opcion" data-accion="estilo-visual" data-valor="3d" aria-pressed="' + (c.estilo_visual === '3d') + '"><div class="t">' + t('estilo_3d') + '</div><div class="d">' + t('estilo_3d_p') + '</div></button></div></div>' : '') +
        (c.motor === 'estudio' && S.estudio && !S.estudio.ok ? '<div class="d" style="font-size:13px;color:#e8833a;margin-top:6px">' + e(t('motor_no', { m: S.estudio.motivo })) + '</div>' : '') + '</div>' +
      '<div class="campo"><span class="etiqueta">' + t('logo') + '</span><div class="fila" style="gap:14px;align-items:center">' +
        (c.logo ? '<img src="/api/canales/' + encodeURIComponent(c.id) + '/logo?v=' + Date.now() + '" alt="logo" style="width:64px;height:64px;object-fit:contain;border-radius:10px;background:#20242c;padding:4px">' : '') +
        '<label class="btn chico">' + t('logo_subir') + '<input type="file" accept="image/png,image/webp,image/jpeg" data-cambio="subir-logo" hidden></label>' +
        (c.logo ? '<button class="btn chico" data-accion="quitar-logo">' + t('logo_quitar') + '</button>' : '') + '</div>' +
        '<div class="d" style="font-size:13px;opacity:.75;margin-top:4px">' + t('logo_p') + '</div>' +
        (c.logo ? '<input type="text" data-campo="logo_palabras" style="margin-top:8px" placeholder="' + t('logo_palabras') + '" aria-label="' + t('logo_palabras') + '" value="' + e((c.logo_palabras || []).join(', ')) + '">' : '') + '</div>' +
      seccionVoz(c, opcionesVoz) +
      seccionPublicar(c) +
      '<div class="campo"><label for="c-estilo">' + t('estilo_guion') + '</label><textarea id="c-estilo" rows="4" data-campo="instrucciones_guion">' + e(c.instrucciones_guion.trim()) + '</textarea></div>' +
      '<div class="rejilla r2"><div class="campo"><label for="c-hash">' + t('hashtags') + '</label><input type="text" id="c-hash" data-campo="hashtags_fijos" value="' + e(c.hashtags_fijos.join(' ')) + '"></div>' +
        '<div class="campo"><label for="c-firma">' + t('firma') + '</label><input type="text" id="c-firma" data-campo="firma" value="' + e(c.firma) + '"></div></div>' +
      '<div class="col" style="gap:10px"><div class="fila entre"><span class="etiqueta">' + t('temas_pendientes', { n: c.temas_pendientes.length }) + '</span>' +
        '<button class="btn chico" data-accion="sugerir"' + (sug === 'cargando' ? ' disabled' : '') + '>' + t('sugerir') + '</button></div>' + bloqueSug +
        '<form class="fila" data-envio="agregar-tema"><input type="text" name="tema" placeholder="' + t('agregar_tema') + '" style="flex:1 1 240px" aria-label="' + t('agregar_tema') + '"><button class="btn" type="submit">' + t('agregar') + '</button></form>' +
        '<div class="col" style="gap:6px">' + temas + '</div></div>' +
    '</section>' +
    '<aside class="col" style="flex:1 1 300px;max-width:360px;gap:16px">' +
      '<div class="tarjeta col" style="align-items:center"><div class="etiqueta" style="align-self:stretch">' + t('estilo_sub') + '</div>' +
        '<div class="previa-sub"><div class="texto-sub" style="top:' + top + ';font-size:' + tam + 'px;color:' + e(sub.color || '#FFFFFF') + ';-webkit-text-stroke:' + Math.min(2, (sub.grosor_borde || 2) / 1.5) + 'px ' + e(sub.color_borde || '#000') + ';paint-order:stroke fill">' + muestra + '</div></div>' +
        '<div class="rejilla" style="grid-template-columns:repeat(5,minmax(0,1fr));align-self:stretch;gap:8px">' + COLORES_SUB.map((col) => '<button class="muestra" style="background:' + col + '" data-accion="color-sub" data-valor="' + col + '" aria-label="' + t('color') + ' ' + col + '" aria-pressed="' + ((sub.color || '').toUpperCase() === col) + '"></button>').join('') + '</div>' +
        '<div class="col" style="align-self:stretch"><div class="campo"><label for="s-fuente">' + t('fuente') + '</label><select id="s-fuente" data-sub="fuente">' + FUENTES.map((f) => '<option' + (f === sub.fuente ? ' selected' : '') + ' value="' + f + '">' + f.replace(/\.(ttf|ttc)$/, '') + '</option>').join('') + '</select></div>' +
          '<div class="campo"><label for="s-pos">' + t('posicion') + '</label><select id="s-pos" data-sub="posicion">' + [['top', 'pos_arriba'], ['center', 'pos_centro'], ['two_thirds_bottom', 'pos_dos_tercios'], ['bottom', 'pos_abajo']].map((p) => '<option value="' + p[0] + '"' + (p[0] === sub.posicion ? ' selected' : '') + '>' + t(p[1]) + '</option>').join('') + '</select></div></div>' +
        '<div class="campo" style="align-self:stretch"><label for="s-tam">' + t('tamano') + ' (' + (sub.tamano || 64) + ')</label><input type="range" id="s-tam" min="40" max="100" step="2" data-sub="tamano" value="' + (sub.tamano || 64) + '"></div>' +
        '<div class="segmentado" style="align-self:stretch"><button style="flex:1" data-accion="modo-sub" data-valor="word_by_word" aria-pressed="' + (sub.modo === 'word_by_word') + '">' + t('modo_palabra') + '</button><button style="flex:1" data-accion="modo-sub" data-valor="sentence" aria-pressed="' + (sub.modo !== 'word_by_word') + '">' + t('modo_frase') + '</button></div>' +
        '<label class="check" style="align-self:stretch"><input type="checkbox" data-accion="animacion"' + (sub.animacion === 'pop_spring' ? ' checked' : '') + '>' + t('animacion') + '</label></div>' +
      '<div class="tarjeta col"><div class="etiqueta">' + t('musica') + '</div><div class="subtitulo">' + t('musica_ayuda') + '</div><div>' + t('canciones', { n: c.canciones.length }) + '</div>' +
        c.canciones.map((n) => '<div class="tema"><span style="overflow:hidden;text-overflow:ellipsis">' + e(n) + '</span><button class="icono-btn" style="width:36px;height:36px" data-accion="quitar-cancion" data-nombre="' + e(n) + '" aria-label="' + t('quitar') + '">' + icono('basura', 16) + '</button></div>').join('') +
        '<label class="btn" style="cursor:pointer">' + t('agregar_canciones') + '<input type="file" class="oculto" accept=".mp3,.wav,.m4a,.aac,.ogg,.flac" multiple data-cambio="subir-musica"></label></div>' +
      '<button class="btn primario grande" data-accion="guardar-canal">' + t('guardar_cambios') + '</button>' +
    '</aside></div>';
}

function pasosDrive() {
  return '<div class="col" style="gap:6px"><div class="subtitulo">' + t('drive_paso1') + '</div><div class="subtitulo">' + t('drive_paso2') + '</div><div class="subtitulo">' + t('drive_paso3') + '</div><div class="subtitulo">' + t('drive_paso4') + '</div></div>';
}

function botonCargarDrive(clave) {
  return '<label class="btn ' + (clave === 'drive_cargar' ? 'primario' : '') + '" style="cursor:pointer">' + icono('drive', 18) + t(clave) + '<input type="file" accept=".json,application/json" class="oculto" data-cambio="conexion-drive"></label>';
}

function tarjetaDrive(d) {
  d = d || { conectado: false };
  if (!d.conectado) return '<section class="tarjeta col"><div class="fila entre"><h2 style="font-size:18px">TirsoDrive</h2><span class="chip naranja">' + t('sin_conectar') + '</span></div>' + pasosDrive() + '<div>' + botonCargarDrive('drive_cargar') + '</div></section>';
  return '<section class="tarjeta col"><div class="fila entre"><h2 style="font-size:18px">TirsoDrive</h2><span class="chip verde">' + t('conectado') + '</span></div>' +
    '<div class="subtitulo">' + t('drive_conectado', { p: e(d.programa || 'TirsoGeneraDinero'), b: e(d.bot) }) + '<br>' + t('drive_canales', { c: e(d.canales.join(', ')) }) + '</div>' +
    '<div class="fila"><label class="check" style="flex:1 1 300px"><input type="checkbox" data-accion="drive-auto"' + (d.auto ? ' checked' : '') + '>' + t('drive_auto') + '</label>' +
      '<div class="campo" style="flex:0 1 240px"><label for="drive-defecto">' + t('drive_canal_defecto') + '</label><select id="drive-defecto" data-cambio="drive-defecto">' +
      d.canales.map((c) => '<option' + (c === d.canal_defecto ? ' selected' : '') + '>' + e(c) + '</option>').join('') + '</select></div></div>' +
    '<div class="subtitulo">' + t('drive_auto_p') + '</div>' +
    '<div class="fila"><button class="btn" data-accion="probar-drive">' + t('probar') + '</button>' + botonCargarDrive('drive_cargar_otro') +
      '<button class="btn peligro" data-accion="desconectar-drive">' + t('drive_desconectar') + '</button></div></section>';
}

async function paginaIdeas() {
  if (!S.estado) await cargarEstado();
  const canales = S.estado.canales || [];
  if (!S.ideas.canal || !canales.some((c) => c.id === S.ideas.canal)) S.ideas.canal = (canales.find((c) => c.activo) || canales[0] || {}).id || '';
  const datos = await api('/api/ideas');
  const lista = (datos.ideas || {})[S.ideas.canal] || [];
  const color = (p) => (p >= 8 ? 'verde' : p >= 6.5 ? 'naranja' : '');
  const tarjetas = lista.length ? lista.map((i) =>
    '<article class="tarjeta col" style="gap:8px">' +
      '<div class="fila entre" style="align-items:flex-start;gap:12px"><h3 style="margin:0;font-size:18px;flex:1">' + e(i.tema) + '</h3>' +
        '<span class="chip ' + color(i.puntaje) + '" title="Puntaje">' + Number(i.puntaje || 0).toFixed(1) + '</span></div>' +
      (i.gancho ? '<div><span class="etiqueta">' + t('ideas_gancho') + '</span><div style="font-style:italic">“' + e(i.gancho) + '”</div></div>' : '') +
      (i.dato_clave ? '<div><span class="etiqueta">' + t('ideas_dato') + '</span><div>' + e(i.dato_clave) + '</div></div>' : '') +
      (i.por_que ? '<div class="subtitulo">' + t('ideas_porque') + ': ' + e(i.por_que) + '</div>' : '') +
      '<div class="fila" style="gap:8px;flex-wrap:wrap">' + (i.formato ? '<span class="chip">' + e(i.formato) + '</span>' : '') +
        (i.inspiracion ? '<span class="chip">' + e(String(i.inspiracion).slice(0, 60)) + '</span>' : '') + '</div>' +
      '<div class="fila" style="gap:8px">' + (i.agregada ? '<span class="chip verde">' + t('ideas_agregada') + '</span>' :
        '<button class="btn chico primario" data-accion="idea-agregar" data-tema="' + e(i.tema) + '">' + t('ideas_agregar') + '</button>') +
        '<button class="btn chico" data-accion="idea-descartar" data-tema="' + e(i.tema) + '">' + t('ideas_descartar') + '</button></div>' +
    '</article>').join('') : '<div class="tarjeta subtitulo">' + t('ideas_vacio') + '</div>';
  const mejores = datos.mejores || [];
  const rendimiento = '<section class="tarjeta col" style="gap:10px"><div class="fila entre"><h2 style="font-size:18px;margin:0">' + t('rend_titulo') + '</h2>' +
      (datos.youtube ? '<button class="btn chico" data-accion="actualizar-vistas">' + t('rend_actualizar') + '</button>' : '') + '</div>' +
    (mejores.length ? mejores.map((v, n) => '<div class="fila entre" style="gap:10px"><span>' + (n + 1) + '. <a href="' + e(v.link) + '" target="_blank" rel="noopener">' + e(v.titulo || v.tema) + '</a></span><b>' + Number(v.vistas || 0).toLocaleString() + ' ' + t('vistas') + '</b></div>').join('')
      : '<div class="subtitulo">' + t('rend_vacio') + '</div>') + '</section>';
  return '<div class="encabezado"><div><h1>' + t('ideas_titulo') + '</h1><p class="subtitulo">' + t('ideas_sub') + '</p></div>' +
      '<button class="btn primario" data-accion="ideas-buscar">' + icono('ideas', 18) + t('ideas_buscar') + '</button></div>' +
    '<div class="pestanas" role="tablist">' + canales.map((c) => '<button class="pestana" role="tab" data-accion="ideas-canal" data-canal="' + e(c.id) + '" aria-selected="' + (c.id === S.ideas.canal) + '">' + e(c.nombre) + '</button>').join('') + '</div>' +
    (datos.youtube ? '' : '<div class="tarjeta subtitulo">' + t('ideas_yt') + ' <a href="#ajustes">' + t('ir_ajustes') + '</a></div>') +
    '<div class="rejilla r2" style="align-items:start">' + tarjetas + '</div>' + rendimiento;
}

async function paginaDrive() {
  const d = S.drive;
  if (!d.datos) d.datos = await api('/api/biblioteca');
  const datos = d.datos;
  const encabezado = '<div class="encabezado"><div><h1>' + t('drive_titulo') + '</h1><p>' + t('drive_sub') + '</p></div>' +
    (datos.conectado ? '<button class="btn primario" data-accion="sincronizar-drive"' + (d.sincronizando ? ' disabled' : '') + '>' + (d.sincronizando ? '<span class="girando"></span>' + t('drive_sincronizando') : t('drive_sincronizar')) + '</button>' : '') + '</div>';
  if (!datos.conectado) return encabezado + '<section class="tarjeta col"><h2>' + t('drive_no_conectado') + '</h2>' + pasosDrive() + '<div>' + botonCargarDrive('drive_cargar') + '</div></section>';
  const q = d.q.trim().toLowerCase();
  const lista = datos.videos.filter((v) => (!d.canal || v.canal_td === d.canal) &&
    (!q || [v.titulo, v.tema, v.descripcion].join(' ').toLowerCase().includes(q)));
  const fecha = (f) => { try { return new Date(f).toLocaleDateString(S.idioma === 'es' ? 'es-BO' : 'en-US', { day: 'numeric', month: 'short' }); } catch (err) { return ''; } };
  return encabezado +
    '<div class="fila entre"><div class="pestanas" role="tablist">' + ['', ...datos.canales].map((c) => '<button class="pestana" role="tab" data-accion="drive-canal" data-valor="' + e(c) + '" aria-selected="' + (d.canal === c) + '">' + (c ? e(c) : t('drive_todos')) + '</button>').join('') + '</div>' +
    '<span class="subtitulo">' + t('drive_total', { n: lista.length }) + (datos.actualizado ? ' · ' + t('drive_actualizado', { f: e(new Date(datos.actualizado).toLocaleString(S.idioma === 'es' ? 'es-BO' : 'en-US')) }) : '') + '</span></div>' +
    '<input type="text" data-cambio="drive-buscar" value="' + e(d.q) + '" placeholder="' + t('drive_buscar') + '" aria-label="' + t('drive_buscar') + '">' +
    (lista.length ? '<div class="rejilla r4">' + lista.map((v) =>
      '<button class="tarjeta col" style="padding:12px;text-align:left;color:var(--texto)" data-accion="abrir-video" data-chat="' + v.chat_id + '" data-msg="' + v.mensaje_id + '">' +
        '<img class="video" loading="lazy" alt="" style="width:100%;border-radius:12px" src="/api/biblioteca/' + v.chat_id + '/' + v.mensaje_id + '/miniatura" onerror="this.removeAttribute(\'src\')">' +
        '<strong style="font-size:15px;line-height:1.3">' + e(v.titulo) + '</strong>' +
        '<div class="fila entre" style="gap:6px"><span class="subtitulo">' + e(v.canal_td) + ' · ' + fecha(v.fecha) + '</span>' +
        '<span class="chip ' + (v.estado === 'publicado' ? 'verde' : '') + '">' + t(v.estado === 'publicado' ? 'drive_publicado' : 'drive_pendiente') + '</span></div></button>').join('') + '</div>'
      : '<div class="tarjeta vacio"><h2>' + t('drive_vacio') + '</h2><p>' + t('drive_vacio_p') + '</p></div>');
}

function dialogoVideo(v) {
  const base = '/api/biblioteca/' + v.chat_id + '/' + v.mensaje_id;
  $('#capa').innerHTML = '<div class="dialogo-fondo" data-accion="cerrar-fondo"><div class="tarjeta dialogo" role="dialog" aria-label="' + e(v.titulo) + '" style="width:min(860px,100%)">' +
    '<div class="fila" style="align-items:flex-start;gap:20px"><div class="col" style="flex:0 1 260px;align-items:center;position:relative">' +
      '<video class="video" id="video-drive" controls playsinline poster="' + base + '/miniatura" src="' + base + '/video" style="width:260px"></video>' +
      '<div class="subtitulo fila" id="cargando-video"><span class="girando"></span>' + t('drive_cargando_video') + '</div></div>' +
    '<div class="col" style="flex:999 1 320px;min-width:0">' +
      '<div class="fila entre"><span class="chip">' + e(v.canal_td) + '</span><button class="icono-btn" data-accion="cerrar-capa" aria-label="' + t('cerrar') + '">✕</button></div>' +
      '<div class="fila entre"><label class="etiqueta" for="d-titulo">' + t('titulo') + '</label><button class="btn chico primario" data-accion="copiar" data-de="d-titulo">' + t('copiar') + '</button></div>' +
      '<input type="text" id="d-titulo" value="' + e(v.titulo) + '" readonly>' +
      '<div class="fila entre"><label class="etiqueta" for="d-desc">' + t('descripcion') + '</label><button class="btn chico primario" data-accion="copiar" data-de="d-desc">' + t('copiar') + '</button></div>' +
      '<textarea id="d-desc" rows="6" readonly>' + e(v.descripcion) + '</textarea>' +
      '<div class="fila"><a class="btn" href="' + base + '/video" download="' + e(v.titulo) + '.mp4">' + t('descargar') + '</a>' +
        (v.link ? '<a class="btn" href="' + e(v.link) + '" target="_blank" rel="noopener">' + t('ver_link') + '</a>' : '') + '</div>' +
      (v.estado === 'publicado' ? '<span class="chip verde" style="align-self:flex-start">' + t('drive_publicado') + '</span>' :
        '<div class="fila"><input type="url" id="d-link" placeholder="https://youtube.com/shorts/…" style="flex:1 1 200px" aria-label="' + t('link_youtube') + '"><button class="btn primario" data-accion="publicado-drive" data-chat="' + v.chat_id + '" data-msg="' + v.mensaje_id + '">' + t('marcar_publicado') + '</button></div>') +
    '</div></div></div></div>';
  const video = $('#video-drive');
  const quitar = () => { const c = $('#cargando-video'); if (c) c.remove(); };
  video.addEventListener('loadeddata', quitar); video.addEventListener('error', quitar);
}

function tarjetaClaude(c) {
  if (!c) return '';
  const chip = (ok, si, no) => '<span class="chip ' + (ok ? 'verde' : 'naranja') + '">' + (ok ? si : no) + '</span>';
  const modelos = [['', t('claude_modelo_def')], ['opus', 'Opus'], ['sonnet', 'Sonnet']];
  return '<section class="tarjeta col" style="gap:12px"><div><h2 style="font-size:18px">' + t('claude_t') + '</h2><p class="subtitulo" style="margin:6px 0 0">' + t('claude_p') + '</p></div>' +
    '<div class="fila" style="gap:8px;flex-wrap:wrap">' + chip(c.instalado, e(t('claude_instalado', { v: c.version || '' })), t('claude_no_instalado')) +
      (c.instalado ? chip(c.sesion, t('claude_sesion') + (c.cuenta ? ' · ' + e(c.cuenta) : ''), t('claude_sin_sesion')) : '') + '</div>' +
    '<div class="fila" style="gap:10px;flex-wrap:wrap">' +
      (c.windows ? '<button class="btn' + (c.instalado ? '' : ' primario') + '" data-accion="claude-accion" data-valor="instalar">' + t('claude_instalar') + '</button>' : '') +
      '<button class="btn' + (c.instalado && !c.sesion ? ' primario' : '') + '" data-accion="claude-accion" data-valor="sesion"' + (c.instalado ? '' : ' disabled') + '>' + t('claude_iniciar') + '</button>' +
      '<button class="btn" data-accion="claude-revisar">' + t('claude_actualizar') + '</button>' +
      '<button class="btn" data-accion="claude-accion" data-valor="probar"' + (c.sesion ? '' : ' disabled') + '>' + t('probar') + '</button></div>' +
    '<div class="rejilla r2"><div class="campo"><label for="claude-modelo">' + t('claude_modelo') + '</label><select id="claude-modelo" data-cambio="claude-modelo">' +
      modelos.map(([v, n]) => '<option value="' + v + '"' + (v === (c.modelo || '') ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></div>' +
      '<div class="campo"><label for="claude-rev">' + t('claude_revisiones') + '</label><select id="claude-rev" data-cambio="claude-revisiones">' +
      [0, 1, 2, 3].map((n) => '<option value="' + n + '"' + (n === c.revisiones ? ' selected' : '') + '>' + (n ? t('claude_rev_n', { n }) : t('claude_rev_0')) + '</option>').join('') + '</select></div></div>' +
    '<div class="fila entre"><span class="subtitulo" style="flex:1 1 260px">' + t('claude_director') + '</span><button class="interruptor" role="switch" aria-label="' + t('claude_director') + '" aria-checked="' + (c.director !== false) + '" data-accion="claude-director"></button></div>' +
    '<div class="fila entre"><span class="subtitulo" style="flex:1 1 260px">' + t('claude_respaldo') + '</span><button class="interruptor" role="switch" aria-label="' + t('claude_respaldo') + '" aria-checked="' + !!c.respaldo + '" data-accion="claude-respaldo"></button></div>' +
    '</section>';
}

function tarjetaRemoto(r) {
  r = r || {};
  if (!S.ventana && r.activo === undefined) return '';
  return '<section class="tarjeta col"><div class="fila entre"><div style="flex:1 1 300px"><h2 style="font-size:18px">' + t('remoto_t') + '</h2><p class="subtitulo" style="margin:6px 0 0">' + t('remoto_p') + '</p></div>' +
    '<button class="interruptor" role="switch" aria-label="' + t('remoto_t') + '" aria-checked="' + !!r.activo + '" data-accion="remoto"' + (r.disponible === false ? ' disabled' : '') + '></button></div>' +
    (r.activo && r.url ? '<div class="fila" style="gap:10px;flex-wrap:wrap"><span class="etiqueta">' + t('remoto_url') + '</span><code style="word-break:break-all">' + e(r.url) + '</code>' +
      '<button class="btn chico" data-accion="copiar" data-texto="' + e(r.url) + '">' + t('copiar') + '</button></div>' +
      '<div class="fila" style="gap:10px"><span class="etiqueta">' + t('remoto_pin') + '</span><b style="font-size:26px;letter-spacing:4px">' + e(r.pin || '') + '</b></div>' +
      '<div class="subtitulo" style="color:#e8833a">' + t('remoto_aviso') + '</div>' : '') +
    (r.error ? '<div class="subtitulo" style="color:#e8833a">' + e(r.error) + '</div>' : '') + '</section>';
}

function tarjetaCelular(a) {
  const c = a.celular || {};
  return '<section class="tarjeta col"><div class="fila entre"><div style="flex:1 1 300px"><h2 style="font-size:18px">' + t('celular_titulo') + '</h2><p class="subtitulo" style="margin:6px 0 0">' + t('celular_p') + '</p></div>' +
    '<button class="interruptor" role="switch" aria-label="' + t('celular_titulo') + '" aria-checked="' + !!c.activo + '" data-accion="celular"></button></div>' +
    (c.activo && c.en_uso ? '<div class="fila"><span class="chip verde">' + t('celular_dir', { u: e(c.url) }) + '</span>' + (c.pin ? '<span class="chip verde">' + t('celular_pin', { p: e(c.pin) }) + '</span>' : '') + '</div>' : '') +
    (!!c.activo !== !!c.en_uso ? '<div class="fila"><span class="chip naranja">' + t('celular_reiniciar') + '</span><button class="btn chico" data-accion="reiniciar">' + t('reiniciar') + '</button></div>' : '') +
    '</section>';
}

function tarjetaActualizacion(a) {
  const u = S.actualizacion;
  let cuerpo = '';
  if (u === 'buscando') cuerpo = '<div class="fila"><span class="girando"></span>' + t('act_buscando') + '</div>';
  else if (u && u.fase) {
    const textos = { descargando: t('act_descargando', { p: u.progreso || 0 }), verificando: t('act_verificando'), preparando: t('act_preparando'), reiniciando: t('act_reiniciando'), error: t('act_error', { m: u.mensaje }) };
    cuerpo = '<div class="col"><div class="fila">' + (u.fase === 'error' ? '' : '<span class="girando"></span>') + '<strong>' + e(textos[u.fase] || u.fase) + '</strong></div>' +
      (u.fase === 'descargando' ? '<div class="barra" style="height:10px"><div style="width:' + (u.progreso || 0) + '%;background:var(--verde)"></div></div>' : '') + '</div>';
  } else if (u && u.ok === false) {
    cuerpo = '<div><span class="chip naranja">' + t(u.mensaje === 'sin_versiones' ? 'act_sin_versiones' : 'act_sin_conexion') + '</span></div>';
  } else if (u && u.hay_nueva) {
    const plan = u.plan || {}, mb = Math.max(1, Math.round((plan.tamano || 0) / 1048576));
    cuerpo = '<div class="col"><span class="chip verde" style="align-self:flex-start">' + t('act_nueva', { v: e(u.ultima) }) + '</span>' +
      (u.notas ? '<div class="registro" style="max-height:140px;font-family:inherit">' + e(u.notas) + '</div>' : '') +
      (u.instalado && plan.tipo ? '<div class="subtitulo">' + t(plan.tipo === 'rapida' ? 'act_rapida' : 'act_completa', { mb: mb }) + ' · ' + t('act_nota') + '</div>' +
        '<div><button class="btn primario" data-accion="actualizar">' + icono('descargar', 18) + t('act_ahora') + '</button></div>'
        : '<div class="subtitulo">' + t('act_fuente') + '</div><div><a class="btn" href="' + e(u.pagina) + '" target="_blank" rel="noopener">' + t('act_ver_github') + '</a></div>') + '</div>';
  } else if (u) cuerpo = '<div><span class="chip verde">' + t('act_al_dia', { v: e(u.actual) }) + '</span></div>';
  return '<section class="tarjeta col"><div class="fila entre"><div><h2 style="font-size:18px">' + t('act_titulo') + '</h2><p class="subtitulo" style="margin:6px 0 0">' + t('version', { v: e(a.version) }) + ' · ' + t('datos_en', { d: e(a.datos) }) + '</p></div>' +
    '<button class="btn" data-accion="buscar-actualizacion"' + (u === 'buscando' || (u && u.fase && u.fase !== 'error') ? ' disabled' : '') + '>' + t('act_buscar') + '</button></div>' + cuerpo + '</section>';
}

async function seguirActualizacion(versionAnterior) {
  let caido = false;
  for (;;) {
    await new Promise((r) => setTimeout(r, 1500));
    try {
      const est = await api('/api/actualizacion/estado');
      S.actualizacion = est;
      if (S.ruta === 'ajustes') await render();
      if (est.fase === 'error') return;
    } catch (err) {
      caido = true;
      S.actualizacion = { fase: 'reiniciando' };
      if (S.ruta === 'ajustes') { try { await render(); } catch (e2) { /* servidor reiniciando */ } }
    }
    if (caido) {
      try {
        const v = await api('/api/version');
        if (v.version && v.version !== versionAnterior) { aviso(t('act_listo', { v: v.version })); setTimeout(() => location.reload(), 1200); return; }
        if (v.version) { location.reload(); return; }
      } catch (err) { /* sigue esperando */ }
    }
  }
}

const GUIA_GOOGLE = "<ol style=\"margin:6px 0 0;padding-left:20px;line-height:1.5\"><li>Entra a console.cloud.google.com con la cuenta de Google de tu canal y crea un proyecto llamado «TirsoGeneraDinero».</li><li>Menú ☰ → «APIs y servicios» → «Biblioteca» → busca «YouTube Data API v3» → «Habilitar».</li><li>«APIs y servicios» → «Pantalla de consentimiento de OAuth»: tipo «Externo», nombre TirsoGeneraDinero y tu correo. En «Público», pulsa «Publicar app» (si se queda en «Prueba», el permiso vence cada 7 días).</li><li>«Credenciales» → «Crear credenciales» → «ID de cliente de OAuth» → tipo «App de escritorio» → «Crear».</li><li>Copia el «ID de cliente» y el «Secreto del cliente» y pégalos aquí abajo.</li><li>En cada canal: Canales → Publicación automática → «Conectar YouTube». Google dirá «Google no verificó esta app»: pulsa «Avanzado» → «Ir a TirsoGeneraDinero» → «Continuar».</li></ol>";
const GUIA_META = "<ol style=\"margin:6px 0 0;padding-left:20px;line-height:1.5\"><li>Cada Instagram profesional debe estar conectado a una Página de Facebook (en la Página: Configuración → Cuentas vinculadas → Instagram).</li><li>Entra a developers.facebook.com con tu Facebook → «Mis apps» → «Crear app». En casos de uso elige «Administrar todo en tu Página» y también «Administrar mensajes y contenido en Instagram».</li><li>En la app: «Configuración de la app» → «Básica»: copia el «Identificador de la app» y la «Clave secreta» y pégalos aquí abajo.</li><li>Abre developers.facebook.com/tools/explorer, elige tu app y pulsa «Generar token de acceso». Marca: pages_show_list, pages_read_engagement, pages_manage_posts, publish_video, business_management, instagram_basic, instagram_content_publish. Acepta con tu Facebook.</li><li>Copia el token y pégalo en cada canal → Publicación automática → «Conectar». El programa lo cambia por uno que no vence.</li></ol>";

function tarjetaPublicar(a) {
  const campo = (servicio, etiqueta, actual, secreto) => '<form class="fila" data-envio="clave" data-servicio="' + servicio + '"><input type="' + (secreto ? 'password' : 'text') + '" name="valor" autocomplete="off" placeholder="' +
    (actual ? (secreto ? t('clave_actual', { k: e(actual) }) : e(actual)) : etiqueta) + '" style="flex:1 1 260px" aria-label="' + etiqueta + '"><button class="btn" type="submit">' + t('guardar') + '</button></form>';
  return '<section class="tarjeta col" style="gap:12px"><div><h2 style="font-size:18px">' + t('pubaj_t') + '</h2><p class="subtitulo" style="margin:6px 0 0">' + t('pubaj_p') + '</p></div>' +
    '<div class="col" style="gap:8px"><strong>YouTube</strong>' + campo('youtube_cliente_id', t('g_id'), a.youtube_cliente_id, false) + campo('youtube_cliente_secreto', t('g_sec'), a.youtube_cliente_secreto, true) +
      '<details><summary class="subtitulo" style="cursor:pointer">' + t('guia_google') + '</summary>' + GUIA_GOOGLE + '</details></div>' +
    '<div class="col" style="gap:8px"><strong>Instagram · Facebook</strong>' + campo('meta_app_id', t('m_id'), a.meta_app_id, false) + campo('meta_app_secreto', t('m_sec'), a.meta_app_secreto, true) +
      '<details><summary class="subtitulo" style="cursor:pointer">' + t('guia_meta') + '</summary>' + GUIA_META + '</details></div>' +
  '</section>';
}

async function paginaAjustes() {
  const a = S.ajustes = await api('/api/ajustes');
  S.estudio = a.estudio;
  try { S.remoto = await api('/api/remoto'); } catch (err) { S.remoto = null; }
  try { S.claude = await api('/api/claude'); } catch (err) { S.claude = null; }
  S.driveConfig = await api('/api/tirsodrive');
  const fila = (id, titulo, clave, enlace) =>
    '<div class="conexion"><div class="info"><div style="font-weight:600">' + titulo + '</div><div class="subtitulo">' + (clave ? t('clave_actual', { k: e(clave) }) : t('sin_clave')) +
    ' · <a href="' + enlace + '" target="_blank" rel="noopener">' + t('como_conseguir') + '</a></div></div>' +
    '<span class="chip ' + (clave ? 'verde' : 'naranja') + '">' + t(clave ? 'conectado' : 'sin_conectar') + '</span>' +
    '<form class="fila" data-envio="clave" data-servicio="' + id + '" style="flex:1 1 100%"><input type="password" name="valor" autocomplete="off" placeholder="' + t('pega_clave') + '" style="flex:1 1 240px" aria-label="' + titulo + '">' +
    '<button class="btn" type="submit">' + t('guardar') + '</button><button class="btn" type="button" data-accion="probar" data-servicio="' + id + '"' + (clave ? '' : ' disabled') + '>' + t('probar') + '</button></form></div>';
  const prog = a.programacion;
  return '<div class="encabezado"><div><h1>' + t('ajustes_titulo') + '</h1></div></div>' +
    '<section class="tarjeta fila entre"><div><h2 style="font-size:18px">' + t('idioma_tema') + '</h2><p class="subtitulo" style="margin:6px 0 0">' + t('idioma_tema_p') + '</p></div><div class="fila">' +
      '<div class="segmentado"><button data-accion="idioma" data-valor="es" aria-pressed="' + (S.idioma === 'es') + '">Español</button><button data-accion="idioma" data-valor="en" aria-pressed="' + (S.idioma === 'en') + '">English</button></div>' +
      '<div class="segmentado"><button data-accion="tema" data-valor="light" aria-pressed="' + (S.tema === 'light') + '">' + icono('sol', 16) + t('claro') + '</button><button data-accion="tema" data-valor="dark" aria-pressed="' + (S.tema === 'dark') + '">' + icono('luna', 16) + t('oscuro') + '</button></div></div></section>' +
    '<section class="tarjeta"><h2 style="font-size:18px;margin-bottom:4px">' + t('conexiones') + '</h2>' +
      fila('elevenlabs_clave', t('eleven_t'), a.elevenlabs_clave, 'https://elevenlabs.io/app/settings/api-keys') +
      fila('groq', t('groq_t'), a.groq, 'https://console.groq.com/keys') +
      '<div class="conexion"><div class="info"><div style="font-weight:600">' + t('telegram_t') + '</div><div class="subtitulo">' + t('telegram_paso1') + '<br>' + t('telegram_paso2') + '<br>' + t('telegram_paso3') + '</div></div>' +
        '<span class="chip ' + (a.telegram ? 'verde' : 'naranja') + '">' + t(a.telegram ? 'conectado' : 'sin_conectar') + '</span>' +
        '<form class="fila" data-envio="clave" data-servicio="telegram_token" style="flex:1 1 100%"><input type="password" name="valor" autocomplete="off" placeholder="' + (a.telegram_token ? t('clave_actual', { k: e(a.telegram_token) }) : 'Token @BotFather') + '" style="flex:1 1 240px" aria-label="Token"><button class="btn" type="submit">' + t('guardar') + '</button>' +
        '<button class="btn" type="button" data-accion="buscar-chat"' + (a.telegram_token ? '' : ' disabled') + '>' + t('buscar_chat') + '</button>' +
        '<button class="btn" type="button" data-accion="probar" data-servicio="telegram"' + (a.telegram ? '' : ' disabled') + '>' + t('probar') + '</button></form></div></section>' +
    '<details class="tarjeta col" style="gap:12px"' + (a.pixabay || a.youtube_clave || a.pexels ? '' : '') + '><summary style="cursor:pointer"><strong style="font-size:18px">' + t('avanzado') + '</strong> <span class="subtitulo">· ' + t('avanzado_p') + '</span></summary>' +
      fila('pixabay', t('pixabay_t'), a.pixabay, 'https://pixabay.com/api/docs/') +
      fila('youtube_clave', t('youtube_t'), a.youtube_clave, 'https://developers.google.com/youtube/v3/getting-started') +
      fila('pexels', t('pexels_t'), a.pexels, 'https://www.pexels.com/api/') +
    '<section class="col" style="gap:12px;margin-top:12px"><div><h2 style="font-size:18px">' + t('imagenes_t') + '</h2><p class="subtitulo" style="margin:6px 0 0">' + t('imagenes_p') + '</p></div>' +
      '<div class="fila"><span class="subtitulo">' + t('proveedor') + '</span><div class="segmentado">' +
        '<button data-accion="proveedor-imagenes" data-valor="cloudflare" aria-pressed="' + (a.proveedor_imagenes === 'cloudflare') + '">Cloudflare</button>' +
        '<button data-accion="proveedor-imagenes" data-valor="pollinations" aria-pressed="' + (a.proveedor_imagenes !== 'cloudflare') + '">Pollinations</button></div>' +
        '<button class="btn chico" data-accion="probar" data-servicio="imagenes">' + t('probar') + '</button>' +
        ' <a class="subtitulo" href="https://developers.cloudflare.com/workers-ai/get-started/rest-api/" target="_blank" rel="noopener">' + t('como_conseguir') + '</a></div>' +
      (a.proveedor_imagenes === 'cloudflare' ?
        '<form class="fila" data-envio="clave" data-servicio="cloudflare_cuenta"><input type="text" name="valor" autocomplete="off" placeholder="' + (a.cloudflare_cuenta ? e(a.cloudflare_cuenta) : t('cf_cuenta')) + '" style="flex:1 1 240px" aria-label="' + t('cf_cuenta') + '"><button class="btn" type="submit">' + t('guardar') + '</button></form>' +
        '<form class="fila" data-envio="clave" data-servicio="cloudflare_token"><input type="password" name="valor" autocomplete="off" placeholder="' + (a.cloudflare_token ? t('clave_actual', { k: e(a.cloudflare_token) }) : t('cf_token')) + '" style="flex:1 1 240px" aria-label="' + t('cf_token') + '"><button class="btn" type="submit">' + t('guardar') + '</button></form>'
        : '<form class="fila" data-envio="clave" data-servicio="pollinations_clave"><input type="password" name="valor" autocomplete="off" placeholder="' + (a.pollinations_clave ? t('clave_actual', { k: e(a.pollinations_clave) }) : t('poll_clave')) + '" style="flex:1 1 240px" aria-label="' + t('poll_clave') + '"><button class="btn" type="submit">' + t('guardar') + '</button></form>') +
    '</section></details>' +
    '<section class="tarjeta fila entre"><div style="flex:1 1 300px"><h2 style="font-size:18px">' + t('nav_programador') + '</h2><p class="subtitulo" style="margin:6px 0 0">' + t('diario_movido') + '</p></div>' +
      (prog.activa ? '<button class="btn chico" data-accion="programar" aria-checked="true">' + e(t('quitar_diario', { h: prog.hora })) + '</button>' : '') +
      '<a class="btn primario" href="#programador">' + icono('programador', 18) + t('prog_ver') + '</a></section>' +
    tarjetaPublicar(a) +
    tarjetaClaude(S.claude) + tarjetaDrive(S.driveConfig) + tarjetaCelular(a) + tarjetaRemoto(S.remoto) + tarjetaActualizacion(a) +
    '<section class="tarjeta fila"><div style="flex:1 1 300px"><h2 style="font-size:18px">' + t('carpeta') + '</h2><p class="subtitulo" style="margin:6px 0 0;word-break:break-all">' + e(a.carpeta_salida) + '</p></div>' +
      (a.windows ? '<button class="btn" data-accion="abrir-carpeta">' + t('abrir_carpeta') + '</button>' : '') +
      (a.windows && a.instalado ? '<button class="btn" data-accion="accesos-directos">' + t('accesos') + '</button>' : '') +
      '</section>';
}

// ---------------------------------------------------------------------------
// Programador
// ---------------------------------------------------------------------------
function cuandoTexto(iso) {
  if (!iso) return '';
  const d = new Date(iso), hoy = new Date(), man = new Date(); man.setDate(hoy.getDate() + 1);
  const hora = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  if (d.toDateString() === hoy.toDateString()) return t('hoy') + ' ' + hora;
  if (d.toDateString() === man.toDateString()) return t('manana') + ' ' + hora;
  return d.toLocaleDateString(S.idioma === 'es' ? 'es-BO' : 'en-US', { weekday: 'short', day: 'numeric' }) + ' ' + hora;
}

const CLASE_RED = { youtube: 'red-yt', instagram: 'red-ig', facebook: 'red-fb' };
const CORTO_RED = { youtube: 'YT', instagram: 'IG', facebook: 'FB' };

function tarjetaProgramadorInicio() {
  const p = S.estado.programador || {};
  if (!p.activo) return '<section class="tarjeta fila entre destacada"><div style="flex:1 1 320px"><div class="fila" style="gap:10px"><h2 style="font-size:18px">' + t('prog_inicio_t') + '</h2><span class="insignia morada">' + t('nuevo') + '</span></div><p class="subtitulo" style="margin:6px 0 0">' + t('prog_inicio_apagado') + '</p></div><a class="btn primario" href="#programador">' + icono('programador', 18) + t('prog_encender') + '</a></section>';
  return '<section class="tarjeta fila entre destacada"><div style="flex:1 1 320px"><div class="fila" style="gap:10px"><span class="punto vivo"></span><h2 style="font-size:18px">' + t('prog_proxima') + ': ' + e(cuandoTexto(p.proxima)) + '</h2></div><p class="subtitulo" style="margin:6px 0 0">' + e(t('prog_inicio_activo', { q: p.generando ? t('prog_estado_corriendo') : t('prog_encendido'), n: p.proxima_cantidad, c: p.cuentas })) + '</p></div><a class="btn" href="#programador">' + t('prog_ver') + '</a></section>';
}

async function paginaProgramador() {
  const d = S.prog = await api('/api/programador');
  const c = d.config, r = d.resumen;
  const opcionesCanal = (sel) => '<option value=""' + (sel ? '' : ' selected') + '>' + t('prog_turnar') + '</option>' +
    d.canales.map((ca) => '<option value="' + e(ca.id) + '"' + (ca.id === sel ? ' selected' : '') + '>' + e(ca.nombre) + '</option>').join('');
  const dias = t('dias_cortos').split(',');
  const avisos = (r.avisos || []).map((a) => '<div class="chip naranja">' + e(t('prog_aviso_limite', { r: NOMBRE_RED[a.red] || a.red, l: a.limite })) + '</div>').join('');

  const horario = c.modo === 'cada'
    ? '<div class="rejilla r4 prog-cada">' +
        '<div class="campo"><label for="prog-cada">' + t('prog_cada') + '</label><select id="prog-cada" data-prog="cada_horas">' +
          [1, 2, 3, 4, 5, 6, 8, 12, 24].map((h) => '<option value="' + h + '"' + (h === c.cada_horas ? ' selected' : '') + '>' + h + ' ' + t('horas') + '</option>').join('') + '</select></div>' +
        '<div class="campo"><label for="prog-inicio">' + t('prog_desde') + '</label><input type="time" id="prog-inicio" data-prog="cada_inicio" value="' + e(c.cada_inicio) + '"></div>' +
        '<div class="campo"><label for="prog-cant">' + t('prog_por_tanda') + '</label><input type="number" id="prog-cant" min="1" max="10" data-prog="cada_cantidad" value="' + c.cada_cantidad + '"></div>' +
        '<div class="campo"><label for="prog-canal">' + t('prog_canal') + '</label><select id="prog-canal" data-prog="cada_canal">' + opcionesCanal(c.cada_canal) + '</select></div>' +
      '</div><p class="ayuda" style="margin:0">' + t('prog_claude') + '</p>'
    : '<div class="col" style="gap:10px">' +
        (c.tandas.length ? '<div class="tanda cabecera"><span>' + t('prog_hora') + '</span><span>' + t('prog_canal') + '</span><span>' + t('prog_videos') + '</span><span></span></div>' : '<p class="subtitulo">' + t('prog_sin_tandas') + '</p>') +
        c.tandas.map((tn, i) => '<div class="tanda">' +
          '<input type="time" aria-label="' + t('prog_hora') + '" data-prog-tanda="' + i + '" data-k="hora" value="' + e(tn.hora) + '" class="hora-grande">' +
          '<select aria-label="' + t('prog_canal') + '" data-prog-tanda="' + i + '" data-k="canal">' + opcionesCanal(tn.canal) + '</select>' +
          '<input type="number" min="1" max="10" aria-label="' + t('prog_videos') + '" data-prog-tanda="' + i + '" data-k="cantidad" value="' + tn.cantidad + '">' +
          '<button class="icono-btn" aria-label="' + t('prog_quitar') + '" data-accion="prog-quitar" data-i="' + i + '">' + icono('basura', 18) + '</button></div>').join('') +
        '<div><button class="btn chico" data-accion="prog-agregar">+ ' + t('prog_agregar') + '</button></div></div>';

  const cuentas = !d.cuentas.length
    ? '<div class="vacio" style="padding:24px"><p>' + t('prog_sin_cuentas') + '</p><a class="btn chico" href="#canales">' + t('prog_ir_canales') + '</a></div>'
    : '<label class="check"><input type="checkbox" data-prog="todas_las_cuentas"' + (c.todas_las_cuentas ? ' checked' : '') + '>' + t('prog_todas') + '</label>' +
      '<div class="col" style="gap:8px">' + d.cuentas.map((cu) => {
        const on = c.todas_las_cuentas || c.cuentas.includes(cu.clave);
        return '<label class="cuenta-pub' + (on ? ' on' : '') + (c.todas_las_cuentas ? ' fija' : '') + '"><span class="red ' + (CLASE_RED[cu.red] || '') + '">' + (CORTO_RED[cu.red] || '?') + '</span>' +
          '<span style="flex:1;min-width:0"><span style="display:block;font-weight:600">' + e(cu.nombre || cu.clave) + '</span><span class="subtitulo">' + e(NOMBRE_RED[cu.red] || cu.red) + ' · ' + e(cu.canal_nombre) + '</span></span>' +
          '<input type="checkbox" data-prog-cuenta="' + e(cu.clave) + '"' + (on ? ' checked' : '') + (c.todas_las_cuentas ? ' disabled' : '') + '></label>';
      }).join('') + '</div>';

  const lista = (items, vacio) => items.length ? items.join('') : '<p class="subtitulo" style="margin:0">' + vacio + '</p>';
  const proximas = d.proximas.map((p) => '<div class="fila entre linea-tanda"><strong class="h">' + e(cuandoTexto(p.cuando)) + '</strong><span class="subtitulo">' + e(t('prog_videos_n', { n: p.cantidad })) + ' · ' + e(p.canal_nombre || t('prog_turnar')) + '</span></div>');
  const colorEstado = { ok: 'verde', error: 'rojo', limite: 'naranja', corriendo: '' };
  const ultimas = d.historial.map((h) => '<div class="linea-tanda"><div class="fila entre"><strong>' + e(cuandoTexto(h.cuando.replace(' ', 'T'))) + '</strong><span class="chip ' + (colorEstado[h.estado] || '') + '">' + e(t('prog_estado_' + h.estado)) + (h.videos !== undefined ? ' · ' + h.videos : '') + '</span></div>' +
    (h.canal_nombre || h.mensaje ? '<div class="subtitulo">' + e([h.canal_nombre, h.mensaje].filter(Boolean).join(' · ')) + '</div>' : '') + '</div>');
  const corriendo = d.generando || (S.estado.trabajo && S.estado.trabajo.estado === 'corriendo');

  return '<div class="encabezado"><div><div class="subtitulo">' + t('nav_programador') + '</div><h1>' + t('prog_titulo') + '</h1><p>' + t('prog_sub') + '</p></div>' +
      '<button class="interruptor-grande" role="switch" aria-checked="' + c.activo + '" data-accion="prog-activo"' + (d.disponible || c.activo ? '' : ' disabled') + '><span>' + t(c.activo ? 'prog_encendido' : 'prog_apagado') + '</span><span class="interruptor' + (c.activo ? ' on' : '') + '" aria-hidden="true"></span></button></div>' +
    (d.disponible ? '' : '<div class="chip naranja">' + t('prog_no_disponible') + '</div>') +
    (d.tarea_diaria && !c.activo ? '<div class="chip naranja">' + t('prog_reemplaza') + '</div>' : '') +
    '<section class="rejilla r3">' +
      '<div class="tarjeta metrica"><div class="etiqueta">' + t('prog_videos_dia') + '</div><div class="numero acento">' + String(r.videos_dia).replace('.', S.idioma === 'es' ? ',' : '.') + '</div></div>' +
      '<div class="tarjeta metrica"><div class="etiqueta">' + t('prog_cuentas') + '</div><div class="numero">' + r.cuentas + '</div></div>' +
      '<div class="tarjeta metrica"><div class="etiqueta">' + t('prog_subidas') + '</div><div class="numero">' + String(r.subidas_dia).replace('.', S.idioma === 'es' ? ',' : '.') + '</div><div class="ayuda">' + t('prog_limites') + '</div></div>' +
    '</section>' + avisos +
    '<section class="dos-columnas">' +
      '<div class="tarjeta col" style="gap:18px"><div class="fila entre"><h2>' + t('prog_horario') + '</h2>' +
        '<div class="segmentado"><button data-accion="prog-modo" data-valor="cada" aria-pressed="' + (c.modo === 'cada') + '">' + t('modo_cada') + '</button><button data-accion="prog-modo" data-valor="horas" aria-pressed="' + (c.modo === 'horas') + '">' + t('modo_horas') + '</button></div></div>' +
        horario +
        '<div class="col" style="gap:10px;border-top:1px solid var(--borde);padding-top:16px"><div class="fila" style="gap:8px"><span class="etiqueta" style="min-width:60px">' + t('prog_dias') + '</span>' +
          dias.map((n, i) => '<button class="pestana dia" data-accion="prog-dia" data-i="' + i + '" aria-selected="' + c.dias.includes(i) + '">' + n + '</button>').join('') + '</div>' +
          '<div class="fila" style="gap:8px"><span class="etiqueta" style="min-width:60px">' + t('prog_subir') + '</span><div class="segmentado"><button data-accion="prog-subir" data-valor="al_terminar" aria-pressed="' + (c.subir === 'al_terminar') + '">' + t('subir_listo') + '</button><button data-accion="prog-subir" data-valor="repartir" aria-pressed="' + (c.subir === 'repartir') + '">' + t('subir_repartir') + '</button></div></div>' +
          '<label class="check"><input type="checkbox" data-prog="aprobar"' + (c.aprobar ? ' checked' : '') + '>' + t('prog_aprobar') + '</label>' +
          '<div><button class="btn" data-accion="prog-probar"' + (corriendo ? ' disabled' : '') + '>' + icono('play', 16) + t('prog_probar') + '</button></div></div></div>' +
      '<div class="tarjeta col" style="gap:12px"><h2>' + t('prog_donde') + '</h2><p class="subtitulo" style="margin:0">' + t('prog_donde_p') + '</p>' + cuentas + '</div>' +
    '</section>' +
    '<section class="rejilla r2">' +
      '<div class="tarjeta col" style="gap:4px"><h2 style="font-size:18px;margin-bottom:8px">' + t('prog_proximas') + '</h2>' + lista(c.activo ? proximas : [], c.activo ? t('prog_nada') : t('prog_apagado')) + '</div>' +
      '<div class="tarjeta col" style="gap:4px"><h2 style="font-size:18px;margin-bottom:8px">' + t('prog_ultimas') + '</h2>' + lista(ultimas, t('prog_nada')) + '</div>' +
    '</section>';
}

async function guardarProg(cambios) {
  const c = Object.assign({}, S.prog.config, cambios || {});
  try {
    S.prog = await api('/api/programador', { method: 'PUT', json: c });
    aviso(t('prog_guardado'));
    await cargarEstado(); await render();
  } catch (err) { fallo(err); }
}

// ---------------------------------------------------------------------------
// Render y navegación
// ---------------------------------------------------------------------------
async function render() {
  const ruta = (location.hash || '#inicio').slice(1);
  S.ruta = ['inicio', 'programador', 'subir', 'ideas', 'drive', 'canales', 'ajustes'].includes(ruta) ? ruta : 'inicio';
  document.documentElement.lang = S.idioma;
  document.title = t('nav_' + S.ruta) + ' · TirsoGeneraDinero';
  pintarLateral(); pintarTrabajo();
  const vista = $('#vista');
  try {
    if (!S.estado) await cargarEstado();
    const html = await ({ inicio: async () => { try { S.estimacion = await api('/api/estimacion'); } catch (err) { S.estimacion = null; } return paginaInicio(); }, grabar: paginaGrabar, programador: paginaProgramador, subir: paginaSubir, drive: paginaDrive, ideas: paginaIdeas, canales: paginaCanales, ajustes: paginaAjustes })[S.ruta]();
    vista.innerHTML = html;
    pintarLateral();
  } catch (err) {
    vista.innerHTML = '<div class="tarjeta vacio"><h2>' + e(t('error', { m: err.message })) + '</h2></div>';
  }
}

async function refrescar() { await cargarEstado(); await render(); }

async function esperarRegreso() {
  await new Promise((r) => setTimeout(r, 2500));
  for (let i = 0; i < 60; i++) {
    try { await api('/api/version'); location.reload(); return; } catch (err) { await new Promise((r) => setTimeout(r, 1500)); }
  }
}

// ---------------------------------------------------------------------------
// Acciones
// ---------------------------------------------------------------------------
const DURACIONES = [30, 45, 60, 90, 120, 180, 240, 300, 360, 420, 480, 540, 600];
function nombreDuracion(d) {
  if (d < 60) return d + ' ' + t('seg');
  const m = d / 60;
  return (S.idioma === 'en' ? String(m) : String(m).replace('.', ',')) + ' min';
}
function ayudaDuracion(c) {
  const p = Math.round(c.duracion * ((c.idioma || 'es').startsWith('en') ? 2.7 : 2.8) * (c.modo_voz === 'tts' ? c.velocidad_voz : 1));
  return t(c.duracion > 180 ? 'dur_largo' : 'dur_short', { p: p });
}

function campoCanal(el) {
  const c = S.canales.edicion; if (!c) return;
  const campo = el.dataset.campo;
  if (campo === 'activo') c.activo = el.checked;
  else if (campo === 'videos_por_dia') c.videos_por_dia = parseInt(el.value || '1', 10);
  else if (campo === 'duracion') { c.duracion = parseInt(el.value, 10); const a = document.getElementById('c-dur-ayuda'); if (a) a.textContent = ayudaDuracion(c); }
  else if (campo === 'velocidad_voz') { c.velocidad_voz = parseFloat(el.value); el.previousElementSibling.textContent = t('velocidad_voz') + ' (' + c.velocidad_voz + 'x)'; }
  else if (campo === 'hashtags_fijos') c.hashtags_fijos = el.value.split(/[\s,]+/).filter(Boolean);
  else if (campo === 'logo_palabras') c.logo_palabras = el.value.split(',').map((x) => x.trim()).filter(Boolean);
  else c[campo] = el.value;
}

async function subirVoz(archivo) {
  const p = S.grabar.sel; if (!p || !archivo) return;
  const datos = new FormData();
  datos.append('archivo', archivo, archivo.name || 'grabacion.webm');
  aviso(t('subiendo'));
  try {
    const r = await fetch('/api/paquetes/' + encodeURIComponent(p.canal) + '/' + encodeURIComponent(p.carpeta) + '/voz', { method: 'POST', body: datos });
    if (!r.ok) throw new Error((await r.json()).detail || r.status);
    limpiarGrabacion();
    aviso(t('voz_lista', { f: (await r.json()).archivo }));
    await refrescar();
  } catch (err) { fallo(err); }
}

function limpiarGrabacion() {
  const g = S.grabar;
  if (g.url) URL.revokeObjectURL(g.url);
  g.blob = null; g.url = null; g.trozos = [];
}

function abrirTeleprompter(texto) {
  let velocidad = 40, pos = 0, corriendo = false, ultimo = 0;
  const capa = $('#capa');
  capa.innerHTML = '<div class="teleprompter" role="dialog" aria-label="' + t('teleprompter') + '"><div class="rollo"><div class="guia"></div><div class="letras" id="letras">' + e(texto) + '</div></div>' +
    '<div class="controles"><button class="btn" id="tp-play">' + t('iniciar') + '</button><button class="btn" id="tp-menos">' + t('velocidad') + ' −</button><button class="btn" id="tp-mas">' + t('velocidad') + ' +</button><button class="btn" id="tp-cerrar">' + t('cerrar') + '</button></div></div>';
  const letras = $('#letras');
  const paso = (ahora) => {
    if (!corriendo) return;
    pos += (ahora - (ultimo || ahora)) / 1000 * velocidad; ultimo = ahora;
    letras.style.transform = 'translateY(' + (-pos) + 'px)';
    if (pos < letras.scrollHeight - innerHeight * 0.5) requestAnimationFrame(paso); else corriendo = false;
  };
  const cerrar = () => { corriendo = false; capa.innerHTML = ''; removeEventListener('keydown', tecla); };
  const tecla = (ev) => { if (ev.key === 'Escape') cerrar(); if (ev.key === ' ') { ev.preventDefault(); $('#tp-play').click(); } };
  addEventListener('keydown', tecla);
  $('#tp-play').onclick = function () { corriendo = !corriendo; ultimo = 0; this.textContent = t(corriendo ? 'pausar' : 'iniciar'); if (corriendo) requestAnimationFrame(paso); };
  $('#tp-menos').onclick = () => { velocidad = Math.max(10, velocidad - 10); };
  $('#tp-mas').onclick = () => { velocidad = Math.min(160, velocidad + 10); };
  $('#tp-cerrar').onclick = cerrar;
  $('#tp-play').focus();
}

function dialogoNuevoCanal() {
  const capa = $('#capa');
  capa.innerHTML = '<div class="dialogo-fondo"><form class="tarjeta col dialogo" data-envio="crear-canal" role="dialog" aria-label="' + t('nuevo_canal_titulo') + '"><h2>' + t('nuevo_canal_titulo') + '</h2>' +
    '<div class="campo"><label for="n-nombre">' + t('nombre_canal') + '</label><input type="text" id="n-nombre" name="nombre" required></div>' +
    '<div class="campo"><label for="n-nicho">' + t('nicho') + '</label><input type="text" id="n-nicho" name="nicho" required></div>' +
    '<div class="fila" style="justify-content:flex-end"><button class="btn" type="button" data-accion="cerrar-capa">' + t('cerrar') + '</button><button class="btn primario" type="submit">' + t('crear') + '</button></div></form></div>';
  $('#n-nombre').focus();
}

const ACCIONES = {
  'prog-activo': () => guardarProg({ activo: !S.prog.config.activo }),
  'prog-modo': (el) => guardarProg({ modo: el.dataset.valor }),
  'prog-subir': (el) => guardarProg({ subir: el.dataset.valor }),
  'prog-dia': (el) => { const i = Number(el.dataset.i), d = S.prog.config.dias.slice(); const k = d.indexOf(i); if (k >= 0) d.splice(k, 1); else d.push(i); guardarProg({ dias: d }); },
  'prog-agregar': () => {
    const tandas = S.prog.config.tandas.slice();
    const ultima = tandas.length ? tandas[tandas.length - 1].hora : '07:00';
    const h = (parseInt(ultima.slice(0, 2), 10) + 3) % 24;
    tandas.push({ hora: String(h).padStart(2, '0') + ':00', canal: '', cantidad: 1 });
    guardarProg({ tandas: tandas });
  },
  'prog-quitar': (el) => { const tandas = S.prog.config.tandas.slice(); tandas.splice(Number(el.dataset.i), 1); guardarProg({ tandas: tandas }); },
  'prog-probar': () => iniciarTrabajo('/api/programador/ahora'),
  async idioma(el) { S.idioma = el.dataset.valor; try { localStorage.setItem('tirso.idioma', S.idioma); } catch (err) {} await render(); },
  async tema(el) { S.tema = el.dataset.valor; document.documentElement.dataset.theme = S.tema; try { localStorage.setItem('tirso.tema', S.tema); } catch (err) {} pintarLateral(); if (S.ruta === 'ajustes') await render(); },
  'generar-hoy': () => iniciarTrabajo('/api/generar', {}),
  'generar-uno': (el) => { const sel = $('#uno-canal'); iniciarTrabajo('/api/generar', { canal: sel ? sel.value : el.dataset.canal, cantidad: 1 }); },
  'voz-ia-todos': async () => {
    try {
      const r = await api('/api/canales/voz-ia', { method: 'POST' });
      aviso(t('vozia_listo', { c: r.cambiados.join(', ') }) + (r.elevenlabs ? t('vozia_eleven') : ''));
      await refrescar();
    } catch (err) { fallo(err); }
  },
  'completar-ia': () => iniciarTrabajo('/api/completar-ia', {}),
  'usar-eleven': () => {
    const c = S.canales.edicion;
    c.modo_voz = 'tts'; c.voz_proveedor = 'elevenlabs';
    if (!c.voz_elevenlabs && S.vocesEleven && S.vocesEleven[0]) c.voz_elevenlabs = S.vocesEleven[0].id;
    render();
  },
  'escuchar-voz': (el) => { try { if (S.audioVoz) S.audioVoz.pause(); S.audioVoz = new Audio(el.dataset.url); S.audioVoz.play(); } catch (err) { fallo(err); } },
  'ideas-buscar': () => iniciarTrabajo('/api/ideas/buscar', { canal: S.ideas.canal }),
  'ideas-canal': (el) => { S.ideas.canal = el.dataset.canal; render(); },
  'actualizar-vistas': () => iniciarTrabajo('/api/ideas/estadisticas', {}),
  'idea-agregar': async (el) => {
    try { await api('/api/canales/' + encodeURIComponent(S.ideas.canal) + '/temas', { method: 'POST', json: { temas: [el.dataset.tema] } }); aviso(t('guardado')); render(); } catch (err) { fallo(err); }
  },
  'idea-descartar': async (el) => {
    try { await api('/api/ideas/' + encodeURIComponent(S.ideas.canal), { method: 'DELETE', json: { tema: el.dataset.tema } }); render(); } catch (err) { fallo(err); }
  },
  'generar-canal': async () => { await ACCIONES['guardar-canal'](null, true); iniciarTrabajo('/api/generar', { canal: S.canales.edicion.id, cantidad: 1 }); },
  'cancelar-trabajo': async () => { await api('/api/trabajo/cancelar', { method: 'POST' }); sondear(); },
  'cerrar-trabajo': () => { if (S.estado.trabajo) S.estado.trabajo.oculto = true; pintarTrabajo(); },
  'abrir-canal': (el) => { S.canales.sel = el.dataset.canal; S.canales.edicion = null; },
  // Grabar
  'elegir-grabar': (el) => { limpiarGrabacion(); S.grabar.sel = { canal: el.dataset.canal, carpeta: el.dataset.carpeta }; render(); },
  letra: (el) => { S.grabar.letra = Math.min(48, Math.max(16, S.grabar.letra + parseInt(el.dataset.valor, 10))); render(); },
  teleprompter: () => abrirTeleprompter(S.grabar.sel.guion),
  async 'empezar-grabacion'() {
    try {
      const flujo = await navigator.mediaDevices.getUserMedia({ audio: true });
      const g = S.grabar; limpiarGrabacion();
      g.grabador = new MediaRecorder(flujo);
      g.grabador.ondataavailable = (ev) => { if (ev.data.size) g.trozos.push(ev.data); };
      g.grabador.onstop = () => { flujo.getTracks().forEach((x) => x.stop()); g.blob = new Blob(g.trozos, { type: g.grabador.mimeType || 'audio/webm' }); g.url = URL.createObjectURL(g.blob); render(); };
      g.grabador.start(); render();
    } catch (err) { aviso(t('mic_error'), 'error'); }
  },
  'detener-grabacion': () => { if (S.grabar.grabador) S.grabar.grabador.stop(); },
  'descartar-grabacion': () => { limpiarGrabacion(); render(); },
  'usar-grabacion': () => {
    const g = S.grabar; const ext = (g.blob.type.includes('ogg') ? 'ogg' : g.blob.type.includes('mp4') ? 'm4a' : 'webm');
    subirVoz(new File([g.blob], 'grabacion.' + ext, { type: g.blob.type }));
  },
  armar: () => iniciarTrabajo('/api/completar', { canal: S.grabar.sel.canal, carpeta: S.grabar.sel.carpeta }),
  // Subir
  'elegir-subir': (el) => { S.subir.sel = { canal: el.dataset.canal, carpeta: el.dataset.carpeta }; render(); },
  'red-subir': (el) => { S.subir.red = el.dataset.valor; render(); },
  copiar: (el) => copiar($('#' + el.dataset.de).value),
  async telegram() {
    const p = S.subir.sel;
    try { await api('/api/paquetes/' + encodeURIComponent(p.canal) + '/' + encodeURIComponent(p.carpeta) + '/telegram', { method: 'POST' }); aviso(t('enviado')); }
    catch (err) { if (err.message === 'telegram_no_configurado') aviso(t('telegram_falta'), 'error'); else fallo(err); }
  },
  async publicado() {
    const p = S.subir.sel;
    try { await api('/api/paquetes/' + encodeURIComponent(p.canal) + '/' + encodeURIComponent(p.carpeta) + '/publicado', { method: 'POST', json: { link: $('#campo-link').value } }); aviso(t('publicado_ok')); S.subir.sel = null; await refrescar(); }
    catch (err) { fallo(err); }
  },
  async 'descartar-video'() {
    if (!confirm(t('descartar_conf'))) return;
    const p = S.subir.sel;
    try { await api('/api/paquetes/' + encodeURIComponent(p.canal) + '/' + encodeURIComponent(p.carpeta), { method: 'DELETE' }); S.subir.sel = null; await refrescar(); }
    catch (err) { fallo(err); }
  },
  // Canales
  'elegir-canal': (el) => { S.canales.sel = el.dataset.canal; S.canales.edicion = null; S.canales.sugerencias = null; render(); },
  'modo-voz': (el) => { S.canales.edicion.modo_voz = el.dataset.valor; render(); },
  'motor': async (el) => {
    S.canales.edicion.motor = el.dataset.valor;
    if (!S.estudio) { try { S.estudio = (await api('/api/ajustes')).estudio; } catch (err) { S.estudio = null; } }
    if (el.dataset.valor === 'claude' || el.dataset.valor === 'masivo') { try { S.claude = await api('/api/claude'); } catch (err) { S.claude = null; } }
    render();
  },
  'claude-accion': async (el) => {
    const accion = el.dataset.valor;
    try {
      const r = await api('/api/claude/' + accion, { method: 'POST' });
      if (accion === 'probar') aviso(r.mensaje, r.ok ? undefined : 'error');
      else if (r.ok === false) aviso(r.mensaje, 'error');
      else aviso(t(accion === 'instalar' ? 'claude_instalar_p' : 'claude_iniciar_p'));
    } catch (err) { fallo(String(err).includes('403') ? new Error(t('claude_solo_pc')) : err); }
  },
  'claude-revisar': async () => { try { S.claude = await api('/api/claude'); render(); } catch (err) { fallo(err); } },
  'claude-director': async (el) => {
    try { S.claude = await api('/api/claude', { method: 'PUT', json: { director: el.getAttribute('aria-checked') !== 'true' } }); render(); } catch (err) { fallo(err); }
  },
  'claude-respaldo': async (el) => {
    try { S.claude = await api('/api/claude', { method: 'PUT', json: { respaldo: el.getAttribute('aria-checked') !== 'true' } }); render(); } catch (err) { fallo(err); }
  },
  'proveedor-voz': async (el) => {
    S.canales.edicion.voz_proveedor = el.dataset.valor;
    if (el.dataset.valor === 'elevenlabs' && !S.vocesEleven) { try { S.vocesEleven = (await api('/api/elevenlabs/voces')).voces; } catch (err) { S.vocesEleven = []; } }
    render();
  },
  'estilo-visual': (el) => { S.canales.edicion.estilo_visual = el.dataset.valor; render(); },
  'remoto': async (el) => {
    const activar = el.getAttribute('aria-checked') !== 'true';
    if (activar) aviso(t('remoto_abriendo'));
    try { S.remoto = await api('/api/remoto', { method: 'POST', json: { activo: activar } }); if (S.remoto.error) aviso(S.remoto.error, 'error'); render(); } catch (err) { fallo(err); }
  },
  'copiar': async (el) => { try { await navigator.clipboard.writeText(el.dataset.texto); aviso(t('copiado')); } catch (err) { fallo(err); } },
  'quitar-logo': async () => {
    const c = S.canales.edicion;
    try { const r = await api('/api/canales/' + encodeURIComponent(c.id) + '/logo', { method: 'DELETE' }); c.logo = r.logo; render(); } catch (err) { fallo(err); }
  },
  'proveedor-imagenes': async (el) => {
    try { await api('/api/ajustes/claves', { method: 'PUT', json: { proveedor_imagenes: el.dataset.valor } }); aviso(t('guardado')); await refrescar(); } catch (err) { fallo(err); }
  },
  'color-sub': (el) => { S.canales.edicion.subtitulos.color = el.dataset.valor; render(); },
  'modo-sub': (el) => { S.canales.edicion.subtitulos.modo = el.dataset.valor; render(); },
  animacion: (el) => { S.canales.edicion.subtitulos.animacion = el.checked ? 'pop_spring' : 'none'; },
  async 'guardar-canal'(el, silencioso) {
    const c = S.canales.edicion;
    const cuerpo = { nombre: c.nombre, nicho: c.nicho, activo: c.activo, videos_por_dia: c.videos_por_dia, modo_voz: c.modo_voz, voz: c.voz,
      velocidad_voz: c.velocidad_voz, instrucciones_guion: c.instrucciones_guion, duracion: c.duracion, motor: c.motor || 'clasico', estilo_visual: c.estilo_visual || '2d', voz_proveedor: c.voz_proveedor || 'edge', voz_elevenlabs: c.voz_elevenlabs || '', logo_palabras: c.logo_palabras || [], hashtags_fijos: c.hashtags_fijos, firma: c.firma, subtitulos: c.subtitulos, musica: c.musica };
    try {
      const r = await api('/api/canales/' + encodeURIComponent(c.id), { method: 'PUT', json: cuerpo });
      S.canales.edicion = r;
      if (!silencioso) { aviso(t('guardado')); await refrescar(); }
    } catch (err) { fallo(err); throw err; }
  },
  async 'quitar-tema'(el) {
    const c = S.canales.edicion;
    try { const r = await api('/api/canales/' + encodeURIComponent(c.id) + '/temas?tema=' + encodeURIComponent(el.dataset.tema), { method: 'DELETE' }); c.temas_pendientes = r.temas_pendientes; c.temas_total = r.temas_total; render(); }
    catch (err) { fallo(err); }
  },
  async sugerir() {
    const c = S.canales.edicion; S.canales.sugerencias = 'cargando'; render();
    try {
      const r = await api('/api/canales/' + encodeURIComponent(c.id) + '/sugerir', { method: 'POST' });
      if (!r.ok) throw new Error(r.mensaje || '');
      S.canales.sugerencias = r.temas;
    } catch (err) { S.canales.sugerencias = null; fallo(err); }
    render();
  },
  async 'agregar-sugerencias'() {
    const elegidas = Array.from(document.querySelectorAll('[data-sug]')).filter((x) => x.checked).map((x) => S.canales.sugerencias[+x.dataset.sug]);
    const c = S.canales.edicion;
    try { const r = await api('/api/canales/' + encodeURIComponent(c.id) + '/temas', { method: 'POST', json: { temas: elegidas } }); c.temas_pendientes = r.temas_pendientes; c.temas_total = r.temas_total; S.canales.sugerencias = null; render(); }
    catch (err) { fallo(err); }
  },
  async 'quitar-cancion'(el) {
    const c = S.canales.edicion;
    try { const r = await api('/api/canales/' + encodeURIComponent(c.id) + '/musica?nombre=' + encodeURIComponent(el.dataset.nombre), { method: 'DELETE' }); c.canciones = r.canciones; render(); }
    catch (err) { fallo(err); }
  },
  'ver-temas': () => { S.canales.verTodos = !S.canales.verTodos; render(); },
  'nuevo-canal': () => dialogoNuevoCanal(),
  'cerrar-capa': () => { $('#capa').innerHTML = ''; },
  // Ajustes
  async probar(el) {
    const viejo = el.textContent; el.disabled = true; el.textContent = t('probando');
    try { const r = await api('/api/ajustes/probar/' + el.dataset.servicio, { method: 'POST' }); aviso(r.ok ? t('prueba_ok') : t('prueba_mal', { m: r.mensaje }), r.ok ? '' : 'error'); }
    catch (err) { fallo(err); }
    el.disabled = false; el.textContent = viejo;
  },
  async 'buscar-chat'() {
    try { const r = await api('/api/ajustes/telegram/buscar-chat', { method: 'POST' }); if (r.ok) { await api('/api/ajustes/probar/telegram', { method: 'POST' }); aviso(t('chat_ok')); render(); } else aviso(t('chat_mal'), 'error'); }
    catch (err) { fallo(err); }
  },
  async programar(el) {
    const activa = el.getAttribute('aria-checked') !== 'true';
    try { const r = await api('/api/ajustes/programacion', { method: 'PUT', json: { activa: activa, hora: ($('#hora') ? $('#hora').value : '') || '07:30' } }); aviso(r.activa ? t('programado', { h: r.hora }) : t('desprogramado')); render(); }
    catch (err) { fallo(err); }
  },
  'abrir-carpeta': () => api('/api/abrir-carpeta', { method: 'POST' }).catch(fallo),
  'pub-auto': (el) => guardarPublicar({ auto: el.getAttribute('aria-checked') !== 'true' }),
  async 'yt-conectar'() {
    try {
      const r = await api('/api/publicar/' + encodeURIComponent(S.canales.edicion.id) + '/youtube');
      window.open(r.url, '_blank'); aviso(t('yt_abierto'));
    } catch (err) { fallo(err); }
  },
  async 'pub-desconectar'(el) {
    const c = S.canales.edicion;
    try { c.cuentas = await api('/api/publicar/' + encodeURIComponent(c.id) + '/' + el.dataset.red + '/' + encodeURIComponent(el.dataset.cuenta), { method: 'DELETE' }); render(); } catch (err) { fallo(err); }
  },
  async 'meta-pagina'(el) {
    const c = S.canales.edicion;
    try {
      await api('/api/publicar/' + encodeURIComponent(c.id) + '/meta', { method: 'POST', json: { token: S.metaEleccion.token, pagina: el.dataset.pagina } });
      S.metaEleccion = null; aviso(t('conectado')); S.canales.edicion = null; S.canales.sel = c.id; render();
    } catch (err) { fallo(err); }
  },
  'filtro-videos': (el) => { S.subir.filtro = el.dataset.valor; S.subir.sel = null; render(); },
  async 'abrir-video'(el) {
    const p = S.subir.sel;
    try { await api('/api/paquetes/' + encodeURIComponent(p.canal) + '/' + encodeURIComponent(p.carpeta) + '/abrir', { method: 'POST', json: { que: el.dataset.que } }); } catch (err) { fallo(err); }
  },
  async 'pub-video'(el) {
    const p = S.subir.sel, modo = el.dataset.modo;
    try {
      const r = await api('/api/paquetes/' + encodeURIComponent(p.canal) + '/' + encodeURIComponent(p.carpeta) + '/publicar', { method: 'POST', json: { modo: modo } });
      if (modo === 'ahora') { S.estado.trabajo = r; pintarTrabajo(); sondear(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      else { aviso(t(modo === 'quitar' ? 'guardado' : 'programado_ok')); render(); }
    } catch (err) { fallo(err); }
  },
  async 'accesos-directos'() { try { await api('/api/accesos-directos', { method: 'POST' }); aviso(t('accesos_ok')); } catch (err) { fallo(err); } },
  async 'sincronizar-drive'() {
    S.drive.sincronizando = true; await render();
    try { await api('/api/biblioteca/sincronizar', { method: 'POST' }); S.drive.datos = null; }
    catch (err) { fallo(err); }
    S.drive.sincronizando = false; await render();
  },
  'drive-canal': (el) => { S.drive.canal = el.dataset.valor; render(); },
  'abrir-video': (el) => { const v = S.drive.datos.videos.find((x) => x.chat_id === +el.dataset.chat && x.mensaje_id === +el.dataset.msg); if (v) dialogoVideo(v); },
  'cerrar-fondo': (el, ev) => { if (ev.target === el) $('#capa').innerHTML = ''; },
  async 'publicado-drive'(el) {
    try { await api('/api/biblioteca/' + el.dataset.chat + '/' + el.dataset.msg + '/publicado', { method: 'POST', json: { link: $('#d-link').value } }); aviso(t('publicado_ok')); $('#capa').innerHTML = ''; S.drive.datos = null; render(); }
    catch (err) { fallo(err); }
  },
  async 'guardar-drive'(el) {
    const p = S.subir.sel; el.disabled = true; el.innerHTML = '<span class="girando"></span>' + t('drive_subiendo');
    try { await api('/api/paquetes/' + encodeURIComponent(p.canal) + '/' + encodeURIComponent(p.carpeta) + '/tirsodrive', { method: 'POST' }); aviso(t('drive_guardado')); S.drive.datos = null; await render(); }
    catch (err) { fallo(err); el.disabled = false; el.textContent = t('drive_guardar'); }
  },
  async 'drive-auto'(el) { try { await api('/api/tirsodrive/ajustes', { method: 'PUT', json: { auto: el.checked } }); aviso(t('guardado')); } catch (err) { fallo(err); } },
  async 'probar-drive'(el) {
    const viejo = el.textContent; el.disabled = true; el.textContent = t('probando');
    try { const r = await api('/api/tirsodrive/probar', { method: 'POST' }); const malos = Object.values(r.canales || {}).filter((x) => String(x).startsWith('ERROR')); aviso(malos.length ? t('prueba_mal', { m: malos.join(' · ') }) : t('prueba_ok'), malos.length ? 'error' : ''); }
    catch (err) { fallo(err); }
    el.disabled = false; el.textContent = viejo;
  },
  async 'desconectar-drive'() {
    if (!confirm(t('drive_desconectar_conf'))) return;
    try { await api('/api/tirsodrive/conexion', { method: 'DELETE' }); S.drive.datos = null; await refrescar(); } catch (err) { fallo(err); }
  },
  async 'buscar-actualizacion'() {
    S.actualizacion = 'buscando'; await render();
    try { S.actualizacion = await api('/api/actualizacion'); } catch (err) { S.actualizacion = { ok: false, mensaje: err.message }; }
    await render();
  },
  async actualizar() {
    const anterior = S.ajustes && S.ajustes.version;
    try { await api('/api/actualizacion', { method: 'POST' }); S.actualizacion = { fase: 'descargando', progreso: 0 }; await render(); seguirActualizacion(anterior); }
    catch (err) { fallo(err); }
  },
  async celular(el) {
    const activo = el.getAttribute('aria-checked') !== 'true';
    try { await api('/api/ajustes/celular', { method: 'PUT', json: { activo: activo } }); await render(); } catch (err) { fallo(err); }
  },
  async reiniciar() {
    try { await api('/api/reiniciar', { method: 'POST' }); aviso(t('reiniciando')); esperarRegreso(); }
    catch (err) { if (err.message === 'reinicio_manual') aviso(t('reinicio_manual'), 'error'); else fallo(err); }
  },
  async salir() {
    if (!confirm(t('cerrar_conf'))) return;
    try { await api('/api/salir', { method: 'POST' }); } catch (err) { /* ya se cerró */ }
    clearTimeout(S.sondeo);
    document.body.innerHTML = '<main style="min-height:100vh;display:grid;place-items:center;padding:24px"><div class="tarjeta vacio"><h2>' + t('panel_cerrado') + '</h2><p>' + t('panel_cerrado_p') + '</p></div></main>';
  }
};

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-accion]');
  if (!el || el.disabled) return;
  const accion = ACCIONES[el.dataset.accion];
  if (!accion) return;
  if (el.tagName === 'BUTTON' || el.dataset.accion !== 'abrir-canal') {
    if (el.tagName === 'BUTTON') ev.preventDefault();
  }
  Promise.resolve(accion(el, ev)).catch(() => {});
});

let temporizadorBusqueda = null;
document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.dataset.cambio === 'drive-buscar') {
    S.drive.q = el.value; clearTimeout(temporizadorBusqueda);
    temporizadorBusqueda = setTimeout(async () => { await render(); const campo = document.querySelector('[data-cambio="drive-buscar"]'); if (campo) { campo.focus(); campo.setSelectionRange(campo.value.length, campo.value.length); } }, 250);
    return;
  }
  if (el.dataset.campo) campoCanal(el);
  if (el.dataset.sub && S.canales.edicion) {
    const v = el.dataset.sub === 'tamano' ? parseInt(el.value, 10) : el.value;
    S.canales.edicion.subtitulos[el.dataset.sub] = v;
    if (ev.type === 'input' && el.type === 'range') el.previousElementSibling.textContent = t('tamano') + ' (' + v + ')';
  }
});
document.addEventListener('change', async (ev) => {
  const el = ev.target;
  if (el.dataset.prog && S.prog) {
    const k = el.dataset.prog, cambio = {};
    cambio[k] = el.type === 'checkbox' ? el.checked : (el.type === 'number' || k === 'cada_horas') ? Math.max(1, Number(el.value) || 1) : el.value;
    if (k === 'todas_las_cuentas' && !el.checked && !S.prog.config.cuentas.length) cambio.cuentas = S.prog.cuentas.map((c) => c.clave);
    if (el.type === 'time' && !el.value) return;
    guardarProg(cambio); return;
  }
  if (el.dataset.progTanda !== undefined && S.prog) {
    const tandas = S.prog.config.tandas.map((x) => Object.assign({}, x)), i = Number(el.dataset.progTanda);
    if (el.dataset.k === 'hora' && !el.value) return;
    tandas[i][el.dataset.k] = el.dataset.k === 'cantidad' ? Math.max(1, Math.min(10, Number(el.value) || 1)) : el.value;
    guardarProg({ tandas: tandas }); return;
  }
  if (el.dataset.progCuenta && S.prog) {
    const set = new Set(S.prog.config.cuentas); if (el.checked) set.add(el.dataset.progCuenta); else set.delete(el.dataset.progCuenta);
    guardarProg({ cuentas: Array.from(set) }); return;
  }
  if (el.dataset.sub && S.canales.edicion) render();
  if (el.dataset.campo === 'activo') campoCanal(el);
  if (el.dataset.cambio === 'subir-voz' && el.files[0]) subirVoz(el.files[0]);
  if (el.dataset.cambio === 'pub-red') {
    const redes = Array.from(document.querySelectorAll('[data-cambio="pub-red"]')).filter((x) => x.checked).map((x) => x.dataset.red);
    guardarPublicar({ redes: redes });
  }
  if (el.dataset.cambio === 'pub-campo') {
    const cambio = {}; cambio[el.dataset.clave] = el.type === 'checkbox' ? el.checked : el.value;
    guardarPublicar(cambio);
  }
  if (el.dataset.cambio === 'conexion-drive' && el.files[0]) {
    const datos = new FormData(); datos.append('archivo', el.files[0]);
    try {
      const r = await fetch('/api/tirsodrive/conexion', { method: 'POST', body: datos });
      const j = await r.json(); if (!r.ok) throw new Error(r.status === 403 ? t('drive_solo_pc') : j.detail);
      aviso(t('conectado')); S.drive.datos = null; await refrescar();
    } catch (err) { fallo(err); }
  }
  if (el.dataset.cambio === 'claude-modelo') {
    try { S.claude = await api('/api/claude', { method: 'PUT', json: { modelo: el.value } }); aviso(t('guardado')); } catch (err) { fallo(err); }
  }
  if (el.dataset.cambio === 'claude-revisiones') {
    try { S.claude = await api('/api/claude', { method: 'PUT', json: { revisiones: Number(el.value) } }); aviso(t('guardado')); } catch (err) { fallo(err); }
  }
  if (el.dataset.cambio === 'drive-defecto') {
    try { await api('/api/tirsodrive/ajustes', { method: 'PUT', json: { canal_defecto: el.value } }); aviso(t('guardado')); } catch (err) { fallo(err); }
  }
  if (el.dataset.cambio === 'subir-logo' && el.files[0]) {
    const c = S.canales.edicion; const datos = new FormData(); datos.append('archivo', el.files[0]);
    try { const r = await fetch('/api/canales/' + encodeURIComponent(c.id) + '/logo', { method: 'POST', body: datos }); const j = await r.json(); if (!r.ok) throw new Error(j.detail); c.logo = j.logo; aviso(t('guardado')); render(); }
    catch (err) { fallo(err); }
  }
  if (el.dataset.cambio === 'subir-musica' && el.files.length) {
    const c = S.canales.edicion;
    for (const archivo of el.files) {
      const datos = new FormData(); datos.append('archivo', archivo);
      try { const r = await fetch('/api/canales/' + encodeURIComponent(c.id) + '/musica', { method: 'POST', body: datos }); if (!r.ok) throw new Error((await r.json()).detail); c.canciones = (await r.json()).canciones; }
      catch (err) { fallo(err); }
    }
    render();
  }
});
document.addEventListener('input', (ev) => {
  if (ev.target && ev.target.id === 'tema-propio') S.temaPropio = ev.target.value;
});
document.addEventListener('submit', async (ev) => {
  const form = ev.target; ev.preventDefault();
  const tipo = form.dataset.envio;
  try {
    if (tipo === 'tema-propio') {
      const valor = form.tema.value.trim();
      if (!valor) { aviso(t('propio_vacio')); form.tema.focus(); return; }
      S.temaCanal = form.canal.value;
      await iniciarTrabajo('/api/generar', { canal: form.canal.value, cantidad: 1, tema: valor });
      S.temaPropio = '';
    } else if (tipo === 'generar-varios') {
      const cantidad = Math.max(1, Math.min(20, parseInt(form.cantidad.value, 10) || 1));
      S.variosCant = cantidad; S.variosGuardar = form.guardar.checked; S.temaCanal = form.canal.value;
      await iniciarTrabajo('/api/generar', { canal: form.canal.value, cantidad: cantidad, publicar: !form.guardar.checked });
    } else if (tipo === 'meta-token') {
      const c = S.canales.edicion, token = form.token.value.trim(); if (!token) return;
      const r = await api('/api/publicar/' + encodeURIComponent(c.id) + '/meta', { method: 'POST', json: { token: token } });
      if (r.elegir) { S.metaEleccion = { canal: c.id, token: r.token, paginas: r.elegir }; render(); return; }
      aviso(t('conectado')); S.canales.edicion = null; S.canales.sel = c.id; render();
    } else if (tipo === 'agregar-tema') {
      const valor = form.tema.value.trim(); if (!valor) return;
      const c = S.canales.edicion;
      const r = await api('/api/canales/' + encodeURIComponent(c.id) + '/temas', { method: 'POST', json: { temas: [valor] } });
      c.temas_pendientes = r.temas_pendientes; c.temas_total = r.temas_total; await render();
      const campo = document.querySelector('[data-envio="agregar-tema"] input'); if (campo) campo.focus();
    } else if (tipo === 'clave') {
      const cuerpo = {}; cuerpo[form.dataset.servicio === 'telegram_token' ? 'telegram_token' : form.dataset.servicio] = form.valor.value;
      if (!form.valor.value.trim()) return;
      await api('/api/ajustes/claves', { method: 'PUT', json: cuerpo });
      if (form.dataset.servicio === 'elevenlabs_clave') { S.hayEleven = undefined; S.vocesEleven = null; }
      aviso(t('guardado')); await refrescar();
    } else if (tipo === 'crear-canal') {
      const nombre = form.nombre.value.trim();
      const id = (nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'canal').slice(0, 30) + (nombre.length < 2 ? '_1' : '');
      const r = await api('/api/canales', { method: 'POST', json: { id: id, nombre: nombre, nicho: form.nicho.value.trim() } });
      $('#capa').innerHTML = ''; S.canales.sel = r.id; S.canales.edicion = null; await refrescar();
    }
  } catch (err) { fallo(err); }
});

// Arrastrar y soltar el audio en la opción B.
document.addEventListener('dragover', (ev) => { const z = ev.target.closest && ev.target.closest('#zona-subida'); if (z) { ev.preventDefault(); z.classList.add('encima'); } });
document.addEventListener('dragleave', (ev) => { const z = ev.target.closest && ev.target.closest('#zona-subida'); if (z) z.classList.remove('encima'); });
document.addEventListener('drop', (ev) => { const z = ev.target.closest && ev.target.closest('#zona-subida'); if (z) { ev.preventDefault(); z.classList.remove('encima'); if (ev.dataTransfer.files[0]) subirVoz(ev.dataTransfer.files[0]); } });

window.addEventListener('hashchange', () => { if (S.grabar.grabador && S.grabar.grabador.state === 'recording') S.grabar.grabador.stop(); refrescar(); });
api('/api/version').then((v) => { S.ventana = !!v.ventana; pintarLateral(); }).catch(() => {});
refrescar().then(sondear);
api('/api/actualizacion/resultado').then((r) => {
  if (!r || r.ok === undefined) return;
  if (r.ok) aviso(t('act_listo', { v: r.version }));
  else alert(t('act_fallo_t', { v: r.version, m: r.mensaje || '' }));
}).catch(() => {});
