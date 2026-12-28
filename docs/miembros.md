# Miembros, renovaciones, ICDC y accesos (etapa 5)

Última actualización: 19 de diciembre de 2026. **Propuesta**: se construye por fases en el staging, con una copia de prueba.

## Objetivo

Reemplazar la hoja de Google Sheets de membresías y sus Apps Script por el sistema del sitio (base de datos en Supabase),
haciendo **todo lo que hoy hacen los scripts**, pero de forma directa y sin duplicados:

| Hoy (Sheets + Apps Script) | En el sistema nuevo |
|---|---|
| Formulario de WordPress → correo → el script lee el correo (`Applications.gs`) | El formulario del sitio guarda directo en la base; el pago se confirma con Stripe/PayPal (sin leer correos) |
| Alta y renovación son el mismo formulario → si cambia el correo o el nombre, **se duplica** | Renovar se hace **desde la membresía existente** (ver "Cómo se evitan los duplicados") |
| Certificado + factura (Google Docs → PDF) + logos adjuntos | Certificado y factura en PDF generados por el sitio, guardados en la base y adjuntos al correo de bienvenida, con los logos y la guía de uso |
| Avisos internos (nuevo Business Affiliate, donación al Butterfly Fund) | Los mismos avisos, a las mismas personas |
| Recordatorios 30 y 15 días antes de vencer, y aviso de vencimiento 3 veces (una al mes durante 3 meses) (`Recordatorios.gs`; siguen saliendo de ahí hasta la salida a producción) | Una tarea diaria hace lo mismo; cada correo queda registrado, así nunca se manda dos veces |
| "Do Not Email" | Igual, por membresía y por persona |
| Aniversarios (milestones) en enero: certificado, correo y reporte a Alexia (`Aniversarios.gs`) | Igual, y además **una página pública** con quienes cumplen aniversario este año |
| Snapshot, histórico y retención (`Analytics*.gs`) | Panel de administración con los mismos números, siempre al día |
| Hoja Logs | Bitácora de cada acción (quién, qué, cuándo) |
| Envío desde membership@ con firma de la presidencia de Membresía y "modo prueba" | Igual: sale de membership@, misma firma, y en el staging **todo correo se desvía** a una dirección de prueba |

La hoja real **no se toca** hasta la salida a producción. Las pruebas se hacen con una copia (descargada como Excel) cargada en
la base del staging. **Esa copia nunca se sube al repositorio.**

## Lo que muestra la copia (conteos, sin datos personales)

- Hoja **Membership**: ~1,300 membresías (unas 150 activas). Tipos: Camp, Individual, Association y Business Affiliate.
  Mucha información vacía: fecha de fundación en ~30 %, teléfono en ~5 %, sitio web casi nunca.
- Hoja **Affiliates** (gratuitos): ~4,900 personas. Unas 1,000 también aparecen en Membership con el mismo correo.
- 20 correos repetidos dentro de Membership y 6 nombres repetidos en el mismo país: son los duplicados que hay que juntar.
- "Payment Status" es texto libre (Paid online, Paid by bank transfer, Paid to …): se convierte en una lista fija.
- Países escritos a mano (77 distintos): se convierten a código de país, así se muestran traducidos en los 4 idiomas.

## Cómo se guarda (base de datos)

- **Personas**: una por correo (nombre, país, teléfono, idioma preferido, "no enviar correos", estatus de afiliado gratuito).
- **Membresías**: el campamento, asociación, empresa o membresía individual (nombre, país, ciudad, sitio web, año de fundación).
  Cada una tiene **contactos** (personas) y uno es el principal. Cambiar de representante = cambiar el contacto, no crear otra.
  **Solo el contacto principal (titular) entra a la zona de miembros y ve sus archivos** (decidido el 22/12/2026). Además
  puede haber hasta **3 contactos extra**, que solo reciben noticias de la ICF.
