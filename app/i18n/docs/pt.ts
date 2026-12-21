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
    "hardware": {
      title: "Montagem do hardware",
      description: "Planeje um nó sensor e revise as limitações elétricas e de pesquisa antes de montar.",
      sections: {
        "supported-configurations": {
          title: "Protótipo atual",
          image: {
            alt: "Um módulo MQ-135 ligado a um ESP32 DevKit clássico: VCC em uma fonte de 5 V separada, AO por um divisor de 12 kΩ / 20 kΩ até o GPIO 34 e todos os terras unidos",
            caption: "Um sensor em um ESP32 clássico. O fluxo de cadastro desenha este esquema para a sua placa, seus sensores e seus pinos exatos. Confira os rótulos dos pinos do seu módulo antes de ligar.",
          },
          paragraphs: [
            "O firmware de nó ROInt (0.4.2) roda em um ESP32 clássico ou ESP32-S3 com um ou dois sensores analógicos MQ-135 / MQ-3. Ele informa os valores brutos do ADC e os milivolts no pino do ADC, assina cada leitura com a chave do próprio chip e envia pelo Wi-Fi. Não fornece concentrações de gás calibradas e não é um instrumento de segurança certificado.",
          ],
        },
        "candidate-parts": {
          title: "Lista de verificação das ligações",
          bullets: [
            "Em um ESP32 clássico, o diagrama usa o GPIO 34 (ADC1) para um sensor e o GPIO 35 para um segundo sensor opcional. O navegador permite escolher outros pinos ADC1 compatíveis.",
            "Use uma fonte regulada de 5 V separada, dimensionada para o(s) módulo(s) exato(s); alimente o ESP32 à parte. Una o terra do sensor, o negativo da fonte e o terra do ESP32.",
            "Para uma saída analógica de 5 V, use por canal um divisor de 12 kΩ em série / 20 kΩ para o GND antes do ADC. Confira se o ponto do ADC fica ≤ 3,3 V. Verifique o módulo antes: não divida duas vezes uma saída que já é limitada.",
            "Deixe o DOUT sem uso. Anote a revisão do módulo sensor e da placa e respeite o aquecimento indicado pelo fabricante. Valores brutos do ADC não equivalem a ppm, IQA ou avaliação de perigo.",
            "Instalar o firmware apaga o programa e os dados atuais do ESP32. Use só uma placa que você aceite regravar.",
          ],
          links: ["Abrir o fluxo de cadastro"],
        },
        "module-differences": {
          title: "Por que o módulo exato importa",
          paragraphs: [
            "Um sensor e um módulo breakout não são descrições intercambiáveis: os módulos podem ter reguladores, conversão de nível, rótulos de pinos e faixa de saída analógica diferentes. Módulos da família MQ também precisam de energia para o aquecedor e podem ter tensões que não são seguras para ligar direto às entradas do ESP32. Confira as folhas de dados da placa e do módulo específicos antes de projetar a ligação.",
          ],
        },
        "electrical-safety": {
          title: "Segurança elétrica",
          paragraphs: [
            "Antes de montar, confira a tensão lógica, os requisitos do módulo sensor, o mapa de pinos, a corrente do aquecedor e os níveis de saída na documentação do fabricante. Não ligue a saída de um módulo desconhecido direto em uma entrada do ESP32. Anote as revisões exatas da placa e do módulo usados em qualquer teste.",
          ],
          callout: "O BME688 está no roteiro de hardware; o firmware atual do nó suporta MQ-135 e MQ-3. Confira a tensão e os rótulos dos pinos de qualquer módulo antes de ligá-lo.",
        },
      },
    },
    "firmware": {
      title: "Firmware e software do nó",
      description: "O firmware roint-node: chave do dispositivo, protocolo USB e envios assinados.",
      sections: {
        overview: {
          title: "Um firmware para todos os nós",
          paragraphs: [
            "O fluxo de cadastro grava o roint-node em placas ESP32 clássicas ou ESP32-S3 direto pelo navegador. O mesmo firmware trata um ou dois sensores MQ-135 / MQ-3 em qualquer pino analógico compatível.",
          ],
          bullets: [
            "Identidade do dispositivo: uma chave P-256 gerada com o gerador aleatório do hardware na primeira inicialização e guardada na flash. O ID do nó são os primeiros 8 bytes de SHA-256(chave pública).",
            "Verificação de hardware: assina pelo USB desafios de uso único enviados pelo servidor.",
            "Teste ao vivo: imprime leituras brutas pelo USB a cada 2 segundos.",
            "Envios assinados: faz POST das leituras a cada 10 segundos com um cabeçalho X-ROInt-Signature (ECDSA em DER sobre o SHA-256 do corpo exato).",
            "Hora real (0.3): acerta o relógio por NTP e adiciona measured_at a cada envio, para que as leituras guardem o momento em que foram feitas.",
            "Buffer offline (0.3): quando os envios não passam, continua assinando uma leitura a cada 30 segundos e guarda na flash (cerca de 12 horas); depois envia o acumulado começando pela mais antiga. A rede aceita leituras do buffer com até 24 horas de atraso.",
            "Ponto de acesso de configuração (0.3): segure BOOT por 3 segundos (ou ligue sem Wi-Fi configurado) e ele abre uma rede Wi-Fi chamada ROInt-xxxxxx com uma página para escolher uma nova rede pelo celular. Ali só dá para trocar o Wi-Fi; ele fecha após 10 minutos.",
            "Sessões de amostra (0.4): o nó recebe uma gravação guiada na resposta ao seu envio normal, grava a 1 Hz e assina a gravação inteira.",
            "Correção de estabilidade (0.4.1): versões anteriores podiam travar logo depois de um envio (motivo de reinício panic ou watchdog) e reiniciar a cada ~10 segundos. Atualize pelo USB; o ID do nó é mantido.",
            "Segurança (0.4.2, atual): os envios para roint.network verificam o certificado do servidor, então um Wi-Fi malicioso não consegue se passar pela rede, e o ponto de acesso de configuração não abre mais sozinho quando o Wi-Fi cai. Atualize pelo USB; o ID do nó é mantido.",
          ],
        },
        "keep-your-id": {
          title: "Atualizações mantêm o ID do nó",
          paragraphs: [
            "A chave do nó fica na memória flash (NVS em 0x9000), que as atualizações de firmware não alteram; por isso, atualizar mantém o mesmo nó, nome, recompensas e histórico. Só instalar em uma placa com outro firmware apaga a chave e cria um novo nó.",
            "Todo apagamento é confirmado antes. Uma placa com outro firmware mostra o que será apagado. Uma placa que já é um ROInt Node oferece Keep this node (atualizar, identidade mantida) ou Erase and start as a new node, que destrói a chave e exige que você digite ERASE.",
            "A primeira inicialização depois de uma instalação completa prepara o armazenamento do buffer offline e pode levar até 30 segundos para a placa responder.",
            "Para atualizar ou trocar o Wi-Fi sem se cadastrar de novo: App → Add node → \"A node I already have\" e ligue pelo USB. Dali você também pode atualizar a localização do nó depois de uma mudança.",
          ],
        },
        "usb-protocol": {
          title: "Protocolo USB",
          paragraphs: [
            "Objetos JSON, um por linha, a 115200 baud. Comandos que o navegador envia:",
          ],
        },
        build: {
          title: "Compile você mesmo",
          callout: "A primeira instalação apaga a placa; as atualizações mantêm o ID do nó. Os dados do Wi-Fi ficam na placa e nunca são enviados ao ROInt. A versão para ESP32 clássico usa a tabela de partições huge_app (3 MB de aplicativo, 896 KB para o buffer offline).",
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
    "authentication": {
      title: "Chaves de API",
      description: "A API funciona sem chave. Uma chave gratuita, criada ao entrar com sua carteira, aumenta seus limites.",
      body: `Todos os endpoints são públicos. A chave só identifica você, então você recebe limites maiores do que chamadas anônimas que compartilham um IP.

| Nível | Como obter | Por minuto | Por dia UTC |
|---|---|---|---|
| Anônimo | Nada a fazer | 30 | 1.000 por IP |
| Gratuito | Entre com sua carteira em [Chaves de API](/app/api) | 300 | 50.000 |
| Pesquisa | Peça no GitHub com uma breve descrição do projeto | 1.200 | 500.000 |

## Crie uma chave {#create-a-key}

1. Abra [roint.network/app/api](/app/api).
2. Entre com sua carteira (Sign-In with Ethereum: uma assinatura, sem transação, sem e-mail).
3. Crie uma chave e copie. As chaves começam com \`roint_\` e aparecem uma única vez.

Você pode ter várias chaves, dar nomes a elas e revogar qualquer uma na mesma página.

## Envie a chave {#send-the-key}

Use qualquer um destes cabeçalhos:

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

Toda resposta informa em \`X-ROInt-Tier\` qual nível foi aplicado.

> **Observação:** Uma chave desconhecida ou revogada recebe \`401 unauthorized\`; a requisição não vira anônima sem aviso. Remova o cabeçalho se você queria chamar sem chave.

## Mantenha as chaves em sigilo {#keep-keys-private}

As chaves estão ligadas à cota da sua carteira. Guarde-as em um servidor ou em variáveis de ambiente, não em código de front-end nem em repositórios públicos. Se uma vazar, revogue em [Chaves de API](/app/api) e crie outra.`,
    },
    "rate-limits": {
      title: "Limites de requisição",
      description: "Limites por minuto e diários por nível, os cabeçalhos que os informam e como esperar antes de tentar de novo.",
      body: `Os limites são contados por chave, ou por IP nas chamadas anônimas, numa janela de um minuto e por dia UTC.

| Nível | Por minuto | Por dia UTC |
|---|---|---|
| Anônimo | 30 | 1.000 |
| Chave gratuita | 300 | 50.000 |
| Chave de pesquisa | 1.200 | 500.000 |

## Cabeçalhos {#headers}

Toda resposta, inclusive de erro, mostra sua situação:

| Cabeçalho | Significado |
|---|---|
| \`X-RateLimit-Limit\` | Requisições permitidas no minuto atual |
| \`X-RateLimit-Remaining\` | Requisições restantes no minuto atual |
| \`X-RateLimit-Reset\` | Segundos até o minuto reiniciar |
| \`X-ROInt-Tier\` | \`anonymous\`, \`free\` ou \`research\` |

## Quando você atinge o limite {#when-you-hit-the-limit}

Você recebe \`429 rate_limited\` com um cabeçalho \`Retry-After\` em segundos. Espere esse tempo e tente de novo:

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

O SDK de Python faz isso por você.

> **Dica:** Para o histórico completo, baixe um [conjunto de dados diário](/developers/datasets) (um arquivo por dia) em vez de paginar pelas leituras. Custa uma única requisição.`,
    },
    "responses": {
      title: "Respostas e erros",
      description: "O formato da resposta, a paginação, os códigos de erro e as convenções que todos os endpoints seguem.",
      body: `## O formato {#the-envelope}

Toda resposta é JSON em uma destas três formas:

\`\`\`json One object
{ "data": { "id": "302babc01a8f7d64", "name": "mq3-raksi-hound" } }
\`\`\`

\`\`\`json A list
{ "data": [ { "id": "302babc01a8f7d64" } ], "page": { "number": 1, "size": 25, "total": 2, "pages": 1 } }
\`\`\`

\`\`\`json An error
{ "error": { "code": "not_found", "message": "No node with that ID." } }
\`\`\`

## Paginação {#pagination}

As listas aceitam \`page\` (a partir de 1) e \`limit\` (25 por padrão, até 100; leituras até 1.000). O objeto \`page\` mostra onde você está:

| Campo | Significado |
|---|---|
| \`number\` | Esta página |
| \`size\` | Itens por página |
| \`total\` | Itens na lista inteira |
| \`pages\` | Número de páginas |

Continue pedindo \`page + 1\` até que \`number\` seja igual a \`pages\`. Os SDKs percorrem as páginas por você.

## Erros {#errors}

| Status | \`code\` | Quando |
|---|---|---|
| 400 | \`bad_request\` | Um parâmetro está faltando ou é inválido; \`message\` diz qual |
| 401 | \`unauthorized\` | A chave de API é desconhecida ou foi revogada |
| 404 | \`not_found\` | Não existe esse nó, envio, dia ou módulo |
| 429 | \`rate_limited\` | Acima do seu limite; veja \`Retry-After\` |
| 503 | \`unavailable\` | Uma dependência (banco de dados ou blockchain) está fora do ar por um instante; tente de novo |

## Convenções {#conventions}

- **Horários** estão em ISO-8601, em UTC (\`2026-10-31T17:37:00.000Z\`). Os dias são dias UTC (\`2026-10-31\`).
- **IDs de nó** têm 16 caracteres hexadecimais, derivados da chave pública do nó.
- **Hashes** são SHA-256 em hexadecimal minúsculo sem \`0x\`; hashes de transação e endereços usam \`0x\`.
- **Quantidades de tokens** são strings decimais na unidade base de 18 casas decimais, com uma string \`tROINT\` legível ao lado.
- **Dados simulados**: tudo o que o simulador de nós aberto produz vem marcado com \`simulated: true\`. Passe \`origin=real\` para excluí-los.
- **CORS** está aberto, então apps no navegador podem chamar a API diretamente.

A API segue o versionamento semântico; esta documentação corresponde à [especificação OpenAPI 3.1](/v1/openapi.json).`,
    },
    "limits": {
      title: "Lide com chaves e limites de requisição",
      description: "Controle o ritmo das requisições com os cabeçalhos de limite e tente de novo do jeito certo após um 429.",
      body: `Sem chave: 30 requisições por minuto e 1.000 por dia por IP. Com uma chave gratuita (entre com sua carteira em [Chaves de API](/app/api)): 300 por minuto, 50.000 por dia. Leia os cabeçalhos para controlar o ritmo; ao receber \`429\`, espere \`Retry-After\` segundos.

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

Mais em [Limites de requisição](/developers/rate-limits).`,
    },
    "verify-dataset": {
      title: "Confira um conjunto de dados diário",
      description: "Baixe o conjunto de dados aberto de um dia e confira byte a byte com o hash registrado na Peaq.",
      body: `Ao fim de cada dia UTC, todas as leituras dele viram um único CSV. O SHA-256 desse arquivo é registrado on-chain, então o arquivo que você baixa pode ser conferido byte a byte.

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

A versão Parquet (\`?format=parquet\`) tem as mesmas linhas, com tipos. Ela não é o arquivo registrado, mas a resposta traz os dois hashes: \`X-ROInt-SHA256\` (o arquivo Parquet) e \`X-ROInt-CSV-SHA256\` (o CSV registrado). Veja [Conjuntos de dados](/developers/datasets).`,
    },
    "reward-root": {
      title: "Reconstrua uma raiz de recompensas",
      description: "Reconstrua uma raiz diária de recompensas tROINT a partir da lista pública e compare com o contrato na Peaq.",
      body: `Uma vez por dia, o total de tROINT ganho por cada carteira vira uma raiz de Merkle no RewardDistributor. A lista completa é pública: reconstrua a árvore e compare com a blockchain. Veja [Recompensas](/developers/rewards).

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
      title: "Analise leituras em Python",
      description: "Carregue as leituras de um nó no pandas e reamostre, com paginação e limites de requisição resolvidos.",
      body: `Com o SDK é uma linha só:

\`\`\`python
from roint import Client
from roint.frames import readings_frame   # pip install "roint[pandas]"

mq3 = readings_frame(Client(), "302babc01a8f7d64", sensor="MQ-3").raw.resample("15min").mean()
\`\`\`

## Sem o SDK {#without-the-sdk}

Percorra as leituras página por página (até 1.000 por página, em janelas de até 7 dias), esperando com educação quando atingir o limite de requisição:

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

## Um dia inteiro de uma vez {#a-whole-day-at-once}

Para dias completos, um conjunto de dados é mais rápido e custa uma única requisição:

\`\`\`python
from roint.frames import dataset_frame

day = dataset_frame(Client(), "2026-10-31")
real = day[~day.simulated & (day.quality == "ok")]
\`\`\``,
    },
    "real-vs-simulated": {
      title: "Dados reais e simulados",
      description: "Diferencie placas físicas do simulador de nós aberto e filtre em qualquer direção.",
      body: `Além das placas físicas, a ROInt tem um simulador de nós aberto, para que ferramentas e modelos possam ser desenvolvidos e testados antes de a rede física crescer. Os nós simulados usam as mesmas APIs e a mesma blockchain. Tudo o que eles produzem vem marcado com \`simulated: true\` em nós, envios, sessões e linhas de conjuntos de dados, e eles nunca recebem recompensas resgatáveis.

Filtre com \`origin\`:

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

> **Dica:** Se seus resultados precisam vir só de hardware físico, passe sempre \`origin=real\`, mesmo que a rede não tenha nós simulados no momento.`,
    },
  },
};

export default t;
