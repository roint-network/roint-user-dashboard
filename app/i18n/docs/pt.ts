// Docs in Portuguese (Brazil). Text only, laid over the English pages (see ./types.ts and TRANSLATING.md):
// code, links and anchors stay as in English; tests/docs-i18n.test.ts checks that they line up.

import type { DocsTranslation } from "./types";

const t: DocsTranslation = {
  docs: {
    "quickstart": {
      title: "Comece com o ROInt",
      description: "Tudo em um só lugar: o que é o ROInt, o que funciona nesta beta pública e como ir de um ESP32 e um MQ-135 a leituras de sensor ao vivo no seu navegador.",
      sections: {
        "what-is-roint": {
          title: "O que é o ROInt",
          paragraphs: [
            "O ROInt (Real-time Olfactory Intelligence Network) é um projeto de código aberto que constrói uma rede mundial de narizes eletrônicos de baixo custo. Três camadas trabalham juntas: os ROInt Nodes (um ESP32 com sensores de gás) coletam leituras, a blockchain Peaq dá a cada nó uma identidade verificável e registra as recompensas, e a pesquisa aberta em IA transforma os dados revisados em modelos que reconhecem cheiros.",
            "A pergunta de pesquisa por trás disso: uma rede de sensores baratos e diferentes consegue reconhecer odores de forma confiável entre dispositivos, lugares e ao longo do tempo?",
          ],
        },
        "what-is-a-node": {
          title: "O que é um ROInt Node",
          paragraphs: [
            "Um ROInt Node é um dispositivo sensor físico: um ESP32 com seus sensores (hoje MQ-135 e MQ-3, depois ruído e outros módulos), instalado em algum lugar para medir o ambiente ou gravar amostras. Na primeira inicialização, o chip cria uma chave privada que nunca sai dele; o ID do nó vem dessa chave, então a mesma placa é sempre o mesmo nó. Cada leitura enviada é assinada com essa chave e pertence à carteira que reivindicou o nó.",
            "Em blockchain, \"nó\" costuma significar um computador que roda a rede. Um ROInt Node não faz isso. Ele é um nó de dados no sentido DePIN: contribui com medições do mundo real, e a blockchain Peaq (mantida pelos validadores da Peaq) guarda as provas desses dados e a identidade on-chain do nó.",
          ],
          bullets: [
            "O que ele faz: mede o ar (e depois o ruído), assina cada leitura com a chave do chip, envia para a rede ROInt, aparece no explorador e ganha recompensas de teste (tROINT) para o dono.",
            "O que ele não faz: armazenar ou validar a blockchain, produzir blocos, votar no consenso, guardar fundos nem precisar de tokens ou gas próprios.",
            "O servidor da rede ROInt verifica cada assinatura e a qualidade dos dados, armazena tudo e sela em provas na Peaq.",
            "Sua carteira é dona dos seus nós: ela os reivindica, assina as mudanças (nome, finalidade, transferência) e recebe as recompensas.",
          ],
          callout: "Resumindo: um ROInt Node é a sua caixa de sensores com identidade criptográfica própria. Não é um validador, um minerador nem um nó completo.",
          links: ["Glossário"],
        },
        "beta-status": {
          title: "O que funciona na beta pública",
          bullets: [
            "Entre com um ESP32 real + MQ-135 / MQ-3 pelo app de colaboradores: ligação gerada, gravação pelo navegador, verificação de hardware, reivindicação pela carteira e um nome e avatar para o seu nó.",
            "Uma carteira, vários nós, cada um com seus sensores. Os nós podem ser renomeados, gerenciados (Wi-Fi, firmware, localização) por USB e transferidos para outra carteira com duas assinaturas.",
            "Envios assinados a cada 10 segundos, transmitidos ao vivo para o explorador, as páginas dos nós e o app.",
            "Firmware 0.4.2 (atual): um buffer offline que guarda leituras assinadas por cerca de 12 horas sem Wi-Fi, um ponto de acesso de configuração (segure BOOT) para trocar o Wi-Fi pelo celular, sessões de amostra guiadas e envios que verificam o certificado do servidor.",
            "Recompensas de teste: 0,01 tROINT por envio válido (até 50 por nó por dia), níveis, sequências, conquistas e um ranking público. Veja Recompensas e transações para todos os cálculos.",
            "IA: detecção automática de eventos de cheiro e um modelo aberto treinado com os rótulos dos donos.",
            "Provas: os envios são selados em raízes de Merkle enviadas à Peaq; cada dia concluído é publicado como um CSV aberto cujo hash (e endereço IPFS, quando fixado) vai on-chain.",
            "Identidade: o contrato on-chain NodeRegistry verifica a assinatura P-256 própria de cada chip. A verificação opcional por câmera dá ao nó o selo azul.",
            "Duas formas de participar: monitoramento ambiental (configurado uma vez) ou coleta de amostras (gravações guiadas e assinadas de amostras nomeadas, verificadas quanto à integridade e à física), ou as duas.",
            "On-chain na Peaq Agung: provas de dados, o NodeRegistry e raízes diárias de recompensas tROINT que você resgata pelo app (Rewards).",
          ],
        },
        "what-you-need": {
          title: "Do que você precisa",
          bullets: [
            "Uma placa de desenvolvimento ESP32 clássica ou ESP32-S3 e um cabo USB de dados (cabos só de carga não funcionam).",
            "Um módulo sensor de gás analógico MQ-135 (ou MQ-3).",
            "Uma fonte regulada de 5 V para o aquecedor do sensor e dois resistores por sensor: 12 kΩ e 20 kΩ.",
            "Chrome ou Edge em um computador (é preciso Web Serial).",
            "Opcional: uma carteira EVM como a MetaMask, para entrar na testnet.",
          ],
        },
        path: {
          title: "O caminho em 5 passos",
          steps: [
            {
              title: "Escolha seu hardware",
              detail: "Abra o app (Launch app → Add node), escolha Classic ESP32 ou ESP32-S3 e depois MQ-135 e/ou MQ-3.",
            },
            {
              title: "Faça a ligação",
              detail: "Siga o diagrama de ligação gerado para as suas peças: fonte de 5 V no VCC, terra comum e um divisor de 12 kΩ / 20 kΩ do AOUT para o GPIO indicado.",
            },
            {
              title: "Conecte e teste",
              detail: "Ligue o USB e clique em Connect. Se a placa tiver outro firmware, instale o firmware de nó ROInt pelo navegador e acompanhe as leituras ao vivo até cada sensor mostrar um bom sinal.",
            },
            {
              title: "Dê um nome e reivindique",
              detail: "Dê ao nó um nome e um avatar (opcional). Sua placa assina um desafio de uso único com a própria chave privada (verificação de hardware) e sua carteira assina para reivindicá-lo. Você recebe um ID de nó e um cartão QR.",
            },
            {
              title: "No ar",
              detail: "Informe o seu Wi-Fi de 2,4 GHz. Quando a rede recebe o primeiro envio assinado, uma confirmação abre a página do seu nó. Ele envia dados a cada 10 segundos e aparece no explorador com seu país e cidade.",
            },
          ],
          links: ["Entre na rede", "Explore os dados ao vivo"],
        },
        wiring: {
          title: "Ligando o MQ-135",
          image: {
            alt: "Um módulo MQ-135 ligado a um ESP32 DevKit clássico: VCC em uma fonte de 5 V separada, AO por um divisor de 12 kΩ / 20 kΩ até o GPIO 34 e todos os terras unidos",
            caption: "Um MQ-135 no GPIO 34 de um ESP32 DevKit clássico. Um segundo sensor repete o circuito no GPIO 35. Confira os rótulos dos pinos do seu módulo antes de ligar.",
          },
          bullets: [
            "VCC do sensor → 5 V regulados externos. Alimente o ESP32 pelo USB. Não injete energia pelo pino 5 V/VIN da placa.",
            "GND do sensor, negativo da fonte e GND do ESP32 → unidos. Sem um terra comum, as leituras não têm sentido.",
            "AOUT do sensor → 12 kΩ → GPIO 34, e GPIO 34 → 20 kΩ → GND. Com 5 V isso dá cerca de 3,1 V no pino, dentro do limite do ESP32.",
            "Deixe o DOUT desconectado. Para um segundo sensor, repita no GPIO 35 com o próprio divisor.",
          ],
          callout: "Se o seu módulo já limita o AOUT a 3,3 V, meça antes e não adicione um segundo divisor. Uma leitura travada em 4095 significa que o pino está no limite ou acima: desligue e confira o divisor.",
        },
        "reading-output": {
          title: "Lendo a saída",
          paragraphs: [
            "Pelo USB, o firmware do nó imprime uma linha JSON por leitura a cada 2 segundos (o fluxo de cadastro mostra ao vivo; qualquer monitor serial a 115200 baud também serve). Pelo Wi-Fi, ele envia os mesmos valores a cada 10 segundos, assinados com a chave do nó.",
            "adc_raw é o valor do ADC de 12 bits (0–4095) e adc_pin_mv é a tensão no pino do ESP32. Valor mais alto significa mais dos gases aos quais o MQ-135 reage (vapor de álcool, amônia, fumaça e similares). São valores brutos e não calibrados, não ppm, nem IQA, nem um alarme de segurança.",
          ],
        },
        troubleshooting: {
          title: "Se algo não funcionar",
          bullets: [
            "A placa não aparece na lista de portas: use um cabo de dados e instale o driver USB-serial do chip da sua placa (CP210x ou CH340).",
            "A gravação falha ou trava: segure o botão BOOT da placa enquanto ela conecta e depois solte.",
            "Porta ocupada: feche o Arduino IDE, o PlatformIO ou qualquer outro monitor serial usando a placa.",
            "Leituras perto de 0: GPIO errado ou AOUT desconectado. Leituras travadas em 4095: falta o divisor, desligue imediatamente.",
            "As leituras variam nos primeiros minutos: é o aquecimento normal. Sensores MQ precisam de um longo período de amaciamento para ficarem estáveis.",
          ],
          links: ["Mais soluções de problemas"],
        },
        "network-details": {
          title: "Dados da rede",
          callout: "O site só pede à sua carteira o seu endereço público. Nunca compartilhe uma frase-semente ou uma chave privada.",
        },
        "go-further": {
          title: "Vá além",
          bullets: [
            "Hardware e firmware: escolha de placas, o projeto de nó com BME688 e como o firmware funciona.",
            "Dados e validação: o esquema de dados planejado, as verificações de qualidade e a procedência.",
            "Pesquisa: perguntas em aberto, protocolos de amostragem e como os modelos serão avaliados de forma justa.",
            "Contribuir: código, hardware, pesquisa, documentação e tradução são todos bem-vindos.",
          ],
          links: [
            "Seus nós, nomes e propriedade",
            "Recompensas e transações",
            "Procedência dos dados e provas on-chain",
            "Montagem do hardware",
            "Perguntas de pesquisa",
            "Como contribuir",
          ],
        },
      },
    },
  },
  dev: {
    "quickstart": {
      title: "Início rápido",
      description: "Faça sua primeira requisição à ROInt Open API em menos de um minuto. Sem chave e sem cadastro.",
      body: `A ROInt Open API serve tudo o que a rede produz: os ROInt Nodes e suas leituras brutas de sensor, envios assinados com provas de Merkle na Peaq, conjuntos de dados abertos diários, recompensas e módulos de IA. Ela é gratuita, aberta e aceita CORS, então você pode chamá-la de um servidor, de um notebook ou do navegador.

A URL base é \`https://roint.network/v1\`.

## 1. Chame a API {#1-call-the-api}

Não precisa de chave. Peça um resumo da rede:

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

Toda resposta é JSON com o resultado em \`data\`. Listas também têm um objeto \`page\`; erros têm um objeto \`error\` no lugar. Veja [Respostas e erros](/developers/responses).

## 2. Liste nós e leia seus dados {#2-list-nodes-and-read-their-data}

Liste os nós online agora e depois peça a um deles as leituras das últimas 24 horas:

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

As leituras são valores **brutos e não calibrados** de sensores de gás MQ: use-as para comparar mudanças ao longo do tempo e entre lugares, não como concentrações.

## 3. Pegue uma chave gratuita {#3-get-a-free-key}

Sem chave você tem 30 requisições por minuto. Para 300 por minuto, entre com sua carteira em [Chaves de API](/app/api) (uma assinatura, sem e-mail) e envie a chave no cabeçalho \`X-API-Key\`:

\`\`\`bash
curl -H "X-API-Key: roint_..." https://roint.network/v1/nodes
\`\`\`

Veja [Chaves de API](/developers/authentication) e [Limites de uso](/developers/rate-limits).

## 4. Verifique, não confie {#4-verify-don-t-trust}

O que torna o ROInt diferente: você não precisa confiar no nosso servidor. Cada envio vem com uma prova de Merkle até uma raiz gravada na blockchain Peaq, e cada conjunto de dados diário tem seu hash on-chain. [Verifique uma leitura você mesmo](/developers/guides/verify-reading) mostra toda a checagem em cerca de 20 linhas.

## Próximos passos {#next-steps}

- [Conceitos principais](/developers/nodes-and-readings): como nós, envios, provas e conjuntos de dados se encaixam.
- [Referência da API](/developers/reference): todos os endpoints, com requisições ao vivo pelo navegador.
- [SDK Python](/developers/sdk-python) e [SDK TypeScript](/developers/sdk-typescript).`,
    },
  },
};

export default t;