- **Periodos**: cada alta o renovación es un periodo (inicio, vencimiento, tipo, duración) ligado a su **pago**.
- **Pagos**: Stripe, PayPal, transferencia u otro; monto, donación al Butterfly Fund, referencia.
- **Documentos**: certificados y facturas (con número de factura consecutivo), guardados de forma privada.
- **Correos enviados**: bienvenida, recordatorios, aniversarios… (reemplaza las columnas "Reminder 30 Days", etc.).
- **ICDC**: eventos y sus inscripciones (ver abajo).
- **Roles**: quién administra (presidencia de Membresía, tesorería, comunicación) y quién representa a una asociación.

## Cómo se evitan los duplicados

1. **Renovar no es llenar otra vez el formulario.** El correo de recordatorio trae un enlace personal para renovar
   *esa* membresía; también se puede renovar desde "Mi información" después de entrar con correo + código.
2. Si alguien llena el formulario de **membresía nueva**, antes de pagar el sistema busca coincidencias (mismo correo en
   cualquier contacto, mismo sitio web, o nombre parecido en el mismo país) y pregunta: "¿Es esta tu membresía? Renuévala aquí".
3. Si el representante cambió y ya no tiene el correo viejo, puede pedir el cambio; la presidencia de Membresía lo aprueba
   en el panel (no se crea una membresía nueva).
4. En el panel hay un botón **"Juntar duplicados"** para los casos que ya existen.
5. Antes de la migración final, la ICF limpia los duplicados que ya hay en la hoja con una lista que prepara Claude
   (mismo correo, mismo nombre y país, o nombre parecido en el mismo país). La lista tiene datos personales: se entrega
   como archivo y nunca se sube al repositorio.

## Cambio de representante (decidido el 19/12/2026)

Cambiar quién representa una membresía es delicado: quien queda como contacto puede ver y cambiar sus datos. Por eso:

1. **Renovar no cambia a nadie.** Cualquiera puede pagar la renovación con el enlace de esa membresía; los contactos
   siguen siendo los mismos.
2. **Una persona nueva pide ser el contacto** ("Soy el nuevo responsable de Kin Camp"). El sistema le pide confirmar su
   correo con un código y manda un correo a los contactos registrados con dos botones: **Autorizar** o **No autorizar**.
3. **Si autorizan**, la persona nueva queda como contacto principal y **el contacto anterior deja de serlo** (no lo decide
   él). Recibe un correo que lo invita a seguir conectado con la ICF con su propia membresía Individual o como Affiliate (gratis).
4. **Si no autorizan, no responden en 7 días o ya no tienen acceso a ese correo**, la solicitud pasa al panel de la
   presidencia de Membresía, que verifica por otro medio (sitio web, teléfono, correo con el dominio del campamento) y decide.
5. **Siempre se avisa** al contacto anterior cuando hay un cambio ("si no fuiste tú, avísanos"), y queda en la bitácora.
6. El titular agrega o quita sus contactos extra (hasta 3) en "Mi información". Los contactos extra no tienen acceso.
7. Cambiar el **propio** correo pide confirmar el correo nuevo con un código (evita errores de dedo).

## Pagos

- Membresías: **Stripe** (tarjeta) y **PayPal**, cobrados por la ICF. En el staging se usan los modos de prueba (no se cobra nada).
- El pago se confirma directamente con Stripe/PayPal; solo entonces se crea el periodo, los documentos y los correos.
- Transferencia bancaria u otros: la presidencia de Membresía la registra a mano en el panel y el sistema hace el resto.

## ICDC (27/12/2026)

El ICDC casi siempre lo organizan las regiones, y ellas cobran. La ICF guarda dos cosas: **quién participa en cada
taller** y **quién es ICDC Alumni**. Inscribirse en el sitio es la única forma de tener un certificado válido.

