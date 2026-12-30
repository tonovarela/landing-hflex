/* =========================================================
   CONFIGURACIÓN GENERAL
   Endpoints del servicio y constantes compartidas por los demás módulos.
   ========================================================= */
const baseUrl = "http://192.168.2.222/perfil/api/perfil.php";
const baseUrlPersonal = "http://192.168.2.222/perfil/api/personal.php";
const baseUrlHoras = "http://192.168.2.222/perfil/api/horas-trabajadas.php";
const baseUrlChecadas = "http://192.168.2.222/perfil/api/checadas.php";
export const baseUrlFoto = "http://192.168.2.222/colaboradores/api/foto/";

/* Jornada completa de la Semana Flexible: 46.0 horas equivalen al 100%.
   El porcentaje, la barra de avance y la etiqueta "X de 46.0 horas" se calculan
   contra esta base fija, igual que la tarjeta "Horas Esperadas". La tarjeta
   "Horas Reportadas", en cambio, muestra el valor que envía el servicio
   (tieTrabajado), que puede ser menor en semanas con feriados. */
export const HORAS_SEMANA_COMPLETA = 46.0;

/* =========================================================
   CONFIGURACIÓN DE API
   El id del colaborador se toma del query param de la URL de esta página
   y se envía al servicio.
   ========================================================= */
export const API_CONFIG = {
    baseUrl: baseUrl,                 // perfil.php   -> ?id=<hash>        (urlId)
    baseUrlPersonal: baseUrlPersonal, // personal.php -> ?id=<numEmpleado>
    queryParam: 'id',                 // parámetro por defecto en la URL de esta página
    queryParamPersonal: 'personal',   // parámetro opcional: número de empleado directo
    baseUrlHoras: baseUrlHoras,       // horas-trabajadas.php -> listado global por semana
    baseUrlChecadas: baseUrlChecadas, // checadas.php -> checadas de todos por semana (checadas.html)
    // Sin cabeceras personalizadas: un GET con 'Content-Type' dispara un preflight
    // OPTIONS que la API responde con 400 y el navegador aborta la petición.
    headers: {}
};

/* =========================================================
   RESTRICCIÓN POR SISTEMA OPERATIVO
   El Salón de la Fama y el acceso a checadas.html solo se muestran en
   equipos Apple: macOS e iOS/iPadOS. iPadOS se reporta como "MacIntel",
   así que se distingue de macOS por tener pantalla táctil. Como el pase de
   checadas, es un control solo del navegador (el user agent se puede
   falsificar).
   ========================================================= */
export function esMacOS() {
    try {
        const uaData = navigator.userAgentData;
        if (uaData && uaData.platform) return uaData.platform === 'macOS';
        const esMac = /Mac/i.test(navigator.platform || navigator.userAgent || '');
        return esMac && !(navigator.maxTouchPoints > 1);
    } catch {
        return false;
    }
}

/* iPhone, iPod e iPad (incluido iPadOS 13+, que se presenta como Mac táctil).
   En iOS todos los navegadores usan WebKit y no exponen userAgentData. */
export function esIOS() {
    try {
        const ua = navigator.userAgent || '';
        if (/iPhone|iPad|iPod/i.test(navigator.platform || '') || /iPhone|iPad|iPod/i.test(ua)) return true;
        const esMac = /Mac/i.test(navigator.platform || ua);
        return esMac && navigator.maxTouchPoints > 1;
    } catch {
        return false;
    }
}

/* ¿Sistema Apple permitido (macOS o iOS/iPadOS)? */
export function esSistemaApple() {
    return esMacOS() || esIOS();
}

/* =========================================================
   SALÓN DE LA FAMA
   Números de empleado autorizados a ver el listado global de horas
   trabajadas (ranking por semana). Es un acceso extra que solo aparece
   en la tarjeta de perfil de estos colaboradores, y solo en macOS o iOS.
   ========================================================= */
export const SALON_FAMA_EMPLEADOS = ['2801'];

/* ¿Este número de empleado tiene acceso al Salón de la Fama (y es macOS o iOS)? */
export function tieneSalonFama(numEmpleado) {
    if (numEmpleado === null || numEmpleado === undefined) return false;
    return esSistemaApple() && SALON_FAMA_EMPLEADOS.includes(String(numEmpleado).trim());
}

/* =========================================================
   ENTRADAS Y SALIDAS  (checadas.html)
   Números de empleado que ven en el encabezado el acceso al tablero con
   las checadas de todos los colaboradores (solo en macOS o iOS).
   ========================================================= */
export const CHECADAS_EMPLEADOS = ['2801'];

/* ¿Este número de empleado tiene acceso al tablero de entradas y salidas (y es macOS o iOS)? */
export function tieneChecadas(numEmpleado) {
    if (numEmpleado === null || numEmpleado === undefined) return false;
    return esSistemaApple() && CHECADAS_EMPLEADOS.includes(String(numEmpleado).trim());
}

/* Pase de acceso a checadas.html: index.html lo guarda en localStorage al
   pulsar el botón de acceso y checadas.html lo valida al abrir. Caduca a las
   CHECADAS_PASE_HORAS horas; después hay que volver a entrar desde index.html.
   OJO: es un control solo del navegador (se puede falsificar desde la consola);
   no sustituye una validación en el servidor. */
const CHECADAS_PASE_KEY   = 'checadasAcceso';
const CHECADAS_PASE_HORAS = 4;

/* 'origen' es la URL de index.html desde la que se entró (con su ?id= o
   ?personal=), para que checadas.html pueda regresar a ella. */
export function guardarPaseChecadas(numEmpleado, origen = '') {
    try {
        localStorage.setItem(CHECADAS_PASE_KEY, JSON.stringify({
            numEmpleado: String(numEmpleado),
            origen: String(origen),
            expira: Date.now() + CHECADAS_PASE_HORAS * 3600 * 1000
        }));
    } catch { /* sin localStorage: checadas.html negará el acceso */ }
}

/* Devuelve el pase ({ numEmpleado, origen, expira }) si es válido (autorizado y vigente); si no, null. */
export function leerPaseChecadas() {
    try {
        const pase = JSON.parse(localStorage.getItem(CHECADAS_PASE_KEY) || 'null');
        if (!pase || !(pase.expira > Date.now()) || !tieneChecadas(pase.numEmpleado)) {
            localStorage.removeItem(CHECADAS_PASE_KEY);
            return null;
        }
        return pase;
    } catch {
        return null;
    }
}
