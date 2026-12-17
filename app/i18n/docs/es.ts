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
  },
};

export default t;