- **Panel propio** (`/admin/icdc`), separado del de membresías: lo maneja la persona con rol `icdc` y el admin. Desde el
  28/12/2026 el rol `icdc` lo tiene Simon Sambrano con dos correos: icdc@icfconnect.net y ssambrano@icfconnect.net.
  En el sitio de prueba todos los correos (también los códigos) llegan a la dirección de prueba con
  "[PRUEBA → correo]" en el asunto; en icfconnect.net llegarán a cada quien.
  Se entra con **Acceso** (correo + código) → "Mi información" → botón "Panel del ICDC" (columna derecha).
  El rol `icdc` ya no entra al panel de membresías.
- **Talleres:** icdc@ los da de alta: curso (ICDC o Train the Trainers), fechas, sede, idioma(s), precio en texto,
  organizador, instrucciones de pago del organizador, cupo, Lead Trainer y su firma. Estados: borrador → inscripciones
  abiertas → cerradas → terminado (o cancelado). Solo los "abiertos" salen en la página de inscripción.
- **Organizadores regionales:** icdc@ pone sus correos en el taller; entran con correo + código y solo ven ese taller.
  Ellos o icdc@ confirman participantes (gestión compartida).
- **Inscripción** (`/programs/icdc-registration`): correo (código si ya es de la ICF), datos básicos, campamento,
  puesto, años de experiencia y **dos referencias laborales** (sirven después para Train the Trainers). Toda inscripción
  queda "por revisar" hasta que se confirma. **Train the Trainers solo acepta alumni del ICDC**; quien tomó el ICDC antes
  y no está registrado se agrega a mano en un taller pasado (así queda como alumni).
- **Al terminar:** se marca "Completó el curso" y "Mandar certificados": cada quien recibe su certificado con número
  (`ICDC-2027-0001`, `TTT-2027-0001`) y queda como Alumni. En Train the Trainers primero se elige el nivel obtenido.
- **Niveles** de Train the Trainers (Assistant Trainer, Trainer, Lead Trainer, International Faculty): nombres, orden
  y cuáles se usan los edita icdc@. También puede dar un nivel a mano (trainers de antes del sitio).
- **Idiomas:** correos y certificados salen en los idiomas oficiales del curso (uno por idioma si son varios); si el
  curso es en otro idioma, en inglés. Textos editables por idioma en el panel del ICDC.
- **Firmas del certificado:** ICDC Liaison (nombre y firma en los ajustes del ICDC) y el Lead Trainer del taller.
- **Buscador público** (`/programs/icdc-alumni-search`): por nombre (solo quien aceptó aparecer; se cambia en
  "Mi información") o por número de certificado (siempre, para verificar que es válido).
- **Conexión con Membresía:** es la misma base de personas; el panel del ICDC muestra si la persona es contacto de una
  membresía vigente o Affiliate.
- Correos desde icdc@ (ver `docs/arquitectura.md`). Lista de inscritos en Excel (en inglés).

## Aniversarios (milestones)

- Mismas reglas que hoy: Camp, Association y Business Affiliate con año de fundación; 5, 10, 15, 20, 25, 30 años y luego cada 10.
- En enero: certificado y correo a cada uno, y reporte a Alexia (como hoy).
- **Página pública en Membresía** con quienes cumplen aniversario este año, sean miembros vigentes o no.

## Correos

- Salen de **membership@icfconnect.net** con la firma actual. Se pueden escribir en los 4 idiomas, según el idioma de la persona.
- En el staging, **todo correo** (incluidos los códigos de acceso) se desvía a la dirección de prueba de la ICF y el asunto
  dice a quién iba dirigido. Así se puede probar con la copia de datos reales sin escribirle a nadie.
- Cómo funciona: `src/lib/mail.ts` envía por el SMTP de Google Workspace con una contraseña de aplicación de membership@
  (variables `SMTP_USER`, `SMTP_PASSWORD` en Vercel). Si `SITE_IS_PRODUCTION` no es `true`, todo va a `MAIL_REDIRECT_TO`;
  si esa variable falta, **no se manda nada**.
- Para revisar la configuración sin ver secretos: abrir `/api/estado` en el sitio (solo dice sí/no y si Gmail y Supabase responden).

