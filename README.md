# Tuki Proyect

Agenda y dashboard personal: tareas, calendario, facultad, trabajos, hábitos, finanzas y metas. Es una página web sin instalación ni compilación. Todo se personaliza desde la app, en **Ajustes**: nombre, frase, colores, papel, secciones, categorías y accesos.

## Publicarla con GitHub Pages

1. Subí todos los archivos de esta carpeta a un repositorio de GitHub.
2. En el repositorio, entrá a **Settings**, **Pages**.
3. En **Source** elegí **Deploy from a branch**, la rama `main` y la carpeta `/ (root)`. Guardá.
4. En unos minutos aparece la dirección, con la forma `https://USUARIO.github.io/REPOSITORIO/`.

Con una cuenta gratuita, el repositorio tiene que ser público. El repositorio contiene solamente la app: lo que cada persona carga nunca se sube a GitHub.

Para tenerla como app en el celular, abrí la dirección y elegí **Agregar a pantalla de inicio** (en iPhone, desde Compartir en Safari).

## Dónde quedan los datos

- **Sin configurar nada:** en el navegador de cada dispositivo. Funciona sin internet, pero la compu y el celular tienen agendas separadas. Si se borran los datos del navegador, se pierden. Conviene guardar una copia desde Ajustes cada tanto.
- **Con Firebase:** cada persona crea su cuenta y ve la misma agenda en todos sus dispositivos.

## Activar la sincronización entre compu y celular

1. Entrá a <https://console.firebase.google.com> y creá un proyecto. El plan gratuito alcanza.
2. En **Authentication**, activá los métodos **Correo electrónico/contraseña** y, si querés, **Google**.
3. En **Firestore Database**, creá la base en modo producción. En la pestaña **Reglas**, pegá el contenido de `firestore.rules` y publicá. Estas reglas hacen que cada persona vea solamente lo suyo.
4. En **Authentication**, **Configuración**, **Dominios autorizados**, agregá `USUARIO.github.io`.
5. En la configuración del proyecto, agregá una app web y copiá `apiKey`, `authDomain`, `projectId` y `appId` en `config.js`. Esos valores pueden ser públicos.
6. Subí el cambio. En **Ajustes** aparece **Entrar o crear cuenta**. Lo que ya estaba cargado en el dispositivo se puede pasar a la cuenta.

Quien administra el proyecto de Firebase puede ver los datos guardados desde la consola. Si la agenda es para otra persona, lo mejor es que cree el proyecto con su propia cuenta.

## Calendarios

Se importan y exportan archivos `.ics` de Google Calendar, Apple Calendar y Outlook, sin duplicar eventos. No hay sincronización automática con esos servicios.

Los recordatorios aparecen mientras la app está abierta. Para que el celular avise siempre, exportá el `.ics` e importalo en su calendario.

## Archivos

| Archivo | Qué tiene |
| --- | --- |
| `config.js` | Datos de Firebase (opcional) |
| `css/tuki.css` | Design System: colores, tipografías y componentes |
| `js/base.js` | Fechas, repeticiones y guardado de datos |
| `js/art.js` | Ilustraciones e iconos |
| `js/ics.js` | Importar y exportar calendarios |
| `js/forms.js` | Formularios |
| `js/views-*.js` | Las pantallas |
| `js/app.js` | Menú, acciones, avisos y arranque |
| `lib/` | Firebase 13.5.1, licencia Apache 2.0 |

Las ilustraciones son originales. Para probarla en tu compu: `npx http-server` dentro de la carpeta.
