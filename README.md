# Tuki Proyect

Agenda y dashboard personal: tareas, calendario, facultad, trabajos, hábitos, finanzas y metas. Es una página web sin instalación ni compilación. Tiene estética cottagecore: papel crema, rojo cereza, vichy, moños y puntilla. Todo se personaliza desde la app, en **Ajustes**: nombre, frase, colores, papel, secciones, categorías y accesos.

## Publicarla con GitHub Pages

1. Subí todos los archivos de esta carpeta a un repositorio de GitHub.
2. En el repositorio, entrá a **Settings**, **Pages**.
3. En **Source** elegí **Deploy from a branch**, la rama `main` y la carpeta `/ (root)`. Guardá.
4. En unos minutos aparece la dirección, con la forma `https://USUARIO.github.io/REPOSITORIO/`.

Con una cuenta gratuita, este repositorio tiene que ser público, así que contiene solamente la app. Nunca subas acá la clave ni los datos.

Para tenerla como app en el celular, abrí la dirección y elegí **Agregar a pantalla de inicio** (en iPhone, desde Compartir en Safari).

## Dónde quedan los datos

La agenda se guarda en un repositorio **privado** aparte (`tuki-datos`), con un archivo por sección dentro de `datos/`. La web pide una clave para abrirse y editarse. Sin la clave no se ve ningún dato.

Cada dispositivo tiene además su copia, así que funciona sin internet y sube los cambios al volver la conexión. Si se edita en dos dispositivos a la vez, los cambios se combinan.

Quien es titular de la cuenta de GitHub puede leer el repositorio de datos, y el historial conserva versiones anteriores, también de lo borrado.

## Crear la clave

1. Creá un repositorio **privado** y poné su nombre y el usuario en `config.js`.
2. En GitHub, entrá a **Settings**, **Developer settings**, **Personal access tokens**, **Fine-grained tokens**, **Generate new token**.
3. En **Repository access**, elegí **Only select repositories** y marcá únicamente el repositorio de datos.
4. En **Permissions**, agregá **Contents** con acceso **Read and write**. No hace falta nada más.
5. Copiá la clave y pasala por un medio privado. Se pega una sola vez por dispositivo.

La clave permite leer y cambiar toda la agenda. Si se filtra, borrala en esa misma pantalla, creá otra y cargala en **Ajustes**, **Cambiar la clave**. Hacé lo mismo cuando venza.

Con `repo` vacío en `config.js`, la app no pide clave y guarda todo solamente en el navegador.

## Calendarios

Se importan y exportan archivos `.ics` de Google Calendar, Apple Calendar y Outlook, sin duplicar eventos. No hay sincronización automática con esos servicios.

Los recordatorios aparecen mientras la app está abierta. Para que el celular avise siempre, exportá el `.ics` e importalo en su calendario.

## Archivos

| Archivo | Qué tiene |
| --- | --- |
| `config.js` | Repositorio privado donde se guardan los datos |
| `css/tuki.css` | Design System: colores, tipografías y componentes |
| `js/base.js` | Fechas, repeticiones y guardado de datos |
| `js/sync.js` | Guardado en GitHub y combinación de cambios |
| `js/art.js` | Ilustraciones e iconos |
| `js/ics.js` | Importar y exportar calendarios |
| `js/forms.js` | Formularios |
| `js/views-*.js` | Las pantallas |
| `js/app.js` | Menú, acciones, avisos y arranque |

Las ilustraciones son originales. Para probarla en tu compu: `npx http-server` dentro de la carpeta.