## Estado de la fase 1 (19/12/2026)

- Migraciones `0001_miembros.sql` y `0002_acceso.sql` aplicadas en Supabase con `scripts/supabase-sql.ts`.
- Copia de prueba cargada con `scripts/importar-membresias.py ARCHIVO.xlsx --reiniciar` (desde fuera del repositorio):
  1,312 membresías (156 vigentes), 4,968 personas, 4,739 affiliates, 1,318 periodos, 1,866 recordatorios ya enviados.
  23 filas de Membership no tienen correo. Todos los países se convirtieron a código.
- Al cargar, el contacto principal de cada membresía es el del periodo que vence más tarde; "Do Not Email" se pasa
  también a la persona. El importador conserva los roles del panel al reiniciar.
- Acceso, "Mi información" y panel de consulta funcionando (ver `arquitectura.md`, "Acceso a zonas privadas").
- **Roles del panel:** `membership@icfconnect.net` tiene el rol `membership` (19/12/2026, decisión de la ICF); con ese
  correo se entra a `/admin`. En el staging su código llega a la dirección de prueba. Para darle un rol a alguien (por ejemplo `admin` o `membership`), una persona técnica corre en Supabase:
  `insert into roles (person_id, role) select id, 'membership' from people where email = 'CORREO';`
  (si el correo no está en `people`, primero se agrega la persona).

## Panel de membresías (19/12/2026)

- Lo ven todos los roles; **solo `admin` y `membership` pueden agregar y editar** (los demás solo consultan).
- **Cifras con enlace:** cada cifra abre la lista correspondiente; "Vencen en 30 días" muestra quiénes, el más próximo primero.
- **Agregar miembro** (`/admin/new`): para pagos hechos fuera del sitio (transferencia, efectivo, o que **juntó otra
  persona**, como los grupos de Rusia o China). Se escribe el tipo, los datos, el contacto principal, la fecha de inicio,
  la duración y el pago. Antes de crear, el sistema busca si ya existe (mismo correo de contacto, mismo sitio web o nombre
  parecido en el mismo país) y ofrece abrirla para **renovarla** en lugar de duplicarla. Después de crear, el formulario
  queda listo para la siguiente y conserva los datos del pago (útil cuando llega una lista).
- **Registrar renovación / pago** en la ficha: el nuevo periodo empieza el día en que vence el actual (o hoy, si ya
  venció); vence en la misma fecha N años después, como en la hoja.
- **Editar** en la ficha: datos de la membresía (incluido tipo y "no enviar correos") y de cada contacto; agregar,
  quitar o hacer principal a un contacto. Todo queda en la bitácora con quién lo hizo, el antes y el después.
- **Paquete de bienvenida (fase 2, 21/12/2026):** al crear o renovar, con la casilla marcada, se manda al contacto
  principal un correo con certificado, factura, los 12 logos con ™ (PNG y SVG para web) y la guía de marca en inglés y
  en el idioma del contacto. Ver "Fase 2" abajo.
- **"Somos" e "Intereses"** reemplazan en pantalla a "Other ICF Status" (que solo usaban 10 membresías; el dato se
  conserva en la base). Cada membresía elige de dos listas (`src/lib/members/tags.ts`, nombres en los diccionarios).
  Son una **propuesta** para que la ICF la ajuste; después servirán para filtrar el directorio.
- El sitio web se puede escribir sin `https://` (p. ej. `www.kincamp.com`); el sistema lo agrega.

## Fase 2: documentos, correos y reportes (21/12/2026)

- **Igual que el Apps Script** (`Applications.gs`): mismos textos por tipo de membresía, mismo agradecimiento por
  donación y mismos avisos internos. Novedades: texto propio para **renovación**, fondo **Bill & Jenny Bowker
  Scholarship Fund** (columna `payments.bowker_amount`; `donation_amount` es el Butterfly Fund; `amount` es la cuota sin
  donaciones), y el aviso de donación va al tesorero **uno por fondo**.
