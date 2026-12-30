# Registro de Asistencia — Semana Flexible

Aplicación web ligera (HTML + JavaScript sin frameworks + Tailwind CSS vía CDN) para consultar el registro de asistencia semanal de un colaborador: perfil, resumen de la semana flexible y detalle de entradas y salidas por día.

No requiere build ni instalar dependencias, pero sí un servidor web: el código usa módulos de JavaScript, que el navegador no carga al abrir el archivo directamente (`file://`).

## Características

- **Perfil del colaborador**: foto, nombre y departamento.
- **Resumen semanal**: selector de semana, barra de avance, porcentaje y tarjetas de horas (esperadas, reportadas, vacaciones y festivas), faltas, retardos, salidas anticipadas y diferencia.
- **Detalle por día**: entrada, salida y total, con indicadores de home office, vacaciones y día festivo. En pantallas pequeñas se muestra como tarjetas.
- **Temas**: claro y oscuro para todos, más temas exclusivos para el departamento de Sistemas. La elección se guarda en `localStorage`.
- **Salón de la Fama**: ranking de horas trabajadas por semana (acceso restringido).
- **Entradas y salidas** (`checadas.html`): tablero con las checadas de todos los colaboradores (acceso restringido).

## Uso

Servir la carpeta con cualquier servidor estático:

```bash
python3 -m http.server 8080
# luego abrir: http://localhost:8080/index.html?mock=85
```

| URL                          | Resultado                                                        |
| ---------------------------- | ---------------------------------------------------------------- |
| `index.html?id=<hash>`       | Consulta al colaborador por su identificador (`perfil.php`)      |
| `index.html?personal=<num>`  | Consulta por número de empleado (`personal.php`); tiene prioridad sobre `id` |
| `index.html?mock=85`         | Datos de prueba con ese porcentaje, sin llamar al servicio       |
| `index.html?mock=105&dept=sistemas` | Datos de prueba con otro departamento                     |
| `index.html`                 | Sección "Falta el identificador"                                 |

## Reglas de horas

| Concepto                          | Valor | Dónde se define                                             |
| --------------------------------- | ----- | ----------------------------------------------------------- |
| Jornada semanal completa (100%)   | 46 h  | `HORAS_SEMANA_COMPLETA` en `js/config.js`                   |
| Jornada diaria en `checadas.html` | 9 h   | `JORNADA_DIARIA_MIN` en `js/checadas.js`                    |
| Total de un día de vacaciones     | 9 h   | `TOTAL_DIA_VACACION` en `js/render.js` (solo texto)         |
| Total de un día festivo           | 9 h   | `TOTAL_DIA_FESTIVO` en `js/render.js` (solo texto)          |

- Estos valores son **fijos en el código**; no vienen del servicio.
- Las horas reportadas son el valor `tieTrabajado` del servicio. Porcentaje = `tieTrabajado / 46 × 100`.
- Una semana anterior a la más reciente que no llegó al 100% se marca en rojo con el aviso "No lograste cubrir el mínimo de horas".
- Las 9 h de vacaciones y festivos solo se muestran en el detalle por día: no se suman a las horas reportadas. Las tarjetas "Horas Vacaciones" y "Horas Festivas" muestran `hrsVac` y `hrsFest` del servicio.

## Conexión con el API

Las URLs de los servicios y la configuración (`API_CONFIG`) están en `js/config.js`.

| Servicio               | Uso                                                | Respuesta                                  |
| ---------------------- | -------------------------------------------------- | ------------------------------------------ |
| `perfil.php?id=`       | Colaborador por identificador                      | `{ perfil, vacaciones, diasFestivos }`     |
| `personal.php?id=`     | Colaborador por número de empleado                 | `{ perfil, vacaciones, diasFestivos }`     |
| `horas-trabajadas.php` | Salón de la Fama                                   | `{ horas }`                                |
| `checadas.php`         | Tablero de entradas y salidas                      | `{ checadas, vacaciones, diasFestivos }`   |

Al consultar un colaborador, un **HTTP 404**, un `perfil` vacío o un campo `error` muestran "Colaborador no encontrado"; un **HTTP 400** muestra el mensaje del servicio, y cualquier otro fallo, el aviso de error con opción de reintentar.

No agregues cabeceras personalizadas (por ejemplo `Content-Type`) a `API_CONFIG.headers`: provocan una petición `OPTIONS` previa que el API rechaza.

### Formato de respuesta

Ejemplo de `perfil.php` y `personal.php` con datos ficticios. `perfil` trae un elemento por semana:

```json
{
  "perfil": [
    {
      "NombreEmpleado": "COLABORADOR DEMO",
      "Departamento": "CUENTAS POR PAGAR",
      "NumEmpleado": "0000",
      "Año": 2026,
      "NumSemana": 28,
      "tieTrabajado": 46.0,
      "hrsVac": 0,
      "hrsFest": 0,
      "numRetardos": 0,
      "numSalAnt": 0,
      "E-LUN": "06/07/2026 08:54:00",
      "S-LUN": "06/07/2026 18:38:00",
      "E-SAB": null,
      "S-SAB": null,
      "fechaHomeOffice": "Viernes"
    }
  ],
  "vacaciones": [
    { "personal": "0000", "dia": "2026-07-08", "dia_semana": "Miércoles" }
  ],
  "diasFestivos": [
    { "NumSemana": 26, "dia": "Viernes" }
  ]
}
```

- Las checadas usan `E-` (entrada) y `S-` (salida) con el sufijo del día: `LUN`, `MAR`, `MIE`, `JUE`, `VIE`, `SAB`, `DOM`. Sin registro van en `null` y se muestran como `—`.
- `fechaHomeOffice` lleva nombres de día: una cadena, varios separados por coma o un arreglo.
- `mapApiResponse()` en `js/api.js` adapta esta respuesta al formato que usa la interfaz.

## Accesos restringidos

El Salón de la Fama y `checadas.html` solo aparecen para los números de empleado listados en `SALON_FAMA_EMPLEADOS` y `CHECADAS_EMPLEADOS` (`js/config.js`), y solo en macOS, iOS o iPadOS. A `checadas.html` se entra desde `index.html`; el pase dura 4 horas.

> Es un control solo del navegador y se puede falsificar. No sustituye una validación en el servidor.

## Estructura del proyecto

```
landing-hflex/
├── index.html               # Registro del colaborador
├── checadas.html            # Tablero de entradas y salidas
├── css/styles.css           # Estilos, animaciones y temas
├── img/                     # Imágenes
└── js/
    ├── app.js               # Punto de entrada de index.html
    ├── checadas.js          # Punto de entrada de checadas.html
    ├── config.js            # URLs, jornada semanal y accesos
    ├── api.js               # Llamadas al servicio y adaptación de datos
    ├── render.js            # Perfil, resumen y detalle por día
    ├── salon.js             # Salón de la Fama
    ├── theme.js             # Selector de temas
    ├── theme-init.js        # Aplica el tema guardado antes de pintar
    ├── effects.js           # Fuegos artificiales, lluvia y efecto Matrix
    ├── mock.js              # Datos de prueba (?mock=)
    ├── utils.js             # Formato de horas, fechas y utilidades
    └── tailwind.config.js   # Configuración de Tailwind (colores de marca)
```

## Tecnologías

- HTML5
- JavaScript (módulos ES, sin dependencias)
- [Tailwind CSS](https://tailwindcss.com/) vía CDN (`darkMode: 'class'`)
