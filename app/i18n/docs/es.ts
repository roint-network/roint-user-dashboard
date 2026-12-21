// Docs in Spanish. Text only, laid over the English pages (see ./types.ts and TRANSLATING.md):
// code, links and anchors stay as in English; tests/docs-i18n.test.ts checks that they line up.

import type { DocsTranslation } from "./types";

const t: DocsTranslation = {
  docs: {
    "quickstart": {
      title: "Empieza con ROInt",
      description: "Todo en un solo lugar: qué es ROInt, qué funciona en esta beta pública y cómo pasar de un ESP32 y un MQ-135 a lecturas de sensor en directo en tu navegador.",
      sections: {
        "what-is-roint": {
          title: "Qué es ROInt",
          paragraphs: [
            "ROInt (Real-time Olfactory Intelligence Network) es un proyecto de código abierto que construye una red mundial de narices electrónicas de bajo coste. Tres capas trabajan juntas: los ROInt Nodes (un ESP32 con sensores de gas) recogen lecturas, la blockchain Peaq da a cada nodo una identidad verificable y registra las recompensas, y la investigación abierta en IA convierte los datos revisados en modelos que reconocen olores.",
            "La pregunta de investigación detrás: ¿puede una red de sensores baratos y distintos reconocer olores de forma fiable entre dispositivos, lugares y a lo largo del tiempo?",
          ],
        },
        "what-is-a-node": {
          title: "Qué es un ROInt Node",
          paragraphs: [
            "Un ROInt Node es un dispositivo sensor físico: un ESP32 con sus sensores (hoy MQ-135 y MQ-3, más adelante ruido y otros módulos), colocado en algún lugar para medir el entorno o grabar muestras. En el primer arranque, su chip crea una clave privada que nunca sale de él; el ID del nodo se deriva de esa clave, así que la misma placa es siempre el mismo nodo. Cada lectura que envía va firmada con esa clave y pertenece a la billetera que lo reclamó.",
            "En blockchain, «nodo» suele significar un ordenador que ejecuta la cadena. Un ROInt Node no lo hace. Es un nodo de datos en el sentido DePIN: aporta mediciones del mundo real, y la blockchain Peaq (mantenida por los validadores de Peaq) guarda las pruebas de esos datos y la identidad on-chain del nodo.",
          ],
          bullets: [
            "Sí hace: mide el aire (y más adelante el ruido), firma cada lectura con la clave de su chip, la sube a la red ROInt, aparece en el explorador y gana recompensas de prueba (tROINT) para su propietario.",
            "No hace: almacenar ni validar la blockchain, producir bloques, votar en el consenso, guardar fondos ni necesitar tokens o gas propios.",
            "El servidor de la red ROInt comprueba cada firma y la calidad de los datos, los almacena y los sella en pruebas en Peaq.",
            "Tu billetera es la dueña de tus nodos: los reclama, firma los cambios (nombre, propósito, transferencia) y recibe las recompensas.",
          ],
          callout: "En resumen: un ROInt Node es tu caja de sensores con su propia identidad criptográfica. No es un validador, un minero ni un nodo completo.",
          links: ["Glosario"],
        },
        "beta-status": {
          title: "Qué funciona en la beta pública",
          bullets: [
            "Únete con un ESP32 real + MQ-135 / MQ-3 desde la app de colaboradores: cableado generado, flasheo desde el navegador, verificación de hardware, reclamación con billetera y un nombre y avatar para tu nodo.",
            "Una billetera, muchos nodos, cada uno con sus propios sensores. Los nodos se pueden renombrar, gestionar (Wi-Fi, firmware, ubicación) por USB y transferir a otra billetera con dos firmas.",
            "Subidas firmadas cada 10 segundos, transmitidas en directo al explorador, a las páginas de los nodos y a la app.",
            "Firmware 0.4.2 (actual): un búfer sin conexión que guarda lecturas firmadas unas 12 horas sin Wi-Fi, un punto de acceso de configuración (mantén BOOT) para cambiar el Wi-Fi desde el móvil, sesiones de muestra guiadas y subidas que comprueban el certificado del servidor.",
            "Recompensas de prueba: 0,01 tROINT por subida válida (hasta 50 por nodo al día), niveles, rachas, logros y una clasificación pública. Consulta Recompensas y transacciones para ver todos los cálculos.",
            "IA: detección automática de eventos de olor y un modelo abierto entrenado con las etiquetas de los propietarios.",
            "Pruebas: las subidas se sellan en raíces de Merkle enviadas a Peaq; cada día terminado se publica como un CSV abierto cuyo hash (y dirección IPFS, cuando está fijado) va on-chain.",
            "Identidad: el contrato on-chain NodeRegistry comprueba la propia firma P-256 de cada chip. La verificación opcional con cámara da al nodo la marca azul.",
            "Dos formas de participar: monitorización ambiental (se configura una vez) o recogida de muestras (grabaciones guiadas y firmadas de muestras con nombre, comprobadas en integridad y física), o ambas.",
            "On-chain en Peaq Agung: pruebas de datos, el NodeRegistry y raíces diarias de recompensas tROINT que reclamas desde la app (Rewards).",
          ],
        },
        "what-you-need": {
          title: "Qué necesitas",
          bullets: [
            "Una placa de desarrollo ESP32 clásica o ESP32-S3 y un cable USB de datos (los cables solo de carga no sirven).",
            "Un módulo sensor de gas analógico MQ-135 (o MQ-3).",
            "Una fuente regulada de 5 V para el calentador del sensor y dos resistencias por sensor: 12 kΩ y 20 kΩ.",
            "Chrome o Edge en un ordenador de escritorio (se necesita Web Serial).",
            "Opcional: una billetera EVM como MetaMask, para unirte a la testnet.",
          ],
        },
        path: {
          title: "El camino en 5 pasos",
          steps: [
            {
              title: "Elige tu hardware",
              detail: "Abre la app (Launch app → Add node), elige Classic ESP32 o ESP32-S3 y después MQ-135 y/o MQ-3.",
            },
            {
              title: "Cabléalo",
              detail: "Sigue el diagrama de cableado generado para tus piezas exactas: fuente de 5 V a VCC, masa común y un divisor de 12 kΩ / 20 kΩ desde AOUT al GPIO indicado.",
            },
            {
              title: "Conecta y prueba",
              detail: "Conecta el USB y pulsa Connect. Si la placa tiene otro firmware, instala el firmware de nodo ROInt desde el navegador y observa las lecturas en directo hasta que cada sensor muestre una buena señal.",
            },
            {
              title: "Ponle nombre y reclámalo",
              detail: "Dale al nodo un nombre y un avatar (opcional). Tu placa firma un desafío de un solo uso con su propia clave privada (verificación de hardware) y tu billetera firma para reclamarlo. Recibes un ID de nodo y una tarjeta QR.",
            },
            {
              title: "En marcha",
              detail: "Introduce tu Wi-Fi de 2,4 GHz. Cuando la red recibe la primera subida firmada, una confirmación abre la página de tu nodo. Sube datos cada 10 segundos y aparece en el explorador con su país y ciudad.",
            },
          ],
          links: ["Únete a la red", "Explora los datos en directo"],
        },
        wiring: {
          title: "Cablear el MQ-135",
          image: {
            alt: "Un módulo MQ-135 cableado a un ESP32 DevKit clásico: VCC a una fuente de 5 V aparte, AO a través de un divisor de 12 kΩ / 20 kΩ a GPIO 34 y todas las masas unidas",
            caption: "Un MQ-135 en GPIO 34 de un ESP32 DevKit clásico. Un segundo sensor repite el circuito en GPIO 35. Comprueba las etiquetas de los pines de tu módulo antes de darle corriente.",
          },
          bullets: [
            "VCC del sensor → 5 V regulados externos. Alimenta el ESP32 por USB. No inyectes corriente por el pin 5 V/VIN de la placa.",
            "GND del sensor, negativo de la fuente y GND del ESP32 → unidos. Sin una masa común, las lecturas no significan nada.",
            "AOUT del sensor → 12 kΩ → GPIO 34, y GPIO 34 → 20 kΩ → GND. Con 5 V esto da unos 3,1 V en el pin, dentro del límite del ESP32.",
            "Deja DOUT sin conectar. Para un segundo sensor, repite en GPIO 35 con su propio divisor.",
          ],
          callout: "Si tu módulo ya limita AOUT a 3,3 V, mídelo primero y no añadas un segundo divisor. Una lectura fija en 4095 significa que el pin está en su límite o por encima: desconecta y revisa el divisor.",
        },
        "reading-output": {
          title: "Leer la salida",
          paragraphs: [
            "Por USB, el firmware del nodo imprime una línea JSON por lectura cada 2 segundos (el proceso de alta las muestra en directo; también sirve cualquier monitor serie a 115200 baudios). Por Wi-Fi sube los mismos valores cada 10 segundos, firmados con la clave del nodo.",
            "adc_raw es el valor del ADC de 12 bits (0–4095) y adc_pin_mv es el voltaje en el pin del ESP32. Un valor más alto significa más de los gases a los que reacciona el MQ-135 (vapor de alcohol, amoníaco, humo y similares). Son valores en bruto y sin calibrar, no ppm, ni AQI, ni una alarma de seguridad.",
          ],
        },
        troubleshooting: {
          title: "Si algo no funciona",
          bullets: [
            "La placa no aparece en el selector de puertos: usa un cable de datos e instala el controlador USB-serie del chip de tu placa (CP210x o CH340).",
            "El flasheo falla o se detiene: mantén pulsado el botón BOOT de la placa mientras se conecta y luego suéltalo.",
            "Puerto ocupado: cierra Arduino IDE, PlatformIO o cualquier otro monitor serie que esté usando la placa.",
            "Lecturas cercanas a 0: GPIO equivocado o AOUT sin conectar. Lecturas fijas en 4095: falta el divisor, desconecta de inmediato.",
            "Las lecturas varían en los primeros minutos: es el calentamiento normal. Los sensores MQ necesitan un rodaje largo para dar valores estables.",
          ],
          links: ["Más soluciones de problemas"],
        },
        "network-details": {
          title: "Datos de la red",
          callout: "El sitio solo pide a tu billetera tu dirección pública. Nunca compartas una frase semilla ni una clave privada.",
        },
        "go-further": {
          title: "Ir más allá",
          bullets: [
            "Hardware y firmware: elección de placas, el diseño de nodo con BME688 y cómo funciona el firmware.",
            "Datos y validación: el esquema de datos previsto, los controles de calidad y la procedencia.",
            "Investigación: preguntas abiertas, protocolos de muestreo y cómo se evaluarán los modelos de forma justa.",
            "Contribuir: código, hardware, investigación, documentación y traducción, todo es bienvenido.",
          ],
          links: [
            "Tus nodos, nombres y propiedad",
            "Recompensas y transacciones",
            "Procedencia de los datos y pruebas on-chain",
            "Configuración del hardware",
            "Preguntas de investigación",
            "Cómo contribuir",
          ],
        },
      },
    },
    "hardware": {
      title: "Configuración del hardware",
      description: "Planifica un nodo sensor y revisa las limitaciones eléctricas y de investigación antes de montarlo.",
      sections: {
        "supported-configurations": {
          title: "Prototipo actual",
          image: {
            alt: "Un módulo MQ-135 cableado a un ESP32 DevKit clásico: VCC a una fuente de 5 V aparte, AO a través de un divisor de 12 kΩ / 20 kΩ a GPIO 34 y todas las masas unidas",
            caption: "Un sensor en un ESP32 clásico. El proceso de alta dibuja este esquema para tu placa, tus sensores y tus pines exactos. Comprueba las etiquetas de los pines de tu módulo antes de darle corriente.",
          },
          paragraphs: [
            "El firmware de nodo ROInt (0.4.2) funciona en un ESP32 clásico o un ESP32-S3 con uno o dos sensores analógicos MQ-135 / MQ-3. Informa de los valores ADC en bruto y de los milivoltios en el pin del ADC, firma cada lectura con la propia clave del chip y la sube por Wi-Fi. No da concentraciones de gas calibradas y no es un instrumento de seguridad certificado.",
          ],
        },
        "candidate-parts": {
          title: "Lista de comprobación de conexiones",
          bullets: [
            "En un ESP32 clásico, el diagrama usa GPIO 34 (ADC1) para un sensor y GPIO 35 para un segundo sensor opcional. El navegador permite elegir otros pines ADC1 compatibles.",
            "Usa una fuente regulada de 5 V aparte, dimensionada para el módulo o módulos exactos; alimenta el ESP32 por separado. Une la masa del sensor, el negativo de la fuente y la masa del ESP32.",
            "Para una salida analógica de 5 V, usa un divisor por canal de 12 kΩ en serie / 20 kΩ a GND antes del ADC. Comprueba que el nodo del ADC no supere 3,3 V. Revisa primero el módulo: no dividas dos veces una salida que ya está limitada.",
            "Deja DOUT sin usar. Anota la revisión del módulo sensor y de la placa, y respeta el calentamiento indicado por el fabricante. Los valores ADC en bruto no equivalen a ppm, AQI ni a una evaluación de peligro.",
            "Instalar el firmware borra el programa y los datos que tenga el ESP32. Usa solo una placa que estés dispuesto a reprogramar.",
          ],
          links: ["Abrir el proceso de alta"],
        },
        "module-differences": {
          title: "Por qué importa el módulo exacto",
          paragraphs: [
            "Un sensor y un módulo de conexión no son descripciones intercambiables: los módulos pueden diferir en reguladores, adaptación de niveles, etiquetas de pines y rango de salida analógica. Los módulos de la familia MQ también necesitan alimentar un calentador y pueden dar voltajes que no es seguro conectar directamente a las entradas del ESP32. Confirma las hojas de datos de la placa y del módulo concretos antes de diseñar una conexión.",
          ],
        },
        "electrical-safety": {
          title: "Seguridad eléctrica",
          paragraphs: [
            "Antes de montar, comprueba el voltaje lógico, los requisitos del módulo sensor, la asignación de pines, la corriente del calentador y los niveles de salida con la documentación del fabricante. No conectes la salida de un módulo desconocido directamente a una entrada del ESP32. Anota las revisiones exactas de la placa y del módulo usados en cualquier prueba.",
          ],
          callout: "El BME688 está en la hoja de ruta del hardware; el firmware actual del nodo admite MQ-135 y MQ-3. Confirma el voltaje y las etiquetas de los pines de cualquier módulo antes de darle corriente.",
        },
      },
    },
    "firmware": {
      title: "Firmware y software del nodo",
      description: "El firmware roint-node: clave del dispositivo, protocolo USB y subidas firmadas.",
      sections: {
        overview: {
          title: "Un solo firmware para todos los nodos",
          paragraphs: [
            "El proceso de alta graba roint-node en placas ESP32 clásicas o ESP32-S3 directamente desde el navegador. El mismo firmware maneja uno o dos sensores MQ-135 / MQ-3 en cualquier pin analógico compatible.",
          ],
          bullets: [
            "Identidad del dispositivo: una clave P-256 generada con el generador de números aleatorios del hardware en el primer arranque y guardada en la flash. El ID del nodo son los primeros 8 bytes de SHA-256(clave pública).",
            "Verificación de hardware: firma por USB desafíos de un solo uso del servidor.",
            "Prueba en directo: imprime lecturas en bruto por USB cada 2 segundos.",
            "Subidas firmadas: envía (POST) lecturas cada 10 segundos con una cabecera X-ROInt-Signature (ECDSA en DER sobre el SHA-256 del cuerpo exacto).",
            "Hora real (0.3): ajusta su reloj por NTP y añade measured_at a cada subida, para que las lecturas conserven el momento en que se tomaron.",
            "Búfer sin conexión (0.3): si las subidas no llegan, sigue firmando una lectura cada 30 segundos y la guarda en la flash (unas 12 horas); después envía el atraso empezando por la más antigua. La red acepta lecturas guardadas con hasta 24 horas de retraso.",
            "Punto de acceso de configuración (0.3): mantén BOOT 3 segundos (o arráncalo sin Wi-Fi configurado) y abre una red Wi-Fi llamada ROInt-xxxxxx con una página para elegir una nueva red desde el móvil. Ahí solo se puede cambiar el Wi-Fi; se cierra a los 10 minutos.",
            "Sesiones de muestra (0.4): el nodo recibe una grabación guiada en la respuesta a su subida habitual, graba a 1 Hz y firma la grabación completa.",
            "Corrección de estabilidad (0.4.1): las versiones anteriores podían fallar justo después de una subida (motivo de reinicio panic o watchdog) y reiniciarse cada ~10 segundos. Actualiza por USB; se conserva el ID del nodo.",
            "Seguridad (0.4.2, actual): las subidas a roint.network comprueban el certificado del servidor, así que una red Wi-Fi hostil no puede hacerse pasar por la red, y el punto de acceso de configuración ya no se abre solo al perder el Wi-Fi. Actualiza por USB; se conserva el ID del nodo.",
          ],
        },
        "keep-your-id": {
          title: "Las actualizaciones conservan el ID del nodo",
          paragraphs: [
            "La clave del nodo está en el almacenamiento flash (NVS en 0x9000), que las actualizaciones de firmware no tocan, así que al actualizar se mantienen el mismo nodo, nombre, recompensas e historial. Solo instalarlo en una placa con otro firmware la borra y crea un nodo nuevo.",
            "Cada borrado se pregunta antes. Una placa con otro firmware muestra lo que se va a borrar. Una placa que ya es un ROInt Node ofrece Keep this node (actualizar, se conserva la identidad) o Erase and start as a new node, que destruye su clave y te pide escribir ERASE.",
            "El primer arranque tras una instalación completa prepara el almacenamiento del búfer sin conexión y puede tardar hasta 30 segundos en responder.",
            "Para actualizar o cambiar el Wi-Fi sin volver a darte de alta: App → Add node → \"A node I already have\" y conéctalo por USB. Desde ahí también puedes actualizar la ubicación del nodo tras moverlo.",
          ],
        },
        "usb-protocol": {
          title: "Protocolo USB",
          paragraphs: [
            "Objetos JSON, uno por línea, a 115200 baudios. Comandos que envía el navegador:",
          ],
        },
        build: {
          title: "Compílalo tú mismo",
          callout: "La primera instalación borra la placa; las actualizaciones conservan el ID del nodo. Los datos del Wi-Fi se quedan en la placa y nunca se envían a ROInt. La compilación para ESP32 clásico usa la tabla de particiones huge_app (3 MB de aplicación y 896 KB para el búfer sin conexión).",
        },
      },
    },
  },
  dev: {
    "quickstart": {
      title: "Inicio rápido",
      description: "Haz tu primera petición a la ROInt Open API en menos de un minuto. Sin clave y sin registro.",
      body: `La ROInt Open API sirve todo lo que produce la red: los ROInt Nodes y sus lecturas de sensor en bruto, las subidas firmadas con pruebas de Merkle en Peaq, los conjuntos de datos abiertos diarios, las recompensas y los módulos de IA. Es gratuita, abierta y admite CORS, así que puedes llamarla desde un servidor, un notebook o un navegador.

La URL base es \`https://roint.network/v1\`.

## 1. Llama a la API {#1-call-the-api}

No hace falta clave. Pide un resumen de la red:

\`\`\`bash curl
curl https://roint.network/v1/network
\`\`\`

\`\`\`js JavaScript
const response = await fetch("https://roint.network/v1/network");
const { data } = await response.json();
console.log(data);
\`\`\`

\`\`\`python Python
import requests

data = requests.get("https://roint.network/v1/network").json()["data"]
print(data)
\`\`\`

Cada respuesta es JSON con el resultado en \`data\`. Las listas tienen además un objeto \`page\`; los errores tienen en su lugar un objeto \`error\`. Consulta [Respuestas y errores](/developers/responses).

## 2. Lista nodos y lee sus datos {#2-list-nodes-and-read-their-data}

Lista los nodos conectados ahora mismo y después pide a uno sus lecturas de las últimas 24 horas:

\`\`\`bash curl
curl "https://roint.network/v1/nodes?online=true&limit=5"
curl "https://roint.network/v1/nodes/302babc01a8f7d64/readings?sensor=MQ-135"
\`\`\`

\`\`\`js JavaScript
const BASE = "https://roint.network/v1";
const { data: nodes } = await (await fetch(\`\${BASE}/nodes?online=true&limit=5\`)).json();
const { data: readings } = await (await fetch(\`\${BASE}/nodes/\${nodes[0].id}/readings?sensor=MQ-135\`)).json();
console.log(nodes[0].name, readings.at(-1));
\`\`\`

\`\`\`python Python
from roint import Client   # pip install roint

roint = Client()
node = next(roint.nodes(online=True))
for reading in roint.readings(node["id"], sensor="MQ-135"):
    print(reading["ts"], reading["raw"])
\`\`\`

Las lecturas son valores **en bruto y sin calibrar** de sensores de gas MQ: úsalas para comparar cambios a lo largo del tiempo y entre lugares, no como concentraciones.

## 3. Consigue una clave gratuita {#3-get-a-free-key}

Sin clave tienes 30 peticiones por minuto. Para 300 por minuto, inicia sesión con tu billetera en [Claves de API](/app/api) (una firma, sin correo) y envía la clave en la cabecera \`X-API-Key\`:

\`\`\`bash
curl -H "X-API-Key: roint_..." https://roint.network/v1/nodes
\`\`\`

Consulta [Claves de API](/developers/authentication) y [Límites de uso](/developers/rate-limits).

## 4. Verifica, no confíes {#4-verify-don-t-trust}

Lo que hace distinto a ROInt: no tienes que confiar en nuestro servidor. Cada subida llega con una prueba de Merkle hasta una raíz escrita en la blockchain Peaq, y cada conjunto de datos diario tiene su hash on-chain. [Verifica tú mismo una lectura](/developers/guides/verify-reading) muestra toda la comprobación en unas 20 líneas.

## Siguientes pasos {#next-steps}

- [Conceptos básicos](/developers/nodes-and-readings): cómo encajan nodos, subidas, pruebas y conjuntos de datos.
- [Referencia de la API](/developers/reference): todos los endpoints, con peticiones en directo desde tu navegador.
- [SDK de Python](/developers/sdk-python) y [SDK de TypeScript](/developers/sdk-typescript).`,
    },
    "authentication": {
      title: "Claves de API",
      description: "La API funciona sin clave. Una clave gratuita, creada al iniciar sesión con tu billetera, aumenta tus límites.",
      body: `Todos los endpoints son públicos. Una clave solo te identifica, así que obtienes límites más altos que quienes llaman de forma anónima y comparten una IP.

| Nivel | Cómo conseguirlo | Por minuto | Por día UTC |
|---|---|---|---|
| Anónimo | Nada que hacer | 30 | 1.000 por IP |
| Gratuito | Inicia sesión con tu billetera en [Claves de API](/app/api) | 300 | 50.000 |
| Investigación | Pídelo en GitHub con una breve descripción del proyecto | 1.200 | 500.000 |

## Crea una clave {#create-a-key}

1. Abre [roint.network/app/api](/app/api).
2. Inicia sesión con tu billetera (Sign-In with Ethereum: una firma, sin transacción, sin correo).
3. Crea una clave y cópiala. Las claves empiezan por \`roint_\` y se muestran una sola vez.

Puedes tener varias claves, ponerles nombre y revocar cualquiera de ellas en la misma página.

## Envía la clave {#send-the-key}

Usa cualquiera de estas cabeceras:

\`\`\`bash curl
curl -H "X-API-Key: roint_..." https://roint.network/v1/network
# or
curl -H "Authorization: Bearer roint_..." https://roint.network/v1/network
\`\`\`

\`\`\`js JavaScript
const response = await fetch("https://roint.network/v1/network", {
  headers: { "X-API-Key": process.env.ROINT_API_KEY },
});
\`\`\`

\`\`\`python Python
from roint import Client

roint = Client(api_key=os.environ["ROINT_API_KEY"])
\`\`\`

Cada respuesta indica en \`X-ROInt-Tier\` qué nivel se aplicó.

> **Nota:** Una clave desconocida o revocada recibe \`401 unauthorized\`; la petición no pasa en silencio a anónima. Quita la cabecera si querías llamar sin clave.

## Mantén las claves en privado {#keep-keys-private}

Las claves están ligadas a la cuota de tu billetera. Guárdalas en un servidor o en variables de entorno, no en código de front-end ni en repositorios públicos. Si se filtra una, revócala en [Claves de API](/app/api) y crea otra.`,
    },
    "rate-limits": {
      title: "Límites de uso",
      description: "Límites por minuto y diarios según el nivel, las cabeceras que los informan y cómo esperar antes de reintentar.",
      body: `Los límites se cuentan por clave, o por IP en las llamadas anónimas, en una ventana de un minuto y por día UTC.

| Nivel | Por minuto | Por día UTC |
|---|---|---|
| Anónimo | 30 | 1.000 |
| Clave gratuita | 300 | 50.000 |
| Clave de investigación | 1.200 | 500.000 |

## Cabeceras {#headers}

Cada respuesta, incluidos los errores, indica dónde estás:

| Cabecera | Significado |
|---|---|
| \`X-RateLimit-Limit\` | Peticiones permitidas en el minuto actual |
| \`X-RateLimit-Remaining\` | Peticiones que quedan en el minuto actual |
| \`X-RateLimit-Reset\` | Segundos hasta que se reinicia el minuto |
| \`X-ROInt-Tier\` | \`anonymous\`, \`free\` o \`research\` |

## Cuando llegas al límite {#when-you-hit-the-limit}

Recibes \`429 rate_limited\` con una cabecera \`Retry-After\` en segundos. Espera ese tiempo y vuelve a intentarlo:

\`\`\`js JavaScript
async function get(url, key) {
  for (;;) {
    const response = await fetch(url, { headers: key ? { "X-API-Key": key } : {} });
    if (response.status !== 429) return response.json();
    await new Promise((resolve) => setTimeout(resolve, Number(response.headers.get("Retry-After")) * 1000));
  }
}
\`\`\`

\`\`\`python Python
import time, requests

def get(url, key=None):
    while True:
        response = requests.get(url, headers={"X-API-Key": key} if key else {})
        if response.status_code != 429:
            return response.json()
        time.sleep(int(response.headers["Retry-After"]))
\`\`\`

El SDK de Python lo hace por ti.

> **Consejo:** Para el historial completo, descarga un [conjunto de datos diario](/developers/datasets) (un archivo por día) en lugar de paginar por las lecturas. Cuesta una sola petición.`,
    },
    "responses": {
      title: "Respuestas y errores",
      description: "El formato de respuesta, la paginación, los códigos de error y las convenciones que siguen todos los endpoints.",
      body: `## El formato {#the-envelope}

Cada respuesta es JSON con una de estas tres formas:

\`\`\`json One object
{ "data": { "id": "302babc01a8f7d64", "name": "mq3-raksi-hound" } }
\`\`\`

\`\`\`json A list
{ "data": [ { "id": "302babc01a8f7d64" } ], "page": { "number": 1, "size": 25, "total": 2, "pages": 1 } }
\`\`\`

\`\`\`json An error
{ "error": { "code": "not_found", "message": "No node with that ID." } }
\`\`\`

## Paginación {#pagination}

Las listas aceptan \`page\` (desde 1) y \`limit\` (25 por defecto, hasta 100; lecturas hasta 1.000). El objeto \`page\` indica dónde estás:

| Campo | Significado |
|---|---|
| \`number\` | Esta página |
| \`size\` | Elementos por página |
| \`total\` | Elementos en toda la lista |
| \`pages\` | Número de páginas |

Sigue pidiendo \`page + 1\` hasta que \`number\` sea igual a \`pages\`. Los SDK recorren las páginas por ti.

## Errores {#errors}

| Estado | \`code\` | Cuándo |
|---|---|---|
| 400 | \`bad_request\` | Falta un parámetro o no es válido; \`message\` dice cuál |
| 401 | \`unauthorized\` | La clave de API es desconocida o está revocada |
| 404 | \`not_found\` | No existe ese nodo, subida, día o módulo |
| 429 | \`rate_limited\` | Has superado tu límite; consulta \`Retry-After\` |
| 503 | \`unavailable\` | Una dependencia (base de datos o cadena) no responde por un momento; reintenta |

## Convenciones {#conventions}

- **Las horas** están en ISO-8601 y UTC (\`2026-10-31T17:37:00.000Z\`). Los días son días UTC (\`2026-10-31\`).
- **Los ID de nodo** tienen 16 caracteres hexadecimales, derivados de la clave pública del nodo.
- **Los hashes** son SHA-256 en hexadecimal en minúsculas sin \`0x\`; los hashes de transacción y las direcciones usan \`0x\`.
- **Las cantidades de tokens** son cadenas decimales en la unidad base de 18 decimales, con una cadena \`tROINT\` legible al lado.
- **Datos simulados**: todo lo que produce el simulador de nodos abierto lleva \`simulated: true\`. Pasa \`origin=real\` para excluirlo.
- **CORS** está abierto, así que las aplicaciones del navegador pueden llamar a la API directamente.

La API sigue el versionado semántico; esta documentación corresponde a la [especificación OpenAPI 3.1](/v1/openapi.json).`,
    },
    "limits": {
      title: "Gestiona claves y límites de uso",
      description: "Regula el ritmo de tus peticiones con las cabeceras de límite y reintenta correctamente ante un 429.",
      body: `Sin clave: 30 peticiones por minuto y 1.000 al día por IP. Con una clave gratuita (inicia sesión con tu billetera en [Claves de API](/app/api)): 300 por minuto y 50.000 al día. Lee las cabeceras para regular tu ritmo; ante un \`429\`, espera los segundos que indique \`Retry-After\`.

\`\`\`js JavaScript
async function get(url, key) {
  for (;;) {
    const response = await fetch(url, { headers: key ? { "X-API-Key": key } : {} });
    if (response.status !== 429) return response.json();
    await new Promise((resolve) => setTimeout(resolve, Number(response.headers.get("Retry-After")) * 1000));
  }
}
// X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset (s), X-ROInt-Tier on every response.
\`\`\`

\`\`\`python Python
from roint import Client

roint = Client(api_key="roint_...")   # retries 429 after Retry-After automatically
list(roint.nodes())
print(roint.rate_limit)               # the last X-RateLimit-* values
\`\`\`

Más en [Límites de uso](/developers/rate-limits).`,
    },
    "verify-dataset": {
      title: "Comprueba un conjunto de datos diario",
      description: "Descarga el conjunto de datos abierto de un día y compruébalo byte a byte con el hash registrado en Peaq.",
      body: `Al terminar cada día UTC, todas sus lecturas se convierten en un único CSV. Su SHA-256 se registra en la cadena, así que el archivo que descargas puede comprobarse byte a byte.

\`\`\`bash Shell
curl -s https://roint.network/v1/datasets | jq '.data[0] | {day, sha256, tx: .commitment.txHash}'
curl -s -o day.csv https://roint.network/v1/datasets/2026-10-31
shasum -a 256 day.csv     # must equal sha256 above

# The commitment transaction's data is ROINT-DATASET:v1:<day>:<sha256>
# (v2 adds :<ipfs cid> when the file is pinned).
\`\`\`

\`\`\`python Python
from roint import Client

# Raises if the file's SHA-256 differs from the published (on-chain) hash.
Client().download_dataset("2026-10-31", path="day.csv")
\`\`\`

## Parquet {#parquet}

La versión Parquet (\`?format=parquet\`) tiene las mismas filas, con tipos. No es el archivo registrado, pero la respuesta lleva los dos hashes: \`X-ROInt-SHA256\` (el archivo Parquet) y \`X-ROInt-CSV-SHA256\` (el CSV registrado). Consulta [Conjuntos de datos](/developers/datasets).`,
    },
    "reward-root": {
      title: "Reconstruye una raíz de recompensas",
      description: "Reconstruye una raíz diaria de recompensas tROINT a partir de su lista pública y compárala con el contrato en Peaq.",
      body: `Una vez al día, el total de tROINT ganado por cada billetera se convierte en una raíz de Merkle en el RewardDistributor. La lista completa es pública: reconstruye el árbol y compáralo con la cadena. Consulta [Recompensas](/developers/rewards).

\`\`\`ts TypeScript
import { buildRewardTree, createAgungPublicClient, AGUNG_CONTRACTS, REWARD_DISTRIBUTOR_ABI } from "@roint/sdk";

const { data: epoch } = await (await fetch("https://roint.network/v1/rewards/epochs/1")).json();
const tree = buildRewardTree(epoch.entries.map((e) => ({ account: e.account, cumulative: BigInt(e.cumulative) })));
console.log("list builds the published root:", tree.root === epoch.root);

const chain = createAgungPublicClient();
const active = await chain.readContract({ address: AGUNG_CONTRACTS.rewardDistributor, abi: REWARD_DISTRIBUTOR_ABI, functionName: "activeEpoch" });
console.log("and it's the root on-chain:", active.root === epoch.root);
\`\`\`

\`\`\`python Python
from roint import Client
from roint.rewards import build_reward_tree   # pip install "roint[rewards]"

epoch = Client().reward_epoch(1)
assert build_reward_tree(epoch["entries"]).root == epoch["root"]
\`\`\``,
    },
    "readings-python": {
      title: "Analiza lecturas en Python",
      description: "Carga las lecturas de un nodo en pandas y remuestréalas, con la paginación y los límites de uso resueltos.",
      body: `Con el SDK es una sola línea:

\`\`\`python
from roint import Client
from roint.frames import readings_frame   # pip install "roint[pandas]"

mq3 = readings_frame(Client(), "302babc01a8f7d64", sensor="MQ-3").raw.resample("15min").mean()
\`\`\`

## Sin el SDK {#without-the-sdk}

Recorre las lecturas por páginas (hasta 1.000 por página, en ventanas de hasta 7 días) y espera con educación cuando llegues al límite de uso:

\`\`\`python
import time, requests, pandas as pd

BASE = "https://roint.network/v1"
HEADERS = {"X-API-Key": "YOUR_API_KEY"}   # optional
rows, page = [], 1
while True:
    r = requests.get(f"{BASE}/nodes/302babc01a8f7d64/readings",
                     params={"sensor": "MQ-3", "page": page, "limit": 1000}, headers=HEADERS)
    if r.status_code == 429:
        time.sleep(int(r.headers["Retry-After"])); continue
    body = r.json()
    rows += body["data"]
    if page >= body["page"]["pages"]: break
    page += 1

df = pd.DataFrame(rows).assign(ts=lambda d: pd.to_datetime(d["ts"])).set_index("ts")
print(df["raw"].resample("15min").mean().tail())
\`\`\`

## Un día entero de una vez {#a-whole-day-at-once}

Para días completos, un conjunto de datos es más rápido y cuesta una sola petición:

\`\`\`python
from roint.frames import dataset_frame

day = dataset_frame(Client(), "2026-10-31")
real = day[~day.simulated & (day.quality == "ok")]
\`\`\``,
    },
    "real-vs-simulated": {
      title: "Datos reales y simulados",
      description: "Distingue las placas físicas del simulador de nodos abierto y filtra en un sentido u otro.",
      body: `Además de las placas físicas, ROInt tiene un simulador de nodos abierto, para desarrollar y probar herramientas y modelos antes de que la red física sea grande. Los nodos simulados usan las mismas API y la misma cadena. Todo lo que producen lleva \`simulated: true\` en nodos, subidas, sesiones y filas de conjuntos de datos, y nunca reciben recompensas reclamables.

Filtra con \`origin\`:

\`\`\`bash Shell
curl "https://roint.network/v1/nodes?origin=real"         # physical boards only
curl "https://roint.network/v1/uploads?origin=simulated"  # only the simulator
curl "https://roint.network/v1/sessions?origin=real&status=calibrated"
\`\`\`

\`\`\`python Python
from roint import Client

for node in Client().nodes(origin="real"):
    print(node["name"])
\`\`\`

> **Consejo:** Si tus resultados deben venir solo de hardware físico, pasa siempre \`origin=real\`, aunque ahora mismo la red no tenga nodos simulados.`,
    },
  },
};

export default t;