- **Certificado y factura** se generan en PDF en el servidor (`src/lib/members/documents.ts`) con el diseño de las
  plantillas de Google Docs, el logo con ™ y letra Noto Sans (Noto Sans SC si el nombre está en chino). La factura lleva
  número correlativo por año (`2026-0001`). Se guardan en el almacenamiento privado (`documents/<miembro>/…`) y se
  descargan desde la ficha. "Volver a mandar" reusa el mismo certificado y la misma factura, sin repetir avisos.
- **Archivos privados** (bucket `private` de Supabase, se suben con `scripts/subir-archivos.ts`): `kit/guide/` (guía
  2026 partida por idioma y comprimida de 15 MB a 1.5 MB cada una: las páginas de dibujos van como imagen a 150 ppp),
  `kit/logos/` (logos web, PNG de 2000 px optimizados), `templates/` (fondo del certificado, sello, firmas de la
  presidenta de membresía y del tesorero) y `fonts/`. No van al repositorio porque es público. El correo pesa unos 5 MB.
- **Los logos para imprenta** (EPS, PDF vectorial) no se mandan: pesan demasiado. La guía dice que se piden a
  membership@.
- **Textos y ajustes editables** en `/admin/emails` (roles admin y membership): tablas `email_templates` y `settings`.
  Formato sin HTML: línea vacía = párrafo, `**negritas**`, `{{campo}}`. Ajustes: firma, a quién van los avisos de
  donación y de Business Affiliate, y los datos de la factura (dirección, número fiscal, quién firma). Los datos de
  personas se cargaron desde la sesión de Claude, no en la migración.
- **Reportes** en `/admin/reports` (todos los roles del panel): pagos de membresía y donaciones entre dos fechas, en
  Excel y en inglés, con totales.
- **Formulario del panel:** una "i" explica cada fondo al pasar el ratón; bajo el correo se avisa que con él se entra al
  sitio. El formulario público (fase 3) debe llevar lo mismo.

## Fase 2b: avisos, borrar, contactos extra y reporte para el Board (22/12/2026)

- **Aviso a membership@** (ajuste `notify_membership`, texto `notice_membership`) en cada alta o renovación del panel,
  aunque la casilla del paquete esté desmarcada: quién, tipo, fechas, pago, quién lo registró y si se mandó el paquete.
  Los avisos internos ahora salen de `sendNotices` (`src/lib/members/welcome.ts`), aparte del correo al miembro.
- **Borrar** (`src/lib/members/delete.ts`, abajo en la ficha, solo admin y membership): hay que escribir el nombre.
  Borra la membresía, periodos, pagos, certificados, facturas, correos enviados y su lugar en las fotos trimestrales, y
  las personas que solo eran contacto de ella. Antes guarda en la bitácora una copia completa. Las facturas ahora se
  numeran con un contador por año (`invoice_counters`): un número usado no se repite aunque se borre.
- **Contactos extra:** `getViewer` solo da acceso por las membresías donde la persona es principal; las demás salen en
  "Mi información" como "Eres contacto extra de…". El titular agrega hasta 3 (`addExtraContact`); el panel respeta el
  mismo límite. Los 5 contactos no principales que venían de la hoja dejaron de tener acceso.
- **Fotos trimestrales** (`membership_snapshots`, migración 0005): `pg_cron` toma una el día 1 de enero, abril, julio
  y octubre con fecha del último día del trimestre anterior. Guarda quién estaba vigente, con su tipo y país de ese día.
  Los 8 trimestres anteriores se **reconstruyeron** con la hoja (marcados como aproximados): la hoja solo guarda el
  último periodo de cada miembro, y se ignoran los periodos sin fecha de inicio (742 campamentos que vencieron todos el
  30/12/2025). `scripts/importar-membresias.py` borra y reconstruye las fotos al recargar la hoja.
- **Reporte para el Board** (`/admin/board`, todos los roles del panel): hoy o cualquier trimestre guardado contra otro.
  Totales y cambio por tipo, Affiliates, países, principales países de cada tipo, altas (nuevas o que regresaron), las
  que no renovaron, las que renovaron, las que vencen en 90 días, pagos del periodo y la evolución trimestre a trimestre.
  Se puede imprimir o guardar en PDF. Todo se calcula en la base (`membership_compare`).
- **Aniversarios en vivo** (`/admin/milestones?year=`): 5, 10, 15, 20, 25, 30 años de fundación y luego cada 10.
- **Panel:** filtro por país y "vencen en 90 días".

## Prospectos y directorio público (23/12/2026)

- **Prospectos** (`members.prospect`, migración 0006): ~745 registros de una base más vieja, sin fecha de inicio y todos
  vencidos el 30/12/2025. Se agregaron a la hoja como "vencidos" para mandarles una invitación; nunca fueron socios.
  No cuentan como vencidas en el panel (tienen su propio filtro), ni en el directorio, ni en las fotos trimestrales.
  Al registrarles un periodo dejan de ser prospectos. `importar-membresias.py` los vuelve a marcar (`mark_prospects()`).
- **"Member List" / "Lista de miembros"** (`/member-list`, `src/lib/members/directory.ts`): en vivo desde la base.
  Pestañas por tipo (campamentos, asociaciones, individuales, Business Affiliates), nombre, país y casilla "incluir
  vencidas". Solo muestra nombre, país, si está vigente y la fecha de término; solo membresías con la casilla "Mostrar
  en la Lista de miembros" (todas los tipos la tienen). Los Affiliates no salen: no son una membresía (Pablo, 22/12/2026).
- **Ficha pública** (28/12/2026): el nombre de cada campamento, asociación o empresa vigente enlaza a su ficha
  (`/member-list/<id>`) con logo, descripción, "Somos", "Intereses" y su sitio web. La edita cada miembro desde
  "Mi información" (incluido el logo) y se publica al instante.

## Fase 3: formulario único de alta y renovación (26/12/2026)

- **Un solo camino** (`/membership/join`, arriba de "How to join"; también desde Membresía y desde "Mi información"):
  elegir el tipo (o "Renovar X"), poner el correo y enviar. Quien ya es de la ICF recibe un código para entrar
  (así se ven sus membresías y sus datos ya llenos); quien es nuevo sigue sin código.
- **Fecha al renovar antes de tiempo:** el periodo nuevo empieza el día en que vence el actual (no se "roban" meses);
  si ya venció, empieza el día en que se confirma el pago. Es la misma regla del panel (`renewalStart`, `periods.ts`).
- **Solicitudes** (`membership_applications`, migración 0008): el formulario guarda una solicitud y manda al solicitante
  las instrucciones de pago (ajuste "payment_instructions" en `/admin/emails`) y un aviso a membership@.
  En `/admin/applications` membership confirma el pago: se crea o renueva la membresía y salen el paquete y los avisos.
  Avisa si una solicitud nueva se parece a un miembro que ya existe.
- **Affiliates:** gratis, quedan registrados al momento, con su correo de bienvenida y aviso a membership@.
- **Stripe y PayPal:** aparecen como "muy pronto". Cuando la ICF tenga las llaves de prueba, el pago con tarjeta o
  PayPal llamará a la misma función que usa el panel (`completeApplication`), sin cambiar el formulario.
- **Duplicados antes de enviar** (26/12/2026): si un campamento, asociación o empresa nueva se parece a una que ya
  existe (mismo correo, mismo sitio web o nombre parecido en el país), el formulario pregunta "¿Es tu organización?".
  Si dice que sí, la solicitud queda como **renovación de esa membresía**, pagada por alguien que no es su contacto:
  no cambia datos ni contactos (para eso escribe a membership@, ver "Cambio de representante"). Si dice que no, sigue
  como nueva y el panel todavía muestra el aviso.
- El país se pide una sola vez: en organizaciones, el contacto toma el país de la organización.
- El formulario también pide lo que "Mi información" permite: descripción, "Somos" e "Intereses", y hasta 3 correos
  extra que reciben noticias (sin acceso a la zona de miembros).
- **Affiliates con donativo:** pueden donar a los fondos; solo entonces aparecen las formas de pago. Quedan como
  Affiliates al momento y el donativo espera su pago en "Solicitudes" (al confirmarlo: agradecimiento y aviso al tesorero).
- **Business Affiliates:** al darse de alta mandan logo (PNG, JPG o WebP, hasta 2 MB) y un texto de qué hacen. Al
  confirmarse el pago salen solos en la página de Business Affiliates, mientras su membresía esté vigente. El logo y el
  texto se cambian en "Mi información". Los 4 actuales (Campfront, CCUSA, TOUCH Adventures, Viristar) se cargaron con los
  logos y textos del sitio viejo.
- Cuotas en `src/lib/members/periods.ts` (`PRICES`): Affiliate gratis, Individual US$150/3 años, Campamento y
  Asociación US$300/3 años, Business Affiliate US$250/1 año.

## Fase 4: tareas automáticas (28/12/2026)

- **Panel → Tareas automáticas** (`/admin/automation`): qué correos tocan hoy, dos interruptores (recordatorios y
  aniversarios), "Mandarme una muestra de cada correo", "Correr ahora" y la bitácora de corridas (`automation_runs`).
  **Los dos interruptores están APAGADOS** hasta la salida a producción: hoy los recordatorios reales los manda el Apps
  Script de la hoja. Prenderlos antes haría que los miembros reciban todo dos veces.
- **Recordatorios** (`src/lib/members/automation.ts`): 30 días antes, 15 días antes, el mero día que vence (correo
  "Vence hoy", `expiry_day`, pedido por Pablo el 28/12/2026; migración 0013) y después de vencer hasta 3 avisos
  (el 1º si venció hace menos de 31 días; el 2º y el 3º, 30 días después del anterior). Se brincan prospectos, "No
  mandar correos" y membresías sin contacto principal. Cada correo trae el enlace personal para renovar
  (`/membership/join?renew=<id>`). Queda en `email_log` con el vencimiento en `ref`, igual que lo que se importó de la
  hoja, así no se repite nada al cambiarse.
- **Aniversarios:** del 25 al 31 de enero, cada membresía **vigente** que cumple aniversario recibe correo y certificado
  ("Certificate of Anniversary", guardado en `documents`), y al terminar sale el reporte con todos (vigentes o no) a
  `notify_milestones` (secretary@ y communications@, decidido por Pablo el 28/12/2026; se cambia en Textos de los correos).
- **Página pública** Membresía → "Aniversarios de miembros" (`/membership/anniversaries`), en vivo.
- **Reporte del Board:** nueva tabla de **retención anual** por tipo (`membership_retention()`, con las fotos del 31 de
  diciembre); reemplaza `Analytics_Retention.gs`.
- Textos nuevos editables en Textos de los correos: 5 recordatorios, aniversario y reporte de aniversarios (en inglés).
- Máximo 40 correos por día; lo demás sale al día siguiente.

## Fases

1. **Base:** tablas en Supabase, carga de la copia de prueba (limpiando duplicados), acceso con correo + código, "Mi información" y panel de consulta.
2. **Documentos y correos:** certificado, factura, logos, firma y "modo prueba".
3. **Membresía nueva y renovación:** formulario único y solicitudes (hecho, 26/12/2026); falta Stripe/PayPal.
4. **Tareas automáticas:** recordatorios, aniversarios (con su página pública) y números para el Board (hecho, 28/12/2026; apagadas hasta la salida a producción).
5. **ICDC:** eventos, inscripciones, pagos y alumni.
6. **Salida a producción:** carga de la hoja real el día del cambio, y se apagan los Apps Script.
